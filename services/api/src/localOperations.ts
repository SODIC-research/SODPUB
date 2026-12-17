import path from 'node:path';
import { SemanticComputationAdmissionError } from '@sodpub/core';
import { WorkingRevisionError } from './workingRevisions.js';
import { lstat, mkdir, readdir, realpath } from 'node:fs/promises';
import { ARCHIVAL_RELEASE_LIMITS, LOCAL_OPERATION_KINDS, LOCAL_OPERATION_FILTERS, LOCAL_OPERATION_LIMITS as limits, isVerifiedActor, principalActor, isPublicationOperation, localPublicationTarget, isLocalOperationRdfInput, normalizeCombinedGraphPolicy, publicationNeedsInspection, localOperationNeedsInspection, canRetryLocalOperation,
  type LocalOperation, type LocalOperationKind, type LocalOperationFilter, type LocalOperationObservation, type LocalOperationPage, type VerifiedActor } from '@sodpub/core';
import { ArchiveError, archiveDigest, readArchiveJson, requireArchiveDirectory } from './archivalFiles.js';
import { authMode } from './auth.js';
import { writeDurableJson } from './durableJson.js';
import { MetadataRevisionConflict, withMetadataLock } from './metadataMutation.js';
import { createLocalOperationActions, LocalOperationError, operationImplementation, operationInputRevision } from './localOperationActions.js';
import { isLocalOperationCompositionInput, isLocalOperationCompositionResult, normalizeLocalOperationCompositionSelection, sameLocalOperationCompositionSelection } from '@sodpub/core';
import { isPublicRdfSelection, isPublicRdfOperationInput, samePublicRdfSelection, isPublicDistributionOperationResult } from '@sodpub/core';
import { ComposedRdfError } from './composedRdf.js';
import { LOCAL_OPERATION_STOP_VERSION, LOCAL_OPERATION_COMMIT_EVENTS, isLocalOperationStopState, isLocalOperationStopRequest, settleOperationStop, stoppedOperationNeedsInspection, type LocalOperationCommitFence } from '@sodpub/core';

class OperationStopped extends Error {
  constructor(public boundary: string) { super('operation-stop-applied'); }
}

const uuid = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
const sha = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const timestamp = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v));
const phases = ['queued', 'running', 'succeeded', 'failed', 'interrupted', 'cancelled'];
const intent = (record: Pick<LocalOperation, 'operationId' | 'jobId' | 'kind' | 'revision' | 'actor' | 'rationale' | 'retryOf' | 'uncertaintyAcknowledged'>) =>
  archiveDigest(JSON.stringify([record.operationId, record.jobId, record.kind, record.revision, record.actor, record.rationale, record.retryOf, record.uncertaintyAcknowledged]));
const observe = (record: LocalOperation): LocalOperationObservation => ({ record: structuredClone(record), revision: archiveDigest(JSON.stringify(record)) });

