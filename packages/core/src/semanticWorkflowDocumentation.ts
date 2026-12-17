import { SEMANTIC_WORKFLOW_VERSION, SEMANTIC_WORKFLOW_STATES, SEMANTIC_WORKFLOW_REASONS, SEMANTIC_WORKFLOW_LIMITS } from './semanticWorkflow.js';
import { MODELING_OVERVIEW_LIMITS } from './modelingOverview.js';
import { SEMANTIC_VALIDATION_HANDOFF_VERSION, SEMANTIC_VALIDATION_HANDOFF_LIMITS } from './semanticValidationHandoff.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const count = (maximum = Number.MAX_SAFE_INTEGER) => ({ type: 'integer', minimum: 0, maximum });
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const nullable = (schema: Record<string, unknown>) => ({ oneOf: [{ type: 'null' }, schema] });
const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const namedCounts = (names: string[], maximum: number) => object(Object.fromEntries(names.map(name => [name, count(maximum)])));
export const semanticWorkflowSchemas = {
  SemanticWorkflow: { ...object({ schemaVersion: { const: SEMANTIC_WORKFLOW_VERSION }, jobId: { type: 'string', format: 'uuid' },
    jobStatus: { enum: ['created', 'preparing', 'awaiting_review', 'running', 'completed', 'failed', 'paused', 'cancelled'] }, observedAt: { type: 'string', format: 'date-time' }, revision: hash,
    state: { enum: [...SEMANTIC_WORKFLOW_STATES] }, reasons: { type: 'array', maxItems: 12, uniqueItems: true, items: { enum: [...SEMANTIC_WORKFLOW_REASONS] } },
    actions: { type: 'array', maxItems: 5, uniqueItems: true, items: { enum: ['execution', 'review', 'model', 'rdf', 'operations'] } },
    model: nullable(ref('SemanticWorkflowModel')), exports: nullable(ref('SemanticWorkflowExports')), validation: nullable(ref('SemanticValidationHandoff')),
    scope: object({ optionalTrack: { const: true }, observationOnly: { const: true }, approvalsGranted: { const: false }, rdfWritten: { const: false }, sourceRowsIncluded: { const: false },
      portalStatus: { const: 'not-queried' }, sourceAndTargets: { enum: ['ordered-cooperating-locks', 'source-only-fallback', 'not-read'] },
      literalAndTargetInventory: { const: 'retained-in-model-overview' }, exportAssessment: { const: 'existing-full-export-rules-where-available' } })
  }), description: 'Explicit manual optional semantic handoff read, at most 64 KiB. Uses the shared complete guards and existing current-export applicability/byte rules under globally ordered cooperating source/target locks. Checks CSV/CSVW/model binding against the model inventory. Unavailable targets fall back to retained-only exports, never current claims. Known pending work is returned before heavy reading; lock races can still wait for cooperating writers. Counts describe model selections/retained exports, not data entities, empirical quality or completeness. No approval, retained RDF file, remote portal request or publication gate change. Revision is SHA-256 of the content excluding observedAt/revision, verified by the browser; it never authorizes a write. Two concurrent checks globally/one per job; 180-second cooperative scope with checkpoints between export policy assessments. Browser disconnect cannot preempt an already running individual calculation.' },
  SemanticWorkflowModel: object({ revision: hash, modelStateRevision: hash, source: object({ csvSha256: hash, csvwSha256: hash, rows: count(), columns: count(20000) }),
    primary: { enum: ['current', 'stale', 'missing'] }, entities: namedCounts(['current', 'stale', 'missing'], MODELING_OVERVIEW_LIMITS.nodes),
    relationships: namedCounts(['current', 'stale', 'retained'], MODELING_OVERVIEW_LIMITS.relationships), literals: count(MODELING_OVERVIEW_LIMITS.literals), foreignTargets: count(MODELING_OVERVIEW_LIMITS.nodes) }),
  SemanticWorkflowExports: object({ assessment: { enum: ['current-model-and-targets', 'retained-only'] }, sourceBinding: { enum: ['matched', 'not-assessed'] }, assessedPolicies: count(SEMANTIC_WORKFLOW_LIMITS.exports),
    total: count(SEMANTIC_WORKFLOW_LIMITS.exports), current: count(SEMANTIC_WORKFLOW_LIMITS.exports), stale: count(SEMANTIC_WORKFLOW_LIMITS.exports), unassessed: count(SEMANTIC_WORKFLOW_LIMITS.exports), damaged: count(SEMANTIC_WORKFLOW_LIMITS.exports),
    entries: { type: 'array', maxItems: SEMANTIC_WORKFLOW_LIMITS.exports, items: ref('SemanticWorkflowExport') } }),
  SemanticWorkflowExport: object({ revision: hash, status: { enum: ['current', 'stale', 'unassessed', 'damaged'] }, triples: nullable(count()), bytes: nullable(count(16 * 1024 * 1024)),
    turtleSha256: nullable(hash), evidenceSha256: nullable(hash), generator: nullable({ type: 'string', minLength: 1, maxLength: 100 }), graphPolicyPresent: nullable({ type: 'boolean' }) }),
  SemanticValidationHandoff: { ...object({ schemaVersion: { const: SEMANTIC_VALIDATION_HANDOFF_VERSION }, status: { enum: ['observed', 'unavailable'] },
    reason: { enum: [null, 'inventory-unavailable', 'read-budget-exceeded'] }, profiles: nullable(namedCounts(['total', 'available', 'damaged'], 20)),
    attempts: nullable(object({ ...namedCounts(['total', 'started', 'completed', 'failed', 'damaged', 'boundToCurrentExport'], 20).properties,
      outcomes: namedCounts(['conforming', 'violations', 'result-limit', 'no-data-focus'], 20) })),
    entries: { type: 'array', maxItems: 20, items: ref('SemanticValidationEntry') }, reservedReadBytes: count(SEMANTIC_VALIDATION_HANDOFF_LIMITS.readBytes),
    scope: { const: 'checked-retained-inputs-no-engine-run-profile-selection-or-publication-gate' }
  }), description: 'Complete retained profile/assessment inventory joined to this observation\'s independently assessed RDF export inventory. Rechecks original artifact bytes under the held source lock, with 128 MiB reserved reads including growth probes. Does not run the SHACL engine or choose a latest/winning profile. Result limits, missing targets, failed/incomplete/damaged attempts and unavailable inventory remain separate. Unavailable returns null counts and no partial-success entries. Bound-to-current counts completed attempts of any outcome, not conforming graphs, selected-profile approval or publication readiness.' },
  SemanticValidationEntry: object({ attemptId: { type: 'string', format: 'uuid' }, status: { enum: ['started', 'completed', 'failed', 'damaged'] },
    receiptSha256: nullable(hash), recordedAt: nullable({ type: 'string', format: 'date-time', maxLength: 40 }),
    source: nullable(object({ revision: hash, evidenceSha256: hash, turtleSha256: hash, profileId: hash, profileRecordSha256: hash })),
    result: nullable(object({ outcome: { enum: ['conforming', 'violations', 'result-limit', 'no-data-focus'] }, complete: { type: 'boolean' }, resultCount: count() })),
    exportStatus: { enum: ['current', 'stale', 'unassessed', 'damaged', 'missing', 'unknown'] }, exportBinding: { enum: ['matched', 'different', 'unavailable'] },
    profileBinding: { enum: ['matched', 'different', 'missing', 'damaged', 'unknown'] } })
};
