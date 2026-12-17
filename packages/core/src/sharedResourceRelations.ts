import { DataFactory } from 'n3';
import type { ParsedCsv } from './csv.js';
import type { inspectOntology } from './ontologyInspection.js';
import type { OntologyReasoningPair } from './ontologyHierarchy.js';
import { inspectRowRelation, rowReferenceColumns } from './rowRelations.js';
import { decodeReferenceValues, createReferenceValueBudget } from './referenceValues.js';
import { rowSubjectIRIFromRow, type RowSubjectDefinition } from './rowSubjectModel.js';
import { normalizeNestedRelationDefinition, nestedRelationSelectionKey, type NestedRelationDefinition } from './nestedRelationDefinition.js';
import { createSharedResourceContext, resolveSharedResourceRow, type SharedResourceContext, type SharedResourceView } from './sharedResourceContext.js';
import type { SharedNestedResourceInput } from './sharedNestedResources.js';
import { SHARED_SOURCE_OCCURRENCES_VERSION, SHARED_CHILD_IDENTITY_LIMITS } from './sharedChildIdentityProtocol.js';
import type { CombinedRelationEdge } from './combinedRelationGraph.js';

export const SHARED_RESOURCE_RELATION_VERSION = 'sodpub-shared-resource-relation-check-1' as const;
export const SHARED_NESTED_RELATION_VERSION = 'sodpub-shared-nested-relation-check-1' as const;
export type SharedDatasetModel = { csv: ParsedCsv; definition: RowSubjectDefinition; models: SharedNestedResourceInput[]; key?: string };
type Property = ReturnType<typeof inspectOntology>['properties'][number];

/** One implementation for local and separate-dataset endpoints. It always
 * assesses every source occurrence against unique target entities, using each
 * endpoint's own ordered identifier tuple. Original CSV positions survive all
 * projections, including same-model cycle findings. */