function validateRecord(record: LocalOperation) {
  if (!isLocalOperationStopState(record)) throw new LocalOperationError('operation-stop-state-invalid', 503);
  if (!record || record.schemaVersion !== 'sodpub-local-operation-1' || !uuid(record.operationId) || !uuid(record.jobId)
    || !LOCAL_OPERATION_KINDS.includes(record.kind) || !sha(record.revision) || !sha(record.implementation) || !sha(record.requestSha256)
    || typeof record.actor !== 'string' || !record.actor.trim() || record.actor.length > 200
    || typeof record.rationale !== 'string' || !record.rationale.trim() || record.rationale.length > 2000
    || !(record.retryOf === null || uuid(record.retryOf)) || typeof record.uncertaintyAcknowledged !== 'boolean' || !phases.includes(record.phase) || !timestamp(record.createdAt) || !timestamp(record.updatedAt)
    || !Array.isArray(record.history) || record.history.length > limits.history || record.history.some(row => !row || !timestamp(row.at) || typeof row.event !== 'string' || row.event.length > 100)
    || record.requestSha256 !== intent(record)
    || (record.verifiedActor !== undefined && (!isVerifiedActor(record.verifiedActor) || record.actor !== principalActor(record.verifiedActor)))) throw new LocalOperationError('operation-record-invalid', 503);
  if ((record.phase === 'succeeded' && (!record.result || !record.finishedAt)) || (record.phase === 'failed' && !record.error)) throw new LocalOperationError('operation-record-invalid', 503);
  const input = record.input;
  if (!input || input.schemaVersion !== 'sodpub-local-operation-preview-1' || input.jobId !== record.jobId || input.kind !== record.kind
    || input.revision !== record.revision || input.implementation !== record.implementation || !sha(input.inventorySha256) || !sha(input.profileLockSha256) || !sha(input.draftRevision)
    || !timestamp(input.observedAt) || input.ready !== true || !Array.isArray(input.reasons) || input.reasons.length !== 0
    || !Number.isSafeInteger(input.fileCount) || input.fileCount < 0 || input.fileCount > 10000 || !Number.isSafeInteger(input.sourceBytes) || input.sourceBytes < 0 || input.sourceBytes > 512 * 1024 * 1024
    || !input.identityPolicy || typeof input.identityPolicy.requireVerified !== 'boolean' || typeof input.identityPolicy.distinctReviewers !== 'boolean'
    || (input.identityPolicy.requireVerified && !isVerifiedActor(record.verifiedActor)) || (input.identityPolicy.distinctReviewers && !input.identityPolicy.requireVerified)
    || operationInputRevision(input) !== record.revision) throw new LocalOperationError('operation-input-record-invalid', 503);
  const target = localPublicationTarget(record.kind);
  if (isPublicationOperation(record.kind) ? !['not-started', 'possible'].includes(record.remoteEffects ?? '') : record.remoteEffects !== undefined) throw new LocalOperationError('operation-remote-effects-invalid', 503);
  if (isPublicationOperation(record.kind) ? !input.publication || input.publication.target !== target || !sha(input.publication.revision) : input.publication !== undefined) throw new LocalOperationError('operation-publication-binding-invalid', 503);
  if (record.kind === 'archive-create' ? !input.archival || !sha(input.archival.revision) : input.archival !== undefined) throw new LocalOperationError('operation-archive-binding-invalid', 503);
  if (record.kind === 'instance-rdf-export' ? !isLocalOperationRdfInput(input.rdf, record.jobId) : input.rdf !== undefined) throw new LocalOperationError('operation-rdf-binding-invalid', 503);
  if (record.kind === 'composed-rdf-retain' ? !isLocalOperationCompositionInput(input.composition, record.jobId) : input.composition !== undefined) throw new LocalOperationError('operation-composition-binding-invalid', 503);
  if (record.result?.composition !== undefined && (record.kind !== 'composed-rdf-retain' || !input.composition || !isLocalOperationCompositionResult(record.result.composition, input.composition))
    || record.kind === 'composed-rdf-retain' && record.phase === 'succeeded' && !record.result?.composition) throw new LocalOperationError('operation-composition-result-invalid', 503);
  if (input.publicRdf !== undefined && (record.kind !== 'distribution-upload' || !isPublicRdfOperationInput(input.publicRdf, record.jobId))) throw new LocalOperationError('operation-public-rdf-binding-invalid', 503);
  const rdf = record.result?.rdf;
  if (rdf && (record.kind !== 'instance-rdf-export' || rdf.revision !== input.rdf?.revision || rdf.turtleSha256 !== input.rdf?.turtleSha256
    || !sha(rdf.evidenceSha256) || !Number.isSafeInteger(rdf.bytes) || rdf.bytes < 0 || rdf.bytes > 16 * 1024 * 1024
    || !Number.isSafeInteger(rdf.triples) || rdf.triples < 0 || typeof rdf.alreadyExported !== 'boolean' || typeof rdf.auditRecorded !== 'boolean')) throw new LocalOperationError('operation-rdf-result-invalid', 503);
  if (record.kind === 'instance-rdf-export' && record.phase === 'succeeded' && !rdf) throw new LocalOperationError('operation-rdf-result-invalid', 503);
  const archive = record.result?.archive;
  if (archive && (record.kind !== 'archive-create' || archive.releaseId !== record.operationId || archive.sourceRevision !== input.archival?.revision
    || !sha(archive.receiptSha256) || !sha(archive.archiveSha256) || !Number.isSafeInteger(archive.archiveBytes) || archive.archiveBytes <= 0 || archive.archiveBytes > ARCHIVAL_RELEASE_LIMITS.archiveBytes
    || !Number.isSafeInteger(archive.fileCount) || archive.fileCount <= 0 || archive.fileCount > ARCHIVAL_RELEASE_LIMITS.files
    || typeof archive.reused !== 'boolean' || typeof archive.auditRecorded !== 'boolean')) throw new LocalOperationError('operation-archive-result-invalid', 503);
  if (record.kind === 'archive-create' && record.phase === 'succeeded' && !archive) throw new LocalOperationError('operation-archive-result-invalid', 503);
  const publication = record.result?.publication;
  if (publication && (!isPublicationOperation(record.kind) || publication.target !== target || publication.attemptId !== record.operationId
    || !(publication.remoteId === null || typeof publication.remoteId === 'string' && publication.remoteId.length <= 2000)
    || !(target === 'ckan' ? publication.outcome === 'completed' : ['accepted', 'rejected', 'uncertain'].includes(publication.outcome))
    || (publication.resourcesUploaded !== undefined && (!Number.isSafeInteger(publication.resourcesUploaded) || publication.resourcesUploaded < 0 || publication.resourcesUploaded > 10000))
    || (publication.httpStatus !== undefined && publication.httpStatus !== null && (!Number.isInteger(publication.httpStatus) || publication.httpStatus < 100 || publication.httpStatus > 599)))) throw new LocalOperationError('operation-publication-result-invalid', 503);
  if (isPublicationOperation(record.kind) && record.phase === 'succeeded' && (!publication || record.remoteEffects !== 'possible')) throw new LocalOperationError('operation-publication-result-invalid', 503);
  if (publication && (record.kind === 'distribution-upload'
    ? !isPublicDistributionOperationResult(publication, input.publicRdf)
    : publication.publicVerification !== undefined || publication.publicCsvSha256 !== undefined || publication.publicCsvBytes !== undefined || publication.publicRdfSha256 !== undefined || publication.publicRdfBytes !== undefined)) throw new LocalOperationError('operation-distribution-result-invalid', 503);
  if (record.publicationInspection && !publicationNeedsInspection({ ...record, publicationInspection: undefined })) throw new LocalOperationError('operation-publication-inspection-invalid', 503);
  for (const control of [record.cancellation, record.recoveryAcknowledgement, record.publicationInspection]) if (control && (!timestamp(control.at)
    || typeof control.actor !== 'string' || !control.actor.trim() || control.actor.length > 200
    || typeof control.rationale !== 'string' || !control.rationale.trim() || control.rationale.length > 2000
    || (control.verifiedActor && (!isVerifiedActor(control.verifiedActor) || control.actor !== principalActor(control.verifiedActor))))) throw new LocalOperationError('operation-control-invalid', 503);
}

