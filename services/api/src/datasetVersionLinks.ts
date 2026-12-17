import path from 'node:path';
import { realpath, mkdir } from 'node:fs/promises';
import { DATASET_VERSION_LINK_LIMITS as limits, isDatasetVersionLinksState, isDatasetVersionLinkRequest, isDatasetVersionLinksObservation,
  datasetVersionSource, sameDatasetVersionBytes, datasetVersionChain, datasetVersionInitialContent, datasetVersionRequestContent, datasetVersionRecordContent,
  datasetVersionObservationContent, verifyDatasetVersionHistory, nativeStartUuid, isVerifiedActor, principalActor,
  type DatasetVersionLinksState, type DatasetVersionLinkRecord, type DatasetVersionLinksObservation, type DatasetVersionLinkReceipt, type VerifiedActor } from '@sodpub/core';
import { runtimeJson, runtimeDirectory, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { readCsvOriginalSourceFromLockedJob } from './csvOriginalSource.js';
import { withMetadataLocks } from './metadataMutation.js';
import { writeDurableJson } from './durableJson.js';
import { markPackageStale } from './packageRefresh.js';
import { authMode } from './auth.js';

export class DatasetVersionLinkError extends Error { constructor(readonly code: string, readonly status = 409) { super(code); } }
const stateFile = (jobDir: string) => path.join(jobDir, 'release', 'dataset-version-links.json');
async function readState(jobDir: string, jobId: string, signal: AbortSignal) {
  let state: DatasetVersionLinksState, data: Buffer | undefined, fileSha256: string | null = null;
  try { const original = await runtimeJson(stateFile(jobDir), signal, limits.historyBytes); state = original.value as DatasetVersionLinksState; data = original.data; fileSha256 = original.sha256; }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; state = { schemaVersion: 'sodpub-dataset-version-links-1', jobId, records: [] }; }
  if (!isDatasetVersionLinksState(state) || state.jobId !== jobId) throw new DatasetVersionLinkError('dataset-version-history-invalid', 503);
  let revision: string;
  try { revision = await verifyDatasetVersionHistory(state, async content => hash(content), () => signal.throwIfAborted()); }
  catch { throw new DatasetVersionLinkError('dataset-version-history-invalid', 503); }
  return { state, revision, data, fileSha256 };
}
type Loaded = Awaited<ReturnType<typeof readState>>;
/** Caller already holds this job's configured-path metadata lock. */
export async function readDatasetVersionContextFromLockedJob(jobDir: string, jobId: string, signal: AbortSignal) {
  const loaded=await readState(jobDir,jobId,signal);return {revision:loaded.revision,record:loaded.state.records.at(-1)??null};
}
type Options = { parentJobId?: string; lookup?: { requestId: string; requestSha256: string } };
async function observation(base: string, jobId: string, loaded: Loaded, signal: AbortSignal, options: Options,
  result: DatasetVersionLinksObservation['result'] = null): Promise<DatasetVersionLinksObservation> {
  const source = await readCsvOriginalSourceFromLockedJob(base, jobId, signal);
  if (source.source.job.status !== 'completed') throw new DatasetVersionLinkError('dataset-version-completed-job-required');
  const compact = datasetVersionSource(source.source), last = loaded.state.records.at(-1);
  if (last && !sameDatasetVersionBytes(compact, last.source)) throw new DatasetVersionLinkError('dataset-version-original-source-changed');
  let parent: DatasetVersionLinksObservation['parent'] = null;
  if (options.parentJobId) {
    const parentId = options.parentJobId, prior = await readState(path.join(base, parentId, 'sodpub-output'), parentId, signal);
    const origin = await readCsvOriginalSourceFromLockedJob(base, parentId, signal);
    if (origin.source.job.status !== 'completed') throw new DatasetVersionLinkError('dataset-version-completed-parent-required');
    const p = datasetVersionSource(origin.source), previous = prior.state.records.at(-1);
    if (previous && !sameDatasetVersionBytes(p, previous.source)) throw new DatasetVersionLinkError('dataset-version-parent-source-changed');
    const chain = datasetVersionChain(p, previous);
    if (chain.length >= limits.nodes || chain.some(n => n.source.jobId === jobId)) throw new DatasetVersionLinkError('dataset-version-cycle-or-depth-limit');
    parent = { jobId: parentId, revision: prior.revision, source: origin.source, chain };
  }
  if (options.lookup) {
    const found = loaded.state.records.find(r => r.request.requestId === options.lookup!.requestId);
    if (found && found.requestSha256 !== options.lookup.requestSha256) throw new DatasetVersionLinkError('dataset-version-request-conflict');
    result = { ...options.lookup, committed: !!found, reused: !!found, auditRecorded: null };
  }
  const value: DatasetVersionLinksObservation = { schemaVersion: 'sodpub-dataset-version-links-observation-1', jobId, observedAt: new Date().toISOString(),
    revision: loaded.revision, contentSha256: '', source: source.source, chain: datasetVersionChain(compact, last), changes: loaded.state.records.length,
    recent: loaded.state.records.slice(-5).reverse(), parent, result, scope: 'declared-predecessor-snapshot-not-published-lineage-or-portal-record-transfer' };
  value.contentSha256 = hash(datasetVersionObservationContent(value));
  if (!isDatasetVersionLinksObservation(value) || Buffer.byteLength(JSON.stringify(value)) > limits.responseBytes) throw new DatasetVersionLinkError('dataset-version-observation-limit', 503);
  signal.throwIfAborted(); return value;
}
async function paths(dataDir: string, jobId: string, parentJobId?: string) {
  if (!nativeStartUuid(jobId) || parentJobId !== undefined && (!nativeStartUuid(parentJobId) || parentJobId === jobId)) throw new DatasetVersionLinkError('dataset-version-job-invalid', 400);
  const base = await realpath(dataDir); await runtimeDirectory(base);
  // Share lock keys with ordinary metadata/package callers using the configured volume alias.
  const lockBase = path.resolve(dataDir);
  return { base, jobDir: path.join(base, jobId, 'sodpub-output'), locks: [path.join(lockBase, jobId, 'sodpub-output'), ...(parentJobId ? [path.join(lockBase, parentJobId, 'sodpub-output')] : [])] };
}
export async function readDatasetVersionLinks(dataDir: string, jobId: string, options: Options, signal: AbortSignal) {
  const p = await paths(dataDir, jobId, options.parentJobId);
  return withMetadataLocks(p.locks, async () => { signal.throwIfAborted(); await runtimeDirectory(p.jobDir); return observation(p.base, jobId, await readState(p.jobDir, jobId, signal), signal, options); });
}
export async function changeDatasetVersionLink(dataDir: string, jobId: string, input: unknown, signal: AbortSignal, verifiedActor?: VerifiedActor,
  guard?: () => void, audit?: (record: DatasetVersionLinkRecord) => Promise<unknown>) {
  if (!isDatasetVersionLinkRequest(input) || Buffer.byteLength(JSON.stringify(input)) > limits.requestBytes) throw new DatasetVersionLinkError('dataset-version-request-invalid', 400);
  if (authMode() === 'principals' && (!isVerifiedActor(verifiedActor) || input.actor !== principalActor(verifiedActor))) throw new DatasetVersionLinkError('dataset-version-identity-required', 403);
  const p = await paths(dataDir, jobId, input.parent?.jobId), requestSha256 = hash(datasetVersionRequestContent(input));
  return withMetadataLocks(p.locks, async () => {
    signal.throwIfAborted(); await runtimeDirectory(p.jobDir); const current = await readState(p.jobDir, jobId, signal);
    const found = current.state.records.find(r => r.request.requestId === input.requestId);
    if (found) {
      if (found.requestSha256 !== requestSha256) throw new DatasetVersionLinkError('dataset-version-request-conflict');
      // Reconciliation observes the present history; it never reinstates the earlier relationship.
      return observation(p.base, jobId, current, signal, {}, { requestId: input.requestId, requestSha256, committed: true, reused: true, auditRecorded: null });
    }
    if (current.revision !== input.expectedRevision) throw new DatasetVersionLinkError('dataset-version-revision-conflict');
    if (current.state.records.length >= limits.changes) throw new DatasetVersionLinkError('dataset-version-history-limit', 413);
    guard?.();
    const preview = await observation(p.base, jobId, current, signal, { parentJobId: input.parent?.jobId });
    if (preview.source.revision !== input.sourceRevision || input.parent && (!preview.parent || preview.parent.revision !== input.parent.revision || preview.parent.source.revision !== input.parent.sourceRevision))
      throw new DatasetVersionLinkError('dataset-version-source-or-parent-conflict');
    const record: DatasetVersionLinkRecord = { request: structuredClone(input), requestSha256, at: new Date().toISOString(), source: datasetVersionSource(preview.source),
      parent: preview.parent ? { revision: preview.parent.revision, source: datasetVersionSource(preview.parent.source), nodes: structuredClone(preview.parent.chain) } : null,
      ...(verifiedActor ? { verifiedActor } : {}), revision: '' };
    record.revision = hash(datasetVersionRecordContent(record));
    const state: DatasetVersionLinksState = { ...current.state, records: [...current.state.records, record] };
    if (!isDatasetVersionLinksState(state) || Buffer.byteLength(JSON.stringify(state, null, 2)) > limits.historyBytes) throw new DatasetVersionLinkError('dataset-version-history-limit', 413);
    signal.throwIfAborted(); guard?.();
    await markPackageStale(p.jobDir, 'Explicit dataset predecessor declaration changed');
    await mkdir(path.join(p.jobDir, 'release'), { recursive: true }); await runtimeDirectory(path.join(p.jobDir, 'release'));
    await writeDurableJson(stateFile(p.jobDir), state);
    let auditRecorded = false; if (audit) { try { await audit(record); auditRecorded = true; } catch { /* Declaration is already retained. */ } }
    // Return the exact admitted observation without re-reading files after the durable commit.
    const value: DatasetVersionLinksObservation = { ...preview, observedAt: new Date().toISOString(), revision: record.revision, changes: state.records.length,
      chain: datasetVersionChain(record.source, record), recent: state.records.slice(-5).reverse(), result: { requestId: input.requestId, requestSha256, committed: true, reused: false, auditRecorded } };
    value.contentSha256 = hash(datasetVersionObservationContent(value));
    if (!isDatasetVersionLinksObservation(value) || Buffer.byteLength(JSON.stringify(value)) > limits.responseBytes) throw new DatasetVersionLinkError('dataset-version-committed-observation-unavailable', 503);
    return value;
  });
}
export async function exportDatasetVersionHistory(dataDir: string, jobId: string, revision: string, signal: AbortSignal) {
  const p = await paths(dataDir, jobId);
  return withMetadataLocks(p.locks, async () => {
    signal.throwIfAborted(); await runtimeDirectory(p.jobDir); const loaded = await readState(p.jobDir, jobId, signal);
    if (loaded.revision !== revision) throw new DatasetVersionLinkError('dataset-version-revision-conflict');
    const bytes = loaded.data ?? Buffer.from(JSON.stringify(loaded.state, null, 2) + '\n');
    return { bytes, sha256: hash(bytes), revision };
  });
}
/** Historical request lookup does not depend on the current original CSV still being available. */
export async function inspectDatasetVersionRequest(dataDir: string, jobId: string, requestId: string, requestSha256: string, signal: AbortSignal): Promise<DatasetVersionLinkReceipt> {
  const p = await paths(dataDir, jobId);
  return withMetadataLocks(p.locks, async () => {
    signal.throwIfAborted(); await runtimeDirectory(p.jobDir); const loaded = await readState(p.jobDir, jobId, signal);
    const record = loaded.state.records.find(r => r.request.requestId === requestId) ?? null;
    if (record && record.requestSha256 !== requestSha256) throw new DatasetVersionLinkError('dataset-version-request-conflict');
    return { schemaVersion: 'sodpub-dataset-version-link-receipt-1', jobId, observedAt: new Date().toISOString(), revision: loaded.revision,
      requestId, requestSha256, committed: record !== null, record };
  });
}
