import { WRITER_CHECKPOINT_PROTOCOL, WRITER_CHECKPOINT_STEPS, WRITER_CHECKPOINT_LIMITS as limits } from './writerCheckpointProtocol.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
export const writerCheckpointSchemas = {
  WriterCheckpointObservation: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'methodVersion', 'jobId', 'sourceSha256', 'implementation', 'submissionSha256', 'completionHeadSha256', 'bindingSha256', 'completedSteps', 'receiptSha256s', 'headSha256', 'complete', 'outputFilesVerified', 'outputBytes', 'workingFilesVerified', 'observedAt'],
    properties: {
      schemaVersion: { const: 'sodpub-writer-observation-1' }, methodVersion: { const: WRITER_CHECKPOINT_PROTOCOL }, jobId: { type: 'string', format: 'uuid' },
      sourceSha256: hash, implementation: hash, submissionSha256: hash, completionHeadSha256: hash, bindingSha256: hash,
      completedSteps: { type: 'array', maxItems: WRITER_CHECKPOINT_STEPS.length, uniqueItems: true, items: { enum: [...WRITER_CHECKPOINT_STEPS] }, description: 'Exactly the declared ordered prefix: reports, then seven evidence writers. Does not count broker tasks or establish live computation.' },
      receiptSha256s: { type: 'array', maxItems: WRITER_CHECKPOINT_STEPS.length, items: hash, description: 'One hash per committed step, in matching order.' },
      headSha256: { oneOf: [hash, { type: 'null' }], description: 'Last receipt hash, null only for the empty prefix.' }, complete: { type: 'boolean', description: 'All eight report/writer sections committed; not ZIP completion or publication approval.' },
      outputFilesVerified: { type: 'integer', minimum: 0, maximum: limits.files }, outputBytes: { type: 'integer', minimum: 0, maximum: limits.totalBytes },
      workingFilesVerified: { type: 'boolean', description: 'Before initial completion: verify committed working counterparts. Afterward: verify original snapshots independently of editable outputs.' }, observedAt: { type: 'string', format: 'date-time' },
      currentImplementation: { type: 'boolean', description: 'Explicit inspection only; a historical integrity observation does not authorize replay under changed code.' }
    }, description: 'Bounded read-only observation of source/review/completion-bound writer contexts and separately preserved original outputs. Cached status is not a fresh file check. Local hashes are not signatures or broker attestations.' },
  WriterCheckpointInspection: { allOf: [{ $ref: '#/components/schemas/WriterCheckpointObservation' }, { type: 'object', required: ['currentImplementation'] }] }
};