export type LocalOperations = Awaited<ReturnType<typeof createLocalOperations>>;
type Audit = { recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown> };
type Submission = { operationId?: unknown; kind?: unknown; revision?: unknown; actor?: unknown; rationale?: unknown; confirmed?: unknown; retryOf?: unknown; acknowledgeUncertain?: unknown; draftRevision?: unknown; publicationRevision?: unknown; archivalRevision?: unknown; rdfRevision?: unknown; graphPolicy?: unknown; compositionRevision?: unknown; composition?: unknown; publicRdf?: unknown };
const operationOptions = (jobId: string, kind: LocalOperationKind, value: unknown, selection?: unknown, publicRdf?: unknown) => {
  if (kind !== 'instance-rdf-export' && value !== undefined) throw new LocalOperationError('operation-options-invalid', 400);
  if (kind !== 'composed-rdf-retain' && selection !== undefined) throw new LocalOperationError('operation-options-invalid', 400);
  if (publicRdf !== undefined && (kind !== 'distribution-upload' || !isPublicRdfSelection(publicRdf))) throw new LocalOperationError('operation-options-invalid', 400);
  try { return { ...(isPublicRdfSelection(publicRdf) ? { publicRdf } : {}), graphPolicy: normalizeCombinedGraphPolicy(value),
    ...(kind === 'composed-rdf-retain' ? { composition: normalizeLocalOperationCompositionSelection(jobId, selection) } : {}) }; }
  catch { throw new LocalOperationError('operation-options-invalid', 400); }
};
const sameSpecificRevision = (record: LocalOperation, body: Submission, options: ReturnType<typeof operationOptions>) => (!isPublicationOperation(record.kind) || body.publicationRevision === record.input.publication?.revision)
  && (record.kind !== 'archive-create' || body.archivalRevision === record.input.archival?.revision)
  && (record.kind !== 'instance-rdf-export' || body.rdfRevision === record.input.rdf?.revision && JSON.stringify(options.graphPolicy) === JSON.stringify(record.input.rdf?.graphPolicy))
  && (record.kind !== 'composed-rdf-retain' || body.compositionRevision === record.input.composition?.revision && !!options.composition
    && sameLocalOperationCompositionSelection(options.composition, record.input.composition!))
  && samePublicRdfSelection(options.publicRdf, record.input.publicRdf);

