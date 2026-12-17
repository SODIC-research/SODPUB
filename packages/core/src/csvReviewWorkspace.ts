import type { ChangeSuggestion, ReviewDecision, SodpubJobManifest } from './types.js';
import { isJobManifest } from './jobManifest.js';
import { nativeStartUuid } from './nativeStartProtocol.js';
import { preservationHash } from './installationPreservationProtocol.js';

export const CSV_REVIEW_LIMITS = { sourceBytes: 128 * 1024 * 1024, submissionBytes: 128 * 1024 * 1024, csvBytes: 64 * 1024 * 1024,
  suggestions: 250000, pageSize: 25, maximumPage: 50, responseBytes: 8 * 1024 * 1024, requestBytes: 2 * 1024 * 1024,
  journalBytes: 128 * 1024 * 1024, records: 20000, workspaces: 1000, active: 2, readMs: 120000 } as const;
export type CsvReviewSuggestion = Omit<ChangeSuggestion, 'accepted'>;
export type CsvReviewDraft = { suggestionId: string; accepted: boolean | null; rationale: string; newValue?: string };
export type CsvReviewContext = { jobId: string; revision: string; suggestions: { bytes: number; sha256: string }; original: { bytes: number; sha256: string };
  total: number; phase: 'awaiting_review' | 'completed' | 'processing'; policyCurrent: boolean; implementation: string };
export type CsvReviewSubmission = { state: 'none' | 'unconfirmed' | 'accepted'; requestId: string | null;
  admission: 'not-observed' | 'controller-return-retained' | 'durable-submission-observed'; submissionSha256: string | null };
export type CsvReviewWorkspaceObservation = { schemaVersion: 'sodpub-csv-review-workspace-1'; workspaceId: string; jobId: string; sourceRevision: string;
  revision: string; observedAt: string; records: number; decided: number; remaining: number; editable: boolean; submission: CsvReviewSubmission; job: SodpubJobManifest | null;
  acknowledgement: { requestId: string; requestSha256: string } | null };
export type CsvReviewPage = { schemaVersion: 'sodpub-csv-review-page-1'; context: CsvReviewContext; observedAt: string; offset: number; limit: number;
  rows: { suggestion: CsvReviewSuggestion; draft: CsvReviewDraft | null; savedDecision: (ReviewDecision & { applied?: boolean }) | null }[];
  workspace: CsvReviewWorkspaceObservation | null };
