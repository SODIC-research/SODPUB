import { COMPLETION_PROTOCOL, COMPLETION_STEPS, COMPLETION_OUTPUTS } from './completionProtocol.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
export const completionSchemas = {
  CompletionObservation: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'methodVersion', 'jobId', 'sourceSha256', 'implementation', 'bindingSha256', 'preparationHeadSha256', 'submissionSha256', 'completedSteps', 'receiptSha256s', 'headSha256', 'complete', 'outputFilesVerified', 'workingFilesVerified', 'observedAt'],
    properties: {
      schemaVersion: { const: 'sodpub-completion-observation-1' }, methodVersion: { const: COMPLETION_PROTOCOL }, jobId: { type: 'string', format: 'uuid' },
      sourceSha256: hash, implementation: hash, bindingSha256: hash, preparationHeadSha256: hash, submissionSha256: hash,
      completedSteps: { type: 'array', maxItems: 3, uniqueItems: true, items: { enum: [...COMPLETION_STEPS] }, description: 'Exact ordered prefix of actual improvement, metadata and provenance tasks.' },
      receiptSha256s: { type: 'array', maxItems: 3, items: hash, description: 'One receipt hash per completed task; headSha256 is the last, or null for an empty prefix.' },
      headSha256: { oneOf: [hash, { type: 'null' }] }, complete: { type: 'boolean', description: 'All three pre-report handoffs only. Does not assert reports, evidence writers, ZIP closure, broker acknowledgement or publication approval.' },
      outputFilesVerified: { type: 'integer', minimum: 0, maximum: COMPLETION_STEPS.reduce((sum, step) => sum + COMPLETION_OUTPUTS[step].length, 0), description: 'Original result bytes verified inside immutable snapshots, not a count of currently approved live files.' },
      workingFilesVerified: { type: 'boolean', description: 'True: current working counterparts were also checked. False after initial completion: later editing may legitimately change them; only the original sealed bytes were checked.' },
      observedAt: { type: 'string', format: 'date-time' }, currentImplementation: { type: 'boolean', description: 'Explicit inspection only: compare retained producer code with the running API. Integrity is separate from replay eligibility.' }
    }, description: 'Point observation bound to source, code, coordinator, complete preparation, submitted decisions, initial metadata and dialect. Cached status does not rehash files. No decision payload, source rows or authentication/correlation token is exposed. Local hashes are not signatures.' },
  CompletionInspection: { allOf: [{ $ref: '#/components/schemas/CompletionObservation' }, { type: 'object', required: ['currentImplementation'] }] }
};
