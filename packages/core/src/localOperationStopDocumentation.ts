import { LOCAL_OPERATION_STOP_VERSION, LOCAL_OPERATION_COMMIT_EVENTS } from './localOperationStop.js';
export const operationStopSchemas = {
  LocalOperationStop: { type: 'object', additionalProperties: false, required: ['schemaVersion', 'controlId', 'requestSha256', 'at', 'actor', 'rationale', 'status'], properties: {
    schemaVersion: { const: LOCAL_OPERATION_STOP_VERSION }, controlId: { type: 'string', format: 'uuid' }, requestSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' },
    at: { type: 'string', format: 'date-time' }, actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 },
    verifiedActor: { $ref: '#/components/schemas/VerifiedActor' }, status: { enum: ['requested', 'stopped', 'completed-before-stop', 'failed', 'interrupted'] },
    resolvedAt: { type: 'string', format: 'date-time', description: 'Terminal operation finishedAt. Absent until the actual domain invocation/cleanup returns or restart records interruption.' },
    boundary: { type: 'string', maxLength: 100, description: 'Checkpoint at which the stop was applied, or queued before execution. Not a rollback receipt.' }, effects: { enum: ['none', 'possible'] }
  }, description: 'One durable fixed-ID stop, bound to its parent accepted operation requestSha256. Requested remains queued/running. Stopped is phase cancelled and may have partial effects; late completion retains succeeded/result. Failed/interrupted preserve actual errors. No automatic resumption, replay or rollback. Personal actor and role are reauthorized at control time.' },
  LocalOperationCommitFence: { type: 'object', additionalProperties: false, required: ['at', 'event'], properties: {
    at: { type: 'string', format: 'date-time' }, event: { enum: [...LOCAL_OPERATION_COMMIT_EVENTS] }
  }, description: 'Persisted before critical local completion or entering a portal publisher. Subsequent stop requests are retained but do not interrupt that section or remote calls. Actual return/failure is recorded; this boundary is not proof of successful commit.' }
};
