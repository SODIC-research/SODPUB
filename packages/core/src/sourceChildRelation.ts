import type { ParsedCsv } from './csv.js';
import type { inspectOntology } from './ontologyInspection.js';
import type { OntologyReasoningPair } from './ontologyHierarchy.js';
import type { NestedResourceInput } from './nestedResources.js';
import { nestedResourceTargetView, inspectTargetChildRelation, type TargetRelationAssessment } from './nestedResourceTarget.js';
import { explainNestedResourcePresenceRow } from './nestedPresenceRow.js';
import { inspectRowRelation, rowIdentifierKey, rowReferenceColumns, type ReferencePolicy } from './rowRelations.js';
import { decodeReferenceValues, createReferenceValueBudget, selectReferenceValue } from './referenceValues.js';
import { previewRowSubjects, rowSubjectClassesForRow, rowSubjectIRIFromRow, type RowSubjectDefinition } from './rowSubjectModel.js';

export const SOURCE_CHILD_RELATION_VERSION = 'sodpub-source-child-relation-check-1';
export const sourceChildRelationMethodVersion = (policy?: ReferencePolicy) => policy?.referenceValues ? 'sodpub-source-child-relation-check-2' : SOURCE_CHILD_RELATION_VERSION;
export type CrossDatasetTarget = { csv: ParsedCsv; definition: RowSubjectDefinition; nestedResource?: { key: string; models: NestedResourceInput[] } };

/** Inspect emitted child sources against a separate primary or child model.
 * Projected indices never escape as original source-row numbers. */
export function inspectSourceChildRelation(csv: ParsedCsv, root: RowSubjectDefinition, models: NestedResourceInput[], key: string,
  columnIndex: number, property: ReturnType<typeof inspectOntology>['properties'][number], columnIndices: unknown, target: CrossDatasetTarget, policy?: unknown, reasoning?: OntologyReasoningPair): TargetRelationAssessment {
  const source = nestedResourceTargetView(csv, root, models, key);
  const targetChild = target.nestedResource ? nestedResourceTargetView(target.csv, target.definition, target.nestedResource.models, target.nestedResource.key) : undefined;
  const targetModel = previewRowSubjects(target.csv, target.definition);
  if (!targetModel.valid) throw new Error('Current target primary row model required');
  const checked: TargetRelationAssessment = target.nestedResource ? inspectTargetChildRelation(source.csv, source.definition, columnIndex, property, columnIndices,
    { csv: target.csv, definition: target.definition, models: target.nestedResource.models, key: target.nestedResource.key }, policy, reasoning)
    : inspectRowRelation(source.csv, source.definition, columnIndex, property, columnIndices, { csv: target.csv, definition: target.definition }, policy, reasoning);
  const columns = rowReferenceColumns(csv, targetChild?.definition ?? targetModel.definition, columnIndex, columnIndices);
  const present = new Set(source.rowNumbers), absentSourceFindings: { row: number; nonemptyColumnIndices: number[] }[] = [];
  let absentSourceReferences = 0;
  csv.rows.slice(1).forEach((row, index) => {
    if (present.has(index + 1)) return;
    const nonemptyColumnIndices = columns.filter(column => row[column] !== '');
    if (nonemptyColumnIndices.length) { absentSourceReferences++; if (absentSourceFindings.length < 20) absentSourceFindings.push({ row: index + 1, nonemptyColumnIndices }); }
  });
  const targetIRIs = targetChild?.knownIRIs ?? new Set(target.csv.rows.slice(1).map(row => rowSubjectIRIFromRow(targetModel.definition, row)));
  const overlappingSubjects = [...source.knownIRIs].filter(iri => targetIRIs.has(iri)).length;
  const sourceRow = (row: number) => source.rowNumbers[row - 1];
  const remap = <T extends { row: number; firstRow?: number }>(entries: T[]) => entries.map(entry => ({ ...entry, row: sourceRow(entry.row), ...(entry.firstRow === undefined ? {} : { firstRow: sourceRow(entry.firstRow) }) }));
  const reasons = [...checked.reasons];
  if (overlappingSubjects && !reasons.includes('overlapping-subjects')) reasons.push('overlapping-subjects');
  if (absentSourceReferences) reasons.push('absent-source-with-reference');
  return { ...checked, methodVersion: sourceChildRelationMethodVersion(checked.referencePolicy), applicabilityMethodVersion: checked.methodVersion,
    sourceResource: source.summary, rowCount: csv.records.length, sourceRows: source.rowNumbers.length, absentSourceRows: csv.records.length - source.rowNumbers.length,
    absentSourceReferences, absentSourceFindings, overlappingSubjects, reasons,
    status: absentSourceReferences ? 'constraint-violations' : checked.status === 'compatible-within-scope' && overlappingSubjects ? 'needs-modeling' : checked.status,
    examples: remap(checked.examples), findings: remap(checked.findings),
    ...(checked.typeFindings ? { typeFindings: remap(checked.typeFindings) } : {}),
    ...(checked.constraintFindings ? { constraintFindings: remap(checked.constraintFindings) } : {}),
    ...(checked.absentChildTargets ? { absentChildTargets: { ...checked.absentChildTargets, findings: remap(checked.absentChildTargets.findings) } } : {}) };
}

