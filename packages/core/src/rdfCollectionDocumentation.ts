import { RDF_COLLECTION_VERSION, RDF_MULTI_ANCHOR_COLLECTION_VERSION, RDF_COLLECTION_LIMITS as limits } from './rdfCollectionContract.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' }, uuid = { type: 'string', format: 'uuid' };
const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const members = (items: unknown) => ({ type: 'array', minItems: 2, maxItems: limits.members, items });
export const rdfCollectionSchemas = {
  RdfCollectionSelection: { ...members(object({ revision: hash, receiptSha256: hash })), uniqueItems: true,
    description: 'Two to eight distinct retained revisions of the path anchor. Pin the original receipt hash from checked history. Server normalizes revision order; no current-source validation or graph merging.' },
  RdfCollectionManifest: object({ schemaVersion: { const: RDF_COLLECTION_VERSION }, jobId: uuid,
    members: members(object({ path: { type: 'string', pattern: '^compositions/00[1-8]\\.zip$' }, revision: hash, receiptSha256: hash, bundleSha256: hash,
      bytes: { type: 'integer', minimum: 1, maximum: 18 * 1024 * 1024 } })),
    semantics: object({ sourceStatus: { const: 'historical-not-revalidated' }, approval: { const: 'not-granted' }, graphMerge: { const: 'not-performed' }, signature: { const: 'not-provided' } }) }),
  RdfCollectionInspection: object({ schemaVersion: { const: 'sodpub-rdf-collection-inspection-1' }, jobId: uuid,
    bytes: { type: 'integer', minimum: 1, maximum: limits.bytes }, collectionSha256: hash, manifestSha256: hash,
    manifest: { $ref: '#/components/schemas/RdfCollectionManifest' }, members: members({ $ref: '#/components/schemas/ComposedRdfBundleInspection' }),
    verification: object({ layout: { const: 'stored-zip-checked' }, members: { const: 'individually-checked' }, expectedCollection: { enum: ['matched', 'not-provided'] },
      sourceStatus: { const: 'historical-not-revalidated' }, authenticity: { const: 'not-attested' } }) }),
  RdfMultiAnchorCollectionSelection: { ...members(object({ jobId: uuid, revision: hash, receiptSha256: hash })), uniqueItems: true,
    description: 'Two to eight exact (anchor job UUID, revision, original receipt hash) entries from at least two distinct anchor jobs. Unique job/revision pairs; canonical anchor/revision order. Historical original packages only, no source revalidation or graph union.' },
  RdfMultiAnchorCollectionManifest: object({ schemaVersion: { const: RDF_MULTI_ANCHOR_COLLECTION_VERSION }, jobIds: { ...members(uuid), uniqueItems: true },
    members: members(object({ path: { type: 'string', pattern: '^compositions/00[1-8]\\.zip$' }, jobId: uuid, revision: hash, receiptSha256: hash, bundleSha256: hash,
      bytes: { type: 'integer', minimum: 1, maximum: 18 * 1024 * 1024 } })),
    semantics: object({ sourceStatus: { const: 'historical-not-revalidated' }, approval: { const: 'not-granted' }, graphMerge: { const: 'not-performed' }, signature: { const: 'not-provided' } }) }),
  RdfMultiAnchorCollectionInspection: object({ schemaVersion: { const: 'sodpub-rdf-multi-anchor-collection-inspection-1' }, jobIds: { ...members(uuid), uniqueItems: true },
    bytes: { type: 'integer', minimum: 1, maximum: limits.bytes }, collectionSha256: hash, manifestSha256: hash,
    manifest: { $ref: '#/components/schemas/RdfMultiAnchorCollectionManifest' }, members: members({ $ref: '#/components/schemas/ComposedRdfBundleInspection' }),
    verification: object({ layout: { const: 'stored-zip-checked' }, members: { const: 'individually-checked' }, expectedCollection: { enum: ['matched', 'not-provided'] },
      sourceStatus: { const: 'historical-not-revalidated' }, authenticity: { const: 'not-attested' } }) })
};
export const rdfCollectionRequest = (multiAnchor = false) => ({ required: true, content: { 'application/json': { schema: object({
  entries: { $ref: '#/components/schemas/' + (multiAnchor ? 'RdfMultiAnchorCollectionSelection' : 'RdfCollectionSelection') }, confirmed: { const: true }
}) } } });
