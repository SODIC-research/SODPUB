import path from 'node:path';
import { CSV_REVIEW_LIMITS as limits, CSV_REVIEW_RESUMPTION_LIMITS, nativeStartUuid, preservationHash, csvReviewRequestContent, isCsvReviewChangeRequest, isCsvReviewSubmitRequest,
  isCsvReviewWorkspaceObservation, isVerifiedActor, isJobManifest, validateReviewDecisions, type VerifiedActor, type CsvReviewWorkspaceObservation,
  type CsvReviewSubmitRequest, type CsvReviewWorkspaceSnapshot, type CsvReviewSnapshotFile, type ReviewDecision } from '@sodpub/core';
import { runtimeJson, runtimeFile, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { readCsvReviewWorkspaceCatalog, type CsvReviewCatalogQuery } from './csvReviewResumption.js';
import { writeCsvReviewFile } from './csvReviewFiles.js';
import { withMetadataLock } from './metadataMutation.js';
import { createCsvReviewSources, CsvReviewError, type CsvReviewSource } from './csvReviewSources.js';
import { createCsvReviewJournal, csvReviewOwner, sameCsvReviewValue as same, type CsvReviewJournalView } from './csvReviewJournal.js';
import type { JobExecutor, ExecutionAudit, JobReviewWorkspaceBinding } from './jobExecution.js';
import { JobExecutionError } from './jobExecution.js';
export { CsvReviewError } from './csvReviewSources.js';
export class CsvReviewSubmissionRefused extends CsvReviewError {
  constructor(public requestId: string, public requestSha256: string, public detail: string, status: number) { super('csv-review-submit-refused', status); }
}
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const encode = (v: unknown) => Buffer.from(JSON.stringify(v) + '\n');
const missing = (e: unknown) => (e as NodeJS.ErrnoException).code === 'ENOENT';
type Compiled = { schemaVersion: 'sodpub-csv-review-submission-1'; workspaceId: string; jobId: string; requestId: string; requestSha256: string;
  at: string; body: CsvReviewSubmitRequest; header: { bytes: number; sha256: string }; binding: JobReviewWorkspaceBinding; verifiedActor: VerifiedActor | null; decisions: ReviewDecision[] };
export function createCsvReviewWorkspaces(deps: { dataDir: string; executor: JobExecutor; audit: ExecutionAudit }) {
  const sources = createCsvReviewSources(deps.dataDir, deps.executor), journal = createCsvReviewJournal(deps.dataDir); let active = 0;
  const run = async <T>(client: AbortSignal | null, task: (signal: AbortSignal) => Promise<T>) => {
    if (active >= limits.active) throw new CsvReviewError('csv-review-busy', 429); active++;
    try { return await task(client ? AbortSignal.any([client, AbortSignal.timeout(limits.readMs)]) : AbortSignal.timeout(limits.readMs)); } finally { active--; }
  };
  const parsedCompiled = async (view: CsvReviewJournalView, source: CsvReviewSource, signal: AbortSignal) => {
    const stored = await journal.optional(view.root, 'submission.json', signal, limits.submissionBytes); if (!stored) return null; const v = stored.value;
    if (!object(v) || v.schemaVersion !== 'sodpub-csv-review-submission-1' || v.workspaceId !== view.header.workspaceId || v.jobId !== view.header.jobId
      || !nativeStartUuid(v.requestId) || !isCsvReviewSubmitRequest(v.body) || v.body.sourceRevision !== view.header.sourceRevision || v.body.revision !== view.revision
      || !same(v.header, view.headerProof) || v.requestSha256 !== hash(csvReviewRequestContent(v.requestId, v.body)) || typeof v.at !== 'string' || !Number.isFinite(Date.parse(v.at))
      || !object(v.binding) || Object.keys(v.binding).length !== 6 || v.binding.workspaceId !== v.workspaceId || v.binding.requestId !== v.requestId || v.binding.requestSha256 !== v.requestSha256
      || v.binding.sourceRevision !== v.body.sourceRevision || v.binding.journalRevision !== v.body.revision || !preservationHash(v.binding.decisionsSha256)
      || !(v.verifiedActor === null || isVerifiedActor(v.verifiedActor)) || !same(csvReviewOwner(v.verifiedActor as VerifiedActor | null), csvReviewOwner(view.header.actor))
      || !Array.isArray(v.decisions) || v.decisions.length !== source.context.total || hash(JSON.stringify(v.decisions)) !== v.binding.decisionsSha256) throw new CsvReviewError('csv-review-submission-unconfirmed');
    const checked = validateReviewDecisions(source.suggestions.map(s => ({ ...s, accepted: false })), v.decisions);
    if (hash(JSON.stringify(checked)) !== v.binding.decisionsSha256) throw new CsvReviewError('csv-review-submission-unconfirmed');
    return { value: v as Compiled, proof: { bytes: stored.bytes, sha256: stored.sha256 } };
  };
  const actualSubmission = async (source: CsvReviewSource, view: CsvReviewJournalView, compiled: Compiled, signal: AbortSignal) => {
    const execution: unknown = await deps.executor.inspect(source.context.jobId);
    if (!object(execution) || execution.managed !== true || execution.operation !== 'complete' || execution.sourceSha256 !== view.header.original.sha256
      || execution.implementation !== view.header.policy.implementation || execution.engine !== view.header.policy.engine || !preservationHash(execution.submissionSha256)) return null;
    const receipt = await runtimeJson(path.join(source.root, 'review-submission.json'), signal, limits.submissionBytes), v = receipt.value;
    if (receipt.sha256 !== execution.submissionSha256 || !object(v) || v.schemaVersion !== 'sodpub-review-submission-1' || v.jobId !== source.context.jobId
      || v.sourceSha256 !== view.header.original.sha256 || v.implementation !== view.header.policy.implementation || !same(v.reviewWorkspace, compiled.binding)
      || !Array.isArray(v.decisions) || v.decisions.length !== source.context.total || hash(JSON.stringify(v.decisions)) !== compiled.binding.decisionsSha256) return null;
    return receipt.sha256;
  };
  const observe = async (view: CsvReviewJournalView, source: CsvReviewSource, signal: AbortSignal, request?: { id: string; pin: string }): Promise<CsvReviewWorkspaceObservation> => {
    const compiled = await parsedCompiled(view, source, signal), dispatch = await journal.optional(view.root, 'dispatch-start.json', signal), result = await journal.optional(view.root, 'dispatch-result.json', signal);
    let job = null; try { const value = (await runtimeJson(path.join(source.root, 'manifest.json'), signal, 4 * 1024 * 1024)).value; if (isJobManifest(value) && value.jobId === source.context.jobId) job = value; } catch { signal.throwIfAborted(); }
    const observation: CsvReviewWorkspaceObservation = { schemaVersion: 'sodpub-csv-review-workspace-1', workspaceId: view.header.workspaceId, jobId: view.header.jobId,
      sourceRevision: view.header.sourceRevision, revision: view.revision, observedAt: new Date().toISOString(), records: view.records, decided: view.decided,
      remaining: source.context.total - view.decided, editable: source.context.phase === 'awaiting_review' && source.context.policyCurrent && same(source.policy, view.header.policy) && !compiled,
      submission: { state: 'none', requestId: null, admission: 'not-observed', submissionSha256: null }, job, acknowledgement: null };
    if (!compiled && (dispatch || result)) throw new CsvReviewError('csv-review-submission-unconfirmed');
    if (compiled) {
      observation.submission = { state: 'unconfirmed', requestId: compiled.value.requestId, admission: 'not-observed', submissionSha256: null };
      if (dispatch) {
        const d = dispatch.value;
        if (!object(d) || Object.keys(d).length !== 6 || d.schemaVersion !== 'sodpub-csv-review-dispatch-1' || d.requestId !== compiled.value.requestId || d.requestSha256 !== compiled.value.requestSha256
          || !same(d.submission, compiled.proof) || typeof d.at !== 'string' || !Number.isFinite(Date.parse(d.at)) || !(d.actor === null || isVerifiedActor(d.actor))
          || !same(csvReviewOwner(d.actor as VerifiedActor | null), csvReviewOwner(view.header.actor))) throw new CsvReviewError('csv-review-submission-unconfirmed');
        if (result) {
          const r = result.value;
          if (!object(r) || Object.keys(r).length !== 6 || r.schemaVersion !== 'sodpub-csv-review-dispatched-1' || r.workspaceId !== view.header.workspaceId || r.requestId !== compiled.value.requestId
            || !same(r.dispatch, { bytes: dispatch.bytes, sha256: dispatch.sha256 }) || !preservationHash(r.submissionSha256) || typeof r.at !== 'string' || !Number.isFinite(Date.parse(r.at))) throw new CsvReviewError('csv-review-submission-unconfirmed');
          observation.submission = { state: 'accepted', requestId: compiled.value.requestId, admission: 'controller-return-retained', submissionSha256: r.submissionSha256 };
        } else {
          let actual: string | null = null; try { actual = await actualSubmission(source, view, compiled.value, signal); } catch { signal.throwIfAborted(); }
          if (actual) observation.submission = { state: 'accepted', requestId: compiled.value.requestId, admission: 'durable-submission-observed', submissionSha256: actual };
        }
      } else if (result) throw new CsvReviewError('csv-review-submission-unconfirmed');
    }
    if (request) {
      if (!nativeStartUuid(request.id) || !preservationHash(request.pin)) throw new CsvReviewError('csv-review-request-invalid', 400);
      const known = view.requests.get(request.id) ?? (compiled?.value.requestId === request.id ? compiled.value.requestSha256 : undefined);
      if (known && known !== request.pin) throw new CsvReviewError('csv-review-request-conflict');
      if (known) observation.acknowledgement = { requestId: request.id, requestSha256: request.pin };
    }
    if (!isCsvReviewWorkspaceObservation(observation)) throw new CsvReviewError('csv-review-observation-unconfirmed', 503); return observation;
  };
  const withWorkspace = async <T>(jobId: string, id: string, actor: VerifiedActor | null, client: AbortSignal | null,
    task: (source: CsvReviewSource, view: CsvReviewJournalView, signal: AbortSignal) => Promise<T>, fresh = false) => run(client, async signal => {
    const p = await journal.locations(id);
    return withMetadataLock(p.root, async () => { const source = await sources.load(jobId, signal, fresh), view = await journal.read(id, source, actor, signal, fresh); return task(source, view, signal); });
  });
  return {
    catalog: (actor: VerifiedActor | null, query: CsvReviewCatalogQuery, client: AbortSignal) =>
      run(client, signal => readCsvReviewWorkspaceCatalog(deps.dataDir, journal, actor, query, signal)),
    observation: (jobId: string, id: string, actor: VerifiedActor | null, client: AbortSignal) =>
      withWorkspace(jobId, id, actor, client, (source, view, signal) => observe(view, source, signal)),
    snapshot: (jobId: string, id: string, actor: VerifiedActor | null, sourceRevision: string, revision: string, client: AbortSignal) =>
      withWorkspace(jobId, id, actor, client, async (source, view, signal) => {
        if (!preservationHash(sourceRevision) || !preservationHash(revision) || sourceRevision !== source.context.revision || revision !== view.revision)
          throw new CsvReviewError('csv-review-revision-conflict');
        const workspace = await observe(view, source, signal), files: CsvReviewSnapshotFile[] = [];
        const exportedAt = new Date().toISOString();
        let encodedBytes = encode({ schemaVersion: 'sodpub-csv-review-snapshot-1', exportedAt, context: source.context, workspace, files: [] }).length;
        const names = ['intent.json', ...view.proofs.map((_, i) => `changes/${String(i + 1).padStart(8, '0')}.json`)];
        for (const name of ['submission.json', 'dispatch-start.json', 'dispatch-result.json']) if (await journal.exists(path.join(view.root, name))) names.push(name);
        let rawBytes = 0;
        for (const name of names) {
          signal.throwIfAborted();
          const expected = name === 'intent.json' ? view.headerProof : name.startsWith('changes/') ? view.proofs[Number(name.slice(8, 16)) - 1] : null;
          const result = await runtimeFile(path.join(view.root, name), signal, { maximum: name === 'submission.json' ? limits.submissionBytes
            : name.startsWith('changes/') ? limits.requestBytes + 65536 : 65536, retain: true });
          if (expected && (expected.bytes !== result.bytes || expected.sha256 !== result.sha256)) throw new CsvReviewError('csv-review-journal-unconfirmed');
          rawBytes += result.bytes;
          if (rawBytes > CSV_REVIEW_RESUMPTION_LIMITS.snapshotBytes) throw new CsvReviewError('csv-review-snapshot-capacity', 413);
          const file = { name, bytes: result.bytes, sha256: result.sha256, content: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(result.data) };
          if (Buffer.byteLength(file.content, 'utf8') !== result.bytes || hash(Buffer.from(file.content, 'utf8')) !== result.sha256) throw new CsvReviewError('csv-review-journal-unconfirmed');
          // Count UTF-8 JSON escaping before serializing a potentially very large raw record.
          let escaping = 0; const raw = result.data!;
          for (let i = 0; i < raw.length; i++) {
            if (i % 65536 === 0) signal.throwIfAborted();
            const c = raw[i]; if (c === 34 || c === 92) escaping++;
            else if (c < 32) escaping += c === 8 || c === 9 || c === 10 || c === 12 || c === 13 ? 1 : 5;
          }
          encodedBytes += Buffer.byteLength(JSON.stringify({ ...file, content: '' })) + result.bytes + escaping + (files.length ? 1 : 0);
          if (encodedBytes > CSV_REVIEW_RESUMPTION_LIMITS.snapshotBytes) throw new CsvReviewError('csv-review-snapshot-capacity', 413);
          files.push(file);
        }
        // Preserve exact originals. Re-observe their bytes after collection; never export a silently mixed journal prefix.
        for (const file of files) {
          const result = await runtimeFile(path.join(view.root, file.name), signal, { maximum: file.bytes });
          if (result.bytes !== file.bytes || result.sha256 !== file.sha256) throw new CsvReviewError('csv-review-journal-unconfirmed');
        }
        const checked = await journal.read(id, source, actor, signal, true);
        if (checked.revision !== view.revision || !same(checked.headerProof, view.headerProof) || !same(checked.proofs, view.proofs)
          || !same((await observe(checked, source, signal)).submission, workspace.submission)) throw new CsvReviewError('csv-review-journal-unconfirmed');
        const value: CsvReviewWorkspaceSnapshot = { schemaVersion: 'sodpub-csv-review-snapshot-1', exportedAt, context: source.context, workspace, files };
        const bytes = encode(value);
        if (bytes.length !== encodedBytes || bytes.length > CSV_REVIEW_RESUMPTION_LIMITS.snapshotBytes) throw new CsvReviewError('csv-review-snapshot-capacity', 413);
        signal.throwIfAborted(); return { bytes, sha256: hash(bytes), sourceRevision, revision };
      }, true),
    sourcePage: (jobId: string, offset: number, limit: number, revision: string | undefined, signal: AbortSignal) => run(signal, async bounded => {
      const source = await sources.load(jobId, bounded); if (revision !== undefined && revision !== source.context.revision) throw new CsvReviewError('csv-review-source-changed');
      return sources.page(source, offset, limit);
    }),
    create: (jobId: string, id: string, body: unknown, actor: VerifiedActor | null) => run(null, async signal => {
      if (!object(body) || Object.keys(body).length !== 1 || !preservationHash(body.sourceRevision)) throw new CsvReviewError('csv-review-request-invalid', 400);
      const p = await journal.locations(id);
      return withMetadataLock(p.root, async () => {
        const source = await sources.load(jobId, signal, true); if (body.sourceRevision !== source.context.revision) throw new CsvReviewError('csv-review-source-changed');
        const view = await journal.create(id, source, actor, signal);
        return observe(view, source, signal, { id, pin: hash(csvReviewRequestContent(id, { sourceRevision: source.context.revision })) });
      });
    }),
    page: (jobId: string, id: string, actor: VerifiedActor | null, offset: number, limit: number, client: AbortSignal, request?: { id: string; pin: string }) =>
      withWorkspace(jobId, id, actor, client, async (source, view, signal) => sources.page(source, offset, limit, await observe(view, source, signal, request), view.drafts)),
    change: (jobId: string, id: string, requestId: string, body: unknown, actor: VerifiedActor | null) => {
      if (!isCsvReviewChangeRequest(body) || Buffer.byteLength(JSON.stringify(body)) > limits.requestBytes || !nativeStartUuid(requestId)) throw new CsvReviewError('csv-review-request-invalid', 400);
      return withWorkspace(jobId, id, actor, null, async (source, view, signal) => {
        const next = await journal.append(view, source, requestId, body, actor, signal);
        return observe(next, source, signal, { id: requestId, pin: hash(csvReviewRequestContent(requestId, body)) });
      });
    },
    submit: (jobId: string, id: string, requestId: string, body: unknown, actor: VerifiedActor | null) => {
      if (!isCsvReviewSubmitRequest(body) || !nativeStartUuid(requestId)) throw new CsvReviewError('csv-review-request-invalid', 400);
      return withWorkspace(jobId, id, actor, null, async (source, view, signal) => {
        const pin = hash(csvReviewRequestContent(requestId, body));
        if (view.requests.has(requestId)) throw new CsvReviewError('csv-review-request-conflict');
        const existing = await parsedCompiled(view, source, signal);
        if (existing && (existing.value.requestId !== requestId || existing.value.requestSha256 !== pin)) throw new CsvReviewError('csv-review-request-conflict');
        if (await journal.exists(path.join(view.root, 'dispatch-start.json'))) return observe(view, source, signal, { id: requestId, pin });
        if (body.revision !== view.revision || body.sourceRevision !== view.header.sourceRevision || view.decided !== source.context.total) throw new CsvReviewError('csv-review-incomplete');
        if (source.context.phase !== 'awaiting_review' || !source.context.policyCurrent || !same(source.policy, view.header.policy)) throw new CsvReviewError('csv-review-policy-changed');
        const decisions = validateReviewDecisions(source.suggestions.map(s => ({ ...s, accepted: false })), source.suggestions.map(s => {
          const d = view.drafts.get(s.id); if (!d || d.accepted === null) throw new CsvReviewError('csv-review-incomplete');
          return { suggestionId: s.id, accepted: d.accepted, rationale: d.rationale, ...(d.accepted && d.newValue !== undefined && d.newValue !== s.newValue ? { newValue: d.newValue } : {}) };
        }));
        const binding: JobReviewWorkspaceBinding = existing?.value.binding ?? { workspaceId: id, requestId, requestSha256: pin, sourceRevision: body.sourceRevision,
          journalRevision: view.revision, decisionsSha256: hash(JSON.stringify(decisions)) };
        if (binding.decisionsSha256 !== hash(JSON.stringify(decisions))) throw new CsvReviewError('csv-review-request-conflict');
        try {
          await deps.executor.submitReview(jobId, { decisions }, { suggestions: source.context.suggestions, workspace: binding, beforeSeal: async () => {
            signal.throwIfAborted();
            const value: Compiled = existing?.value ?? { schemaVersion: 'sodpub-csv-review-submission-1', workspaceId: id, jobId, requestId, requestSha256: pin,
              at: new Date().toISOString(), body, header: view.headerProof, binding, verifiedActor: actor, decisions };
            const retained = existing?.proof ?? await writeCsvReviewFile(path.join(view.root, 'submission.json'), encode(value), limits.submissionBytes);
            await writeCsvReviewFile(path.join(view.root, 'dispatch-start.json'), encode({ schemaVersion: 'sodpub-csv-review-dispatch-1', requestId, requestSha256: pin,
              at: new Date().toISOString(), submission: retained, actor }), 65536);
          } });
        } catch (error) {
          if (!await journal.exists(path.join(view.root, 'submission.json')) && !await journal.exists(path.join(view.root, 'dispatch-start.json')))
            throw new CsvReviewSubmissionRefused(requestId, pin, error instanceof Error ? error.message : 'Review was refused before submission.', error instanceof JobExecutionError ? error.status : 422);
          throw error;
        }
        const compiled = await parsedCompiled(view, source, signal); if (!compiled) throw new CsvReviewError('csv-review-submission-unconfirmed');
        const actual = await actualSubmission(source, view, compiled.value, signal); if (!actual) throw new CsvReviewError('csv-review-submission-unconfirmed');
        const dispatch = await journal.optional(view.root, 'dispatch-start.json', signal); if (!dispatch) throw new CsvReviewError('csv-review-submission-unconfirmed');
        await writeCsvReviewFile(path.join(view.root, 'dispatch-result.json'), encode({ schemaVersion: 'sodpub-csv-review-dispatched-1', workspaceId: id, requestId,
          at: new Date().toISOString(), dispatch: { bytes: dispatch.bytes, sha256: dispatch.sha256 }, submissionSha256: actual }), 65536);
        if (actor) await deps.audit.recordEvent({ jobId, eventType: 'review.authenticated_submission', payload: { verifiedActor: compiled.value.verifiedActor, dispatchActor: actor, workspaceId: id, requestId, requestSha256: pin, submissionSha256: actual } }).catch(() => undefined);
        return observe(view, source, signal, { id: requestId, pin });
      }, true);
    }
  };
}
