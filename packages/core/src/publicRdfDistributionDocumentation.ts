import { PUBLIC_RDF_DISTRIBUTION_VERSION as version, PUBLIC_RDF_DISTRIBUTION_LIMITS as limits } from './publicRdfDistribution.js';
const sha = { type: 'string', pattern: '^[a-f0-9]{64}$' }, uuid = { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' };
const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const count = (maximum: number) => ({ type: 'integer', minimum: 0, maximum });
const selection = { distributionId: uuid, exportRevision: sha, evidenceSha256: sha, turtleSha256: sha };
export const publicRdfDistributionSchemas = {
  PublicRdfSelection: { ...object(selection), description: 'Explicit retained instance RDF selection; no regenerated substitute. distributionId is an existing or proposed additional metadata representation UUID. The other three hashes pin original export, evidence and Turtle bytes. No client-supplied targetJobIds.' },
  PublicRdfOperationInput: { ...object({ ...selection, targetJobIds: { type: 'array', maxItems: limits.targets, uniqueItems: true, items: uuid } }),
    description: 'distribution-upload only, explicitly selected RDF variant. Sorted distinct foreign target IDs are discovered by the server and included in the opaque input revision and pending-dependency observations. Absence retains the original CSV meaning. No retry or new queue kind.' },
  PublicRdfDistributionPreview: { ...object({ schemaVersion: { const: version }, jobId: uuid, observedAt: { type: 'string', format: 'date-time' }, revision: sha,
    selection: { $ref: '#/components/schemas/PublicRdfSelection' }, source: object({ bytes: count(limits.bytes), triples: count(100000), sha256: sha, csvSha256: sha, csvwSha256: sha, modelRevision: sha }),
    targetJobIds: { type: 'array', maxItems: limits.targets, uniqueItems: true, items: uuid }, draftRevision: sha, draftSha256: sha, signoffsSha256: sha,
    target: { oneOf: [{ type: 'null' }, { $ref: '#/components/schemas/PublicDistributionTarget' }] },
    metadata: { oneOf: [{ type: 'null' }, object({ id: uuid, title: { type: 'string', maxLength: 200 }, url: { type: 'string', maxLength: 2000 }, format: { type: 'string', maxLength: 40 } })] },
    readyForPublication: { type: 'boolean' }, blockingReasons: { type: 'array', maxItems: 100, uniqueItems: true, items: { type: 'string', minLength: 1, maxLength: 2000 } },
    scope: { const: 'retained-turtle-current-export-check-one-conditional-put-separate-public-get-no-portal-transfer' } }),
    description: 'Manual local steward/admin preflight; no network access or mutation. Original retained Turtle <=16 MiB with exact receipt pins; regenerate only for current applicability comparison under original graph policy and globally ordered source/current-target locks. Upload always uses retained bytes. Requires current publication gates and saved RDF_TURTLE additional metadata row with exact destination. Two admitted previews globally/one per job; cooperative 180-second deadline, not hard preemption; response <=64 KiB. Revision hashes JSON without observedAt/revision. Confirmed queue operation performs one conditional PUT and a separately retained public GET; private evidence never uploads. Historical portal proof checks original retained bytes, current source/model and destination/declaration identity, not fresh foreign-target currency. Functional/API/browser/storage verification deferred.' }
};
