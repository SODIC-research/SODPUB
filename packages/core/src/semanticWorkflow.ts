import { MODELING_OVERVIEW_LIMITS } from './modelingOverview.js';
import { isSemanticValidationHandoff, type SemanticValidationHandoff } from './semanticValidationHandoff.js';

export const SEMANTIC_WORKFLOW_VERSION = 'sodpub-semantic-workflow-2' as const;
export const SEMANTIC_WORKFLOW_LIMITS = { responseBytes: 64 * 1024, exports: 20, deadlineMs: 180000, concurrent: 2 } as const;
export const SEMANTIC_WORKFLOW_STATES = ['waiting', 'pending', 'not-modeled', 'review-required', 'export-required', 'current-export', 'unknown'] as const;
export const SEMANTIC_WORKFLOW_REASONS = ['csv-completion-required', 'operation-or-dependency-pending', 'primary-model-not-confirmed', 'source-model-review-required',
  'target-assessment-unavailable', 'current-export-observed', 'export-applicability-unconfirmed', 'retained-export-damaged', 'retained-exports-stale', 'export-not-retained'] as const;
export type SemanticWorkflowState = typeof SEMANTIC_WORKFLOW_STATES[number];
export type SemanticWorkflowAction = 'execution' | 'review' | 'model' | 'rdf' | 'operations';
export type SemanticWorkflowModel = {
  revision: string; modelStateRevision: string; source: { csvSha256: string; csvwSha256: string; rows: number; columns: number };
  primary: 'current' | 'stale' | 'missing'; entities: { current: number; stale: number; missing: number };
  relationships: { current: number; stale: number; retained: number }; literals: number; foreignTargets: number;
};
export type SemanticWorkflowExport = { revision: string; status: 'current' | 'stale' | 'unassessed' | 'damaged';
  triples: number | null; bytes: number | null; turtleSha256: string | null; evidenceSha256: string | null; generator: string | null; graphPolicyPresent: boolean | null };
