import { CSV_REVIEW_LIMITS as limits } from './csvReviewWorkspace.js';
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const sha = { type: 'string', pattern: '^[a-f0-9]{64}$' }, uuid = { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' };
const nullable = (name: string) => ({ anyOf: [ref(name), { type: 'null' }] });
const count = { type: 'integer', minimum: 0, maximum: limits.suggestions };
export const csvReviewWorkspaceSchemas = {
  CsvReviewSuggestion: { type: 'object', required: ['id', 'rowIndex', 'column', 'oldValue', 'newValue', 'rule', 'confidence'], properties: {
    id: { type: 'string', minLength: 1 }, rowIndex: { type: ['integer', 'null'], minimum: 0 }, column: { type: 'string' }, columnIndex: { type: 'integer', minimum: 0 }, columnTitle: { type: 'string' },
    oldValue: { type: 'string' }, newValue: { type: 'string' }, rule: { type: 'string' }, rules: { type: 'array', items: { type: 'string' } }, rationale: { type: 'string' }, confidence: { type: 'number' }
  }, description: 'Original proposal values and positional identity, projected without embedded accepted/reviewDecision flags. No original value is truncated for review.' },
  CsvReviewDraft: { type: 'object', additionalProperties: false, required: ['suggestionId', 'accepted', 'rationale'], properties: {
    suggestionId: { type: 'string', minLength: 1 }, accepted: { type: ['boolean', 'null'] }, rationale: { type: 'string' }, newValue: { type: 'string' }
  }, description: 'Retained page draft, not an effective scientific review decision. null remains pending. Omitted newValue means original proposal; empty string is an explicit empty override. Explain accepted edited values.' },
  CsvReviewContext: { type: 'object', additionalProperties: false, required: ['jobId', 'revision', 'suggestions', 'original', 'total', 'phase', 'policyCurrent', 'implementation'], properties: {
    jobId: { type: 'string', format: 'uuid' }, revision: sha,
    suggestions: { type: 'object', additionalProperties: false, required: ['bytes', 'sha256'], properties: { bytes: { type: 'integer', minimum: 0, maximum: limits.sourceBytes }, sha256: sha } },
    original: { type: 'object', additionalProperties: false, required: ['bytes', 'sha256'], properties: { bytes: { type: 'integer', minimum: 0, maximum: limits.csvBytes }, sha256: sha } },
    total: count, phase: { enum: ['awaiting_review', 'completed', 'processing'] }, policyCurrent: { type: 'boolean' }, implementation: sha
  }, description: 'Source revision is SHA-256 of UTF-8 JSON.stringify([jobId,suggestionsProof,originalProof]), where each proof is ordered {bytes,sha256}. Bounded original cache reuses matching file metadata; final submission freshly rereads source and replays every draft record. Not a new source-integrity signature or publication approval.' },
  CsvReviewSavedDecision: { type: 'object', required: ['suggestionId', 'accepted'], properties: { suggestionId: { type: 'string' }, accepted: { type: 'boolean' },
    rationale: { type: 'string' }, newValue: { type: 'string' }, applied: { type: 'boolean' } }, description: 'Actual completed-job ledger decision after full duplicate/foreign-ID/omission checks, separate from a workspace draft.' },
  CsvReviewSubmission: { type: 'object', additionalProperties: false, required: ['state', 'requestId', 'admission', 'submissionSha256'], properties: {
    state: { enum: ['none', 'unconfirmed', 'accepted'] }, requestId: { anyOf: [uuid, { type: 'null' }] }, admission: { enum: ['not-observed', 'controller-return-retained', 'durable-submission-observed'] }, submissionSha256: { anyOf: [sha, { type: 'null' }] }
  }, description: 'Retained controller return and matching durable submission are distinct evidence classes. A matching receipt must retain the exact workspace/request/source/journal/decision binding; another identical review cannot establish this request admission. Admission is not processing success or HTTP delivery.' },
  CsvReviewWorkspaceObservation: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'workspaceId', 'jobId', 'sourceRevision', 'revision', 'observedAt', 'records', 'decided', 'remaining', 'editable', 'submission', 'job', 'acknowledgement'], properties: {
      schemaVersion: { const: 'sodpub-csv-review-workspace-1' }, workspaceId: uuid, jobId: { type: 'string', format: 'uuid' }, sourceRevision: sha, revision: sha,
      observedAt: { type: 'string', format: 'date-time' }, records: { type: 'integer', minimum: 0, maximum: limits.records }, decided: count, remaining: count, editable: { type: 'boolean' },
      submission: ref('CsvReviewSubmission'), job: nullable('CurrentJobManifest'), acknowledgement: { anyOf: [{ type: 'null' }, { type: 'object', additionalProperties: false,
        required: ['requestId', 'requestSha256'], properties: { requestId: uuid, requestSha256: sha } }] }
    }, description: 'Owner-bound working view. revision is the original intent file SHA-256 or current immutable change-record SHA-256. Previous cached prefix bytes are not freshly rehashed on every page read; final submit performs a fresh complete replay. Unknown/torn prefixes fail visibly. No implicit false decision, merge, repair or publication.'
  },
  CsvReviewPage: { type: 'object', additionalProperties: false, required: ['schemaVersion', 'context', 'observedAt', 'offset', 'limit', 'rows', 'workspace'], properties: {
    schemaVersion: { const: 'sodpub-csv-review-page-1' }, context: ref('CsvReviewContext'), observedAt: { type: 'string', format: 'date-time' }, offset: count,
    limit: { type: 'integer', minimum: 1, maximum: limits.maximumPage }, rows: { type: 'array', maxItems: limits.maximumPage, items: { type: 'object', additionalProperties: false,
      required: ['suggestion', 'draft', 'savedDecision'], properties: { suggestion: ref('CsvReviewSuggestion'), draft: nullable('CsvReviewDraft'), savedDecision: nullable('CsvReviewSavedDecision') } } }, workspace: nullable('CsvReviewWorkspaceObservation')
  }, description: 'Complete requested source slice, at most 8 MiB. Pending/processing sources have no invented saved ledger decisions. Completed jobs require a complete matching original ledger before any page is returned. Reduce limit for oversized pages; original values are never shortened.' },
  CsvReviewChangeRequest: { type: 'object', additionalProperties: false, required: ['sourceRevision', 'revision', 'offset', 'limit', 'drafts'], properties: {
    sourceRevision: sha, revision: sha, offset: count, limit: { type: 'integer', minimum: 1, maximum: limits.maximumPage }, drafts: { type: 'array', maxItems: limits.maximumPage, items: ref('CsvReviewDraft') }
  }, description: 'At most 2 MiB after ordinary JSON admission. Exactly all IDs on this source page, in original order, including pending choices. Fixed request ID replays only the same semantic body; source/current-head mismatch never overwrites newer records.' },
  CsvReviewSubmitRequest: { type: 'object', additionalProperties: false, required: ['sourceRevision', 'revision', 'confirmed'], properties: { sourceRevision: sha, revision: sha, confirmed: { const: true } },
    description: 'Explicitly compile every original suggestion decision from the exact retained journal head. Recheck full source/preparation/CSV applicability under the existing job lock. Persist immutable compilation/dispatch controls just before the existing sealed intent. Once dispatch exists, exact replay only observes; it never calls completion submission again.' }
};
export function csvReviewWorkspaceOperation(method: string, path: string) {
  if (!['/api/jobs/:jobId/review-pages', '/api/jobs/:jobId/review-workspaces/:workspaceId', '/api/jobs/:jobId/review-workspaces/:workspaceId/changes/:requestId', '/api/jobs/:jobId/review-workspaces/:workspaceId/submit/:requestId'].includes(path)) return null;
  const read = method === 'GET', source = path.endsWith('/review-pages'), submit = path.includes('/submit/'), change = path.includes('/changes/');
  const parameters: Record<string, unknown>[] = [{ name: 'jobId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }];
  if (!source) parameters.push({ name: 'workspaceId', in: 'path', required: true, schema: uuid });
  if (submit || change) parameters.push({ name: 'requestId', in: 'path', required: true, schema: uuid });
  if (read) {
    parameters.push({ name: 'offset', in: 'query', required: false, schema: { ...count, default: 0 } }, { name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: limits.maximumPage, default: limits.pageSize } });
    if (source) parameters.push({ name: 'revision', in: 'query', required: false, schema: sha });
    else parameters.push({ name: 'requestId', in: 'query', required: false, schema: uuid }, { name: 'requestSha256', in: 'query', required: false, schema: sha, description: 'Supply together with requestId to reconcile the exact retained create/change/submit request. No POST replay.' });
  }
  return { parameters,
    ...(!read ? { requestBody: { required: true, content: { 'application/json': { schema: submit ? ref('CsvReviewSubmitRequest') : change ? ref('CsvReviewChangeRequest')
      : { type: 'object', additionalProperties: false, required: ['sourceRevision'], properties: { sourceRevision: sha } } } } } } : {}),
    responses: {
      [read || change ? '200' : submit ? '202' : '201']: { description: read ? 'Complete bound page; read-only working evidence.' : submit ? 'Exact complete review admission observed; processing proceeds separately.' : 'Exact create/change retained as a private draft; no processing started.',
        content: { 'application/json': { schema: ref(read ? 'CsvReviewPage' : 'CsvReviewWorkspaceObservation') } } },
      '400': { description: 'Invalid query, fixed ID or body.' }, '401': { description: 'Current authentication required.' }, '403': { description: 'Another original owner or missing steward/admin write permission.' },
      '404': { description: 'Original source/job/workspace unavailable.' }, '409': { description: 'Source/head/policy changed, incomplete decisions, conflicting request or unconfirmed dispatch. Preserve the original request. An explicit submit-refused error bound to requestId/requestSha256 with submissionNotStarted=true establishes that no review dispatch prefix was created by that attempt.' },
      '413': { description: 'Complete source page, change request, journal capacity or compiled/sealed review exceeds a documented bound.' }, '422': { description: 'Complete review refused before dispatch because CSV choices cannot be applied. Correct saved drafts explicitly.' },
      '429': { description: 'Two review source/workspace operations already active in this API process.' }, '503': { description: 'Unsafe/partial/unreadable retained evidence, storage/capacity, shutdown or cooperative deadline. No automatic repair or retry.' }
    }
  };
}
