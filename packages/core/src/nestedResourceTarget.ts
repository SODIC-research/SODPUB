import type { ParsedCsv } from './csv.js';
import type { inspectOntology } from './ontologyInspection.js';
import type { OntologyReasoningPair } from './ontologyHierarchy.js';
import { inspectNestedResource, type NestedResourceInput } from './nestedResources.js';
import { nestedResourceAncestors, orderNestedResourceDefinitions } from './nestedResourceHierarchy.js';
import { nestedResourcePresent } from './nestedResourceDefinition.js';
import { explainNestedResourcePresenceRow } from './nestedPresenceRow.js';
import { inspectRowRelation, rowIdentifierKey, rowReferenceColumns, normalizeReferencePolicy, type ReferencePolicy } from './rowRelations.js';
import { decodeReferenceValues, createReferenceValueBudget, selectReferenceValue } from './referenceValues.js';
import { previewRowSubjects, rowSubjectClassesForRow, rowSubjectDeclaredClasses, rowSubjectIRIFromRow, type RowSubjectDefinition } from './rowSubjectModel.js';

export const TARGET_CHILD_RELATION_VERSION = 'sodpub-target-child-relation-check-1';
export const targetChildRelationMethodVersion = (policy?: ReferencePolicy) => policy?.referenceValues ? 'sodpub-target-child-relation-check-2' : TARGET_CHILD_RELATION_VERSION;
export const validTargetResourceKey = (key: unknown): key is string => typeof key === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(key);
export type TargetResourceSummary = { key: string; classIRI: string; iriPrefix: string; parentKey?: string; depth: number; originalRows: number; emittedRows: number; omittedRows: number;
  emittedEntities?: number; sharedOccurrences?: number };
export type TargetRelationAssessment = ReturnType<typeof inspectRowRelation> & { targetResource?: TargetResourceSummary; absentChildTargets?: { references: number; findings: { row: number; targetRow: number; referenceIndex?: number }[] };
  sourceResource?: TargetResourceSummary; sourceRows?: number; absentSourceRows?: number; absentSourceReferences?: number; absentSourceFindings?: { row: number; nonemptyColumnIndices: number[] }[]; applicabilityMethodVersion?: string };

/** Inspect complete target models, then expose only actually emitted child rows.
 * No target RDF or source data is copied or changed. */
export function nestedResourceTargetView(csv: ParsedCsv, rootInput: RowSubjectDefinition, models: NestedResourceInput[], key: string) {
  if (!validTargetResourceKey(key) || !Array.isArray(models) || !models.length || models.length > 4) throw new Error('Choose a current named child target');
  const root = previewRowSubjects(csv, rootInput);
  if (!root.valid) throw new Error('Current target primary row model required');
  const definitions = orderNestedResourceDefinitions(models.map(entry => entry.definition), csv.header.length);
  if (new Set(definitions.map(entry => entry.key)).size !== definitions.length) throw new Error('Distinct target child model keys required');
  if (!definitions.some(entry => entry.key === key)) throw new Error('Selected target child model unavailable');
  const ontology = models[0].ontology;
  if (models.some(entry => entry.ontology.sourceSha256 !== ontology.sourceSha256 || entry.ontology.baseIRI !== ontology.baseIRI || entry.ontology.hierarchy?.methodVersion !== ontology.hierarchy?.methodVersion)
    || rowSubjectDeclaredClasses(root.definition).some(iri => !ontology.classes.some(entry => entry.iri === iri))) throw new Error('Target child models must use the retained primary ontology');
  const inputs = definitions.map(definition => ({ definition, ontology }));
  const knownIRIs = new Set(csv.rows.slice(1).map(row => rowSubjectIRIFromRow(root.definition, row)));
  let selected: { definition: RowSubjectDefinition; rowNumbers: number[]; summary: TargetResourceSummary } | undefined;
  for (const definition of definitions) {
    const checked = inspectNestedResource(csv, root.definition, ontology, definition, inputs);
    if (checked.status !== 'compatible-within-scope') throw new Error('Target child model no longer passes: ' + definition.key);
    const ancestors = nestedResourceAncestors(definition, definitions, csv.header.length);
    const rowNumbers = csv.rows.slice(1).flatMap((row, index) => nestedResourcePresent(definition, row) && ancestors.every(entry => nestedResourcePresent(entry, row)) ? [index + 1] : []);
    for (const row of rowNumbers) {
      const iri = rowSubjectIRIFromRow(checked.childDefinition, csv.rows[row]);
      if (knownIRIs.has(iri)) throw new Error('Target child IRI overlaps a primary, ancestor or sibling entity');
      knownIRIs.add(iri);
    }
    if (definition.key === key) selected = { definition: checked.childDefinition, rowNumbers,
      summary: { key, classIRI: definition.classIRI, iriPrefix: definition.iriPrefix, ...(definition.parentKey ? { parentKey: definition.parentKey } : {}), depth: ancestors.length + 1,
        originalRows: csv.records.length, emittedRows: rowNumbers.length, omittedRows: csv.records.length - rowNumbers.length } };
  }
  const target = selected!;
  const projected: ParsedCsv = { ...csv, raw: '', rows: [csv.rows[0], ...target.rowNumbers.map(row => csv.rows[row])], records: target.rowNumbers.map(row => csv.records[row - 1]) };
  return { ...target, csv: projected, knownIRIs };
}