export type SemanticWorkflowObservation = {
  schemaVersion: typeof SEMANTIC_WORKFLOW_VERSION; jobId: string; jobStatus: string; observedAt: string; revision: string;
  state: SemanticWorkflowState; reasons: string[]; actions: SemanticWorkflowAction[];
  model: SemanticWorkflowModel | null;
  validation: SemanticValidationHandoff | null;
  exports: null | { assessment: 'current-model-and-targets' | 'retained-only'; sourceBinding: 'matched' | 'not-assessed'; assessedPolicies: number;
    total: number; current: number; stale: number; unassessed: number; damaged: number; entries: SemanticWorkflowExport[] };
  scope: { optionalTrack: true; observationOnly: true; approvalsGranted: false; rdfWritten: false; sourceRowsIncluded: false;
    portalStatus: 'not-queried'; sourceAndTargets: 'ordered-cooperating-locks' | 'source-only-fallback' | 'not-read';
    literalAndTargetInventory: 'retained-in-model-overview'; exportAssessment: 'existing-full-export-rules-where-available' };
};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: readonly string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const count = (v: unknown, maximum = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= maximum;
const hash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max && !/[\x00-\x1f\x7f]/.test(v);
/** Observation time is separate from the semantic content identity; this digest never authorizes a write. */
export function semanticWorkflowContent(value: SemanticWorkflowObservation) {
  const { observedAt: _time, revision: _revision, ...content } = value; return JSON.stringify(content);
}
function model(v: unknown): v is SemanticWorkflowModel {
  return object(v) && exact(v, ['revision', 'modelStateRevision', 'source', 'primary', 'entities', 'relationships', 'literals', 'foreignTargets']) && hash(v.revision) && hash(v.modelStateRevision)
    && object(v.source) && exact(v.source, ['csvSha256', 'csvwSha256', 'rows', 'columns']) && hash(v.source.csvSha256) && hash(v.source.csvwSha256) && count(v.source.rows) && count(v.source.columns, 20000)
    && ['current', 'stale', 'missing'].includes(String(v.primary)) && object(v.entities) && exact(v.entities, ['current', 'stale', 'missing'])
    && Object.values(v.entities).every(n => count(n, MODELING_OVERVIEW_LIMITS.nodes)) && Object.values(v.entities).reduce<number>((a, b) => a + Number(b), 0) >= 1
    && Object.values(v.entities).reduce<number>((a, b) => a + Number(b), 0) <= MODELING_OVERVIEW_LIMITS.nodes
    && object(v.relationships) && exact(v.relationships, ['current', 'stale', 'retained']) && Object.values(v.relationships).every(n => count(n, MODELING_OVERVIEW_LIMITS.relationships))
    && Object.values(v.relationships).reduce<number>((a, b) => a + Number(b), 0) <= MODELING_OVERVIEW_LIMITS.relationships
    && count(v.literals, MODELING_OVERVIEW_LIMITS.literals) && count(v.foreignTargets, MODELING_OVERVIEW_LIMITS.nodes);
}
export function isSemanticWorkflowObservation(v: unknown): v is SemanticWorkflowObservation {
  if (!object(v) || !exact(v, ['schemaVersion', 'jobId', 'jobStatus', 'observedAt', 'revision', 'state', 'reasons', 'actions', 'model', 'exports', 'validation', 'scope'])
    || v.schemaVersion !== SEMANTIC_WORKFLOW_VERSION || typeof v.jobId !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v.jobId)
    || !['created', 'preparing', 'awaiting_review', 'running', 'completed', 'failed', 'paused', 'cancelled'].includes(String(v.jobStatus))
    || !text(v.observedAt, 40) || !Number.isFinite(Date.parse(v.observedAt)) || !hash(v.revision) || !SEMANTIC_WORKFLOW_STATES.includes(v.state as SemanticWorkflowState)
    || !Array.isArray(v.reasons) || v.reasons.length > 12 || !v.reasons.every(r => SEMANTIC_WORKFLOW_REASONS.includes(r as typeof SEMANTIC_WORKFLOW_REASONS[number])) || new Set(v.reasons).size !== v.reasons.length
    || !Array.isArray(v.actions) || v.actions.length > 5 || !v.actions.every(a => ['execution', 'review', 'model', 'rdf', 'operations'].includes(String(a))) || new Set(v.actions).size !== v.actions.length
    || !(v.model === null || model(v.model))) return false;
  const e = v.exports;
  if (e !== null) {
    if (!object(e) || !Array.isArray(e.entries)) return false;
    const entries = e.entries;
    if (!exact(e, ['assessment', 'sourceBinding', 'assessedPolicies', 'total', 'current', 'stale', 'unassessed', 'damaged', 'entries']) || !['current-model-and-targets', 'retained-only'].includes(String(e.assessment))
      || !['matched', 'not-assessed'].includes(String(e.sourceBinding)) || !count(e.assessedPolicies, SEMANTIC_WORKFLOW_LIMITS.exports)
      || (e.sourceBinding === 'matched') !== (Number(e.assessedPolicies) > 0)
      || !['total', 'current', 'stale', 'unassessed', 'damaged'].every(k => count(e[k], SEMANTIC_WORKFLOW_LIMITS.exports)) || entries.length !== e.total
      || !entries.every(row => object(row) && exact(row, ['revision', 'status', 'triples', 'bytes', 'turtleSha256', 'evidenceSha256', 'generator', 'graphPolicyPresent']) && hash(row.revision)
        && ['current', 'stale', 'unassessed', 'damaged'].includes(String(row.status)) && (row.triples === null || count(row.triples)) && (row.bytes === null || count(row.bytes, 16 * 1024 * 1024))
        && (row.turtleSha256 === null || hash(row.turtleSha256)) && (row.evidenceSha256 === null || hash(row.evidenceSha256)) && (row.generator === null || text(row.generator, 100)) && (row.graphPolicyPresent === null || typeof row.graphPolicyPresent === 'boolean')
        && (row.status === 'damaged' || row.triples !== null && row.bytes !== null && row.turtleSha256 !== null && row.evidenceSha256 !== null && row.generator !== null && row.graphPolicyPresent !== null))
      || new Set(entries.map(row => row.revision)).size !== entries.length || !['current', 'stale', 'unassessed', 'damaged'].every(k => e[k] === entries.filter(row => row.status === k).length)
      || e.assessment === 'retained-only' && (Number(e.current) > 0 || e.sourceBinding !== 'not-assessed')) return false;
  }
  if (v.validation !== null && (e === null || !isSemanticValidationHandoff(v.validation, e.entries as SemanticWorkflowExport[]))) return false;
  if ((e === null) !== (v.validation === null)) return false;
  const s = v.scope;
  if (!object(s) || !exact(s, ['optionalTrack', 'observationOnly', 'approvalsGranted', 'rdfWritten', 'sourceRowsIncluded', 'portalStatus', 'sourceAndTargets', 'literalAndTargetInventory', 'exportAssessment'])
    || s.optionalTrack !== true || s.observationOnly !== true || s.approvalsGranted !== false || s.rdfWritten !== false || s.sourceRowsIncluded !== false || s.portalStatus !== 'not-queried'
    || !['ordered-cooperating-locks', 'source-only-fallback', 'not-read'].includes(String(s.sourceAndTargets)) || s.literalAndTargetInventory !== 'retained-in-model-overview' || s.exportAssessment !== 'existing-full-export-rules-where-available') return false;
  if (v.state === 'current-export' && (v.jobStatus !== 'completed' || v.model === null || v.model.primary !== 'current' || v.model.entities.stale !== 0 || v.model.entities.missing !== 0 || v.model.relationships.stale !== 0
    || e === null || e.assessment !== 'current-model-and-targets' || e.sourceBinding !== 'matched' || Number(e.current) < 1 || s.sourceAndTargets !== 'ordered-cooperating-locks')) return false;
  if (e !== null && Number(e.current) > 0 && (e.sourceBinding !== 'matched' || e.assessment !== 'current-model-and-targets' || s.sourceAndTargets !== 'ordered-cooperating-locks')) return false;
  if (v.state === 'waiting' && (v.jobStatus === 'completed' || v.model !== null || e !== null) || v.state === 'pending' && (v.model !== null || e !== null)) return false;
  return true;
}
