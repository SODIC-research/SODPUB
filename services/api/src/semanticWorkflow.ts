import { createHash } from 'node:crypto';
import { createPipelinePaths, loadManifest, SEMANTIC_WORKFLOW_VERSION, SEMANTIC_WORKFLOW_LIMITS as limits, isSemanticWorkflowObservation, semanticWorkflowContent,
  SEMANTIC_VALIDATION_HANDOFF_LIMITS, type SemanticWorkflowObservation, type SemanticWorkflowModel, type ModelingOverview, type LocalOperationPage } from '@sodpub/core';
import { readModelingOverviewUnlocked } from './modelingOverview.js';
import { readInstanceRdfHistoryUnlocked } from './instanceRdf.js';
import { withMetadataLock, MetadataRevisionConflict } from './metadataMutation.js';
import { withTargetRelationLocks } from './targetRowRelations.js';
import { readSemanticValidationHandoffUnlocked } from './semanticValidationHandoff.js';

const active = new Set<string>();
export class SemanticWorkflowBusy extends Error { constructor() { super('semantic-workflow-busy'); } }
type ReadOptions = { dataDir: string; jobId: string; signal: AbortSignal; observeOperations?: () => LocalOperationPage };
const pending = (page: LocalOperationPage | undefined, jobId: string) => page !== undefined && (page.healthy === false || Boolean(page.dependencies?.length)
  || page.items.some(item => item.record.jobId === jobId && ['queued', 'running'].includes(item.record.phase)));
const base = (jobId: string, status: string): SemanticWorkflowObservation => ({
  schemaVersion: SEMANTIC_WORKFLOW_VERSION, jobId, jobStatus: status, observedAt: new Date().toISOString(), revision: '', state: 'unknown', reasons: [], actions: [], model: null, exports: null, validation: null,
  scope: { optionalTrack: true, observationOnly: true, approvalsGranted: false, rdfWritten: false, sourceRowsIncluded: false, portalStatus: 'not-queried', sourceAndTargets: 'not-read',
    literalAndTargetInventory: 'retained-in-model-overview', exportAssessment: 'existing-full-export-rules-where-available' } });
