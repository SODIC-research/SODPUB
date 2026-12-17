import { DATASET_VERSION_LINK_LIMITS as limits } from './datasetVersionLinks.js';
const sha = { type: 'string', pattern: '^[a-f0-9]{64}$' }, uuid = { type: 'string', format: 'uuid' };
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const object = (properties: Record<string, unknown>, required = Object.keys(properties)) => ({ type: 'object', additionalProperties: false, properties, required });
const parent = object({ jobId: uuid, revision: sha, sourceRevision: sha });
export const datasetVersionSchemas = {
  DatasetVersionSource: object({ jobId: uuid, csv: ref('CsvOriginalSourceProof'), delimiter: { enum: [';', ',', '\t', '|'] }, descriptorRevision: sha, observedAt: { type: 'string', format: 'date-time' } }),
  DatasetVersionNode: object({ source: ref('DatasetVersionSource'), versionLabel: { type: ['string', 'null'], maxLength: 200 }, declaredAt: { type: ['string', 'null'] },
    actor: { type: ['string', 'null'], maxLength: 200 }, principalId: { type: ['string', 'null'] }, requestSha256: { type: ['string', 'null'] } }),
  DatasetVersionLinkRequest: { ...object({ schemaVersion: { const: 'sodpub-dataset-version-link-request-1' }, requestId: uuid, expectedRevision: sha, sourceRevision: sha,
    parent: { anyOf: [parent, { type: 'null' }] }, versionLabel: { type: 'string', minLength: 1, maxLength: 200 }, actor: { type: 'string', minLength: 1, maxLength: 200 },
    rationale: { type: 'string', minLength: 1, maxLength: 2000 }, confirmed: { const: true } }), description: 'Fixed intent: current own-history head, complete original source descriptor and optional parent history/source pins. Empty parent explicitly declares an independent version. No portal mutation, model transfer or approval. At most 16 KiB.' },
  DatasetVersionLinkRecord: object({ request: ref('DatasetVersionLinkRequest'), requestSha256: sha, at: { type: 'string', format: 'date-time' }, source: ref('DatasetVersionSource'),
    parent: { anyOf: [object({ revision: sha, source: ref('DatasetVersionSource'), nodes: { type: 'array', minItems: 1, maxItems: limits.nodes - 1, items: ref('DatasetVersionNode') } }), { type: 'null' }] },
    verifiedActor: { type: 'object', description: 'Optional recorded API account assertion; not an external signature.', additionalProperties: true }, revision: sha }, ['request', 'requestSha256', 'at', 'source', 'parent', 'revision']),
  DatasetVersionLinksState: { ...object({ schemaVersion: { const: 'sodpub-dataset-version-links-1' }, jobId: uuid,
    records: { type: 'array', maxItems: limits.changes, items: ref('DatasetVersionLinkRecord') } }), description: 'Complete append-preserving local declaration history, max 8 MiB. Every intent/prefix/record hash is checked. Selected older parent chains are retained snapshots; ancestor originals/histories are separate preservation inputs.' },
  DatasetVersionLinksObservation: object({ schemaVersion: { const: 'sodpub-dataset-version-links-observation-1' }, jobId: uuid, observedAt: { type: 'string', format: 'date-time' },
    revision: sha, contentSha256: sha, source: ref('CsvOriginalSource'), chain: { type: 'array', minItems: 1, maxItems: limits.nodes, items: ref('DatasetVersionNode') },
    changes: { type: 'integer', minimum: 0, maximum: limits.changes }, recent: { type: 'array', maxItems: 5, items: ref('DatasetVersionLinkRecord') },
    parent: { anyOf: [object({ jobId: uuid, revision: sha, source: ref('CsvOriginalSource'), chain: { type: 'array', minItems: 1, maxItems: limits.nodes - 1, items: ref('DatasetVersionNode') } }), { type: 'null' }] },
    result: { anyOf: [object({ requestId: uuid, requestSha256: sha, committed: { type: 'boolean' }, reused: { type: 'boolean' }, auditRecorded: { type: ['boolean', 'null'] } }), { type: 'null' }] },
    scope: { const: 'declared-predecessor-snapshot-not-published-lineage-or-portal-record-transfer' } }),
  DatasetVersionLinkReceipt: object({ schemaVersion: { const: 'sodpub-dataset-version-link-receipt-1' }, jobId: uuid, observedAt: { type: 'string', format: 'date-time' }, revision: sha,
    requestId: uuid, requestSha256: sha, committed: { type: 'boolean' }, record: { anyOf: [ref('DatasetVersionLinkRecord'), { type: 'null' }] } })
};
export function datasetVersionOperation(method: string, path: string) {
  const base = '/api/jobs/:jobId/version-links';
  if (!['GET', 'PUT'].includes(method) || !(path === base || path === base + '/:requestId' || path === base + '/history' || path === base + '/requests/:requestId')) return null;
  const write = method === 'PUT', history = path.endsWith('/history'), receipt = path.includes('/requests/');
  const schema = write ? 'DatasetVersionLinksObservation' : history ? 'DatasetVersionLinksState' : receipt ? 'DatasetVersionLinkReceipt' : 'DatasetVersionLinksObservation';
  return { parameters: [{ name: 'jobId', in: 'path', required: true, schema: uuid },
    ...(write || receipt ? [{ name: 'requestId', in: 'path', required: true, schema: uuid }] : []),
    ...(history || receipt ? [{ name: history ? 'revision' : 'requestSha256', in: 'query', required: true, schema: sha }] : []),
    ...(!write && !history && !receipt ? [{ name: 'parentJobId', in: 'query', required: false, schema: uuid }] : [])],
    ...(write ? { requestBody: { required: true, content: { 'application/json': { schema: ref('DatasetVersionLinkRequest') } } } } : {}),
    responses: { '200': { description: history ? 'Complete private history at the exact selected head, with complete byte/SHA-256 headers.' : receipt ? 'Historical fixed-intent lookup independent of current CSV availability. Absence is a point observation, not cancellation.' : 'Complete checked original source and declared predecessor snapshots. PUT reuse never restores an old relationship.',
      content: { 'application/json': { schema: ref(schema) } }, ...(history ? { headers: Object.fromEntries(['Content-Length', 'X-SODPUB-Version-Revision', 'X-SODPUB-SHA256'].map(name => [name, { schema: { type: 'string' } }])) } : {}) },
      '400': { description: 'Invalid strict job/query/request/intent.' }, '401': { description: 'Configured access required.' }, '403': { description: 'Steward/admin or current personal actor assertion required.' },
      '404': { description: 'Selected job/source missing.' }, '409': { description: 'Changed head/source/parent, pending operation, original source conflict, incomplete job or cyclic/deeper-than-bound predecessor chain.' },
      '413': { description: 'Complete history/change quota exceeded; no partial append.' }, '429': { description: 'Two feature computations/responses already admitted; slots last until both settle.' },
      '503': { description: 'Unsafe/corrupt/unavailable input, deadline or unconfirmed post-commit response. Inspect the original fixed request.' } } };
}