/** Reference/cardinality/type findings retain original target CSV row numbers. */
export function inspectTargetChildRelation(csv: ParsedCsv, source: RowSubjectDefinition, columnIndex: number, property: ReturnType<typeof inspectOntology>['properties'][number],
  columnIndices: unknown, target: { csv: ParsedCsv; definition: RowSubjectDefinition; models: NestedResourceInput[]; key: string }, policy?: unknown, reasoning?: OntologyReasoningPair): TargetRelationAssessment {
  const view = nestedResourceTargetView(target.csv, target.definition, target.models, target.key);
  const checked = inspectRowRelation(csv, source, columnIndex, property, columnIndices, { csv: view.csv, definition: view.definition }, policy, reasoning);
  const columns = rowReferenceColumns(csv, view.definition, columnIndex, columnIndices), present = new Set(view.rowNumbers);
  const rootTargets = new Map(target.csv.rows.slice(1).map((row, index) => [rowIdentifierKey(row, target.definition.columnIndices ?? [target.definition.columnIndex]), index + 1]));
  const absentChildTargets = { references: 0, findings: [] as { row: number; targetRow: number; referenceIndex?: number }[] };
  const referencePolicy = normalizeReferencePolicy(policy), referenceBudget = createReferenceValueBudget();
  csv.rows.slice(1).forEach((row, index) => {
    const decoded = decodeReferenceValues(row, columns, referencePolicy, referenceBudget);
    decoded.tuples.forEach((tuple, ordinal) => {
      const originalRow = rootTargets.get(JSON.stringify(tuple));
      if (originalRow !== undefined && !present.has(originalRow)) {
        absentChildTargets.references++;
        if (absentChildTargets.findings.length < 20) absentChildTargets.findings.push({ row: index + 1, targetRow: originalRow, ...(referencePolicy?.referenceValues ? { referenceIndex: ordinal + 1 } : {}) });
      }
    });
  });
  const targetRow = (row: number) => view.rowNumbers[row - 1];
  const canonicalSource = { ...source, iriPrefix: new URL(source.iriPrefix).href };
  const overlappingSubjects = csv.rows.slice(1).filter(row => view.knownIRIs.has(rowSubjectIRIFromRow(canonicalSource, row))).length;
  const reasons = [...checked.reasons];
  if (overlappingSubjects && !reasons.includes('overlapping-subjects')) reasons.push('overlapping-subjects');
  if (absentChildTargets.references) reasons.push('target-child-absent');
  return { ...checked, methodVersion: targetChildRelationMethodVersion(referencePolicy), ...(referencePolicy?.referenceValues ? { applicabilityMethodVersion: checked.methodVersion } : {}), targetResource: view.summary, absentChildTargets, overlappingSubjects,
    status: checked.status === 'compatible-within-scope' && overlappingSubjects ? 'needs-modeling' : checked.status,
    reasons,
    examples: checked.examples.map(entry => ({ ...entry, targetRow: targetRow(entry.targetRow) })),
    ...(checked.typeFindings ? { typeFindings: checked.typeFindings.map(entry => ({ ...entry, targetRow: targetRow(entry.targetRow) })) } : {}),
    ...(checked.targetCoverage ? { targetCoverage: { ...checked.targetCoverage, findings: checked.targetCoverage.findings.map(entry => ({ ...entry, targetRow: targetRow(entry.targetRow) })) } } : {}),
    ...(checked.targetCardinality ? { targetCardinality: { ...checked.targetCardinality, findings: checked.targetCardinality.findings.map(entry => ({ ...entry, targetRow: targetRow(entry.targetRow) })) } } : {}) };
}

