import { createHash } from 'node:crypto';
import { lstat, realpath, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createPipelinePaths, validTargetResourceKey, rowRelationKey, rowRelationMethodVersion, rowSubjectClasses, CARDINALITY_TARGET_RELATION_VERSION, COVERAGE_TARGET_RELATION_VERSION, type TargetRelationAssessment, type TargetResourceSummary } from '@sodpub/core';
import { retainedResourceView, inspectDatasetEndpoints, explainDatasetEndpoints } from './semanticIdentity.js';
import { loadRowSubjectContextUnlocked, rowSubjectOntologyHierarchy } from './rowSubjectModels.js';
import { ontologyClassMembership, ontologyReasoningObservation, type NamedRdfsContext } from '@sodpub/core';
import { withMetadataLock, withMetadataLocks, MetadataRevisionConflict } from './metadataMutation.js';
import { readTargetRelationReviews, appendTargetRelationReview, targetRelationKey, targetSnapshotDefinition, type TargetRelationReview, type TargetSnapshot } from './targetRelationReviews.js';
import { validatedNestedResources, nestedResourceTargetChoicesUnlocked } from './nestedResources.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
async function checkedPaths(dataDir: string, jobId: unknown) {
  if (typeof jobId !== 'string' || !uuid.test(jobId)) throw new Error('Select a local job ID');
  const root = await realpath(dataDir), expected = createPipelinePaths(root, jobId).jobDir;
  if (path.relative(expected, await realpath(expected)) !== '' || (await lstat(expected)).isSymbolicLink()) throw new Error('Redirected job directory');
  const manifestFile = path.join(root, jobId, 'manifest.json');
  const info = await lstat(manifestFile);
  if (!info.isFile() || info.isSymbolicLink() || info.size > 1024 * 1024) throw new Error('Invalid job manifest');
  return { jobId, manifestFile, jobDir: createPipelinePaths(dataDir, jobId).jobDir };
}
async function completed(manifestFile: string, jobId: string) {
  const value = JSON.parse(await readFile(manifestFile, 'utf8'));
  if (value.jobId !== jobId || value.status !== 'completed') throw new MetadataRevisionConflict('Both CSV reviews must be completed');
}
/** Acquire both locks in deterministic order; never call from inside a held metadata lock. */
async function paired<T>(dataDir: string, jobId: string, targetJobId: unknown, action: (source: Awaited<ReturnType<typeof checkedPaths>>, target: Awaited<ReturnType<typeof checkedPaths>>) => Promise<T>) {
  const source = await checkedPaths(dataDir, jobId), target = await checkedPaths(dataDir, targetJobId);
  if (source.jobId === target.jobId) throw new Error('Choose a different target dataset');
  return withMetadataLocks([source.jobDir, target.jobDir], async () => {
    await checkedPaths(dataDir, source.jobId); await checkedPaths(dataDir, target.jobId);
    await completed(source.manifestFile, source.jobId); await completed(target.manifestFile, target.jobId);
    return action(source, target);
  });
}
async function childContext(jobDir: string, data: Context, key: unknown) {
  if (key === undefined) return undefined;
  if (!validTargetResourceKey(key)) throw new Error('Choose a retained target child key or omit it for primary entities');
  const nested = await validatedNestedResources(jobDir, data);
  const review = nested.evidence.find(entry => entry.definition.key === key);
  if (!review || !nested.bytes || !data.state.current) throw new MetadataRevisionConflict('Current accepted target child model required');
  const view = retainedResourceView(data.csv, data.state.current.model.definition, nested.inputs, key);
  return { view, input: { key, models: nested.inputs }, stableAll: nested.evidence.every(entry => entry.source.parentReviewSha256 !== undefined),
    snapshot: { key, reviewsSha256: createHash('sha256').update(nested.bytes).digest('hex'), review,
      ...(view.identityInterpretation ? { identityInterpretation: view.identityInterpretation } : {}) } };
}
function modelSelection(data: Context, child?: Awaited<ReturnType<typeof childContext>>) {
  return { csv: data.csv, definition: data.state.current!.model.definition, models: child?.input.models ?? [],
    ...(child ? { key: child.input.key, identityContext: child.view.identityContext } : {}) };
}
function childReviewEvidence(nested: NonNullable<TargetSnapshot['nestedResource']>) {
  return { actor: nested.review.actor, rationale: nested.review.rationale, timestamp: nested.review.timestamp, historySha256: nested.reviewsSha256,
    ...(nested.review.source.parentReviewSha256 ? { parentReviewSha256: nested.review.source.parentReviewSha256, parentReviewIndex: nested.review.source.parentReviewIndex } : {}),
    ...(nested.identityInterpretation ? { identityInterpretation: nested.identityInterpretation } : {}),
    ...(nested.review.assessment?.identityBinding ? { identityBinding: nested.review.assessment.identityBinding } : {}),
    ...(nested.review.assessment?.ancestorReviews ? { ancestorReviews: nested.review.assessment.ancestorReviews } : {}) };
}
async function context(source: Awaited<ReturnType<typeof checkedPaths>>, target: Awaited<ReturnType<typeof checkedPaths>>, targetResourceKey?: unknown, sourceResourceKey?: unknown) {
  const from = await loadRowSubjectContextUnlocked(source.jobDir), to = await loadRowSubjectContextUnlocked(target.jobDir);
  if (!from.state.current?.model.valid || from.state.stale || !to.state.current?.model.valid || to.state.stale) throw new MetadataRevisionConflict('Both current reviewed row models are required');
  const sourceResource = await childContext(source.jobDir, from, sourceResourceKey);
  if (sourceResource && !sourceResource.stableAll) throw new MetadataRevisionConflict('Reconfirm all source child models with stable primary-review binding before child-source relationships');
  const definition = sourceResource?.view.definition ?? from.state.current.model.definition, resource = await childContext(target.jobDir, to, targetResourceKey);
  const targetDefinition = resource?.view.definition ?? to.state.current.model.definition;
  const ontology = from.imports.imports.find(i => i.importId === definition.ontologyImportId);
  if (ontology?.status !== 'available') throw new MetadataRevisionConflict('Source ontology unavailable');
  let targetResources: Awaited<ReturnType<typeof nestedResourceTargetChoicesUnlocked>> = [], targetResourcesAvailable = true;
  try { targetResources = await nestedResourceTargetChoicesUnlocked(target.jobDir, to); } catch { targetResourcesAvailable = false; }
  let sourceResources: Awaited<ReturnType<typeof nestedResourceTargetChoicesUnlocked>> = [], sourceResourcesAvailable = true;
  try { sourceResources = await nestedResourceTargetChoicesUnlocked(source.jobDir, from); } catch { sourceResourcesAvailable = false; }
  if (sourceResources.some(entry => !entry.stableParentBinding)) sourceResources = sourceResources.map(entry => ({ ...entry, selectable: false }));
  const options = { schemaVersion: 'sodpub-target-relation-options-1' as const, supportsDecisions: true as const,
    revision: hash([CARDINALITY_TARGET_RELATION_VERSION, COVERAGE_TARGET_RELATION_VERSION, rowRelationMethodVersion(definition, targetDefinition), source.jobId, from.state.revision, target.jobId, to.state.revision, ...(resource ? ['sodpub-target-child-context-1', resource.snapshot] : []), ...(sourceResource ? ['sodpub-source-child-context-1', sourceResource.snapshot] : [])]),
    supportsChildTargets: true as const, targetResources, targetResourcesAvailable,
    supportsChildSources: true as const, sourceResources, sourceResourcesAvailable,
    source: { jobId: source.jobId, revision: from.state.revision, classIRI: definition.classIRI, classIRIs: rowSubjectClasses(definition), iriPrefix: definition.iriPrefix,
      ...(sourceResource ? { resource: sourceResource.view.summary, childReview: childReviewEvidence(sourceResource.snapshot), identifierColumns: (definition.columnIndices ?? [definition.columnIndex]).map(index => from.state.columns[index]) } : {}) },
    target: { jobId: target.jobId, revision: to.state.revision, classIRI: targetDefinition.classIRI, classIRIs: rowSubjectClasses(targetDefinition), iriPrefix: targetDefinition.iriPrefix,
      ...(resource ? { resource: resource.view.summary, childReview: childReviewEvidence(resource.snapshot) } : {}),
      identifierColumns: (targetDefinition.columnIndices ?? [targetDefinition.columnIndex]).map(index => to.state.columns[index]) },
    columns: from.state.columns, properties: ontology.inspection.properties.filter(p => p.types.includes('http://www.w3.org/2002/07/owl#ObjectProperty')),
    activeAssignments: from.targetRelations.active.filter(entry => entry.targetJobId === target.jobId && entry.targetResourceKey === targetResourceKey && entry.sourceResourceKey === sourceResourceKey).map(({ columnIndex, columnIndices, propertyIRI, referencePolicy }) => ({ columnIndex, columnIndices, propertyIRI, referencePolicy })) };
  if (Buffer.byteLength(JSON.stringify(options)) > 1024 * 1024) throw new Error('Target context exceeds 1 MiB');
  return { from, to, definition, targetDefinition, resource, sourceResource, options,
    reasoning: { source: rowSubjectOntologyHierarchy(from, definition), target: rowSubjectOntologyHierarchy(to, targetDefinition) } };
}
function assessTarget(current: Awaited<ReturnType<typeof context>>, input: Record<string, unknown>): TargetRelationAssessment {
  const property = current.options.properties.find(p => p.iri === input.propertyIRI);
  if (!property) throw new Error('Choose an object property from the source ontology');
  return inspectDatasetEndpoints(modelSelection(current.from, current.sourceResource), input.columnIndex as number, property, input.columnIndices,
    modelSelection(current.to, current.resource), input.referencePolicy, current.reasoning);
}
export const readTargetRelationOptions = (dataDir: string, jobId: string, input: Record<string, unknown>) => paired(dataDir, jobId, input.targetJobId, async (source, target) => (await context(source, target, input.targetResourceKey, input.sourceResourceKey)).options);
export const previewTargetRowRelation = (dataDir: string, jobId: string, input: Record<string, unknown>) => paired(dataDir, jobId, input.targetJobId, async (source, target) => {
  const current = await context(source, target, input.targetResourceKey, input.sourceResourceKey);
  if (input.revision !== current.options.revision) throw new MetadataRevisionConflict('Source or target context changed');
  const property = current.options.properties.find(p => p.iri === input.propertyIRI);
  if (!property) throw new Error('Choose an object property from the source ontology');
  const assessment = assessTarget(current, input);
  const result = { revision: current.options.revision, assessmentRevision: hash([current.options.revision, rowRelationKey(assessment), property.iri, assessment.referencePolicy ?? null]), previewOnly: true as const, source: current.options.source, target: current.options.target, assessment };
  if (Buffer.byteLength(JSON.stringify(result)) > 1024 * 1024) throw new Error('Target preview exceeds 1 MiB');
  return result;
});

