import path from 'node:path';
import { lstat, mkdir, realpath } from 'node:fs/promises';
import { CSV_REVIEW_LIMITS as limits, isVerifiedActor, nativeStartUuid, preservationHash, csvReviewJobId, csvReviewRequestContent, isCsvReviewChangeRequest,
  validateReviewDecisions, type CsvReviewChangeRequest, type CsvReviewDraft, type VerifiedActor, type PreservationProof } from '@sodpub/core';
import { runtimeDirectory, runtimeJson, runtimeTopEntries, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { writeCsvReviewFile } from './csvReviewFiles.js';
import { withMetadataLock } from './metadataMutation.js';
import { CsvReviewError, type CsvReviewSource } from './csvReviewSources.js';
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
const missing = (e: unknown) => (e as NodeJS.ErrnoException).code === 'ENOENT';
const date = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v));
const encode = (v: unknown) => Buffer.from(JSON.stringify(v) + '\n');
export const csvReviewOwner = (actor: VerifiedActor | null) => actor ? ['personal-account', actor.principalId] : ['installation-shared', null];
export const sameCsvReviewValue = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export type CsvReviewIntentHeader = { schemaVersion: 'sodpub-csv-review-intent-1'; workspaceId: string; jobId: string; sourceRevision: string; suggestions: PreservationProof; original: PreservationProof;
  total: number; at: string; actor: VerifiedActor | null; policy: CsvReviewSource['policy']; requestSha256: string };
export type CsvReviewJournalView = { root: string; changes: string; header: CsvReviewIntentHeader; headerProof: PreservationProof; revision: string;
  records: number; bytes: number; proofs: PreservationProof[]; drafts: Map<string, CsvReviewDraft>; requests: Map<string, string>; decided: number };
