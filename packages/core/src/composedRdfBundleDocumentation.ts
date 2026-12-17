import { COMPOSED_RDF_BUNDLE_PATHS as paths, COMPOSED_RDF_BUNDLE_MEDIA as media, COMPOSED_RDF_BUNDLE_FILE_LIMITS as fileLimits, COMPOSED_RDF_BUNDLE_LIMITS as limits, COMPOSED_RDF_BUNDLE_VERSION as version } from './composedRdfBundleContract.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const uuid = { type: 'string', format: 'uuid', pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' };
const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const files = (selected: typeof paths[number][]) => ({ type: 'array', minItems: selected.length, maxItems: selected.length, items: false,
  prefixItems: selected.map(path => object({ path: { const: path }, mediaType: { const: media[path] }, bytes: { type: 'integer', minimum: 1, maximum: fileLimits[path] }, sha256: hash })) });
export const composedRdfBundleSchemas = {
  ComposedRdfBundleManifest: { ...object({ schemaVersion: { const: version }, format: { const: 'zip-stored-1' }, jobId: uuid, revision: hash, receiptSha256: hash,
    payloadBytes: { type: 'integer', minimum: 4, maximum: limits.bytes }, files: files(paths.slice(1)),
    semantics: object({ sourceStatus: { const: 'historical-not-revalidated' }, approval: { const: 'not-granted' }, sourceFiles: { const: 'not-included' }, signature: { const: 'not-provided' } }) }),
    description: 'Canonical manifest inside a fixed five-file stored ZIP. Payload lengths sum exactly; hashes bind the original N-Quads, preview, canonical provenance receipt and fixed README. No source files, executable environment, signature or approval. Not a mutable server record.' },
  ComposedRdfBundleInspection: { ...object({ schemaVersion: { const: 'sodpub-composed-rdf-bundle-inspection-1' }, bundleVersion: { const: version },
    jobId: uuid, bytes: { type: 'integer', minimum: 1, maximum: limits.bytes }, bundleSha256: hash, manifestSha256: hash,
    entry: { $ref: '#/components/schemas/ComposedRdfRetainedEntry' }, files: files([...paths]),
    verification: object({ layout: { const: 'stored-zip-checked' }, crc32: { const: 'matched' }, payloadSha256: { const: 'matched' }, receipt: { const: 'matched' },
      expectedReceipt: { enum: ['matched', 'not-provided'] }, expectedBundle: { enum: ['matched', 'not-provided'] }, sourceStatus: { const: 'historical-not-revalidated' },
      rdfSemantics: { const: 'not-reassessed' }, authenticity: { const: 'not-attested' } }) }),
    description: 'Offline CLI/browser result, not an HTTP server mutation. Exact layout/CRC/SHA/canonical JSON/revision/receipt bindings checked without extraction, source access or RDF parsing. Optional independent pins are compared when provided. Historical identity claims are not independently attested; internal consistency is not authenticity.' }
};