export const explainTargetRelationRow = (dataDir: string, jobId: string, input: Record<string, unknown>) => paired(dataDir, jobId, input.targetJobId, async (source, target) => {
  if (Object.keys(input).some(key => !['targetJobId', 'targetResourceKey', 'sourceResourceKey', 'revision', 'assessmentRevision', 'columnIndex', 'columnIndices', 'propertyIRI', 'referencePolicy', 'row', 'referenceIndex'].includes(key))
    || (input.targetResourceKey === undefined && input.sourceResourceKey === undefined)
    || (input.targetResourceKey !== undefined && !validTargetResourceKey(input.targetResourceKey)) || (input.sourceResourceKey !== undefined && !validTargetResourceKey(input.sourceResourceKey))
    || !Number.isSafeInteger(input.row) || (input.row as number) < 1 || (input.row as number) > 100000
    || (input.referenceIndex !== undefined && (!Number.isSafeInteger(input.referenceIndex) || (input.referenceIndex as number) < 1 || (input.referenceIndex as number) > 64))) throw new Error('Exact checked child endpoint and an original source row required');
  const current = await context(source, target, input.targetResourceKey, input.sourceResourceKey);
  if (input.revision !== current.options.revision) throw new MetadataRevisionConflict('Source or target context changed');
  const assessment = assessTarget(current, input);
  const assessmentRevision = hash([current.options.revision, rowRelationKey(assessment), assessment.propertyIRI, assessment.referencePolicy ?? null]);
  if (input.assessmentRevision !== assessmentRevision) throw new MetadataRevisionConflict('Check the exact relationship before explaining a reference');
  const explanation = explainDatasetEndpoints(modelSelection(current.from, current.sourceResource), assessment.columnIndex, assessment.columnIndices,
    modelSelection(current.to, current.resource), input.row as number, assessment.referencePolicy, input.referenceIndex as number | undefined);
  const property = current.options.properties.find(entry => entry.iri === assessment.propertyIRI)!;
  const membership = (terms: typeof property.domains, actualClasses?: string[], hierarchy?: NamedRdfsContext) => {
    const requiredClassIRIs = terms.filter(term => term.kind === 'NamedNode').map(term => term.value), unsupportedTerms = terms.filter(term => term.kind !== 'NamedNode').length;
    const result = ontologyClassMembership(actualClasses ?? [], terms, hierarchy), missingClassIRIs = actualClasses === undefined ? [] : result.missingClassIRIs;
    return { requiredClassIRIs, unsupportedTerms, missingClassIRIs, status: actualClasses === undefined ? 'not-applicable' as const : result.status,
      ...(hierarchy && actualClasses !== undefined ? { ontologyReasoning: ontologyReasoningObservation(hierarchy), classProofs: result.proofs } : {}) };
  };
  const policy = assessment.referencePolicy, use = explanation.targetReferenceUse, cardinality = policy?.targetCardinality;
  const referenceChecks = { ...(policy?.required && explanation.sourcePresent !== false ? { required: { satisfied: explanation.sourceRequiredSatisfied ?? (policy.referenceValues ? ['resolved-primary', 'resolved-child'].includes(explanation.resolution) : explanation.resolution !== 'empty-reference') } } : {}),
    ...(policy?.forbidSelfReferences && use ? { forbidSelfReferences: { satisfied: explanation.sourceIRI !== explanation.targetIRI } } : {}),
    ...(policy?.uniqueTargets && use ? { uniqueTargets: { satisfied: use.references <= 1 } } : {}),
    ...(cardinality && use ? { targetCardinality: { bounds: cardinality, satisfied: use.references >= (cardinality.min ?? 0) && (cardinality.max === undefined || use.references <= cardinality.max) } } : {}) };
  const result = { schemaVersion: explanation.identityInterpretation ? 'sodpub-target-relation-row-explanation-4' as const : policy?.referenceValues ? 'sodpub-target-relation-row-explanation-3' as const : current.sourceResource ? 'sodpub-target-relation-row-explanation-2' as const : 'sodpub-target-relation-row-explanation-1' as const, observedAt: new Date().toISOString(), revision: current.options.revision, assessmentRevision,
    source: { ...current.options.source, sourceSha256: current.from.sourceSha256, csvwSha256: current.from.csvwSha256 },
    target: { ...current.options.target, sourceSha256: current.to.sourceSha256, csvwSha256: current.to.csvwSha256 },
    propertyIRI: assessment.propertyIRI, ...(assessment.referencePolicy ? { referencePolicy: assessment.referencePolicy } : {}),
    ...explanation, wholeAssessmentStatus: assessment.status,
    applicability: { domain: membership(property.domains, explanation.sourcePresent === false ? undefined : explanation.sourceClassIRIs, current.reasoning.source), range: membership(property.ranges, explanation.targetClassIRIs, current.reasoning.target) }, referenceChecks };
  if (Buffer.byteLength(JSON.stringify(result)) > 64 * 1024) throw new Error('Target reference explanation exceeds 64 KiB');
  return result;
});