export function createCsvReviewJournal(dataDir: string) {
  const cache = new Map<string, CsvReviewJournalView>();
  const locations = async (id: string) => {
    if (!nativeStartUuid(id)) throw new CsvReviewError('csv-review-workspace-id-invalid', 400);
    const base = await realpath(dataDir); await runtimeDirectory(base);
    return { base, store: path.join(base, '.csv-review-workspaces'), root: path.join(base, '.csv-review-workspaces', id) };
  };
  const exists = async (file: string) => { try { await lstat(file); return true; } catch (e) { if (missing(e)) return false; throw e; } };
  const optional = async (root: string, file: string, signal: AbortSignal, max = 65536) => await exists(path.join(root, file)) ? runtimeJson(path.join(root, file), signal, max) : null;
  const readHeader = async (id: string, actor: VerifiedActor | null, signal: AbortSignal) => {
    const p = await locations(id); await runtimeDirectory(p.root);
    const h = await runtimeJson(path.join(p.root, 'intent.json'), signal, 65536), v = h.value;
    const proof = (value: unknown, max: number): value is PreservationProof => object(value) && keys(value, ['bytes', 'sha256'])
      && Number.isSafeInteger(value.bytes) && Number(value.bytes) >= 0 && Number(value.bytes) <= max && preservationHash(value.sha256);
    if (!object(v) || !keys(v, ['schemaVersion', 'workspaceId', 'jobId', 'sourceRevision', 'suggestions', 'original', 'total', 'at', 'actor', 'policy', 'requestSha256'])
      || v.schemaVersion !== 'sodpub-csv-review-intent-1' || v.workspaceId !== id || !csvReviewJobId(v.jobId) || !date(v.at)
      || !proof(v.suggestions, limits.sourceBytes) || !proof(v.original, limits.csvBytes) || !Number.isSafeInteger(v.total) || Number(v.total) < 0 || Number(v.total) > limits.suggestions
      || !preservationHash(v.sourceRevision) || !(v.actor === null || isVerifiedActor(v.actor)) || !object(v.policy) || !keys(v.policy, ['implementation', 'engine'])
      || !preservationHash(v.policy.implementation) || typeof v.policy.engine !== 'string' || !['local', 'zeebe'].includes(v.policy.engine)
      || v.sourceRevision !== hash(JSON.stringify([v.jobId, { bytes: v.suggestions.bytes, sha256: v.suggestions.sha256 }, { bytes: v.original.bytes, sha256: v.original.sha256 }]))
      || v.requestSha256 !== hash(csvReviewRequestContent(id, { sourceRevision: v.sourceRevision }))) throw new CsvReviewError('csv-review-workspace-unconfirmed');
    if (!sameCsvReviewValue(csvReviewOwner(v.actor as VerifiedActor | null), csvReviewOwner(actor))) throw new CsvReviewError('csv-review-owner-mismatch', 403);
    return { header: v as CsvReviewIntentHeader, proof: { bytes: h.bytes, sha256: h.sha256 }, root: p.root };
  };
  const validatePage = (source: CsvReviewSource, body: CsvReviewChangeRequest) => {
    const originals = source.suggestions.slice(body.offset, body.offset + body.limit);
    if (body.offset > source.context.total || body.drafts.length !== originals.length || body.drafts.some((d, i) => d.suggestionId !== originals[i].id)) throw new CsvReviewError('csv-review-page-conflict');
    validateReviewDecisions(originals.map(s => ({ ...s, accepted: false })), body.drafts.filter(d => d.accepted !== null).map(d => ({ ...d, accepted: d.accepted === true })));
  };
  const read = async (id: string, source: CsvReviewSource, actor: VerifiedActor | null, signal: AbortSignal, fresh = false): Promise<CsvReviewJournalView> => {
    const p = await locations(id); await runtimeDirectory(p.root);
    const entries = await runtimeTopEntries(p.root, 5), allowed = ['intent.json', 'changes', 'submission.json', 'dispatch-start.json', 'dispatch-result.json'];
    if (entries.some(e => !allowed.includes(e.name) || e.isSymbolicLink() || (e.name === 'changes' ? !e.isDirectory() : !e.isFile()))) throw new CsvReviewError('csv-review-workspace-unconfirmed');
    const h = await readHeader(id, actor, signal), header = h.header;
    if (header.jobId !== source.context.jobId || header.sourceRevision !== source.context.revision || !sameCsvReviewValue(header.suggestions, source.context.suggestions)
      || !sameCsvReviewValue(header.original, source.context.original) || header.total !== source.context.total) throw new CsvReviewError('csv-review-source-changed');
    const changes = path.join(p.root, 'changes'); await runtimeDirectory(changes);
    const files = (await runtimeTopEntries(changes, limits.records)).sort((a, b) => a.name.localeCompare(b.name));
    if (files.some((f, i) => f.name !== `${String(i + 1).padStart(8, '0')}.json` || !f.isFile() || f.isSymbolicLink())) throw new CsvReviewError('csv-review-journal-unconfirmed');
    const prior = !fresh ? cache.get(id) : undefined;
    if (prior && (prior.headerProof.sha256 !== h.proof.sha256 || prior.records > files.length)) throw new CsvReviewError('csv-review-journal-unconfirmed');
    if (prior?.records) {
      const last = await runtimeJson(path.join(changes, files[prior.records - 1].name), signal, limits.requestBytes + 65536);
      if (last.sha256 !== prior.revision) throw new CsvReviewError('csv-review-journal-unconfirmed');
    }
    if (prior && prior.records === files.length) return prior;
    const view: CsvReviewJournalView = { root: p.root, changes, header, headerProof: h.proof, revision: prior?.revision ?? h.proof.sha256,
      records: prior?.records ?? 0, bytes: prior?.bytes ?? h.proof.bytes, proofs: [...(prior?.proofs ?? [])], drafts: new Map(prior?.drafts), requests: new Map(prior?.requests ?? [[id, header.requestSha256]]), decided: prior?.decided ?? 0 };
    for (let i = view.records; i < files.length; i++) {
      signal.throwIfAborted(); const record = await runtimeJson(path.join(changes, files[i].name), signal, limits.requestBytes + 65536), r = record.value;
      view.bytes += record.bytes; if (view.bytes > limits.journalBytes) throw new CsvReviewError('csv-review-journal-capacity', 503);
      if (!object(r) || !keys(r, ['schemaVersion', 'sequence', 'requestId', 'requestSha256', 'at', 'previous', 'actor', 'body']) || r.schemaVersion !== 'sodpub-csv-review-change-1'
        || r.sequence !== i + 1 || !nativeStartUuid(r.requestId) || view.requests.has(r.requestId) || !date(r.at) || r.previous !== view.revision
        || !(r.actor === null || isVerifiedActor(r.actor)) || !sameCsvReviewValue(csvReviewOwner(r.actor as VerifiedActor | null), csvReviewOwner(header.actor))
        || !isCsvReviewChangeRequest(r.body) || r.body.revision !== view.revision || r.body.sourceRevision !== header.sourceRevision || r.requestSha256 !== hash(csvReviewRequestContent(r.requestId, r.body))) throw new CsvReviewError('csv-review-journal-unconfirmed');
      validatePage(source, r.body);
      for (const draft of r.body.drafts) { const previous = view.drafts.get(draft.suggestionId); if (previous?.accepted != null) view.decided--; if (draft.accepted !== null) view.decided++; view.drafts.set(draft.suggestionId, draft); }
      view.requests.set(r.requestId, r.requestSha256 as string); view.revision = record.sha256; view.records++; view.proofs.push({ bytes: record.bytes, sha256: record.sha256 });
    }
    cache.delete(id); cache.set(id, view); while (cache.size > 2) cache.delete(cache.keys().next().value!); return view;
  };
  return { locations, exists, optional, read, readHeader,
    async create(id: string, source: CsvReviewSource, actor: VerifiedActor | null, signal: AbortSignal) {
      const p = await locations(id);
      await withMetadataLock(p.store, async () => {
        if (!await exists(p.store)) await mkdir(p.store, { mode: 0o700 }); await runtimeDirectory(p.store);
        if (await exists(p.root)) return;
        const entries = await runtimeTopEntries(p.store, limits.workspaces);
        if (entries.length >= limits.workspaces || entries.some(e => !nativeStartUuid(e.name) || !e.isDirectory() || e.isSymbolicLink())) throw new CsvReviewError('csv-review-store-capacity', 503);
        if (source.context.phase !== 'awaiting_review' || !source.context.policyCurrent) throw new CsvReviewError('csv-review-policy-changed');
        const header: CsvReviewIntentHeader = { schemaVersion: 'sodpub-csv-review-intent-1', workspaceId: id, jobId: source.context.jobId, sourceRevision: source.context.revision,
          suggestions: source.context.suggestions, original: source.context.original, total: source.context.total, at: new Date().toISOString(), actor, policy: source.policy,
          requestSha256: hash(csvReviewRequestContent(id, { sourceRevision: source.context.revision })) };
        await mkdir(p.root, { mode: 0o700 }); await mkdir(path.join(p.root, 'changes'), { mode: 0o700 });
        await writeCsvReviewFile(path.join(p.root, 'intent.json'), encode(header), 65536);
      });
      return read(id, source, actor, signal);
    },
    async append(view: CsvReviewJournalView, source: CsvReviewSource, requestId: string, body: CsvReviewChangeRequest, actor: VerifiedActor | null, signal: AbortSignal) {
      const pin = hash(csvReviewRequestContent(requestId, body)), known = view.requests.get(requestId);
      if (known) { if (known !== pin) throw new CsvReviewError('csv-review-request-conflict'); return view; }
      if (!nativeStartUuid(requestId) || body.revision !== view.revision || body.sourceRevision !== view.header.sourceRevision) throw new CsvReviewError('csv-review-revision-conflict');
      if (source.context.phase !== 'awaiting_review' || !source.context.policyCurrent || !sameCsvReviewValue(source.policy, view.header.policy)) throw new CsvReviewError('csv-review-policy-changed');
      if (await exists(path.join(view.root, 'submission.json')) || await exists(path.join(view.root, 'dispatch-start.json')) || await exists(path.join(view.root, 'dispatch-result.json'))) throw new CsvReviewError('csv-review-submission-closed');
      validatePage(source, body);
      const record = { schemaVersion: 'sodpub-csv-review-change-1', sequence: view.records + 1, requestId, requestSha256: pin, at: new Date().toISOString(), previous: view.revision, actor, body }, bytes = encode(record);
      if (view.records >= limits.records || bytes.length > limits.requestBytes + 65536 || view.bytes + bytes.length > limits.journalBytes) throw new CsvReviewError('csv-review-journal-capacity', 413);
      signal.throwIfAborted(); await writeCsvReviewFile(path.join(view.changes, `${String(view.records + 1).padStart(8, '0')}.json`), bytes, limits.requestBytes + 65536);
      return read(view.header.workspaceId, source, actor, signal);
    }
  };
}
