const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const jobId = { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' };
const mode = { enum: ['direct', 'named-rdfs', 'named-equivalence', 'named-disjointness'] };
const source = { importId: hash, recordSha256: hash, sourceSha256: hash, baseIRI: { type: 'string', minLength: 1 }, hierarchyMode: mode };
const count = { type: 'integer', minimum: 0, maximum: 20 };

export const ontologySourceSchemas = {
  OntologySourceChoice: { type: 'object', additionalProperties: false,
    required: [...Object.keys(source), 'sourceName'], properties: { ...source, sourceName: { type: ['string', 'null'], maxLength: 200 } },
    description: 'Available original single-source input, pinned to the SHA-256 of its complete retained record. No Turtle or reviewer metadata in this listing.'
  },
  OntologySourceList: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'jobId', 'total', 'sources', 'unavailable', 'bundlesExcluded'], properties: {
      schemaVersion: { const: 'sodpub-ontology-source-list-1' }, jobId, total: count, unavailable: count, bundlesExcluded: count,
      sources: { type: 'array', maxItems: 20, items: ref('OntologySourceChoice') }
    }, description: 'Complete original-input selection, at most 128 KiB JSON. total equals sources.length + unavailable + bundlesExcluded. Valid bundles are explicitly excluded; unreadable entries are counted. More than 20 total imports or an oversized complete listing is refused.'
  },
  OntologySourceInput: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'jobId', ...Object.keys(source), 'sourceName', 'turtle', 'scope'], properties: {
      schemaVersion: { const: 'sodpub-ontology-source-input-1' }, jobId, ...source,
      sourceName: { type: 'string', minLength: 1, maxLength: 200 },
      turtle: { type: 'string', minLength: 1, maxLength: 262144, description: 'Exact original UTF-8 Turtle input, at most 256 KiB in bytes. sourceSha256 identifies these bytes.' },
      scope: { const: 'ontology-authoring-input-only-not-original-record-approval-or-lineage' }
    }, description: 'Authoring projection, at most 2 MiB JSON, from one unchanged original record (at most 2 MiB) matching the mandatory recordSha256 query. Reinspection must reproduce the import ID. Contains no original actor/timestamp, approval, saved model or embedded bundle records. This response is not the original retained record. Explicit target preview/import and current confirmation remain required.'
  }
};

export function ontologySourceOperation(method: string, path: string) {
  const selected = path === '/api/jobs/:jobId/ontologies/:importId/input';
  if (method !== 'GET' || (!selected && path !== '/api/jobs/:jobId/ontologies/sources')) return null;
  return { parameters: [
    { name: 'jobId', in: 'path', required: true, schema: jobId },
    ...(selected ? [
      { name: 'importId', in: 'path', required: true, schema: hash },
      { name: 'recordSha256', in: 'query', required: true, schema: hash, description: 'Exact complete original record SHA-256 observed in the source list. A changed record requires explicitly reloading the list.' }
    ] : [])
  ], responses: {
    '200': { description: selected ? 'Complete original-input projection; no mutation, approval or lineage transfer. Cache-Control: no-store.'
      : 'Complete bounded original-source selection. No query parameters. Cache-Control: no-store.',
      content: { 'application/json': { schema: ref(selected ? 'OntologySourceInput' : 'OntologySourceList') } } },
    '400': { description: 'Invalid UUID, import/hash pin, repeated query or unknown query parameter.' },
    '401': { description: 'Current API authentication required.' }, '403': { description: 'Data Steward or Administrator role required.' },
    '409': { description: 'Source job review is incomplete or the selected original record changed.' },
    '503': { description: 'Complete original source/list unavailable, unsafe, unsupported or too large; no partial input or automatic retry.' }
  } };
}
