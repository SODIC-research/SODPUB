import path from 'node:path';
import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, open, realpath } from 'node:fs/promises';
import { SODPUB_VERSION, JOB_UPLOAD_LIMITS as limits, isJobUploadRequest, jobUploadRequestContent, isJobUploadOwner, isJobUploadObservation,
  isVerifiedActor, isJobManifest, preservationHash, createPipelinePaths, prepareJobDirectories, loadManifest,
  type JobUploadRequest, type JobUploadOwner, type JobUploadObservation, type PreservationProof, type VerifiedActor, type SodpubJobManifest } from '@sodpub/core';
import { runtimeJson, runtimeDirectory, runtimeTopEntries, runtimeEncode as encode, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { writePreservationFile } from './installationPreservationFiles.js';
import { hashArchiveFile, validArchiveId } from './archivalFiles.js';
import { withMetadataLock } from './metadataMutation.js';
import type { JobExecutor, ExecutionAudit } from './jobExecution.js';

export class JobUploadError extends Error { constructor(public code: string, public status = 409) { super(code); } }
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const canonical = (v: unknown): unknown => Array.isArray(v) ? v.map(canonical) : object(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canonical(v[k])])) : v;
const same = (a: unknown, b: unknown) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const proof = (v: { bytes: number; sha256: string }): PreservationProof => ({ bytes: v.bytes, sha256: v.sha256 });
const missing = (e: unknown) => (e as NodeJS.ErrnoException).code === 'ENOENT';
const owner = (actor: VerifiedActor | null): JobUploadOwner => actor ? { scope: 'personal-account', id: actor.principalId } : { scope: 'installation-shared', id: null };
type Policy = ReturnType<JobExecutor['initialPolicy']> & { autoApprove: boolean };
type Intent = { schemaVersion: 'sodpub-job-upload-intent-1'; requestId: string; requestSha256: string; at: string; version: string;
  request: PreservationProof; owner: JobUploadOwner; actor: VerifiedActor | null; policy: Policy };
const fileNames = ['request.json', 'intent.json', 'manifest-initial.json', 'source.json', 'dispatch-start.json', 'dispatch-result.json'];
const date = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v));