/** Original source rows remain explainable even when no source child exists. */
export function explainSourceChildReference(csv: ParsedCsv, root: RowSubjectDefinition, models: NestedResourceInput[], key: string,
  columnIndex: number, columnIndices: unknown, target: CrossDatasetTarget, rowNumber: number, policy?: ReferencePolicy, referenceIndex?: number) {
  if (!Number.isSafeInteger(rowNumber) || rowNumber < 1 || rowNumber > csv.records.length) throw new Error('Choose an existing original source row');
  const source = nestedResourceTargetView(csv, root, models, key);
  const sourceDefinition = models.find(entry => entry.definition.key === key)!.definition;
  const sourcePresence = explainNestedResourcePresenceRow(csv, sourceDefinition, rowNumber, models.map(entry => entry.definition));
  const targetChild = target.nestedResource ? nestedResourceTargetView(target.csv, target.definition, target.nestedResource.models, target.nestedResource.key) : undefined;
  const targetRoot = previewRowSubjects(target.csv, target.definition);
  if (!targetRoot.valid) throw new Error('Current target primary row model required');
  const targetDefinition = targetChild?.definition ?? targetRoot.definition;
  const columns = rowReferenceColumns(csv, targetDefinition, columnIndex, columnIndices), row = csv.rows[rowNumber];
  const selected = selectReferenceValue(row, columns, policy, referenceIndex), components = selected.components;
  const referenceKey = JSON.stringify(components), identifiers = targetRoot.definition.columnIndices ?? [targetRoot.definition.columnIndex];
  const index = target.csv.rows.slice(1).findIndex(values => rowIdentifierKey(values, identifiers) === referenceKey);
  const targetRow = !sourcePresence.included || index < 0 ? undefined : index + 1;
  const resolution = !sourcePresence.included ? 'source-child-absent' as const : selected.invalid ? 'invalid-reference' as const : components.every(value => value === '') ? 'empty-reference' as const
    : components.some(value => value === '') ? 'incomplete-reference' as const
      : components.some(value => value !== value.trim() || /[\u0000-\u001f\u007f]/u.test(value)) ? 'invalid-reference' as const
        : targetRow === undefined ? 'target-row-missing' as const
          : targetChild && !targetChild.rowNumbers.includes(targetRow) ? 'target-child-absent' as const
            : targetChild ? 'resolved-child' as const : 'resolved-primary' as const;
  const resolved = resolution === 'resolved-child' || resolution === 'resolved-primary';
  let references = 0, firstSourceRow: number | undefined;
  const referenceBudget = createReferenceValueBudget();
  if (resolved) source.rowNumbers.forEach(row => { if (decodeReferenceValues(csv.rows[row], columns, policy, referenceBudget).tuples.some(tuple => JSON.stringify(tuple) === referenceKey)) { references++; firstSourceRow ??= row; } });
  const sourceIRI = sourcePresence.included ? rowSubjectIRIFromRow(source.definition, row) : undefined;
  const knownTargets = targetChild?.knownIRIs ?? new Set(target.csv.rows.slice(1).map(row => rowSubjectIRIFromRow(targetRoot.definition, row)));
  return { row: rowNumber, rowCount: csv.records.length, sourceIRI, sourceClassIRIs: sourcePresence.included ? rowSubjectClassesForRow(source.definition, row) : [],
    ...(selected.list ? { referenceList: selected.list, referenceComponents: components.map(value => value.slice(0, 200)) } : {}),
    sourceResource: source.summary, sourcePresent: sourcePresence.included, sourcePresence,
    absentSourceReference: !sourcePresence.included && columns.some(column => row[column] !== ''), sourceOverlapsTargetEntities: sourceIRI !== undefined && knownTargets.has(sourceIRI), resolution,
    referenceColumns: columns.map(columnIndex => ({ columnIndex, columnName: csv.header[columnIndex], value: row[columnIndex].slice(0, 200), ...(row[columnIndex].length > 200 ? { truncated: true as const } : {}) })),
    targetResource: targetChild?.summary, targetRow,
    targetIRI: resolved ? rowSubjectIRIFromRow(targetDefinition, target.csv.rows[targetRow!]) : undefined,
    targetClassIRIs: resolved ? rowSubjectClassesForRow(targetDefinition, target.csv.rows[targetRow!]) : undefined,
    targetReferenceUse: resolved ? { references, firstSourceRow: firstSourceRow! } : undefined,
    presence: targetRow !== undefined && target.nestedResource ? explainNestedResourcePresenceRow(target.csv, target.nestedResource.models.find(entry => entry.definition.key === target.nestedResource!.key)!.definition, targetRow, target.nestedResource.models.map(entry => entry.definition)) : undefined,
    observationOnly: true as const };
}