/** Serial, one-process post-completion work. Interrupted work is never replayed on restart. */
export async function createLocalOperations(deps: { dataDir: string; audit: Audit }) {
  const records = new Map<string, LocalOperation>(), queue: string[] = [];
  const issues: LocalOperationPage['issues'] = [];
  let accepting = true, healthy = true, active: string | null = null, draining: Promise<void> | null = null;
  const base = await realpath(deps.dataDir), store = path.join(base, '.operations');
  await mkdir(store, { recursive: true, mode: 0o700 }); await requireArchiveDirectory(store);
  const implementation = await operationImplementation(), actions = createLocalOperationActions(deps.dataDir, implementation);
  const noteIssue = (id: string | null, code: string) => { healthy = false; if (issues.length < 100) issues.push({ operationId: id, code }); };
  const changed = (record: LocalOperation, event: string, patch: Partial<LocalOperation> = {}): LocalOperation => {
    const at = new Date().toISOString();
    return settleOperationStop({ ...record, ...patch, updatedAt: at, history: [...record.history, { at, event }].slice(-limits.history) });
  };
  const save = async (record: LocalOperation) => {
    validateRecord(record);
    const envelope = { schemaVersion: 'sodpub-operation-store-1', sha256: archiveDigest(JSON.stringify(record)), record };
    if (Buffer.byteLength(JSON.stringify(envelope)) > limits.recordBytes) throw new LocalOperationError('operation-record-limit', 413);
    try { await writeDurableJson(path.join(store, record.operationId + '.json'), envelope); records.set(record.operationId, record); }
    catch (error) { noteIssue(record.operationId, 'operation-storage-unconfirmed'); throw error; }
  };
  const event = async (record: LocalOperation, suffix: string) => {
    try { await deps.audit.recordEvent({ jobId: record.jobId, eventType: 'operation.' + suffix, payload: { operationId: record.operationId, kind: record.kind,
      actor: record.actor, verifiedActor: record.verifiedActor ?? null, phase: record.phase, requestSha256: record.requestSha256,
      ...(record.stop ? { stopControlId: record.stop.controlId, stopStatus: record.stop.status, stopActor: record.stop.actor } : {}),
      ...(record.error ? { error: record.error } : {}), ...(record.result ? { result: record.result } : {}) } }); return true; }
    catch { return false; }
  };
  const transition = (id: string, name: string, patch: Partial<LocalOperation> = {}) => withMetadataLock(store, async () => {
    const record = records.get(id); if (!record) throw new LocalOperationError('operation-not-found', 404);
    const next = changed(record, name, patch); await save(next); return next;
  });
  const run = async () => {
    while (accepting && healthy && queue.length) {
      const id = queue.shift()!; let record = records.get(id);
      if (!record || record.phase !== 'queued') continue;
      active = id; let effects = false;
      try {
        record = await withMetadataLock(store, async () => {
          const current = records.get(id)!; if (current.phase !== 'queued') return current;
          const next = changed(current, 'started', { phase: 'running', startedAt: new Date().toISOString() }); await save(next); return next;
        });
        if (record.phase !== 'running') continue;
        await event(record, 'started');
        const result = await actions.execute(record, async name => {
          await withMetadataLock(store, async () => {
            const current = records.get(id)!;
            if (current.stop?.status === 'requested' && !current.commitFence) throw new OperationStopped(name);
            const fence = !current.commitFence && LOCAL_OPERATION_COMMIT_EVENTS.includes(name as LocalOperationCommitFence['event'])
              ? { at: new Date().toISOString(), event: name as LocalOperationCommitFence['event'] } : undefined;
            await save(changed(current, name, { ...(name === 'remote-effects-starting' ? { remoteEffects: 'possible' as const } : {}), ...(fence ? { commitFence: fence } : {}) }));
            if (name === 'effects-starting') effects = true;
          });
        });
        if (result.archive) {
          try {
            await deps.audit.recordEvent({ jobId: record.jobId, eventType: result.archive.reused ? 'archive.creation.replayed' : 'archive.created', payload: {
              operationId: record.operationId, releaseId: result.archive.releaseId, receiptSha256: result.archive.receiptSha256,
              sourceRevision: result.archive.sourceRevision, archiveSha256: result.archive.archiveSha256, actor: record.actor, verifiedActor: record.verifiedActor ?? null
            } });
            result.archive.auditRecorded = true;
          } catch { /* Domain receipt is already committed; audit failure never repeats the archive. */ }
        }
        if (result.rdf) {
          try {
            await deps.audit.recordEvent({ jobId: record.jobId, eventType: 'instance_rdf.exported', payload: { operationId: record.operationId, revision: result.rdf.revision,
              turtleSha256: result.rdf.turtleSha256, evidenceSha256: result.rdf.evidenceSha256, alreadyExported: result.rdf.alreadyExported,
              actor: record.actor, rationale: record.rationale, verifiedActor: record.verifiedActor ?? null } });
            result.rdf.auditRecorded = true;
          } catch { /* Committed/reused RDF is not repeated when audit storage is unavailable. */ }
        }
        if (result.composition && !result.composition.alreadyRetained) {
          try {
            await deps.audit.recordEvent({ jobId: record.jobId, eventType: 'composed_rdf.retained', payload: { operationId: record.operationId,
              revision: result.composition.entry.revision, jobIds: result.composition.entry.jobIds, nquadsSha256: result.composition.entry.nquadsSha256,
              receiptSha256: result.composition.entry.receiptSha256, actor: record.actor, verifiedActor: record.verifiedActor ?? null } });
            result.composition.auditRecorded = true;
          } catch { /* Snapshot commit and audit have separate outcomes; never regenerate because audit failed. */ }
        }
        record = await transition(id, 'completed', { phase: 'succeeded', finishedAt: new Date().toISOString(), result, auditRecorded: false });
        if (await event(record, 'completed')) await transition(id, 'completion-audited', { auditRecorded: true });
      } catch (failure) {
        // If persistence failed, keep the last observed state. Do not invent a failed/successful domain result.
        if (healthy) {
          const code = failure instanceof LocalOperationError || failure instanceof ArchiveError || failure instanceof ComposedRdfError || failure instanceof SemanticComputationAdmissionError || failure instanceof WorkingRevisionError ? failure.code : failure instanceof MetadataRevisionConflict ? 'operation-input-changed' : 'operation-execution-failed';
          try {
            const stopped = failure instanceof OperationStopped;
            const current = records.get(id)!;
            const failed = await transition(id, stopped ? 'stop-applied' : 'failed', { phase: stopped ? 'cancelled' : 'failed', finishedAt: new Date().toISOString(), error: { code: stopped ? 'operation-stop-applied' : code, effects: effects ? 'possible' : 'none' },
              ...(stopped && current.stop ? { stop: { ...current.stop, boundary: failure.boundary } } : {}) });
            await event(failed, stopped ? 'cancelled' : 'failed');
          } catch { noteIssue(id, 'operation-storage-unconfirmed'); }
        }
      } finally { active = null; }
    }
  };
  const schedule = () => {
    if (!draining) draining = Promise.resolve().then(run).catch(() => noteIssue(active, 'operation-coordinator-failed')).finally(() => {
      draining = null; if (accepting && healthy && queue.length) schedule();
    });
  };
  const entries = await readdir(store, { withFileTypes: true });
  if (entries.length > limits.records) noteIssue(null, 'operation-store-limit');
  for (const entry of entries.slice(0, limits.records)) {
    const id = entry.name.endsWith('.json') ? entry.name.slice(0, -5) : null;
    if (!id || !uuid(id) || !entry.isFile() || entry.isSymbolicLink()) { noteIssue(null, 'operation-store-entry-invalid'); continue; }
    try {
      const file = path.join(store, entry.name), stat = await lstat(file);
      if (stat.size > limits.recordBytes) throw new Error();
      const read = await readArchiveJson(file), envelope = read.value as { schemaVersion: string; sha256: string; record: LocalOperation };
      if (read.bytes > limits.recordBytes || envelope.schemaVersion !== 'sodpub-operation-store-1' || envelope.record?.operationId !== id || envelope.sha256 !== archiveDigest(JSON.stringify(envelope.record))) throw new Error();
      validateRecord(envelope.record); records.set(id, envelope.record);
    } catch { noteIssue(id, 'operation-record-unavailable'); }
  }
  for (const record of records.values()) if (record.phase === 'queued' || record.phase === 'running') {
    try {
      const interrupted = changed(record, 'restart-interrupted', { phase: 'interrupted', finishedAt: new Date().toISOString(),
        error: { code: 'operation-restart-interrupted', effects: record.phase === 'queued' ? 'none' : 'possible' } });
      await save(interrupted); await event(interrupted, 'interrupted');
    } catch { noteIssue(record.operationId, 'operation-recovery-unconfirmed'); }
  }
  const perJob = new Map<string, number>();
  for (const record of records.values()) perJob.set(record.jobId, (perJob.get(record.jobId) ?? 0) + 1);
  if ([...perJob.values()].some(count => count > limits.perJob)) noteIssue(null, 'operation-job-retention-limit');
  const get = (jobId: string, operationId: string) => {
    if (!uuid(jobId) || !uuid(operationId)) throw new LocalOperationError('operation-invalid-id', 400);
    const record = records.get(operationId); if (!record || record.jobId !== jobId) throw new LocalOperationError('operation-not-found', 404);
    return observe(record);
  };
  const summary = (jobId?: string, options: { filter?: LocalOperationFilter; before?: string } = {}): LocalOperationPage => {
    if (jobId !== undefined && !uuid(jobId)) throw new LocalOperationError('operation-invalid-id', 400);
    const filter = options.filter ?? 'all';
    if (!LOCAL_OPERATION_FILTERS.includes(filter)) throw new LocalOperationError('operation-filter-invalid', 400);
    const cursor = options.before === undefined ? undefined : records.get(options.before);
    if (options.before !== undefined && (!uuid(options.before) || !cursor || (jobId && cursor.jobId !== jobId))) throw new LocalOperationError('operation-cursor-invalid', 400);
    const selected = [...records.values()].filter(record => !jobId || record.jobId === jobId);
    const order = (a: LocalOperation, b: LocalOperation) => b.createdAt.localeCompare(a.createdAt) || b.operationId.localeCompare(a.operationId);
    selected.sort(order);
    const matching = selected.filter(record => filter === 'all' || (filter === 'pending' ? record.phase === 'queued' || record.phase === 'running' : localOperationNeedsInspection(record)));
    const remaining = cursor ? matching.filter(record => order(record, cursor) > 0) : matching;
    const page = remaining.slice(0, jobId ? limits.perJob : 100), hasMore = remaining.length > page.length;
    const dependencies: NonNullable<LocalOperationPage['dependencies']> = [];
    if (jobId) for (const record of records.values()) if (record.jobId !== jobId && (record.kind === 'instance-rdf-export' || record.kind === 'composed-rdf-retain' || record.kind === 'distribution-upload' && !!record.input.publicRdf)
      && (record.phase === 'queued' || record.phase === 'running') && (record.input.rdf?.targetJobIds.includes(jobId) || record.input.composition?.validationJobIds.includes(jobId) || record.input.publicRdf?.targetJobIds.includes(jobId))) {
      dependencies.push({ operationId: record.operationId, jobId: record.jobId, kind: record.kind, phase: record.phase });
    }
    return { schemaVersion: 'sodpub-local-operation-page-1', observedAt: new Date().toISOString(), accepting: accepting && healthy, healthy,
      queued: selected.filter(record => record.phase === 'queued').length, running: selected.filter(record => record.phase === 'running').length,
      interrupted: selected.filter(record => record.phase === 'interrupted' && !record.recoveryAcknowledgement).length, retained: records.size,
      inspectionRequired: selected.filter(publicationNeedsInspection).length,
      stopRequested: selected.filter(record => record.stop?.status === 'requested').length,
      stoppedInspectionRequired: selected.filter(stoppedOperationNeedsInspection).length,
      selection: { filter, matching: matching.length, hasMore, nextBefore: hasMore ? page.at(-1)!.operationId : null },
      dependencies, items: page.map(observe), issues: structuredClone(issues), limits };
  };
  return {
    summary, get,
    async preview(jobId: string, kind: LocalOperationKind, graphPolicy?: unknown, composition?: unknown, publicRdf?: unknown) {
      const value = await actions.preview(jobId, kind, operationOptions(jobId, kind, graphPolicy, composition, publicRdf));
      const blocked = isPublicationOperation(kind) && [...records.values()].some(record => record.jobId === jobId && record.kind === kind && publicationNeedsInspection(record));
      return blocked ? { ...value, ready: false, reasons: [...value.reasons, 'publication-inspection-required'] } : value;
    },
    async submit(jobId: string, body: Submission, verifiedActor?: VerifiedActor) {
      if (!uuid(jobId) || !uuid(body.operationId) || !LOCAL_OPERATION_KINDS.includes(body.kind as LocalOperationKind) || !sha(body.revision)
        || typeof body.actor !== 'string' || !body.actor.trim() || body.actor.trim().length > 200 || typeof body.rationale !== 'string' || !body.rationale.trim() || body.rationale.trim().length > 2000
        || body.confirmed !== true || !(body.retryOf === undefined || body.retryOf === null || uuid(body.retryOf))) throw new LocalOperationError('operation-invalid-request', 400);
      if (authMode() === 'principals' && (!isVerifiedActor(verifiedActor) || body.actor !== principalActor(verifiedActor))) throw new LocalOperationError('operation-personal-identity-required', 403);
      const request = { operationId: body.operationId, jobId, kind: body.kind as LocalOperationKind, revision: body.revision, actor: body.actor.trim(), rationale: body.rationale.trim(),
        retryOf: body.retryOf as string | null | undefined ?? null, uncertaintyAcknowledged: body.acknowledgeUncertain === true };
      if (request.kind !== 'composed-rdf-retain' && body.compositionRevision !== undefined) throw new LocalOperationError('operation-options-invalid', 400);
      const options = operationOptions(jobId, request.kind, body.graphPolicy, body.composition, body.publicRdf);
      const reused = records.get(request.operationId);
      if (reused) {
        if (reused.requestSha256 !== intent(request) || !sameSpecificRevision(reused, body, options)) throw new LocalOperationError('operation-request-conflict');
        return { ...get(jobId, request.operationId), reused: true };
      }
      if (!accepting || !healthy) throw new LocalOperationError('operation-coordinator-unavailable', 503);
      const preview = await actions.preview(jobId, request.kind, options);
      if (preview.revision !== request.revision || (body.draftRevision !== undefined && body.draftRevision !== preview.draftRevision)
        || (isPublicationOperation(request.kind) && body.publicationRevision !== preview.publication?.revision)
        || (request.kind === 'archive-create' && body.archivalRevision !== preview.archival?.revision)
        || (request.kind === 'instance-rdf-export' && body.rdfRevision !== preview.rdf?.revision)
        || (request.kind === 'composed-rdf-retain' && body.compositionRevision !== preview.composition?.revision)) throw new LocalOperationError('operation-input-changed');
      if (!preview.ready) throw new LocalOperationError('operation-not-ready');
      const result = await withMetadataLock(store, async () => {
        const existing = records.get(request.operationId);
        if (existing) {
          if (existing.requestSha256 !== intent(request) || !sameSpecificRevision(existing, body, options)) throw new LocalOperationError('operation-request-conflict');
          return { ...get(jobId, request.operationId), reused: true };
        }
        if (!accepting || !healthy) throw new LocalOperationError('operation-coordinator-unavailable', 503);
        const jobs = [...records.values()].filter(row => row.jobId === jobId);
        if (records.size >= limits.records || jobs.length >= limits.perJob) throw new LocalOperationError('operation-retention-limit', 413);
        if (jobs.some(row => row.phase === 'queued' || row.phase === 'running')) throw new LocalOperationError('operation-job-busy');
        if (jobs.some(stoppedOperationNeedsInspection)) throw new LocalOperationError('operation-inspection-required');
        if (isPublicationOperation(request.kind) && jobs.some(row => row.kind === request.kind && publicationNeedsInspection(row))) throw new LocalOperationError('publication-inspection-required');
        if (request.retryOf) {
          const prior = records.get(request.retryOf);
          if (!prior || prior.jobId !== jobId || prior.kind !== request.kind || !canRetryLocalOperation(prior)) throw new LocalOperationError('operation-retry-source-invalid');
          if (request.kind === 'instance-rdf-export' && JSON.stringify(options.graphPolicy) !== JSON.stringify(prior.input.rdf?.graphPolicy)) throw new LocalOperationError('operation-retry-policy-changed');
          if (request.kind === 'composed-rdf-retain' && !sameLocalOperationCompositionSelection(options.composition!, prior.input.composition!)) throw new LocalOperationError('operation-retry-selection-changed');
          if ((prior.error?.effects === 'possible' || isPublicationOperation(prior.kind)) && body.acknowledgeUncertain !== true) throw new LocalOperationError('operation-uncertain-acknowledgement-required');
        }
        try { await lstat(path.join(store, request.operationId + '.json')); throw new LocalOperationError('operation-store-entry-conflict'); }
        catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
        const at = new Date().toISOString();
        const record: LocalOperation = { ...request, schemaVersion: 'sodpub-local-operation-1', implementation, requestSha256: intent(request), input: structuredClone(preview),
          ...(isPublicationOperation(request.kind) ? { remoteEffects: 'not-started' as const } : {}),
          ...(verifiedActor ? { verifiedActor: structuredClone(verifiedActor) } : {}), phase: 'queued', createdAt: at, updatedAt: at, history: [{ at, event: 'accepted' }] };
        await save(record); await event(record, 'accepted'); queue.push(record.operationId);
        return { ...observe(record), reused: false };
      });
      schedule(); return result;
    },
    async stop(jobId: string, operationId: string, body: Record<string, unknown>, verifiedActor?: VerifiedActor) {
      if (!isLocalOperationStopRequest(body)) throw new LocalOperationError('operation-stop-request-invalid', 400);
      const controlId = body.controlId, actor = body.actor.trim(), rationale = body.rationale.trim();
      if (authMode() === 'principals' && (!isVerifiedActor(verifiedActor) || actor !== principalActor(verifiedActor))) throw new LocalOperationError('operation-personal-identity-required', 403);
      return withMetadataLock(store, async () => {
        const observed = get(jobId, operationId), current = observed.record;
        if (current.requestSha256 !== body.requestSha256) throw new LocalOperationError('operation-stop-conflict');
        if (current.stop) {
          if (current.stop.controlId !== controlId || current.stop.actor !== actor || current.stop.rationale !== rationale) throw new LocalOperationError('operation-stop-conflict');
          return { ...observed, reused: true };
        }
        if (!healthy || !accepting) throw new LocalOperationError('operation-coordinator-unavailable', 503);
        if (!['queued', 'running'].includes(current.phase)) throw new LocalOperationError('operation-stop-too-late');
        const at = new Date().toISOString(), queued = current.phase === 'queued';
        const next = changed(current, queued ? 'stop-applied-before-start' : 'stop-requested', {
          stop: { schemaVersion: LOCAL_OPERATION_STOP_VERSION, controlId, requestSha256: current.requestSha256, at, actor, rationale, status: 'requested',
            ...(verifiedActor ? { verifiedActor: structuredClone(verifiedActor) } : {}), ...(queued ? { boundary: 'queued' } : {}) },
          ...(queued ? { phase: 'cancelled' as const, finishedAt: at, error: { code: 'operation-stop-applied', effects: 'none' as const } } : {})
        });
        await save(next);
        await deps.audit.recordEvent({ jobId, eventType: queued ? 'operation.stop.applied' : 'operation.stop.requested', payload: { operationId, controlId, actor, rationale, requestSha256: current.requestSha256, verifiedActor: verifiedActor ?? null } }).catch(() => undefined);
        return { ...observe(next), reused: false };
      });
    },
    async cancel(jobId: string, operationId: string, revision: unknown, actor: unknown, rationale: unknown, verifiedActor?: VerifiedActor) {
      if (typeof actor !== 'string' || !actor.trim() || actor.length > 200 || typeof rationale !== 'string' || !rationale.trim() || rationale.length > 2000) throw new LocalOperationError('operation-cancel-reason-required', 400);
      if (authMode() === 'principals' && (!isVerifiedActor(verifiedActor) || actor !== principalActor(verifiedActor))) throw new LocalOperationError('operation-personal-identity-required', 403);
      return withMetadataLock(store, async () => {
        const observed = get(jobId, operationId);
        if (observed.revision !== revision || observed.record.phase !== 'queued') throw new LocalOperationError('operation-cancel-conflict');
        const next = changed(observed.record, 'cancelled-before-start', { phase: 'cancelled', finishedAt: new Date().toISOString(),
          cancellation: { at: new Date().toISOString(), actor, rationale, ...(verifiedActor ? { verifiedActor: structuredClone(verifiedActor) } : {}) } });
        await save(next);
        await deps.audit.recordEvent({ jobId, eventType: 'operation.cancelled', payload: { operationId, actor, rationale, verifiedActor: verifiedActor ?? null } }).catch(() => undefined);
        return observe(next);
      });
    },
    async acknowledge(jobId: string, operationId: string, revision: unknown, actor: unknown, rationale: unknown, confirmed: unknown, verifiedActor?: VerifiedActor) {
      if (confirmed !== true || typeof actor !== 'string' || !actor.trim() || actor.length > 200 || typeof rationale !== 'string' || !rationale.trim() || rationale.length > 2000) throw new LocalOperationError('operation-acknowledgement-required', 400);
      if (authMode() === 'principals' && (!isVerifiedActor(verifiedActor) || actor !== principalActor(verifiedActor))) throw new LocalOperationError('operation-personal-identity-required', 403);
      return withMetadataLock(store, async () => {
        const observed = get(jobId, operationId);
        const publication = publicationNeedsInspection(observed.record);
        if (observed.revision !== revision || (!publication && !((observed.record.phase === 'interrupted' && !observed.record.recoveryAcknowledgement) || stoppedOperationNeedsInspection(observed.record)))) throw new LocalOperationError('operation-acknowledgement-conflict');
        const acknowledgement = { at: new Date().toISOString(), actor, rationale, ...(verifiedActor ? { verifiedActor: structuredClone(verifiedActor) } : {}) };
        const next = changed(observed.record, publication ? 'publication-outcome-inspected' : 'interruption-inspected', {
          ...(publication ? { publicationInspection: acknowledgement } : {}),
          ...(!publication || observed.record.phase === 'interrupted' || stoppedOperationNeedsInspection(observed.record) ? { recoveryAcknowledgement: acknowledgement } : {})
        });
        await save(next);
        await deps.audit.recordEvent({ jobId, eventType: publication ? 'operation.publication.inspected' : 'operation.interruption.inspected', payload: { operationId, ...acknowledgement } }).catch(() => undefined);
        return observe(next);
      });
    },
    async close() { accepting = false; await draining; }
  };
}
