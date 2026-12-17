import type { ParsedCsv } from './csv.js';
import type { RowSubjectDefinition } from './rowSubjectModel.js';
import { rowSubjectIRIFromRow, rowSubjectClassesForRow } from './rowSubjectModel.js';
import { explainNestedResourcePresenceRow } from './nestedPresenceRow.js';
import { createSharedResourceContext, resolveSharedResourceRow, type SharedResourceContext, type SharedResourceView } from './sharedResourceContext.js';
import type { SharedNestedResourceInput } from './sharedNestedResources.js';
import { normalizeNestedRelationDefinition } from './nestedRelationDefinition.js';
import { rowReferenceColumns, normalizeReferencePolicy, type ReferencePolicy } from './rowRelations.js';
import { decodeReferenceValues, selectReferenceValue, createReferenceValueBudget } from './referenceValues.js';
import type { SharedDatasetModel } from './sharedResourceRelations.js';
import { SHARED_CHILD_IDENTITY_LIMITS } from './sharedChildIdentityProtocol.js';

export const SHARED_RESOURCE_EXPLANATION_VERSION = 'sodpub-shared-resource-explanation-1' as const;
function rowRequired(context: SharedResourceContext, row: number) {
  if (!Number.isSafeInteger(row) || row < 1 || row > context.csv.records.length) throw new Error('Choose an existing original source data row');
}
function bounded<T>(value: T): T {
  if (Buffer.byteLength(JSON.stringify(value)) > SHARED_CHILD_IDENTITY_LIMITS.rowExplanationBytes) throw new Error('Shared row explanation exceeds 64 KiB');
  return value;
}
function cell(csv: ParsedCsv, row: string[], columnIndex: number) {
  const name = csv.header[columnIndex], value = row[columnIndex];
  return { columnIndex, columnName: name.slice(0, 120), ...(name.length > 120 ? { columnNameTruncated: true as const } : {}),
    value: value.slice(0, 200), ...(value.length > 200 ? { truncated: true as const } : {}) };
}
function occurrence(context: SharedResourceContext, view: SharedResourceView, rowNumber: number) {
  rowRequired(context, rowNumber);
  const row = context.csv.rows[rowNumber], included = view.occurrenceRowSet.has(rowNumber);
  const columns = view.definition.columnIndices ?? [view.definition.columnIndex];
  const entity = resolveSharedResourceRow(view, columns.map(column => row[column]));
  const ordinary = context.models.map(input => { const { identity: _identity, ...definition } = input.definition; return definition; });
  const presence = view.summary ? explainNestedResourcePresenceRow(context.csv, ordinary.find(input => input.key === view.summary!.key)!, rowNumber, ordinary) : undefined;
  return { row: rowNumber, rowCount: context.csv.records.length, included, shared: view.shared, ...(view.summary ? { resource: view.summary } : {}),
    identityColumns: columns.map(column => cell(context.csv, row, column)),
    ...(included ? { subjectIRI: rowSubjectIRIFromRow(view.definition, row), classIRIs: rowSubjectClassesForRow(view.definition, row),
      representativeRow: entity!.targetRow, occurrences: view.entityOccurrenceCounts.get(rowSubjectIRIFromRow(view.definition, row))! } : {}),
    ...(presence ? { presence } : {}) };
}
/** No review, RDF or data changes. A non-present occurrence stays non-present
 * even when another included row emits the same shared entity. */
export function explainSharedResourceOccurrence(csv: ParsedCsv, root: RowSubjectDefinition, models: SharedNestedResourceInput[], key: string | undefined, rowNumber: number) {
  const context = createSharedResourceContext(csv, root, models);
  return bounded({ schemaVersion: SHARED_RESOURCE_EXPLANATION_VERSION, ...occurrence(context, context.model(key), rowNumber), observationOnly: true as const });
}

