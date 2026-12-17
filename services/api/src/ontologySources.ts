import { createHash } from 'node:crypto';
import { lstat } from 'node:fs/promises';
import path from 'node:path';
import { ONTOLOGY_BUNDLE_LIMITS, ontologyHierarchyMode, readCheckpointBytes } from '@sodpub/core';
import { ontologyImportDirectory, previewOntology, readOntologyImportsUnlocked } from './ontologyImports.js';
import { MetadataRevisionConflict, withMetadataLock } from './metadataMutation.js';

const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const hash = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const responseLimit = 2 * 1024 * 1024;

/** Compact available original inputs. Bundles retain a separate explicit construction workflow. */
export const readOntologySourceChoices = (jobDir: string) => withMetadataLock(jobDir, async () => {
  const list = await readOntologyImportsUnlocked(jobDir);
  if (list.total > ONTOLOGY_BUNDLE_LIMITS.imports || list.imports.length !== list.total) throw new Error('Complete ontology source list unavailable');
  let unavailable = 0, bundlesExcluded = 0;
  const sources = [];
  for (const entry of list.imports) {
    if (entry.status !== 'available') { unavailable++; continue; }
    if ('bundle' in entry.inspection) { bundlesExcluded++; continue; }
    sources.push({ importId: entry.importId, recordSha256: entry.recordSha256, sourceName: entry.sourceName,
      sourceSha256: entry.inspection.sourceSha256, baseIRI: entry.inspection.baseIRI,
      hierarchyMode: entry.inspection.hierarchy ? ontologyHierarchyMode(entry.inspection.hierarchy) : 'direct' as const });
  }
  const result = { schemaVersion: 'sodpub-ontology-source-list-1' as const, total: list.total, sources, unavailable, bundlesExcluded };
  if (Buffer.byteLength(JSON.stringify(result)) > 128 * 1024 - 128) throw new Error('Complete ontology source list exceeds response bound');
  return result;
});

/** Original Turtle/base/policy only. No actor, assessment, bundle bytes or accepted decisions are transferred. */
export const readOntologySourceInput = (jobDir: string, importId: string, recordSha256: string) => withMetadataLock(jobDir, async () => {
  if (!hash(importId) || !hash(recordSha256)) throw new Error('Exact ontology source pins required');
  const directory = await ontologyImportDirectory(jobDir, false), file = path.join(directory, importId + '.json');
  const before = await lstat(file);
  if (!before.isFile() || before.isSymbolicLink() || before.size > ONTOLOGY_BUNDLE_LIMITS.sourceRecordBytes) throw new Error('Original ontology source unavailable');
  const bytes = await readCheckpointBytes(file, ONTOLOGY_BUNDLE_LIMITS.sourceRecordBytes);
  if (sha256(bytes) !== recordSha256) throw new MetadataRevisionConflict('Ontology source changed; reload the source list');
  const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Original ontology record invalid');
  const record = value as Record<string, unknown>;
  if (record.schemaVersion !== undefined || record.importId !== importId || typeof record.turtle !== 'string' || typeof record.baseIRI !== 'string'
    || Buffer.byteLength(record.turtle) > ONTOLOGY_BUNDLE_LIMITS.sourceTurtleBytes) throw new Error('Select an original single-source ontology');
  const preview = previewOntology(record);
  if (preview.importId !== importId || preview.inspection.baseIRI !== record.baseIRI) throw new Error('Original ontology input mismatch');
  const result = { schemaVersion: 'sodpub-ontology-source-input-1' as const, importId, recordSha256,
    sourceSha256: preview.inspection.sourceSha256, turtle: record.turtle, baseIRI: preview.inspection.baseIRI,
    hierarchyMode: preview.inspection.hierarchy ? ontologyHierarchyMode(preview.inspection.hierarchy) : 'direct' as const,
    sourceName: typeof record.sourceName === 'string' && record.sourceName.trim() && record.sourceName.length <= 200
      ? record.sourceName : 'ontology-' + importId.slice(0, 16) + '.ttl',
    scope: 'ontology-authoring-input-only-not-original-record-approval-or-lineage' as const };
  if (Buffer.byteLength(JSON.stringify(result)) > responseLimit - 128) throw new Error('Complete ontology source input exceeds response bound');
  const after = await lstat(file), reread = await readCheckpointBytes(file, ONTOLOGY_BUNDLE_LIMITS.sourceRecordBytes);
  if (!after.isFile() || after.isSymbolicLink() || before.ino !== after.ino || before.dev !== after.dev || before.size !== after.size
    || before.mtimeMs !== after.mtimeMs || sha256(reread) !== recordSha256) throw new MetadataRevisionConflict('Ontology source changed during reading');
  return result;
});
