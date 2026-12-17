import { PREPARATION_PROTOCOL, PREPARATION_STEPS } from './preparationProtocol.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
export const preparationSchemas = {
  PreparationObservation: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'methodVersion', 'jobId', 'sourceSha256', 'implementation', 'bindingSha256', 'completedSteps', 'receiptSha256s', 'headSha256', 'complete', 'outputFilesVerified', 'observedAt'], properties: {
      schemaVersion: { const: 'sodpub-preparation-observation-1' }, methodVersion: { const: PREPARATION_PROTOCOL }, jobId: { type: 'string', format: 'uuid' },
      sourceSha256: hash, implementation: hash, bindingSha256: hash,
      completedSteps: { type: 'array', maxItems: 4, uniqueItems: true, items: { enum: [...PREPARATION_STEPS] }, description: 'Exact ordered prefix, not arbitrary selected steps.' },
      receiptSha256s: { type: 'array', maxItems: 4, items: hash, description: 'One immutable receipt hash per completed step; the last is headSha256.' },
      headSha256: { oneOf: [hash, { type: 'null' }] }, complete: { type: 'boolean', description: 'Four sealed preparation steps only; not metadata/publication approval or broker completion.' },
      outputFilesVerified: { type: 'integer', minimum: 0, maximum: 7 }, observedAt: { type: 'string', format: 'date-time' },
      currentImplementation: { type: 'boolean', description: 'Fresh inspection endpoint only: compare retained producer implementation with the running API fingerprint. Historical integrity is separate from replay authorization.' }
    }, description: 'Point observation of source/code/metadata/delimiter-bound preparation receipts and all committed output bytes. Cached execution status is historical; explicit inspection verifies the current prefix. Checksums are not signatures. No source payload or machine correlation token is included.' },
  PreparationInspection: { allOf: [{ $ref: '#/components/schemas/PreparationObservation' }, { type: 'object', required: ['currentImplementation'] }] }
};
