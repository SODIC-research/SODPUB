import { CKAN_OBSERVATION_VERSION, CKAN_OBSERVATION_LIMITS as limits, CKAN_OBSERVATION_PATHS as paths, CKAN_OBSERVATION_FIELDS as fields, CKAN_CSV_STATES } from './ckanObservation.js';
const sha = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const timestamp = { type: 'string', format: 'date-time' };
const http = { type: ['integer', 'null'], minimum: 100, maximum: 599 };
const count = (maximum = Number.MAX_SAFE_INTEGER) => ({ type: 'integer', minimum: 0, maximum });
const nullable = (schema: Record<string, unknown>) => ({ oneOf: [{ type: 'null' }, schema] });
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties).filter(key => key !== 'recordTarget'), properties });
const comparison = { enum: ['matched', 'different', 'unavailable'] };
export const ckanObservationSchemas = {
  CkanObservation: { ...object({ schemaVersion: { const: CKAN_OBSERVATION_VERSION }, jobId: { type: 'string', format: 'uuid' }, observedAt: timestamp, revision: sha,
    target: { type: ['string', 'null'], maxLength: 2000 }, portalTarget: nullable(ref('PortalTargetBinding')), recordTarget: ref('PortalRecordBinding'), packageName: { type: 'string' }, status: { enum: ['not-configured', 'available', 'not-found', 'unauthorized', 'unavailable', 'invalid-response'] },
    httpStatus: http, responseSha256: nullable(sha), downloadPolicy: { enum: ['valid', 'invalid', 'not-evaluated'] }, source: nullable(ref('CkanObservationSource')),
    package: nullable(object({ remoteId: { type: 'string', maxLength: 2000 }, binding: comparison,
      fields: { type: 'array', minItems: fields.length, maxItems: fields.length, prefixItems: fields.map(field => object({ field: { const: field }, status: comparison })) },
      ignoredExtras: count(limits.extras), otherResources: count(limits.resources) })),
    resources: { type: 'array', maxItems: paths.length, items: ref('CkanObservedResource'), description: 'Empty when unavailable; otherwise exactly six entries in fixed source-path order. Resource binding/metadata/URL permission never establishes byte equality.' },
    links: nullable(object({ unselected: count(limits.resources), entries: { type: 'array', maxItems: 5, items: object({
      distributionId: { type: 'string', format: 'uuid' }, status: { enum: ['matched', 'different', 'missing', 'ambiguous', 'invalid'] },
      remoteId: { type: ['string', 'null'], maxLength: 2000 }, differentFields: { type: 'array', maxItems: 5, uniqueItems: true, items: { enum: ['name', 'description', 'format', 'mimetype', 'url'] } }
    }) } })),
    csv: object({ requested: { type: 'boolean' }, status: { enum: [...CKAN_CSV_STATES] }, observedAt: nullable(timestamp), httpStatus: http, bytes: nullable(count(limits.csvBytes)), sha256: nullable(sha) }),
    scope: object({ observationOnly: { const: true }, remoteWrites: { const: false }, approvalsGranted: { const: false }, attemptsChanged: { const: false }, source: { const: 'saved-snapshot-before-network' },
      csvAccess: { const: 'unauthenticated-get-no-redirect' }, resourceByteScope: { const: 'csv-only-if-requested' }, downloadOrigins: { const: 'configured-origin-allowlist' } })
  }), description: 'Explicit selected-job remote inspection, no publication or historical-outcome change. Capture saved local metadata/resource hashes under the cooperating source lock, release it, then GET current configured CKAN package_show. Compare stable name/job marker/organization, all owned fields, six fixed file resources and up to five explicitly declared URL resources; unknown/missing/duplicate bindings remain explicit. URL-resource metadata comparison never probes those external files; unselected earlier links remain explicit and are not deleted. Optional verifyCsv=true authorizes one unauthenticated, no-redirect/no-retry public CSV GET only after exact package/resource/origin binding. Complete length/SHA comparison uses the captured CSV, never CKAN size/hash assertions. Current credentials are sent only to the configured Action API. Origin allowlist defaults to CKAN origin plus explicit CKAN_DOWNLOAD_ORIGINS; invalid policy blocks every file read without hiding metadata. No raw remote messages, field values, CSV examples or credentials in response. At most 48 KiB with shared shape/job/content SHA-256 client validation; revision excludes only top observedAt/revision and never authorizes mutation. Source/remote/file observations are sequential, not an atomic snapshot. Positive checks describe observation time, not ongoing availability, indexing, semantic correctness or old publication success. One reader per job, two globally; cooperative 180-second scope.' },
  CkanObservationSource: { ...object({ capturedAt: timestamp, draftSha256: sha, projectionSha256: sha, inventorySha256: sha,
    files: { type: 'array', minItems: paths.length, maxItems: paths.length, prefixItems: paths.map(file => object({ path: { const: file }, bytes: count(limits.csvBytes), sha256: sha })) }
  }), description: 'Actual saved draft, current shared CKAN projection and six regular-file hashes before network access. Individual file cap 64 MiB and aggregate 128 MiB. Snapshot is not re-read after remote access; other clients may change local state meanwhile. Missing source does not become a zero-valued failure or suppress a valid remote availability observation.' },
  CkanObservedResource: object({ path: { enum: [...paths] }, binding: { enum: ['matched', 'missing', 'ambiguous', 'invalid'] }, remoteId: { type: ['string', 'null'], maxLength: 2000 }, metadata: comparison,
    differentFields: { type: 'array', maxItems: 4, uniqueItems: true, items: { enum: ['name', 'description', 'format', 'mimetype'] } },
    urlState: { enum: ['permitted', 'origin-not-permitted', 'missing', 'invalid'] }, url: { type: ['string', 'null'], maxLength: 2000, description: 'Only sanitized HTTP(S) addresses without userinfo/query/fragment are returned. No automatic link fetch or credential forwarding.' } })
};
