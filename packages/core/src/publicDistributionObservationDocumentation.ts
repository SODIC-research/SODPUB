import { PUBLIC_DISTRIBUTION_OBSERVATION_VERSION as version } from './publicDistributionObservation.js';
const sha = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const uuid = { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' };
const date = { type: 'string', format: 'date-time', maxLength: 40 };
const nullable = (schema: object) => ({ oneOf: [{ type: 'null' }, schema] });
const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const count = (max: number) => ({ type: 'integer', minimum: 0, maximum: max });
const http = nullable({ type: 'integer', minimum: 100, maximum: 599 });
const commonProof = { sha256: sha, attemptId: uuid, requestSha256: sha, resultSha256: sha, publicationRevision: sha,
  uploadStatus: { enum: ['accepted', 'rejected', 'uncertain'] }, uploadHttpStatus: http, verifiedAt: date };
export const publicDistributionObservationSchemas = {
  PublicDistributionProof: { oneOf: [
    object({ kind: { const: 'csv' }, filename: { const: 'dataset.csv' }, bytes: count(64 * 1024 * 1024), ...commonProof }),
    object({ kind: { const: 'rdf' }, filename: { const: 'instances.ttl' }, bytes: count(16 * 1024 * 1024), ...commonProof,
      selection: { $ref: '#/components/schemas/PublicRdfSelection' } })
  ], description: 'Previously checked original hosting receipts and current local source binding, with exact original request/result byte fingerprints. Excludes actors/credentials/content. The retained public-byte observation is historical. Accepted/rejected HTTP ranges and RDF selection/hash identity are also checked by the shared response guard.' },
  PublicDistributionObservation: { ...object({ schemaVersion: { const: version }, jobId: uuid, observedAt: date, revision: sha,
    selection: object({ distributionId: nullable(uuid) }), context: object({ draftRevision: sha, bindingRevision: sha }),
    declaration: object({ id: nullable(uuid), title: { type: 'string', maxLength: 1000 }, url: nullable({ type: 'string', format: 'uri', maxLength: 2000 }), format: { type: 'string', maxLength: 40 } }),
    historical: object({ status: { enum: ['external', 'public-verified-retained', 'public-rdf-verified-retained', 'missing', 'unavailable', 'stale-url'] }, proof: nullable({ $ref: '#/components/schemas/PublicDistributionProof' }) }),
    observation: nullable(object({ status: { enum: ['matched', 'different', 'unavailable'] }, observedAt: date, httpStatus: http, bytes: nullable(count(64 * 1024 * 1024)), sha256: nullable(sha) })),
    contextStatus: { enum: ['not-assessed', 'unchanged', 'changed', 'unavailable'] },
    reason: { enum: [null, 'url-required', 'external-url-not-probed', 'historical-proof-required', 'representation-format-mismatch'] },
    scope: { const: 'manual-managed-current-byte-observation-original-upload-unchanged-no-approval' }
  }), description: 'Explicit steward/admin observation of the saved primary CSV or selected additional CSV/Turtle representation. Only the exact configured managed URL with checked original hosting evidence is fetched. One unauthenticated GET, no redirect/retry, complete bytes/hash under CSV 64 MiB / Turtle 16 MiB limits and a 60-second public-read timeout. No metadata locks are held during the fetch. Source/metadata/nonsecret configuration/receipt context is captured under the source lock and rechecked afterward; changed or unavailable context cannot confirm current binding. Two admitted readers globally, one per job; cooperative overall 180-second deadline, admission retained until settlement; response <=32 KiB. Null observation explains why no URL was fetched. Historical upload status is unchanged, including original rejected/uncertain outcomes. Revision hashes the full observation excluding only revision, including its timestamp. No receipt mutation, queue operation, upload, new approval, foreign-target currency, portal indexing or continuing-availability claim. Functional/provider/browser acceptance remains deferred.' }
};
