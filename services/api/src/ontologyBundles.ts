import { lstat, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import { composeOntologyBundle, reconstructOntologyBundle, readCheckpointBytes, ONTOLOGY_BUNDLE_VERSION, ONTOLOGY_BUNDLE_LIMITS as limits, type OntologyHierarchyMode, type RetainedOntologySource } from '@sodpub/core';
import { ontologyImportDirectory } from './ontologyImports.js';
import { MetadataRevisionConflict, withMetadataLock } from './metadataMutation.js';
import { markPackageStale } from './packageRefresh.js';

const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const sha = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const publicPreview = (built: ReturnType<typeof composeOntologyBundle>) => ({ importId: built.importId, inspection: built.inspection });
const recordContents = (built: ReturnType<typeof composeOntologyBundle>, sourceName: string, actor: string, timestamp: string) => JSON.stringify({
  schemaVersion: ONTOLOGY_BUNDLE_VERSION, ...publicPreview(built), turtle: built.turtle, baseIRI: built.inspection.baseIRI,
  hierarchyMode: built.inspection.bundle.hierarchyMode, retainedSources: built.retainedSources, sourceName, actor, timestamp
}, null, 2);
async function prepare(jobDir: string, input: Record<string, unknown>) {
  if (Object.keys(input).some(key => !['sources', 'hierarchyMode', 'importId', 'sourceName', 'actor', 'confirmed'].includes(key))
    || !Array.isArray(input.sources) || input.sources.length < 2 || input.sources.length > limits.sources
    || input.sources.some(item => !item || typeof item !== 'object' || Array.isArray(item) || Object.keys(item).some(key => !['importId', 'recordSha256'].includes(key)) || !sha(item.importId) || !sha(item.recordSha256))
    || new Set(input.sources.map(item => item.importId)).size !== input.sources.length) throw new Error('Select two to four distinct pinned original imports');
  if (!['direct', 'named-rdfs', 'named-equivalence', 'named-disjointness'].includes(String(input.hierarchyMode))) throw new Error('Explicit bundle interpretation required');
  const directory = await ontologyImportDirectory(jobDir, false), sources: RetainedOntologySource[] = []; let totalBytes = 0;
  for (const pin of input.sources) {
    const file = path.join(directory, pin.importId + '.json'), info = await lstat(file);
    if (!info.isFile() || info.isSymbolicLink() || info.size > limits.sourceRecordBytes) throw new Error('Original ontology record unsafe or oversized');
    const bytes = await readCheckpointBytes(file, limits.sourceRecordBytes); totalBytes += bytes.length;
    if (totalBytes > limits.totalSourceRecordBytes) throw new Error('Selected original records exceed 2 MiB');
    if (hash(bytes) !== pin.recordSha256) throw new MetadataRevisionConflict('Original source record changed; reload imports');
    sources.push({ importId: pin.importId, recordSha256: pin.recordSha256, recordBase64: bytes.toString('base64') });
  }
  const built = composeOntologyBundle(sources, input.hierarchyMode as OntologyHierarchyMode);
  // Reserve the worst JSON encoding for the two bounded metadata strings before offering a confirmable preview.
  if (Buffer.byteLength(recordContents(built, '\0'.repeat(200), '\0'.repeat(200), '2000-01-01T00:00:00.000Z')) > limits.recordBytes) throw new Error('Complete retained bundle plus bounded review metadata exceeds 4 MiB');
  return { directory, built };
}
export const previewOntologyBundle = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => publicPreview((await prepare(jobDir, input)).built));
export const saveOntologyBundle = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (input.confirmed !== true || typeof input.sourceName !== 'string' || !input.sourceName.trim() || input.sourceName.length > 200
    || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.length > 200) throw new Error('Bundle name, actor and explicit confirmation required');
  const { directory, built } = await prepare(jobDir, input);
  if (input.importId !== built.importId) throw new MetadataRevisionConflict('Bundle preview changed');
  const target = path.join(directory, built.importId + '.json'), existing = await lstat(target).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (existing) {
    if (!existing.isFile() || existing.isSymbolicLink() || existing.size > limits.recordBytes) throw new Error('Existing bundle unsafe or oversized');
    const retained = reconstructOntologyBundle(JSON.parse((await readCheckpointBytes(target, limits.recordBytes)).toString('utf8')));
    if (retained.importId !== built.importId) throw new Error('Existing bundle identity mismatch');
    return { ...publicPreview(retained), alreadyImported: true };
  }
  if ((await readdir(directory)).filter(name => /^[a-f0-9]{64}\.json$/.test(name)).length >= limits.imports) throw new Error('At most 20 total ontology imports per job');
  const contents = recordContents(built, input.sourceName.trim(), input.actor.trim(), new Date().toISOString());
  if (Buffer.byteLength(contents) > limits.recordBytes) throw new Error('Complete retained bundle exceeds 4 MiB');
  await markPackageStale(jobDir, 'Confirmed ontology sources bundled; refresh ZIP to include original bytes and derivation evidence');
  const temporary = path.join(directory, randomUUID() + '.tmp');
  try { await writeFile(temporary, contents, { flag: 'wx' }); await rename(temporary, target); }
  finally { await rm(temporary, { force: true }); }
  return { ...publicPreview(built), alreadyImported: false };
});