function reference(sourceContext: SharedResourceContext, source: SharedResourceView, targetContext: SharedResourceContext, target: SharedResourceView,
  columns: number[], rowNumber: number, policy: ReferencePolicy | undefined, referenceIndex: number | undefined, sameRow: boolean) {
  rowRequired(sourceContext, rowNumber);
  if (sameRow && referenceIndex !== undefined) throw new Error('Same-row links have no list-item ordinal');
  const row = sourceContext.csv.rows[rowNumber], sourcePresent = source.occurrenceRowSet.has(rowNumber);
  const selected = sameRow ? { components: columns.map(column => row[column]), invalid: false, list: undefined } : selectReferenceValue(row, columns, policy, referenceIndex);
  const tuple = selected.components, found = resolveSharedResourceRow(target, tuple);
  const targetPresentHere = !sameRow || target.occurrenceRowSet.has(rowNumber);
  const resolution = !sourcePresent ? 'source-child-absent' as const : selected.invalid ? 'invalid-reference' as const
    : !targetPresentHere ? 'same-row-target-child-absent' as const : tuple.every(value => value === '') ? 'empty-reference' as const
      : tuple.some(value => value === '') ? 'incomplete-reference' as const : tuple.some(value => value !== value.trim() || /[\u0000-\u001f\u007f]/u.test(value)) ? 'invalid-reference' as const
        : !found ? 'target-row-missing' as const : !found.emitted ? 'target-child-absent' as const : target.summary ? 'resolved-child' as const : 'resolved-primary' as const;
  const resolved = resolution === 'resolved-child' || resolution === 'resolved-primary';
  let referenceOccurrences = 0, firstSourceRow: number | undefined;
  const sourceEntities = new Set<string>(), budget = createReferenceValueBudget(), key = JSON.stringify(tuple);
  if (resolved) for (const candidate of source.occurrenceRowNumbers) {
    if (sameRow && !target.occurrenceRowSet.has(candidate)) continue;
    const values = sourceContext.csv.rows[candidate];
    const tuples = sameRow ? [columns.map(column => values[column])] : decodeReferenceValues(values, columns, policy, budget).tuples;
    if (tuples.some(entry => JSON.stringify(entry) === key)) {
      referenceOccurrences++; firstSourceRow ??= candidate; sourceEntities.add(rowSubjectIRIFromRow(source.definition, values));
    }
  }
  return bounded({ schemaVersion: SHARED_RESOURCE_EXPLANATION_VERSION, row: rowNumber, rowCount: sourceContext.csv.records.length, resolution,
    source: occurrence(sourceContext, source, rowNumber), referenceColumns: columns.map(column => cell(sourceContext.csv, row, column)),
    referenceComponents: tuple.map(value => value.slice(0, 200)), ...(selected.list ? { referenceList: selected.list } : {}),
    ...(target.summary ? { targetResource: target.summary } : {}),
    ...(resolved && found ? { target: occurrence(targetContext, target, found.targetRow), targetReferenceUse: { referenceOccurrences, distinctSourceEntities: sourceEntities.size, firstSourceRow } }
      : found && resolution === 'target-child-absent' ? { target: occurrence(targetContext, target, found.targetRow) } : {}),
    absentSourceReference: !sourcePresent && !sameRow && columns.some(column => row[column] !== ''),
    observationOnly: true as const });
}
export function explainSharedCrossDatasetReference(sourceInput: SharedDatasetModel, columnIndex: number, columnIndices: unknown, targetInput: SharedDatasetModel,
  rowNumber: number, policy?: unknown, referenceIndex?: number) {
  const sourceContext = createSharedResourceContext(sourceInput.csv, sourceInput.definition, sourceInput.models), targetContext = createSharedResourceContext(targetInput.csv, targetInput.definition, targetInput.models);
  return explainSharedCrossDatasetContexts(sourceContext, sourceInput.key, columnIndex, columnIndices, targetContext, targetInput.key, rowNumber, policy, referenceIndex);
}
export function explainSharedCrossDatasetContexts(sourceContext: SharedResourceContext, sourceKey: string | undefined, columnIndex: number, columnIndices: unknown,
  targetContext: SharedResourceContext, targetKey: string | undefined, rowNumber: number, policy?: unknown, referenceIndex?: number) {
  const source = sourceContext.model(sourceKey), target = targetContext.model(targetKey);
  const columns = rowReferenceColumns(sourceContext.csv, target.definition, columnIndex, columnIndices);
  return reference(sourceContext, source, targetContext, target, columns, rowNumber, normalizeReferencePolicy(policy), referenceIndex, false);
}
export function explainSharedNestedReference(csv: ParsedCsv, root: RowSubjectDefinition, models: SharedNestedResourceInput[], input: unknown, rowNumber: number, referenceIndex?: number) {
  const context = createSharedResourceContext(csv, root, models), selection = normalizeNestedRelationDefinition(input, csv.header.length);
  const source = context.model(selection.sourceKey), target = context.model(selection.targetKey), identifiers = target.definition.columnIndices ?? [target.definition.columnIndex];
  const definition = normalizeNestedRelationDefinition(selection, csv.header.length, identifiers.length), sameRow = definition.reference.mode === 'same-row';
  return reference(context, source, context, target, definition.reference.mode === 'columns' ? definition.reference.columnIndices : identifiers,
    rowNumber, definition.referencePolicy, referenceIndex, sameRow);
}