export type CsvReviewChangeRequest = { sourceRevision: string; revision: string; offset: number; limit: number; drafts: CsvReviewDraft[] };
export type CsvReviewSubmitRequest = { sourceRevision: string; revision: string; confirmed: true };
export type CsvReviewCreateRequest = { sourceRevision: string };
export function csvReviewRequestContent(id: string, body: CsvReviewCreateRequest | CsvReviewChangeRequest | CsvReviewSubmitRequest) {
  return JSON.stringify([id, 'drafts' in body ? ['changes', body.sourceRevision, body.revision, body.offset, body.limit,
    body.drafts.map(d => [d.suggestionId, d.accepted, d.rationale, d.newValue === undefined ? ['proposal'] : ['value', d.newValue]])]
    : 'confirmed' in body ? ['submit', body.sourceRevision, body.revision, body.confirmed] : ['create', body.sourceRevision]]);
}
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
const count = (v: unknown, max: number = CSV_REVIEW_LIMITS.suggestions) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= max;
const date = (v: unknown) => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));
const proof = (v: unknown, max: number) => object(v) && keys(v, ['bytes', 'sha256']) && count(v.bytes, max) && preservationHash(v.sha256);
export const csvReviewJobId = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(v);
export function isCsvReviewSuggestion(v: unknown): v is CsvReviewSuggestion {
  return object(v) && typeof v.id === 'string' && v.id.length > 0 && typeof v.column === 'string' && (v.rowIndex === null || count(v.rowIndex, Number.MAX_SAFE_INTEGER))
    && typeof v.oldValue === 'string' && typeof v.newValue === 'string' && typeof v.rule === 'string' && typeof v.confidence === 'number' && Number.isFinite(v.confidence)
    && (v.columnIndex === undefined || count(v.columnIndex, Number.MAX_SAFE_INTEGER)) && (v.columnTitle === undefined || typeof v.columnTitle === 'string')
    && (v.rules === undefined || Array.isArray(v.rules) && v.rules.every(r => typeof r === 'string')) && (v.rationale === undefined || typeof v.rationale === 'string');
}
/** Explicit projection discards embedded decisions/accepted flags from the original proposal file. */
export function csvReviewSuggestion(v: CsvReviewSuggestion): CsvReviewSuggestion {
  return { id: v.id, rowIndex: v.rowIndex, column: v.column, oldValue: v.oldValue, newValue: v.newValue, rule: v.rule, confidence: v.confidence,
    ...(v.columnIndex === undefined ? {} : { columnIndex: v.columnIndex }), ...(v.columnTitle === undefined ? {} : { columnTitle: v.columnTitle }),
    ...(v.rules === undefined ? {} : { rules: v.rules }), ...(v.rationale === undefined ? {} : { rationale: v.rationale }) };
}
export function isCsvReviewDraft(v: unknown): v is CsvReviewDraft {
  return object(v) && keys(v, ['suggestionId', 'accepted', 'rationale', ...(v.newValue === undefined ? [] : ['newValue'])])
    && typeof v.suggestionId === 'string' && !!v.suggestionId && (v.accepted === null || typeof v.accepted === 'boolean')
    && typeof v.rationale === 'string' && (v.newValue === undefined || typeof v.newValue === 'string');
}
export function isCsvReviewChangeRequest(v: unknown): v is CsvReviewChangeRequest {
  return object(v) && keys(v, ['sourceRevision', 'revision', 'offset', 'limit', 'drafts']) && preservationHash(v.sourceRevision) && preservationHash(v.revision)
    && count(v.offset) && Number.isSafeInteger(v.limit) && Number(v.limit) >= 1 && Number(v.limit) <= CSV_REVIEW_LIMITS.maximumPage
    && Array.isArray(v.drafts) && v.drafts.length <= Number(v.limit) && v.drafts.every(isCsvReviewDraft) && new Set(v.drafts.map(d => d.suggestionId)).size === v.drafts.length;
}
export function isCsvReviewSubmitRequest(v: unknown): v is CsvReviewSubmitRequest {
  return object(v) && keys(v, ['sourceRevision', 'revision', 'confirmed']) && preservationHash(v.sourceRevision) && preservationHash(v.revision) && v.confirmed === true;
}
export function isCsvReviewWorkspaceObservation(v: unknown): v is CsvReviewWorkspaceObservation {
  if (!object(v) || !keys(v, ['schemaVersion', 'workspaceId', 'jobId', 'sourceRevision', 'revision', 'observedAt', 'records', 'decided', 'remaining', 'editable', 'submission', 'job', 'acknowledgement'])
    || v.schemaVersion !== 'sodpub-csv-review-workspace-1' || !nativeStartUuid(v.workspaceId) || !csvReviewJobId(v.jobId) || !preservationHash(v.sourceRevision) || !preservationHash(v.revision)
    || !date(v.observedAt) || !count(v.records, CSV_REVIEW_LIMITS.records) || !count(v.decided) || !count(v.remaining) || Number(v.decided) + Number(v.remaining) > CSV_REVIEW_LIMITS.suggestions
    || typeof v.editable !== 'boolean' || !(v.job === null || isJobManifest(v.job) && v.job.jobId === v.jobId) || !object(v.submission)
    || !(v.acknowledgement === null || object(v.acknowledgement) && keys(v.acknowledgement, ['requestId', 'requestSha256']) && nativeStartUuid(v.acknowledgement.requestId) && preservationHash(v.acknowledgement.requestSha256))) return false;
  const s = v.submission;
  if (!keys(s, ['state', 'requestId', 'admission', 'submissionSha256']) || typeof s.state !== 'string' || !['none', 'unconfirmed', 'accepted'].includes(s.state)
    || !(s.requestId === null || nativeStartUuid(s.requestId)) || typeof s.admission !== 'string' || !['not-observed', 'controller-return-retained', 'durable-submission-observed'].includes(s.admission)
    || !(s.submissionSha256 === null || preservationHash(s.submissionSha256))) return false;
  if (s.state === 'none') return s.requestId === null && s.admission === 'not-observed' && s.submissionSha256 === null;
  if (v.editable || s.requestId === null) return false;
  return s.state === 'accepted' ? v.remaining === 0 && s.admission !== 'not-observed' && s.submissionSha256 !== null : s.admission === 'not-observed' && s.submissionSha256 === null;
}
export function isCsvReviewPage(v: unknown): v is CsvReviewPage {
  if (!object(v) || !keys(v, ['schemaVersion', 'context', 'observedAt', 'offset', 'limit', 'rows', 'workspace']) || v.schemaVersion !== 'sodpub-csv-review-page-1'
    || !object(v.context) || !date(v.observedAt) || !count(v.offset) || !Number.isSafeInteger(v.limit) || Number(v.limit) < 1 || Number(v.limit) > CSV_REVIEW_LIMITS.maximumPage) return false;
  const c = v.context;
  if (!keys(c, ['jobId', 'revision', 'suggestions', 'original', 'total', 'phase', 'policyCurrent', 'implementation']) || !csvReviewJobId(c.jobId) || !preservationHash(c.revision)
    || !proof(c.suggestions, CSV_REVIEW_LIMITS.sourceBytes) || !proof(c.original, CSV_REVIEW_LIMITS.csvBytes) || !count(c.total) || typeof c.phase !== 'string' || !['awaiting_review', 'completed', 'processing'].includes(c.phase)
    || typeof c.policyCurrent !== 'boolean' || !preservationHash(c.implementation) || Number(v.offset) > Number(c.total) || !Array.isArray(v.rows)
    || v.rows.length !== Math.min(Number(v.limit), Number(c.total) - Number(v.offset))) return false;
  const ids = new Set<string>();
  for (const r of v.rows) {
    if (!object(r) || !keys(r, ['suggestion', 'draft', 'savedDecision']) || !isCsvReviewSuggestion(r.suggestion) || ids.has(r.suggestion.id)
      || !(r.draft === null || isCsvReviewDraft(r.draft) && r.draft.suggestionId === r.suggestion.id)) return false;
    ids.add(r.suggestion.id);
    const d = r.savedDecision;
    if (c.phase !== 'completed' ? d !== null : !object(d) || d.suggestionId !== r.suggestion.id || typeof d.accepted !== 'boolean'
      || !(d.newValue === undefined || typeof d.newValue === 'string') || !(d.rationale === undefined || typeof d.rationale === 'string') || !(d.applied === undefined || typeof d.applied === 'boolean')) return false;
  }
  return v.workspace === null || isCsvReviewWorkspaceObservation(v.workspace) && v.workspace.jobId === c.jobId && v.workspace.sourceRevision === c.revision
    && v.workspace.decided + v.workspace.remaining === c.total;
}