/** Explain one exact source reference without changing identifiers or granting a
 * review. The API additionally binds this to the full relationship assessment. */
export function explainTargetChildReference(csv: ParsedCsv, source: RowSubjectDefinition, columnIndex: number, columnIndices: unknown,
  target: { csv: ParsedCsv; definition: RowSubjectDefinition; models: NestedResourceInput[]; key: string }, rowNumber: number, policy?: ReferencePolicy, referenceIndex?: number) {
  if (!Number.isSafeInteger(rowNumber) || rowNumber < 1 || rowNumber > csv.records.length) throw new Error('Choose an existing one-based source data row');
  const sourceModel = previewRowSubjects(csv, source);
  if (!sourceModel.valid) throw new Error('Current source primary row model required');
  const view = nestedResourceTargetView(target.csv, target.definition, target.models, target.key);
  const columns = rowReferenceColumns(csv, view.definition, columnIndex, columnIndices), row = csv.rows[rowNumber];
  const selected = selectReferenceValue(row, columns, policy, referenceIndex), components = selected.components;
  const referenceKey = JSON.stringify(components), identifiers = target.definition.columnIndices ?? [target.definition.columnIndex];
  const targetIndex = target.csv.rows.slice(1).findIndex(values => rowIdentifierKey(values, identifiers) === referenceKey);
  const targetRow = targetIndex < 0 ? undefined : targetIndex + 1;
  const resolution = selected.invalid ? 'invalid-reference' as const : components.every(value => value === '') ? 'empty-reference' as const
    : components.some(value => value === '') ? 'incomplete-reference' as const
      : components.some(value => value !== value.trim() || /[\u0000-\u001f\u007f]/u.test(value)) ? 'invalid-reference' as const
        : targetRow === undefined ? 'target-row-missing' as const
          : view.rowNumbers.includes(targetRow) ? 'resolved-child' as const : 'target-child-absent' as const;
  const definition = target.models.find(entry => entry.definition.key === target.key)!.definition;
  let references = 0, firstSourceRow: number | undefined;
  const referenceBudget = createReferenceValueBudget();
  if (resolution === 'resolved-child') csv.rows.slice(1).forEach((values, index) => {
    if (decodeReferenceValues(values, columns, policy, referenceBudget).tuples.some(tuple => JSON.stringify(tuple) === referenceKey)) { references++; firstSourceRow ??= index + 1; }
  });
  const sourceIRI = rowSubjectIRIFromRow(sourceModel.definition, row);
  return { row: rowNumber, rowCount: csv.records.length, sourceIRI, sourceClassIRIs: rowSubjectClassesForRow(sourceModel.definition, row), resolution,
    ...(selected.list ? { referenceList: selected.list, referenceComponents: components.map(value => value.slice(0, 200)) } : {}),
    sourceOverlapsTargetEntities: view.knownIRIs.has(sourceIRI),
    referenceColumns: columns.map(columnIndex => ({ columnIndex, columnName: csv.header[columnIndex], value: row[columnIndex].slice(0, 200), ...(row[columnIndex].length > 200 ? { truncated: true as const } : {}) })),
    targetResource: view.summary,
    ...(targetRow !== undefined ? { targetRow, ...(resolution === 'resolved-child' ? { targetIRI: rowSubjectIRIFromRow(view.definition, target.csv.rows[targetRow]), targetClassIRIs: rowSubjectClassesForRow(view.definition, target.csv.rows[targetRow]), targetReferenceUse: { references, firstSourceRow: firstSourceRow! } } : {}),
      presence: explainNestedResourcePresenceRow(target.csv, definition, targetRow, target.models.map(entry => entry.definition)) } : {}),
    observationOnly: true as const };
}
