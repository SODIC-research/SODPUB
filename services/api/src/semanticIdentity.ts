import { createSharedResourceContext, nestedResourceTargetView, SHARED_RESOURCE_VIEW_VERSION,
  inspectSharedCrossDatasetContexts, inspectSourceChildRelation, inspectTargetChildRelation, inspectRowRelation,
  explainSharedCrossDatasetContexts, explainSourceChildReference, explainTargetChildReference,
  decodeReferenceValues, createReferenceValueBudget, rowReferenceColumns, rowSubjectIRIFromRow, deriveNamedChildSubject, nestedResourcePresent, nestedResourceAncestorKeys,
  type SharedDatasetModel, type SharedResourceContext, type OntologyReasoningPair, type ReferencePolicy, type TargetRelationAssessment } from '@sodpub/core';

export const hasSharedIdentity = (models: SharedDatasetModel['models']) => models.some(model => model.definition.identity !== undefined);
export type IdentitySelection = SharedDatasetModel & { identityContext?: SharedResourceContext };
/** Collision ownership only. All participating reviews are independently
 * revalidated before export; an invalid stale sibling cannot authorize it. */
export function conflictingChildIdentities(csv: SharedDatasetModel['csv'], root: SharedDatasetModel['definition'], selected: SharedDatasetModel['models'][number]['definition'], models: SharedDatasetModel['models'][number]['definition'][]) {
  const subjectIRIs = (model: typeof selected) => {
    const chain = nestedResourceAncestorKeys(model, models).map(key => models.find(entry => entry.key === key)!);
    const subject = deriveNamedChildSubject(root, model), result = new Set<string>();
    for (const values of csv.rows.slice(1)) if (nestedResourcePresent(model, values) && chain.every(ancestor => nestedResourcePresent(ancestor, values))) {
      try { result.add(rowSubjectIRIFromRow(subject, values)); } catch { /* Malformed stale identifier is not an emitted matching IRI. */ }
    }
    return result;
  };
  const selectedIRIs = subjectIRIs(selected);
  return models.filter(model => model.key !== selected.key && [...subjectIRIs(model)].some(iri => selectedIRIs.has(iri))).map(model => model.key).sort();
}
export function retainedResourceView(csv: SharedDatasetModel['csv'], root: SharedDatasetModel['definition'], models: SharedDatasetModel['models'], key: string) {
  if (!hasSharedIdentity(models)) return { ...nestedResourceTargetView(csv, root, models, key), identityContext: undefined, identityInterpretation: undefined };
  const context = createSharedResourceContext(csv, root, models), view = context.model(key);
  return { ...view, summary: view.summary!, knownIRIs: context.knownIRIs, identityContext: context, identityInterpretation: SHARED_RESOURCE_VIEW_VERSION };
}
function prepared(input: IdentitySelection) {
  if (!input.identityContext) return createSharedResourceContext(input.csv, input.definition, input.models);
  if (input.identityContext.csv !== input.csv || JSON.stringify(input.identityContext.root) !== JSON.stringify(input.definition)) throw new Error('Call-local identity context does not match the selected source');
  return input.identityContext;
}
export function inspectDatasetEndpoints(source: IdentitySelection, columnIndex: number, property: Parameters<typeof inspectRowRelation>[3], columnIndices: unknown,
  target: IdentitySelection, policy?: unknown, reasoning?: OntologyReasoningPair): TargetRelationAssessment {
  if (hasSharedIdentity(source.models) || hasSharedIdentity(target.models)) return inspectSharedCrossDatasetContexts(prepared(source), source.key, columnIndex, property, columnIndices, prepared(target), target.key, policy, reasoning);
  const targetInput = { csv: target.csv, definition: target.definition, ...(target.key === undefined ? {} : { nestedResource: { key: target.key, models: target.models } }) };
  if (source.key !== undefined) return inspectSourceChildRelation(source.csv, source.definition, source.models, source.key, columnIndex, property, columnIndices, targetInput, policy, reasoning);
  if (target.key !== undefined) return inspectTargetChildRelation(source.csv, source.definition, columnIndex, property, columnIndices,
    { csv: target.csv, definition: target.definition, models: target.models, key: target.key }, policy, reasoning);
  return inspectRowRelation(source.csv, source.definition, columnIndex, property, columnIndices, { csv: target.csv, definition: target.definition }, policy, reasoning);
}

