import type { readOntologySourceChoices, readOntologySourceInput } from '../../../../services/api/src/ontologySources.js';
import { jobInventoryId } from '../../../../packages/core/src/jobInventoryProtocol.js';
import { fetchApiJson } from '../apiJsonRead.js';
import { fetchWorkspaceJob } from '../jobInventoryClient.js';
import { digestArchivalBytes } from './archivalDownload.js';
import { NAMED_RDFS_VERSION } from '../../../../packages/core/src/ontologyHierarchy.js';
import { NAMED_EQUIVALENCE_VERSION } from '../../../../packages/core/src/ontologyEquivalence.js';
import { NAMED_DISJOINTNESS_VERSION } from '../../../../packages/core/src/ontologyDisjointness.js';

export type OntologySourceChoices = Awaited<ReturnType<typeof readOntologySourceChoices>> & { jobId: string };
export type OntologySourceInput = Awaited<ReturnType<typeof readOntologySourceInput>> & { jobId: string };
export type OntologySourceChoice = OntologySourceChoices['sources'][number];
export type OntologyInputAcquisition = { kind: 'saved-job' } | { kind: 'file'; name: string; sha256: string };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const hash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const modes = ['direct', 'named-rdfs', 'named-equivalence', 'named-disjointness'];
const count = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= 20;

export async function readOntologyChoices(apiBase: string, jobId: string, headers: Record<string, string>, signal: AbortSignal) {
  if (!jobInventoryId(jobId)) throw new Error('ontology-source-invalid');
  const job = await fetchWorkspaceJob(apiBase, jobId, headers, signal);
  if (job.status !== 'completed') throw new Error('ontology-source-not-completed');
  const value = await fetchApiJson(`${apiBase}/api/jobs/${jobId}/ontologies/sources`, headers, signal, 128 * 1024);
  if (!object(value) || value.schemaVersion !== 'sodpub-ontology-source-list-1' || value.jobId !== jobId || !count(value.total)
    || !count(value.unavailable) || !count(value.bundlesExcluded) || !Array.isArray(value.sources)
    || value.sources.length + value.unavailable + value.bundlesExcluded !== value.total) throw new Error('ontology-source-list-invalid');
  const seen = new Set<string>();
  for (const row of value.sources) {
    if (!object(row) || !hash(row.importId) || seen.has(String(row.importId)) || !hash(row.recordSha256) || !hash(row.sourceSha256)
      || !(row.sourceName === null || typeof row.sourceName === 'string' && row.sourceName.length <= 200)
      || typeof row.baseIRI !== 'string' || !row.baseIRI || typeof row.hierarchyMode !== 'string' || !modes.includes(row.hierarchyMode)) throw new Error('ontology-source-list-invalid');
    seen.add(String(row.importId));
  }
  return { name: job.title || job.originalFileName || jobId, choices: value as OntologySourceChoices };
}

export async function readOntologyInput(apiBase: string, jobId: string, choice: OntologySourceChoice, headers: Record<string, string>, signal: AbortSignal) {
  if (!jobInventoryId(jobId) || !hash(choice.importId) || !hash(choice.recordSha256)) throw new Error('ontology-source-invalid');
  const value = await fetchApiJson(`${apiBase}/api/jobs/${jobId}/ontologies/${choice.importId}/input?recordSha256=${choice.recordSha256}`,
    headers, signal, 2 * 1024 * 1024);
  const input = await verifyOntologyInput(value, signal);
  if (input.jobId !== jobId || input.importId !== choice.importId || input.recordSha256 !== choice.recordSha256
    || input.sourceSha256 !== choice.sourceSha256 || input.baseIRI !== choice.baseIRI || input.hierarchyMode !== choice.hierarchyMode) throw new Error('ontology-source-input-mismatch');
  return input;
}

/** Shared API/file authoring projection. Historical record pins are labels, not proof of their original bytes. */
export async function verifyOntologyInput(value: unknown, signal: AbortSignal): Promise<OntologySourceInput> {
  signal.throwIfAborted();
  const keys = ['schemaVersion', 'jobId', 'importId', 'recordSha256', 'sourceSha256', 'turtle', 'baseIRI', 'hierarchyMode', 'sourceName', 'scope'];
  if (!object(value) || Object.keys(value).length !== keys.length || keys.some(key => !Object.hasOwn(value, key))
    || value.schemaVersion !== 'sodpub-ontology-source-input-1' || !jobInventoryId(value.jobId) || !hash(value.importId)
    || !hash(value.recordSha256) || !hash(value.sourceSha256) || typeof value.baseIRI !== 'string'
    || typeof value.hierarchyMode !== 'string' || !modes.includes(value.hierarchyMode) || typeof value.turtle !== 'string' || !value.turtle.trim()
    || typeof value.sourceName !== 'string' || !value.sourceName.trim() || value.sourceName.length > 200
    || value.scope !== 'ontology-authoring-input-only-not-original-record-approval-or-lineage') throw new Error('ontology-source-input-invalid');
  const base = new URL(value.baseIRI);
  if (base.href !== value.baseIRI || !['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.hash) throw new Error('ontology-source-base-invalid');
  const bytes = new TextEncoder().encode(value.turtle), hierarchyMode = value.hierarchyMode as OntologySourceInput['hierarchyMode'];
  if (bytes.length > 256 * 1024 || await digestArchivalBytes(bytes) !== value.sourceSha256) throw new Error('ontology-source-input-mismatch');
  const version = hierarchyMode === 'direct' ? undefined : hierarchyMode === 'named-rdfs' ? NAMED_RDFS_VERSION
    : hierarchyMode === 'named-equivalence' ? NAMED_EQUIVALENCE_VERSION : NAMED_DISJOINTNESS_VERSION;
  const identity = new TextEncoder().encode(JSON.stringify([value.sourceSha256, value.baseIRI, ...(version ? [version] : [])]));
  if (await digestArchivalBytes(identity) !== value.importId) throw new Error('ontology-source-interpretation-mismatch');
  signal.throwIfAborted();
  return { schemaVersion: 'sodpub-ontology-source-input-1', jobId: value.jobId, importId: value.importId,
    recordSha256: value.recordSha256, sourceSha256: value.sourceSha256, turtle: value.turtle, baseIRI: value.baseIRI,
    hierarchyMode, sourceName: value.sourceName, scope: 'ontology-authoring-input-only-not-original-record-approval-or-lineage' };
}

/** No source-job request is made from identifiers embedded in a local snapshot. */
export async function readOntologyInputFile(file: File, signal: AbortSignal) {
  signal.throwIfAborted();
  if (!file.size || file.size > 2 * 1024 * 1024) throw new Error('ontology-input-file-size');
  const bytes = new Uint8Array(await file.arrayBuffer()); signal.throwIfAborted();
  if (bytes.length !== file.size || bytes.length > 2 * 1024 * 1024) throw new Error('ontology-input-file-size');
  const value = await verifyOntologyInput(JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)), signal);
  const sha256 = await digestArchivalBytes(bytes); signal.throwIfAborted();
  return { value, acquisition: { kind: 'file' as const, name: file.name.slice(0, 200), sha256 } };
}