type Context = Awaited<ReturnType<typeof loadRowSubjectContextUnlocked>>;
function snapshot(data: Context, nestedResource?: TargetSnapshot['nestedResource']): TargetSnapshot {
  if (!data.state.current?.model.valid || data.state.stale) throw new MetadataRevisionConflict('Current reviewed row model required');
  // Deliberately exclude relationship histories: opposite links must not recursively invalidate each other.
  return { sourceSha256: data.sourceSha256, csvwSha256: data.csvwSha256, review: data.state.current, ...(nestedResource ? { nestedResource } : {}) };
}
function snapshotResourceSummary(snapshot: TargetSnapshot): TargetResourceSummary | undefined {
  const nested = snapshot.nestedResource, definition = targetSnapshotDefinition(snapshot), nestedAssessment = nested?.review.assessment;
  const emittedRows = nestedAssessment?.presenceReport?.includedRows ?? nestedAssessment?.rowCount ?? 0;
  return nested ? { key: nested.key, classIRI: definition.classIRI, iriPrefix: definition.iriPrefix,
    ...(nested.review.definition.parentKey ? { parentKey: nested.review.definition.parentKey } : {}), depth: nestedAssessment?.hierarchy?.depth ?? 1,
    originalRows: nestedAssessment?.rowCount ?? 0, emittedRows, omittedRows: (nestedAssessment?.rowCount ?? 0) - emittedRows,
    ...(nested.identityInterpretation ? { emittedEntities: nestedAssessment?.sharedIdentity?.candidateEntities ?? emittedRows,
      sharedOccurrences: emittedRows - (nestedAssessment?.sharedIdentity?.candidateEntities ?? emittedRows) } : {}) } : undefined;
}
function summary(entry: TargetRelationReview) {
  const { action, targetJobId, columnIndex, columnIndices, propertyIRI, referencePolicy, actor, rationale, timestamp } = entry;
  const targetDefinition = targetSnapshotDefinition(entry.target), nested = entry.target.nestedResource, sourceNested = entry.source.nestedResource;
  return { action, targetJobId, columnIndex, ...(columnIndices ? { columnIndices } : {}), propertyIRI, ...(referencePolicy ? { referencePolicy } : {}), actor, rationale, timestamp,
    ...(nested ? { targetResourceKey: nested.key, targetResource: snapshotResourceSummary(entry.target), targetChildReview: childReviewEvidence(nested) } : {}),
    ...(sourceNested ? { sourceResourceKey: sourceNested.key, sourceResource: snapshotResourceSummary(entry.source), sourceChildReview: childReviewEvidence(sourceNested) } : {}),
    targetClassIRI: targetDefinition.classIRI, targetClassIRIs: rowSubjectClasses(targetDefinition), targetPrefix: targetDefinition.iriPrefix,
    targetSnapshot: hash(entry.target), sourceSnapshot: hash(entry.source) };
}
/** Read retained decisions even when a target has disappeared or either row model is stale. */
export async function readTargetRelationHistory(dataDir: string, jobId: string) {
  const source = await checkedPaths(dataDir, jobId);
  return withMetadataLock(source.jobDir, async () => {
    await completed(source.manifestFile, source.jobId);
    const store = await readTargetRelationReviews(source.jobDir);
    // Older clients must not reinterpret a child selection as a primary model
    // and submit a removal against a different, otherwise matching selection.
    const childEndpoints = store.history.some(entry => entry.sourceResourceKey !== undefined || entry.targetResourceKey !== undefined);
    return { schemaVersion: childEndpoints ? 'sodpub-target-relation-history-2' as const : 'sodpub-target-relation-history-1' as const,
      ...(childEndpoints ? { supportsChildSources: true as const, supportsChildTargets: true as const } : {}), revision: store.revision,
      activeAssignments: store.active.map(summary), history: store.history.slice(-20).reverse().map(summary), historyCount: store.history.length };
  });
}
export async function reviewTargetRowRelation(dataDir: string, jobId: string, input: Record<string, unknown>) {
  if (input.confirmed !== true || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.length > 200
    || typeof input.rationale !== 'string' || !input.rationale.trim() || input.rationale.length > 2000
    || !['accepted', 'rejected', 'removed'].includes(input.action as string)) throw new Error('Explicit decision, actor and rationale required');
  const actor = input.actor.trim(), rationale = input.rationale.trim();
  if (input.targetResourceKey !== undefined && !validTargetResourceKey(input.targetResourceKey)) throw new Error('Invalid target child model key');
  if (input.sourceResourceKey !== undefined && !validTargetResourceKey(input.sourceResourceKey)) throw new Error('Invalid source child model key');
  if (input.columnIndices !== undefined && !Array.isArray(input.columnIndices)) throw new Error('Invalid reference columns');
  const reference = { targetJobId: input.targetJobId as string, columnIndex: input.columnIndex as number, columnIndices: input.columnIndices as number[] | undefined, targetResourceKey: input.targetResourceKey as string | undefined, sourceResourceKey: input.sourceResourceKey as string | undefined };
  const action = input.action as TargetRelationReview['action'];
  if (action === 'removed') {
    const source = await checkedPaths(dataDir, jobId);
    return withMetadataLock(source.jobDir, async () => {
      await completed(source.manifestFile, source.jobId);
      const store = await readTargetRelationReviews(source.jobDir);
      if (input.revision !== store.revision) throw new MetadataRevisionConflict('Reload retained target decisions');
      const active = store.active.find(entry => targetRelationKey(entry) === targetRelationKey(reference));
      if (!active || active.columnIndex !== input.columnIndex || active.propertyIRI !== input.propertyIRI) throw new Error('No matching target relationship to remove');
      await appendTargetRelationReview(source.jobDir, store, { ...active, action, actor, rationale, timestamp: new Date().toISOString(), assessment: null });
      return { saved: true, action };
    });
  }
  return paired(dataDir, jobId, input.targetJobId, async (source, target) => {
    const current = await context(source, target, input.targetResourceKey, input.sourceResourceKey);
    if (input.revision !== current.options.revision) throw new MetadataRevisionConflict('Source or target context changed');
    const property = current.options.properties.find(p => p.iri === input.propertyIRI);
    if (!property) throw new Error('Choose an object property from the source ontology');
    const assessment = assessTarget(current, input);
    if (input.assessmentRevision !== hash([current.options.revision, rowRelationKey(assessment), property.iri, assessment.referencePolicy ?? null])) throw new MetadataRevisionConflict('Check the exact relationship before deciding');
    if (action === 'accepted' && assessment.status !== 'compatible-within-scope') throw new Error('Relationship does not pass applicability checks');
    const store = current.from.targetRelations;
    if (action === 'rejected' && store.active.some(entry => targetRelationKey(entry) === targetRelationKey(reference) && entry.propertyIRI === property.iri)) throw new Error('Remove an active relationship explicitly');
    await appendTargetRelationReview(source.jobDir, store, { action, targetJobId: target.jobId,
      ...(current.resource ? { targetResourceKey: current.resource.input.key } : {}),
      ...(current.sourceResource ? { sourceResourceKey: current.sourceResource.input.key } : {}),
      columnIndex: assessment.columnIndex, ...(assessment.columnIndices ? { columnIndices: assessment.columnIndices } : {}), propertyIRI: property.iri, ...(assessment.referencePolicy ? { referencePolicy: assessment.referencePolicy } : {}),
      actor, rationale, timestamp: new Date().toISOString(), source: snapshot(current.from, current.sourceResource?.snapshot), target: snapshot(current.to, current.resource?.snapshot), assessment });
    return { saved: true, action };
  });
}

