import { FINALIZATION_PROTOCOL, FINALIZATION_LIMITS as limits } from './finalizationProtocol.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' }, nullableHash = { oneOf: [hash, { type: 'null' }] };
export const finalizationSchemas = {
  FinalizationObservation: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'methodVersion', 'jobId', 'sourceSha256', 'implementation', 'submissionSha256', 'bindingSha256', 'phase', 'completionHeadSha256', 'generationSha256', 'packageReceiptSha256', 'outputFilesVerified', 'outputBytes', 'workingFilesVerified', 'initialArchiveSha256', 'initialArchiveBytes', 'initialArchiveVerified', 'observedAt'],
    properties: {
      schemaVersion: { const: 'sodpub-finalization-observation-1' }, methodVersion: { const: FINALIZATION_PROTOCOL }, jobId: { type: 'string', format: 'uuid' },
      sourceSha256: hash, implementation: hash, submissionSha256: hash, bindingSha256: hash,
      phase: { enum: ['pending', 'generated', 'packaged'], description: 'Generated: full report/writer inventory committed. Packaged: exact initial ZIP separately retained and receipt committed. Neither approves publication or establishes broker termination.' },
      completionHeadSha256: nullableHash, generationSha256: nullableHash, packageReceiptSha256: nullableHash,
      outputFilesVerified: { type: 'integer', minimum: 0, maximum: limits.files, description: 'Count in original generation inventory. After initial completion, this is a recorded count rather than a claim that current editable counterparts were checked.' },
      outputBytes: { type: 'integer', minimum: 0, maximum: limits.totalBytes }, workingFilesVerified: { type: 'boolean' },
      initialArchiveSha256: nullableHash, initialArchiveBytes: { type: ['integer', 'null'], minimum: 1, maximum: limits.fileBytes }, initialArchiveVerified: { type: 'boolean', description: 'Packaged observations verify retained original ZIP bytes against the package receipt. No fresh extraction/per-member validation is asserted.' },
      observedAt: { type: 'string', format: 'date-time' }, currentImplementation: { type: 'boolean', description: 'Explicit inspection only. Historical integrity does not authorize execution with new code.' }
    }, description: 'Bounded point observation of source/review/completion-bound generation and initial archive receipts. Status is cached. Explicit inspection checks current working inventory before initial completion; afterward it verifies original receipts/result/ZIP and deliberately excludes edited work output. Local hashes are not signatures.' },
  FinalizationInspection: { allOf: [{ $ref: '#/components/schemas/FinalizationObservation' }, { type: 'object', required: ['currentImplementation'] }] }
};