/** Match the existing flat row DTO while keeping explicit new count units. The
 * API chooses a new response schema before exposing this mode to its editor. */
export function explainDatasetEndpoints(source: IdentitySelection, columnIndex: number, columnIndices: unknown, target: IdentitySelection,
  row: number, policy?: ReferencePolicy, referenceIndex?: number) {
  if (!hasSharedIdentity(source.models) && !hasSharedIdentity(target.models)) {
    const targetInput = { csv: target.csv, definition: target.definition, ...(target.key === undefined ? {} : { nestedResource: { key: target.key, models: target.models } }) };
    const ordinary = source.key !== undefined ? explainSourceChildReference(source.csv, source.definition, source.models, source.key, columnIndex, columnIndices, targetInput, row, policy, referenceIndex)
      : { ...explainTargetChildReference(source.csv, source.definition, columnIndex, columnIndices, { csv: target.csv, definition: target.definition, models: target.models, key: target.key! }, row, policy, referenceIndex),
        sourceResource: undefined, sourcePresent: undefined, sourcePresence: undefined, absentSourceReference: undefined };
    return { ...ordinary, identityInterpretation: undefined, sourceRequiredSatisfied: undefined };
  }
  const from = prepared(source), to = prepared(target), sourceView = from.model(source.key), targetView = to.model(target.key);
  const observation = explainSharedCrossDatasetContexts(from, source.key, columnIndex, columnIndices, to, target.key, row, policy, referenceIndex);
  if (observation.resolution === 'same-row-target-child-absent') throw new Error('Cross-dataset references cannot have a positional same-row resolution');
  const resolvedTarget = 'target' in observation ? observation.target : undefined;
  const targetUse = 'targetReferenceUse' in observation ? observation.targetReferenceUse : undefined;
  const columns = rowReferenceColumns(source.csv, targetView.definition, columnIndex, columnIndices), sourceIRI = observation.source.subjectIRI;
  let sourceRequiredSatisfied: boolean | undefined;
  if (observation.source.included && policy?.required) {
    sourceRequiredSatisfied = false;
    const budget = createReferenceValueBudget();
    for (const candidate of sourceView.occurrenceRowNumbers) {
      const values = source.csv.rows[candidate];
      if (rowSubjectIRIFromRow(sourceView.definition, values) !== sourceIRI) continue;
      const decoded = decodeReferenceValues(values, columns, policy, budget);
      if (!decoded.issue && decoded.tuples.length) { sourceRequiredSatisfied = true; break; }
    }
  }
  return { row: observation.row, rowCount: observation.rowCount, sourceIRI, sourceClassIRIs: observation.source.classIRIs ?? [],
    sourceResource: observation.source.resource, sourcePresent: observation.source.included, sourcePresence: observation.source.presence,
    absentSourceReference: observation.absentSourceReference, sourceOverlapsTargetEntities: sourceIRI !== undefined && to.knownIRIs.has(sourceIRI),
    resolution: observation.resolution, referenceColumns: observation.referenceColumns, referenceComponents: observation.referenceComponents,
    ...(observation.referenceList ? { referenceList: observation.referenceList } : {}),
    targetResource: observation.targetResource, targetRow: resolvedTarget?.row, targetIRI: resolvedTarget?.subjectIRI,
    targetClassIRIs: resolvedTarget?.classIRIs, presence: resolvedTarget?.presence,
    targetReferenceUse: targetUse ? { references: targetUse.distinctSourceEntities,
      referenceOccurrences: targetUse.referenceOccurrences, distinctSourceEntities: targetUse.distinctSourceEntities,
      firstSourceRow: targetUse.firstSourceRow! } : undefined,
    identityInterpretation: SHARED_RESOURCE_VIEW_VERSION, sourceRequiredSatisfied, observationOnly: true as const };
}