function seal(result: SemanticWorkflowObservation) {
  result.observedAt = new Date().toISOString();
  result.revision = createHash('sha256').update(semanticWorkflowContent(result)).digest('hex');
  if (!isSemanticWorkflowObservation(result) || Buffer.byteLength(JSON.stringify(result)) > limits.responseBytes) throw new Error('Semantic workflow observation exceeds its complete contract');
  return result;
}
function modelSummary(value: ModelingOverview): SemanticWorkflowModel {
  const nodes = value.nodes.filter(n => n.kind !== 'target');
  return { revision: value.revision, modelStateRevision: value.modelStateRevision, source: value.source,
    primary: value.nodes.find(n => n.kind === 'primary')!.status as SemanticWorkflowModel['primary'],
    entities: { current: nodes.filter(n => n.status === 'current').length, stale: nodes.filter(n => n.status === 'stale').length, missing: nodes.filter(n => n.status === 'missing').length },
    relationships: { current: value.relationships.filter(r => r.status === 'current').length, stale: value.relationships.filter(r => r.status === 'stale').length, retained: value.relationships.filter(r => r.status === 'retained').length },
    literals: value.literals.length, foreignTargets: value.nodes.filter(n => n.kind === 'target').length };
}
function classify(result: SemanticWorkflowObservation) {
  const m = result.model!, e = result.exports!;
  if (m.primary === 'missing') { result.state = 'not-modeled'; result.reasons = ['primary-model-not-confirmed']; result.actions = ['model']; }
  else if (m.primary === 'stale' || m.entities.stale || m.entities.missing || m.relationships.stale) { result.state = 'review-required'; result.reasons = ['source-model-review-required']; result.actions = ['model', 'rdf']; }
  else if (e.assessment === 'retained-only') { result.state = 'unknown'; result.reasons = ['target-assessment-unavailable']; result.actions = ['model', 'rdf']; }
  else if (e.current > 0 && e.sourceBinding === 'matched') { result.state = 'current-export'; result.reasons = ['current-export-observed']; result.actions = ['rdf']; }
  else if (e.unassessed || e.damaged) { result.state = 'review-required'; result.reasons = [...(e.unassessed ? ['export-applicability-unconfirmed'] : []), ...(e.damaged ? ['retained-export-damaged'] : [])]; result.actions = ['rdf', 'model']; }
  else { result.state = 'export-required'; result.reasons = [e.total ? 'retained-exports-stale' : 'export-not-retained']; result.actions = ['rdf', 'model']; }
}
/** Explicit bounded manual read. Reuses current applicability/byte checks; no mutation, approval or remote lookup. */
export async function readSemanticWorkflow(options: ReadOptions) {
  const directory = createPipelinePaths(options.dataDir, options.jobId).jobDir;
  if (active.has(directory) || active.size >= limits.concurrent) throw new SemanticWorkflowBusy(); active.add(directory);
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.deadlineMs)]);
  const validationBudget = { remaining: SEMANTIC_VALIDATION_HANDOFF_LIMITS.readBytes };
  const observe = async () => {
    signal.throwIfAborted(); const manifest = await loadManifest(options.dataDir, options.jobId), result = base(options.jobId, manifest.status);
    if (manifest.status !== 'completed') { result.state = 'waiting'; result.reasons = ['csv-completion-required']; result.actions = manifest.status === 'awaiting_review' ? ['review'] : ['execution']; return result; }
    if (pending(options.observeOperations?.(), options.jobId)) { result.state = 'pending'; result.reasons = ['operation-or-dependency-pending']; result.actions = ['operations']; return result; }
    return result;
  };
  const read = async (checkCurrent: boolean) => {
    const initial = await observe(); if (initial.state !== 'unknown') return initial;
    const inventory = await readModelingOverviewUnlocked(directory, options.jobId); signal.throwIfAborted();
    const model = modelSummary(inventory), evidence = new Map<string, string>(); let assessedPolicies = 0;
    const history = await readInstanceRdfHistoryUnlocked(directory, checkCurrent, signal, binding => {
      if (binding.sourceSha256 !== model.source.csvSha256 || binding.csvwSha256 !== model.source.csvwSha256 || binding.modelStateRevision !== model.modelStateRevision)
        throw new MetadataRevisionConflict('Semantic handoff source binding changed'); assessedPolicies++;
    }, binding => { evidence.set(binding.revision, binding.evidenceSha256); });
    signal.throwIfAborted(); const latest = await observe(); if (latest.state !== 'unknown') return latest;
    initial.model = model;
    const entries = history.entries.map(entry => ({ revision: entry.revision, status: entry.status, triples: entry.triples ?? null, bytes: entry.bytes ?? null,
      turtleSha256: entry.turtleSha256 ?? null, evidenceSha256: evidence.get(entry.revision) ?? null, generator: entry.generator ?? null, graphPolicyPresent: entry.status === 'damaged' ? null : entry.graphPolicy !== undefined }));
    initial.exports = { assessment: checkCurrent ? 'current-model-and-targets' : 'retained-only', sourceBinding: assessedPolicies ? 'matched' : 'not-assessed', assessedPolicies,
      total: entries.length, current: entries.filter(e => e.status === 'current').length, stale: entries.filter(e => e.status === 'stale').length,
      unassessed: entries.filter(e => e.status === 'unassessed').length, damaged: entries.filter(e => e.status === 'damaged').length, entries };
    initial.validation = await readSemanticValidationHandoffUnlocked(directory, entries, signal, validationBudget);
    signal.throwIfAborted(); const settled = await observe(); if (settled.state !== 'unknown') return settled;
    initial.scope.sourceAndTargets = checkCurrent ? 'ordered-cooperating-locks' : 'source-only-fallback'; classify(initial); return initial;
  };
  try {
    const initial = await observe(); if (initial.state !== 'unknown') return seal(initial);
    try { return seal(await withTargetRelationLocks(directory, () => read(true))); }
    catch { signal.throwIfAborted(); return seal(await withMetadataLock(directory, () => read(false))); }
  } finally { active.delete(directory); }
}