function inspectEndpoints(sourceContext: SharedResourceContext, source: SharedResourceView, targetContext: SharedResourceContext, target: SharedResourceView,
  sourceCsv: ParsedCsv, columns: number[], property: Property, policy: unknown, reasoning: OntologyReasoningPair | undefined, sameModel: boolean, explicitColumns: boolean) {
  const checked = inspectRowRelation(sourceCsv, source.definition, columns[0], property, columns.length > 1 ? columns : undefined,
    sameModel ? undefined : { csv: target.csv, definition: target.definition }, policy, reasoning, source.shared ? SHARED_SOURCE_OCCURRENCES_VERSION : undefined);
  const sourceRow = (row: number) => source.occurrenceRowNumbers[row - 1];
  // The shared row checker already returns representative occurrence indices for
  // a same-model target. Do not remap those a second time as entity indices.
  const targetRow = (row: number) => (sameModel ? source.occurrenceRowNumbers : target.rowNumbers)[row - 1];
  const remap = <T extends { row: number; firstRow?: number }>(entries: T[]) => entries.map(entry => ({ ...entry, row: sourceRow(entry.row),
    ...(entry.firstRow === undefined ? {} : { firstRow: sourceRow(entry.firstRow) }) }));
  const present = new Set(source.occurrenceRowNumbers), absentSourceFindings: { row: number; nonemptyColumnIndices: number[] }[] = [];
  let absentSourceReferences = 0;
  if (explicitColumns) sourceContext.csv.rows.slice(1).forEach((row, index) => {
    if (present.has(index + 1)) return;
    const nonemptyColumnIndices = columns.filter(column => row[column] !== '');
    if (nonemptyColumnIndices.length) { absentSourceReferences++; if (absentSourceFindings.length < 20) absentSourceFindings.push({ row: index + 1, nonemptyColumnIndices }); }
  });
  const absentChildTargets = { references: 0, findings: [] as { row: number; targetRow: number; referenceIndex?: number }[] };
  const edges: CombinedRelationEdge[] = [], budget = createReferenceValueBudget();
  sourceCsv.rows.slice(1).forEach((row, index) => {
    const decoded = decodeReferenceValues(row, columns, checked.referencePolicy, budget);
    if (decoded.issue) return;
    for (const [ordinal, tuple] of decoded.tuples.entries()) {
      const found = resolveSharedResourceRow(target, tuple);
      if (found && !found.emitted && target.summary) {
        absentChildTargets.references++;
        if (absentChildTargets.findings.length < 20) absentChildTargets.findings.push({ row: sourceRow(index + 1), targetRow: found.targetRow,
          ...(checked.referencePolicy?.referenceValues ? { referenceIndex: ordinal + 1 } : {}) });
      }
      if (!found?.emitted) continue;
      if (edges.length >= 100000) throw new Error('Shared relationship exceeds 100000 occurrence references');
      edges.push({ sourceIRI: rowSubjectIRIFromRow(source.definition, row), targetIRI: rowSubjectIRIFromRow(target.definition, targetContext.csv.rows[found.targetRow]),
        propertyIRI: property.iri, row: sourceRow(index + 1), columnIndices: [...columns],
        ...(checked.referencePolicy?.referenceValues ? { referenceIndex: ordinal + 1 } : {}),
        ...(source.summary ? { sourceNestedResourceKey: source.summary.key } : {}), ...(target.summary ? { targetNestedResourceKey: target.summary.key } : {}) });
    }
  });
  const overlappingSubjects = sourceContext !== targetContext ? [...sourceContext.knownIRIs].filter(iri => targetContext.knownIRIs.has(iri)).length : 0;
  const reasons = [...checked.reasons];
  if (overlappingSubjects && !reasons.includes('overlapping-subjects')) reasons.push('overlapping-subjects');
  if (absentSourceReferences) reasons.push('absent-source-with-reference');
  if (absentChildTargets.references) reasons.push('target-child-absent');
  const assessment = { ...checked, methodVersion: SHARED_RESOURCE_RELATION_VERSION, applicabilityMethodVersion: checked.methodVersion,
    status: absentSourceReferences ? 'constraint-violations' as const : checked.status === 'compatible-within-scope' && overlappingSubjects ? 'needs-modeling' as const : checked.status,
    rowCount: sourceContext.csv.records.length, sourceRows: source.occurrenceRowNumbers.length, targetRows: target.occurrenceRowNumbers.length,
    sourceEntities: source.rowNumbers.length, targetEntities: target.rowNumbers.length, absentSourceRows: sourceContext.csv.records.length - source.occurrenceRowNumbers.length,
    ...(source.summary ? { sourceResource: source.summary } : {}), ...(target.summary ? { targetResource: target.summary } : {}),
    absentSourceReferences, absentSourceFindings, absentChildTargets, overlappingSubjects, reasons,
    examples: checked.examples.map(entry => ({ ...entry, row: sourceRow(entry.row), targetRow: targetRow(entry.targetRow) })), findings: remap(checked.findings),
    ...(checked.constraintFindings ? { constraintFindings: remap(checked.constraintFindings) } : {}),
    ...(checked.typeFindings ? { typeFindings: checked.typeFindings.map(entry => ({ ...entry, row: sourceRow(entry.row), targetRow: targetRow(entry.targetRow) })) } : {}),
    ...(checked.cycleFindings ? { cycleFindings: checked.cycleFindings.map(entry => ({ ...entry, row: sourceRow(entry.row), targetRow: targetRow(entry.targetRow) })) } : {}),
    ...(checked.targetCoverage ? { targetCoverage: { ...checked.targetCoverage, findings: checked.targetCoverage.findings.map(entry => ({ ...entry, targetRow: targetRow(entry.targetRow) })) } } : {}),
    ...(checked.targetCardinality ? { targetCardinality: { ...checked.targetCardinality, findings: checked.targetCardinality.findings.map(entry => ({ ...entry, targetRow: targetRow(entry.targetRow) })) } } : {}) };
  if (Buffer.byteLength(JSON.stringify(assessment)) > SHARED_CHILD_IDENTITY_LIMITS.relationReportBytes) throw new Error('Shared relationship assessment exceeds 512 KiB');
  return { assessment, edges };
}

