import { COMPOSED_RDF_RETENTION_LIMITS as limits } from './composedRdfRetention.js';
import { COMPOSED_RDF_LIMITS } from './composedRdfContract.js';
import { composedRdfRequest } from './composedRdfDocumentation.js';
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const uuid = { type: 'string', format: 'uuid', pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' };
const timestamp = { type: 'string', format: 'date-time', maxLength: 40 };
const actor = { type: 'string', minLength: 1, maxLength: 200 };
const count = { type: 'integer', minimum: 0, maximum: 100000 };
const bytes = (max: number) => ({ type: 'integer', minimum: 0, maximum: max });
const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const file = (max: number) => object({ sha256: hash, bytes: bytes(max) });
const policy = { type: 'object', additionalProperties: false, properties: { acyclic: { const: true }, connected: { const: true }, closedLocalTargets: { const: true } } };
const receiptProperties = {
  schemaVersion: { const: 'sodpub-composed-rdf-receipt-1' }, jobId: uuid, revision: hash, createdAt: timestamp, actor,
  rationale: { type: 'string', minLength: 1, maxLength: 2000 }, verifiedActor: ref('VerifiedActor'), preview: ref('ComposedRdfPreview'),
  files: object({ nquads: file(16 * 1024 * 1024), observation: file(256 * 1024) }),
  semantics: object({ retention: { const: 'application-append-only' }, sourceStatus: { const: 'historical-not-revalidated' }, approval: { const: 'not-granted' } })
};
export const composedRdfRetentionSchemas = {
  ComposedRdfReceipt: { ...object(receiptProperties), required: Object.keys(receiptProperties).filter(key => key !== 'verifiedActor'),
    description: 'Original historical producer/rationale and exact checked observation. The embedded preview describes its original read-only inspection; separate receipt semantics describe retention. Not a signature, current-source validation, software-environment archive or publication approval. Canonical JSON bytes are SHA-256 bound by history.' },
  ComposedRdfRetainedEntry: { ...object({ revision: hash, status: { const: 'verified' }, createdAt: timestamp, actor, identity: { enum: ['asserted', 'authenticated'] },
    jobIds: { type: 'array', minItems: 2, maxItems: COMPOSED_RDF_LIMITS.datasets, uniqueItems: true, items: uuid }, statements: count, subjects: { ...count, minimum: 1 }, policy,
    nquadsSha256: hash, bytes: bytes(16 * 1024 * 1024), receiptSha256: hash, receiptBytes: bytes(limits.receiptBytes),
    observationSha256: hash, observationBytes: bytes(256 * 1024) }), description: 'All three retained files were checked during this observation. Does not assess today\'s sources or confer approval.' },
  ComposedRdfHistory: object({ schemaVersion: { const: 'sodpub-composed-rdf-history-1' }, jobId: uuid, observedAt: timestamp,
    sourceStatus: { const: 'historical-not-revalidated' },
    entries: { type: 'array', maxItems: limits.entries, items: { oneOf: [ref('ComposedRdfRetainedEntry'), object({ revision: hash, status: { const: 'damaged' } })] } },
    incomplete: { type: 'array', maxItems: limits.entries, uniqueItems: true, items: uuid }, limit: { const: limits.entries } }),
  ComposedRdfRetainedResult: { ...object({ schemaVersion: { const: 'sodpub-composed-rdf-retained-1' }, jobId: uuid, entry: ref('ComposedRdfRetainedEntry'),
    alreadyRetained: { type: 'boolean' }, auditRecorded: { type: ['boolean', 'null'] } }),
    description: 'Synchronous local snapshot, not queue acceptance. Reused revisions keep original producer/time/rationale and do not revalidate current sources. auditRecorded is null on reuse, otherwise the separate post-commit event observation. Audit failure never undoes retention.' }
};
export function composedRdfRetentionRequest() {
  const request = composedRdfRequest(true), schema = request.content['application/json'].schema;
  return { ...request, content: { 'application/json': { schema: { ...schema, required: [...schema.required, 'actor', 'rationale'],
    properties: { ...schema.properties, actor: { ...actor, description: 'Trimmed asserted actor in local/shared mode; server-bound authenticated actor in personal mode. The original receipt remains unchanged on reuse.' },
      rationale: { type: 'string', minLength: 1, maxLength: 2000 }, confirmed: { const: true, description: 'Explicit retention of the exact checked composition, not publication approval.' } } } } } };
}