export function createJobUploads(deps: { dataDir: string; executor: JobExecutor; autoApprove: boolean; audit: ExecutionAudit }) {
  let active = 0;
  const policy = (): Policy => ({ ...deps.executor.initialPolicy(), autoApprove: deps.autoApprove });
  const locations = async (id: string) => {
    if (!validArchiveId(id)) throw new JobUploadError('job-upload-request-invalid', 400);
    const base = await realpath(deps.dataDir); await runtimeDirectory(base);
    return { base, store: path.join(base, '.job-uploads'), journal: path.join(base, '.job-uploads', id), root: path.join(base, id), paths: createPipelinePaths(base, id) };
  };
  type Locations = Awaited<ReturnType<typeof locations>>;
  const exists = async (file: string) => { try { await lstat(file); return true; } catch (e) { if (missing(e)) return false; throw e; } };
  const read = (p: Locations, name: string, signal: AbortSignal) => runtimeJson(path.join(p.journal, name), signal, limits.metadataBytes);
  const optional = async (p: Locations, name: string, signal: AbortSignal) => await exists(path.join(p.journal, name)) ? read(p, name, signal) : null;
  const write = (p: Locations, name: string, value: unknown) => writePreservationFile(path.join(p.journal, name), encode(value), limits.metadataBytes);
  const header = async (p: Locations, sha: string, signal: AbortSignal) => {
    await runtimeDirectory(p.journal);
    const entries = await runtimeTopEntries(p.journal, fileNames.length);
    if (entries.length > fileNames.length || entries.some(e => !fileNames.includes(e.name) || !e.isFile() || e.isSymbolicLink())) throw new JobUploadError('job-upload-prefix-unconfirmed');
    const r = await read(p, 'request.json', signal), i = await read(p, 'intent.json', signal), request = r.value, v = i.value;
    if (!isJobUploadRequest(request) || request.requestId !== path.basename(p.journal) || !object(v) || !exact(v, ['schemaVersion', 'requestId', 'requestSha256', 'at', 'version', 'request', 'owner', 'actor', 'policy']) || v.schemaVersion !== 'sodpub-job-upload-intent-1' || v.requestId !== request.requestId
      || !preservationHash(v.requestSha256) || v.requestSha256 !== hash(jobUploadRequestContent(request)) || !same(v.request, proof(r)) || !date(v.at)
      || typeof v.version !== 'string' || !v.version || !isJobUploadOwner(v.owner) || !(v.actor === null || isVerifiedActor(v.actor)) || !same(v.owner, owner(v.actor as VerifiedActor | null))
      || !object(v.policy) || Object.keys(v.policy).length !== 3 || !preservationHash(v.policy.implementation) || typeof v.policy.engine !== 'string' || !['local', 'zeebe'].includes(v.policy.engine) || typeof v.policy.autoApprove !== 'boolean') throw new JobUploadError('job-upload-prefix-unconfirmed');
    if (v.requestSha256 !== sha) throw new JobUploadError('job-upload-request-conflict');
    return { request, intent: v as Intent, requestProof: proof(r), intentProof: proof(i) };
  };
  type Header = Awaited<ReturnType<typeof header>>;
  const initialManifest = (p: Locations, h: Header): SodpubJobManifest => ({ jobId: h.request.requestId, status: 'preparing', createdAt: h.intent.at, updatedAt: h.intent.at,
    ...(h.request.evidenceProfile===undefined?{}:{evidenceProfile:h.request.evidenceProfile}), originalFileName: h.request.originalFileName, title: h.request.title, description: h.request.description, outputDir: p.paths.jobDir });
  const sourceRecord = async (p: Locations, h: Header, signal: AbortSignal) => {
    const s = await optional(p, 'source.json', signal); if (!s) return null; const v = s.value;
    const m = await read(p, 'manifest-initial.json', signal), manifest = m.value;
    if (!object(v) || Object.keys(v).length !== 7 || v.schemaVersion !== 'sodpub-job-upload-source-1' || v.requestId !== h.request.requestId || v.requestSha256 !== h.intent.requestSha256
      || !date(v.at) || !same(v.intent, h.intentProof) || !same(v.source, h.request.source) || !same(v.manifest, proof(m)) || !isJobManifest(manifest)
      || manifest.jobId !== h.request.requestId || manifest.status !== 'preparing' || manifest.createdAt !== h.intent.at || manifest.updatedAt !== h.intent.at
      || manifest.evidenceProfile !== h.request.evidenceProfile || manifest.originalFileName !== h.request.originalFileName || manifest.title !== h.request.title || manifest.description !== h.request.description) throw new JobUploadError('job-upload-source-unconfirmed');
    return { proof: proof(s), manifest };
  };
  const dispatchRecord = async (p: Locations, h: Header, source: NonNullable<Awaited<ReturnType<typeof sourceRecord>>>, signal: AbortSignal) => {
    const d = await optional(p, 'dispatch-start.json', signal); if (!d) return null; const v = d.value;
    if (!object(v) || Object.keys(v).length !== 7 || v.schemaVersion !== 'sodpub-job-upload-dispatch-1' || v.requestId !== h.request.requestId || !date(v.at)
      || !same(v.intent, h.intentProof) || !same(v.source, source.proof) || v.requestSha256 !== h.intent.requestSha256
      || !(v.actor === null || isVerifiedActor(v.actor)) || !same(owner(v.actor as VerifiedActor | null), h.intent.owner)) throw new JobUploadError('job-upload-dispatch-unconfirmed');
    return proof(d);
  };
  const execution = async (h: Header) => {
    const v: unknown = await deps.executor.inspect(h.request.requestId);
    if (!object(v) || v.managed !== true || v.schemaVersion !== 'sodpub-local-execution-1' || v.jobId !== h.request.requestId || v.sourceSha256 !== h.request.source.sha256
      || v.evidenceProfile !== h.request.evidenceProfile || v.title !== h.request.title || v.description !== h.request.description || v.autoApprove !== h.intent.policy.autoApprove
      || v.delimiter !== (h.request.delimiter === 'auto' ? undefined : h.request.delimiter) || v.implementation !== h.intent.policy.implementation || v.engine !== h.intent.policy.engine
      || typeof v.operation !== 'string' || !['prepare', 'complete'].includes(v.operation) || typeof v.phase !== 'string' || !['queued', 'executing', 'awaiting_review', 'completed', 'failed', 'paused', 'cancelled'].includes(v.phase) || !preservationHash(v.revision)) return null;
    return { phase: v.phase as string, operation: v.operation as 'prepare' | 'complete', revision: v.revision, implementation: h.intent.policy.implementation };
  };
  const observation = async (p: Locations, id: string, sha: string, actor: VerifiedActor | null, signal: AbortSignal): Promise<JobUploadObservation> => {
    const result: JobUploadObservation = { schemaVersion: 'sodpub-job-upload-observation-1', requestId: id, requestSha256: sha, observedAt: new Date().toISOString(), state: 'absent',
      binding: 'absent', ownerMatches: null, source: null, job: null, execution: null, admission: 'not-observed', continuation: 'resend-same-request', reason: null };
    if (!await exists(p.store)) return result; await runtimeDirectory(p.store); if (!await exists(p.journal)) return result;
    result.state = 'unconfirmed'; result.binding = 'unconfirmed'; result.continuation = 'inspect-only'; result.reason = 'prefix-incomplete';
    try {
      const h = await header(p, sha, signal); result.binding = 'matched'; result.ownerMatches = same(h.intent.owner, owner(actor)); result.state = 'reserved';
      const currentPolicy = same(h.intent.policy, policy()) && h.intent.version === SODPUB_VERSION;
      result.reason = result.ownerMatches ? currentPolicy ? null : 'policy-changed' : 'owner-mismatch';
      const source = await sourceRecord(p, h, signal);
      if (!source) { result.continuation = result.ownerMatches && currentPolicy ? 'resend-same-request' : 'inspect-only'; return result; }
      result.source = h.request.source; result.state = 'source-retained';
      try { const m = await loadManifest(p.base, id); if (isJobManifest(m) && m.jobId === id) result.job = m; } catch { /* current job is separate from historical intake */ }
      const dispatch = await dispatchRecord(p, h, source, signal);
      if (!dispatch) { result.continuation = result.ownerMatches && currentPolicy ? 'resend-same-request' : 'inspect-only'; return result; }
      const completed = await optional(p, 'dispatch-result.json', signal);
      if (completed) {
        const v = completed.value;
        if (!object(v) || Object.keys(v).length !== 6 || v.schemaVersion !== 'sodpub-job-upload-dispatched-1' || v.requestId !== id || !date(v.at)
          || v.requestSha256 !== sha || !same(v.dispatch, dispatch) || !object(v.execution) || !exact(v.execution, ['phase', 'operation', 'revision', 'implementation']) || v.execution.implementation !== h.intent.policy.implementation
          || !preservationHash(v.execution.revision) || typeof v.execution.operation !== 'string' || !['prepare', 'complete'].includes(v.execution.operation) || typeof v.execution.phase !== 'string' || !['queued', 'executing', 'awaiting_review', 'completed', 'failed', 'paused', 'cancelled'].includes(v.execution.phase)) throw new JobUploadError('job-upload-dispatch-unconfirmed');
        result.admission = 'controller-return-retained';
      }
      try { result.execution = await execution(h); } catch { /* no fresh durable-state claim */ }
      if (result.admission === 'not-observed' && result.execution) result.admission = 'durable-execution-observed';
      if (result.admission !== 'not-observed') { result.state = 'accepted'; result.continuation = 'none'; if (!result.job) result.reason = 'current-job-unavailable'; }
      else { result.state = 'unconfirmed'; result.reason = 'execution-unconfirmed'; result.continuation = 'inspect-only'; }
      return result;
    } catch (e) { signal.throwIfAborted(); if (e instanceof JobUploadError && e.code === 'job-upload-request-conflict') throw e; result.state = 'unconfirmed'; result.continuation = 'inspect-only'; result.reason = 'prefix-incomplete'; return result; }
  };
  /** Only empty preparation scaffolding, an exact initial manifest and a complete exact original file can be resumed. */
  const prepareSource = async (p: Locations, h: Header, temporaryFile: string, signal: AbortSignal) => {
    if (!await exists(p.root)) await mkdir(p.root, { mode: 0o700 }); await runtimeDirectory(p.root);
    const expectedDirs = ['original', 'improved', 'metadata', 'provenance', 'validation', 'report', 'graph'];
    for (const e of await runtimeTopEntries(p.root, 2)) if (e.isSymbolicLink() || !['manifest.json', 'sodpub-output'].includes(e.name) || (e.name === 'sodpub-output' ? !e.isDirectory() : !e.isFile())) throw new JobUploadError('job-upload-existing-job-unconfirmed');
    if (await exists(p.paths.jobDir)) {
      await runtimeDirectory(p.paths.jobDir);
      for (const e of await runtimeTopEntries(p.paths.jobDir, expectedDirs.length)) {
        if (!e.isDirectory() || e.isSymbolicLink() || !expectedDirs.includes(e.name)) throw new JobUploadError('job-upload-existing-job-unconfirmed');
        for (const f of await runtimeTopEntries(path.join(p.paths.jobDir, e.name), 1)) if (e.name !== 'original' || f.name !== 'dataset.csv' || !f.isFile() || f.isSymbolicLink()) throw new JobUploadError('job-upload-existing-job-unconfirmed');
      }
    }
    await prepareJobDirectories(p.paths);
    if (!await exists(p.paths.originalCsvPath)) await copyFile(temporaryFile, p.paths.originalCsvPath, constants.COPYFILE_EXCL);
    const held = await open(p.paths.originalCsvPath, 'r+'); try { const info = await held.stat(); if (!info.isFile() || info.nlink !== 1) throw new JobUploadError('job-upload-source-unconfirmed'); await held.sync(); } finally { await held.close(); }
    if (!same(await hashArchiveFile(p.paths.originalCsvPath, limits.sourceBytes), h.request.source)) throw new JobUploadError('job-upload-source-unconfirmed'); signal.throwIfAborted();
    const initial = initialManifest(p, h), rootManifest = path.join(p.root, 'manifest.json');
    if (await exists(rootManifest)) { const m = await runtimeJson(rootManifest, signal, 4 * 1024 * 1024); if (!same(m.value, initial)) throw new JobUploadError('job-upload-existing-job-unconfirmed'); }
    else await writePreservationFile(rootManifest, encode(initial), 4 * 1024 * 1024);
    if (!await exists(path.join(p.journal, 'manifest-initial.json'))) await write(p, 'manifest-initial.json', initial);
    const original = await read(p, 'manifest-initial.json', signal); if (!same(original.value, initial)) throw new JobUploadError('job-upload-source-unconfirmed');
    if (!await exists(path.join(p.journal, 'source.json'))) await write(p, 'source.json', { schemaVersion: 'sodpub-job-upload-source-1', requestId: h.request.requestId, at: new Date().toISOString(),
      requestSha256: h.intent.requestSha256, intent: h.intentProof, source: h.request.source, manifest: proof(original) });
    const source = await sourceRecord(p, h, signal); if (!source) throw new JobUploadError('job-upload-source-unconfirmed'); return { source, initial };
  };
  return {
    async inspect(id: string, sha: string, actor: VerifiedActor | null, input: AbortSignal) {
      if (!preservationHash(sha)) throw new JobUploadError('job-upload-pin-invalid', 400); const p = await locations(id), signal = AbortSignal.any([input, AbortSignal.timeout(limits.operationMs)]);
      const value = await withMetadataLock(p.journal, () => observation(p, id, sha, actor, signal)); if (!isJobUploadObservation(value)) throw new JobUploadError('job-upload-observation-unconfirmed', 503); return value;
    },
    async accept(id: string, text: string, sha: string, temporaryFile: string, actor: VerifiedActor | null) {
      if (active >= limits.active) throw new JobUploadError('job-upload-busy', 429); active++;
      try {
        const signal = AbortSignal.timeout(limits.operationMs), p = await locations(id);
        if (typeof text !== 'string' || Buffer.byteLength(text) > limits.requestBytes || !preservationHash(sha)) throw new JobUploadError('job-upload-request-invalid', 400);
        let request: unknown; try { request = JSON.parse(text); } catch { throw new JobUploadError('job-upload-request-invalid', 400); }
        if (!isJobUploadRequest(request) || request.requestId !== id || hash(jobUploadRequestContent(request)) !== sha) throw new JobUploadError('job-upload-request-invalid', 400);
        const selectedRequest = request;
        if (!same(await hashArchiveFile(temporaryFile, limits.sourceBytes), selectedRequest.source)) throw new JobUploadError('job-upload-source-mismatch', 422); signal.throwIfAborted();
        return await withMetadataLock(p.journal, async () => {
          // This small namespace reservation never acquires another request's lock.
          await withMetadataLock(p.store, async () => {
            if (!await exists(p.store)) await mkdir(p.store, { mode: 0o700 }); await runtimeDirectory(p.store);
            if (await exists(p.journal)) return;
            const entries = await runtimeTopEntries(p.store, limits.records);
            if (entries.length >= limits.records || entries.some(e => !validArchiveId(e.name) || !e.isDirectory() || e.isSymbolicLink())) throw new JobUploadError('job-upload-store-unavailable', 503);
            if (await exists(p.root)) throw new JobUploadError('job-upload-existing-job-conflict');
            const selectedPolicy = policy(); if (!preservationHash(selectedPolicy.implementation)) throw new JobUploadError('job-upload-executor-unavailable', 503);
            await mkdir(p.journal, { mode: 0o700 });
            const r = await writePreservationFile(path.join(p.journal, 'request.json'), Buffer.from(text), limits.requestBytes);
            const intent: Intent = { schemaVersion: 'sodpub-job-upload-intent-1', requestId: id, requestSha256: sha, at: new Date().toISOString(), version: SODPUB_VERSION,
              request: r, owner: owner(actor), actor, policy: selectedPolicy };
            await write(p, 'intent.json', intent);
          });
          const h = await header(p, sha, signal);
          if (!same(h.intent.owner, owner(actor))) throw new JobUploadError('job-upload-owner-conflict', 403);
          const previous = await observation(p, id, sha, actor, signal); if (previous.state === 'accepted') return previous;
          if (await exists(path.join(p.journal, 'dispatch-start.json'))) throw new JobUploadError('job-upload-dispatch-unconfirmed');
          if (h.intent.version !== SODPUB_VERSION || !same(h.intent.policy, policy())) throw new JobUploadError('job-upload-policy-changed');
          const { source, initial } = await prepareSource(p, h, temporaryFile, signal);
          const observed = await deps.executor.inspect(id); if (observed.managed !== false) throw new JobUploadError('job-upload-existing-execution-unconfirmed');
          signal.throwIfAborted();
          const dispatch = await write(p, 'dispatch-start.json', { schemaVersion: 'sodpub-job-upload-dispatch-1', requestId: id, at: new Date().toISOString(), requestSha256: sha,
            intent: h.intentProof, source: source.proof, actor });
          await deps.executor.enqueueInitial(initial, selectedRequest.delimiter === 'auto' ? undefined : selectedRequest.delimiter, h.intent.policy.autoApprove);
          const current = await execution(h); if (!current) throw new JobUploadError('job-upload-dispatch-unconfirmed');
          await write(p, 'dispatch-result.json', { schemaVersion: 'sodpub-job-upload-dispatched-1', requestId: id, at: new Date().toISOString(), requestSha256: sha, dispatch, execution: current });
          if (actor) await deps.audit.recordEvent({ jobId: id, eventType: 'upload.authenticated_submission', payload: { verifiedActor: h.intent.actor, dispatchActor: actor, uploadRequestId: id, requestSha256: sha } }).catch(() => undefined);
          const value = await observation(p, id, sha, actor, signal); if (!isJobUploadObservation(value)) throw new JobUploadError('job-upload-observation-unconfirmed', 503); return value;
        });
      } finally { active--; }
    }
  };
}