function inspectLocal(context: SharedResourceContext, input: unknown) {
  const selection = normalizeNestedRelationDefinition(input, context.csv.header.length);
  const source = context.model(selection.sourceKey), target = context.model(selection.targetKey);
  const identifiers = target.definition.columnIndices ?? [target.definition.columnIndex];
  const definition = normalizeNestedRelationDefinition(selection, context.csv.header.length, identifiers.length);
  const ontology = context.models.find(entry => entry.definition.key === (definition.sourceKey ?? definition.targetKey))!.ontology;
  const property = ontology.properties.find(entry => entry.iri === definition.propertyIRI);
  if (!property) throw new Error('Choose a relationship property from the retained ontology');
  // Same-row reads the target's actual columns at the source occurrence. It
  // needs no synthetic columns or copied records, even at the column limit.
  // Same-row array policies are refused by the definition normalizer.
  const sourceCsv = source.occurrenceCsv, columns = definition.reference.mode === 'columns' ? definition.reference.columnIndices : identifiers;
  const result = inspectEndpoints(context, source, context, target, sourceCsv, columns, property, definition.referencePolicy,
    { source: ontology.hierarchy, target: ontology.hierarchy }, definition.sourceKey === definition.targetKey, definition.reference.mode === 'columns');
  const targetOccurrences = new Set(target.occurrenceRowNumbers);
  const missingSameRowTargets = definition.reference.mode === 'same-row' ? source.occurrenceRowNumbers.filter(row => !targetOccurrences.has(row)) : [];
  const missingSameRows = new Set(missingSameRowTargets);
  const assessment = { ...result.assessment, methodVersion: SHARED_NESTED_RELATION_VERSION, definition,
    ...(missingSameRowTargets.length ? { status: 'needs-modeling' as const, reasons: [...result.assessment.reasons, 'same-row-target-child-absent'] } : {}),
    sameRowAbsentTargets: { occurrences: missingSameRowTargets.length, findings: missingSameRowTargets.slice(0, 20).map(row => ({ row })) },
    sourceModel: { ...(definition.sourceKey ? { key: definition.sourceKey } : {}), definition: source.definition },
    targetModel: { ...(definition.targetKey ? { key: definition.targetKey } : {}), definition: target.definition } };
  if (Buffer.byteLength(JSON.stringify(assessment)) > SHARED_CHILD_IDENTITY_LIMITS.relationReportBytes) throw new Error('Shared local relationship assessment exceeds 512 KiB');
  return { assessment, edges: result.edges.filter(edge => !missingSameRows.has(edge.row)).map(edge => ({ ...edge, columnIndices: definition.reference.mode === 'same-row' ? [...identifiers] : edge.columnIndices, nestedRelationKey: definition.key })) };
}
export function inspectSharedNestedRelation(csv: ParsedCsv, root: RowSubjectDefinition, models: SharedNestedResourceInput[], input: unknown) {
  return inspectLocal(createSharedResourceContext(csv, root, models), input).assessment;
}
export function materializeSharedNestedRelations(csv: ParsedCsv, root: RowSubjectDefinition, models: SharedNestedResourceInput[], inputs: NestedRelationDefinition[]) {
  if (!Array.isArray(inputs) || inputs.length > 8) throw new Error('At most eight shared nested relationships');
  if (!inputs.length) return [];
  const definitions = inputs.map(input => normalizeNestedRelationDefinition(input, csv.header.length)).sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  if (new Set(definitions.map(entry => entry.key)).size !== definitions.length || new Set(definitions.map(nestedRelationSelectionKey)).size !== definitions.length) throw new Error('Distinct shared relationship keys and selections required');
  const context = createSharedResourceContext(csv, root, models);
  let occurrences = 0;
  return definitions.map(definition => {
    const result = inspectLocal(context, definition);
    if (result.assessment.status !== 'compatible-within-scope') throw new Error('Shared relationship no longer passes: ' + definition.key);
    occurrences += result.edges.length;
    if (occurrences > 100000) throw new Error('Shared relationships exceed 100000 occurrence references');
    return { ...result, quads: result.edges.map(edge => DataFactory.quad(DataFactory.namedNode(edge.sourceIRI), DataFactory.namedNode(edge.propertyIRI), DataFactory.namedNode(edge.targetIRI))) };
  });
}
export function inspectSharedCrossDatasetRelation(sourceInput: SharedDatasetModel, columnIndex: number, property: Property, columnIndices: unknown,
  targetInput: SharedDatasetModel, policy?: unknown, reasoning?: OntologyReasoningPair) {
  const sourceContext = createSharedResourceContext(sourceInput.csv, sourceInput.definition, sourceInput.models), targetContext = createSharedResourceContext(targetInput.csv, targetInput.definition, targetInput.models);
  return inspectSharedCrossDatasetContexts(sourceContext, sourceInput.key, columnIndex, property, columnIndices, targetContext, targetInput.key, policy, reasoning);
}
/** Reuse already checked call-local contexts under the caller's source/target
 * ownership. This is not a serialized context or an authorization shortcut. */
export function inspectSharedCrossDatasetContexts(sourceContext: SharedResourceContext, sourceKey: string | undefined, columnIndex: number, property: Property,
  columnIndices: unknown, targetContext: SharedResourceContext, targetKey: string | undefined, policy?: unknown, reasoning?: OntologyReasoningPair) {
  const source = sourceContext.model(sourceKey), target = targetContext.model(targetKey);
  const columns = rowReferenceColumns(sourceContext.csv, target.definition, columnIndex, columnIndices);
  return inspectEndpoints(sourceContext, source, targetContext, target, source.occurrenceCsv, columns, property, policy, reasoning, false, true).assessment;
}
