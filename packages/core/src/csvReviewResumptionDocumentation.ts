import { CSV_REVIEW_RESUMPTION_LIMITS } from './csvReviewResumption.js';
import { CSV_REVIEW_LIMITS } from './csvReviewWorkspace.js';
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const uuid = { type: 'string', format: 'uuid' }, sha = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const proof = { type: 'object', additionalProperties: false, required: ['bytes', 'sha256'], properties: {
  bytes: { type: 'integer', minimum: 0, maximum: 65536 }, sha256: sha } };
export const csvReviewResumptionSchemas = {
  CsvReviewWorkspaceEntry: { type: 'object', additionalProperties: false, required: ['workspaceId', 'jobId', 'sourceRevision', 'createdAt', 'total', 'intent'], properties: {
    workspaceId: uuid, jobId: uuid, sourceRevision: sha, createdAt: { type: 'string', format: 'date-time' }, total: { type: 'integer', minimum: 0, maximum: CSV_REVIEW_LIMITS.suggestions }, intent: proof
  }, description: 'Checked original private intent only. Not a current-source, journal-integrity, saved-decision count or execution assessment. Other intact owners are not included.' },
  CsvReviewWorkspaceCatalog: { type: 'object', additionalProperties: false, required: ['schemaVersion', 'observedAt', 'revision', 'principalId', 'jobId', 'unassigned', 'offset', 'limit', 'total', 'items'], properties: {
    schemaVersion: { const: 'sodpub-csv-review-catalog-1' }, observedAt: { type: 'string', format: 'date-time' }, revision: sha,
    principalId: { anyOf: [uuid, { type: 'null' }] }, jobId: { anyOf: [uuid, { type: 'null' }] }, unassigned: { type: 'boolean' },
    offset: { type: 'integer', minimum: 0, maximum: CSV_REVIEW_LIMITS.workspaces }, limit: { type: 'integer', minimum: 1, maximum: CSV_REVIEW_RESUMPTION_LIMITS.maximumPage },
    total: { type: 'integer', minimum: 0, maximum: CSV_REVIEW_LIMITS.workspaces }, items: { type: 'array', maxItems: CSV_REVIEW_RESUMPTION_LIMITS.maximumPage, items: ref('CsvReviewWorkspaceEntry') }
  }, description: 'Full bounded namespace scan and owner-filtered header discovery; at most 1 MiB. Stable creation-time/ID ordering. Continuation requires exact catalog revision. Unattributable prefixes set unassigned without exposing their ID or another account\'s contents. No storage repair, draft merge or submission.' },
  CsvReviewWorkspaceSnapshot: { type: 'object', additionalProperties: false, required: ['schemaVersion', 'exportedAt', 'context', 'workspace', 'files'], properties: {
    schemaVersion: { const: 'sodpub-csv-review-snapshot-1' }, exportedAt: { type: 'string', format: 'date-time' }, context: ref('CsvReviewContext'), workspace: ref('CsvReviewWorkspaceObservation'),
    files: { type: 'array', minItems: 1, maxItems: CSV_REVIEW_LIMITS.records + 4, items: { type: 'object', additionalProperties: false, required: ['name', 'bytes', 'sha256', 'content'], properties: {
      name: { type: 'string', pattern: '^(intent\\.json|changes/[0-9]{8}\\.json|submission\\.json|dispatch-start\\.json|dispatch-result\\.json)$' },
      bytes: { type: 'integer', minimum: 0, maximum: CSV_REVIEW_LIMITS.submissionBytes }, sha256: sha, content: { type: 'string', description: 'Exact original UTF-8 file text; recover bytes using UTF-8 without newline/whitespace normalization.' }
    } } }
  }, description: 'Complete private workspace journal and present compilation/dispatch controls, fresh full replay and twice-read raw file hashes at the requested original source and head. At most 256 MiB encoded; never truncates. Contains original verified actor identifiers and custom cell values/rationales. Does not contain original CSV/proposals, separate executor state/receipt or executable software; preserve those separately. No automatic import, rollback, proof of personhood, signature or new execution.' }
};
export function csvReviewResumptionOperation(method: string, path: string) {
  const catalog = path === '/api/review-workspaces', snapshot = path === '/api/jobs/:jobId/review-workspaces/:workspaceId/snapshot';
  if (method !== 'GET' || !catalog && !snapshot && path !== '/api/jobs/:jobId/review-workspaces/:workspaceId/observation') return null;
  const parameters = catalog ? [
    { name: 'offset', in: 'query', required: false, schema: { type: 'integer', minimum: 0, maximum: CSV_REVIEW_LIMITS.workspaces, default: 0 } },
    { name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: CSV_REVIEW_RESUMPTION_LIMITS.maximumPage, default: 20 } },
    { name: 'jobId', in: 'query', required: false, schema: uuid },
    { name: 'revision', in: 'query', required: false, schema: sha, description: 'Required for offset > 0. Changed owner/job-filtered discovery returns 409; explicitly restart from the first page.' }
  ] : [
    { name: 'jobId', in: 'path', required: true, schema: uuid }, { name: 'workspaceId', in: 'path', required: true, schema: uuid },
    ...(snapshot ? ['sourceRevision', 'revision'].map(name => ({ name, in: 'query', required: true, schema: sha })) : [])
  ];
  return { parameters, responses: {
    '200': { description: catalog ? 'Complete checked owner-bound intent discovery page.' : snapshot ? 'Complete original private journal at the exact source/head; read-only export.' : 'Bound current workspace/admission observation without serializing a proposal page.',
      ...(snapshot ? { headers: Object.fromEntries(['Content-Length', 'X-SODPUB-Review-Snapshot', 'X-SODPUB-Review-Workspace', 'X-SODPUB-Review-Job', 'X-SODPUB-Review-Source', 'X-SODPUB-Review-Revision', 'X-SODPUB-Review-SHA256'].map(name => [name, { schema: { type: 'string' } }])) } : {}),
      content: { 'application/json': { schema: ref(catalog ? 'CsvReviewWorkspaceCatalog' : snapshot ? 'CsvReviewWorkspaceSnapshot' : 'CsvReviewWorkspaceObservation') } } },
    '400': { description: 'Unknown/invalid query or missing pinned continuation revision.' }, '401': { description: 'Current configured access required.' },
    '403': { description: 'Workspace belongs to another original owner.' }, '404': { description: 'Job, source or workspace is missing.' },
    '409': { description: 'Discovery/source/head changed or a retained workspace prefix cannot be confirmed. No mutations or repair.' },
    '413': { description: 'Complete export exceeds the 256 MiB encoded bound; preserve the whole API data using the separate stopped-data procedures.' },
    '429': { description: 'Two source/workspace operations already active.' }, '503': { description: 'Unavailable/unsafe namespace, capacity or cooperative deadline. Not an empty list or a successful export.' }
  } };
}