/** Discover the target set without holding any lock, then recheck under globally ordered locks.
 * A concurrent decision change aborts rather than exporting a set containing an unlocked target.
 * Call only at the outermost export boundary, never under a source lock. */
export async function withTargetRelationLocks<T>(jobDir: string, action: () => Promise<T>): Promise<T> {
  const discovered = await readTargetRelationReviews(jobDir);
  const root = path.dirname(path.dirname(path.resolve(jobDir))), sourceId = path.basename(path.dirname(jobDir));
  const targets = [...new Set(discovered.active.map(entry => entry.targetJobId))];
  let directories: string[] = [];
  try {
    if (targets.length) {
      const source = await checkedPaths(root, sourceId);
      if (path.relative(path.resolve(jobDir), path.resolve(source.jobDir)) !== '' || targets.includes(sourceId)) throw new Error('Invalid target relationship context');
      directories = await Promise.all(targets.map(async id => (await checkedPaths(root, id)).jobDir));
    }
  } catch { throw new MetadataRevisionConflict('A retained relationship target is unavailable; recheck or remove it'); }
  return withMetadataLocks([jobDir, ...directories], async () => {
    if ((await readTargetRelationReviews(jobDir)).revision !== discovered.revision) throw new MetadataRevisionConflict('Target decisions changed; reload RDF preview');
    try {
      for (const id of targets.length ? [sourceId, ...targets] : []) {
        const checked = await checkedPaths(root, id); await completed(checked.manifestFile, id);
      }
    } catch { throw new MetadataRevisionConflict('A retained relationship target is unavailable; recheck or remove it'); }
    return action();
  });
}
/** All active source and target jobs must already be locked through withTargetRelationLocks. */
export async function validatedTargetRelations(jobDir: string, from: Context) {
  const root = path.dirname(path.dirname(path.resolve(jobDir)));
  const contexts = new Map<string, Context>();
  const childContexts = new Map<string, NonNullable<Awaited<ReturnType<typeof childContext>>>>();
  const sourceChildren = new Map<string, NonNullable<Awaited<ReturnType<typeof childContext>>>>();
  const result = [];
  for (const entry of from.targetRelations.active) {
    try {
      let to = contexts.get(entry.targetJobId);
      if (!to) { to = await loadRowSubjectContextUnlocked(createPipelinePaths(root, entry.targetJobId).jobDir); contexts.set(entry.targetJobId, to); }
      let resource: Awaited<ReturnType<typeof childContext>>;
      let sourceResource: Awaited<ReturnType<typeof childContext>>;
      if (entry.sourceResourceKey !== undefined) {
        sourceResource = sourceChildren.get(entry.sourceResourceKey);
        if (!sourceResource) {
          sourceResource = await childContext(jobDir, from, entry.sourceResourceKey);
          if (!sourceResource) throw new Error('Missing selected source child');
          if (!sourceResource.stableAll) throw new Error('Stable source child review bindings required');
          sourceChildren.set(entry.sourceResourceKey, sourceResource);
        }
      }
      if (entry.targetResourceKey !== undefined) {
        const key = JSON.stringify([entry.targetJobId, entry.targetResourceKey]);
        resource = childContexts.get(key);
        if (!resource) {
          resource = await childContext(createPipelinePaths(root, entry.targetJobId).jobDir, to, entry.targetResourceKey);
          if (!resource) throw new Error('Missing selected child target');
          childContexts.set(key, resource);
        }
      }
      if (hash(snapshot(from, sourceResource?.snapshot)) !== hash(entry.source) || hash(snapshot(to, resource?.snapshot)) !== hash(entry.target)) throw new Error('Changed snapshot');
      // The exact current snapshot has just matched the retained evidence.
      // Reuse the loaded current definition object for this locked target job.
      const definition = entry.source.review.model.definition, targetDefinition = to.state.current!.model.definition;
      const ontology = from.imports.imports.find(i => i.importId === definition.ontologyImportId);
      const property = ontology?.status === 'available' ? ontology.inspection.properties.find(p => p.iri === entry.propertyIRI) : null;
      if (!property) throw new Error('Missing object property');
      const reasoning = { source: rowSubjectOntologyHierarchy(from, definition), target: rowSubjectOntologyHierarchy(to, targetDefinition) };
      const assessment = inspectDatasetEndpoints(modelSelection(from, sourceResource), entry.columnIndex, property, entry.columnIndices,
        modelSelection(to, resource), entry.referencePolicy, reasoning);
      if (assessment.status !== 'compatible-within-scope' || hash(assessment) !== hash(entry.assessment)) throw new Error('Changed relationship assessment');
      result.push({ columnIndex: entry.columnIndex, columnIndices: entry.columnIndices, propertyIRI: entry.propertyIRI, referencePolicy: entry.referencePolicy,
        ...(sourceResource ? { sourceResourceKey: sourceResource.input.key } : {}),
        target: { jobId: entry.targetJobId, csv: to.csv, definition: targetDefinition, ...(resource ? { nestedResource: resource.input } : {}) },
        evidence: { ...summary(entry), source: entry.source, target: entry.target } });
    } catch { throw new MetadataRevisionConflict('Source or target evidence changed; recheck or remove retained target relationships'); }
  }
  return result;
}
