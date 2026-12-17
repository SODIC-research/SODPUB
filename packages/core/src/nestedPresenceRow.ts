import { canonicalDecimal } from './numericRange.js';
import type { ParsedCsv } from './csv.js';
import { normalizeNestedResourceDefinition, type NestedResourceDefinition } from './nestedResourceDefinition.js';
import { nestedResourceAncestors } from './nestedResourceHierarchy.js';
import { isConditionalNestedPresence, isExpressionNestedPresence, nestedPresenceMatches, nestedPresenceConditionMatches, type NestedResourcePresence, type NestedPresenceCondition } from './nestedPresence.js';
import { nestedPresenceExpressionNodes, nestedPresenceExpressionResults } from './nestedPresenceExpression.js';

function cell(csv: ParsedCsv, row: string[], columnIndex: number) {
  const value = row[columnIndex];
  return { columnIndex, columnName: csv.header[columnIndex], value: value.slice(0, 200), nonempty: value !== '', ...(value.length > 200 ? { truncated: true as const } : {}) };
}
function explain(csv: ParsedCsv, row: string[], presence?: NestedResourcePresence) {
  const leaves: { condition: NestedPresenceCondition; expressionPath?: number[] }[] = isConditionalNestedPresence(presence) ? presence.conditions.map(condition => ({ condition }))
    : isExpressionNestedPresence(presence) ? nestedPresenceExpressionNodes(presence.expression).flatMap(entry => entry.expression.operator === 'condition' ? [{ condition: entry.expression.condition, expressionPath: entry.path }] : []) : [];
  return { ...(presence ? { presence } : {}), matched: !presence || nestedPresenceMatches(presence, row),
    conditions: leaves.map((entry, conditionIndex) => {
      const value = row[entry.condition.columnIndex];
      return { conditionIndex, ...entry, ...cell(csv, row, entry.condition.columnIndex), matched: nestedPresenceConditionMatches(entry.condition, row),
        ...(entry.condition.numericRange ? { numericStatus: value === '' ? 'empty' as const : canonicalDecimal(value) === null ? 'invalid' as const : 'valid' as const } : {}) };
    }),
    ...(presence && 'columnIndices' in presence ? { nonemptyColumns: presence.columnIndices.map(columnIndex => cell(csv, row, columnIndex)) } : {}),
    ...(isExpressionNestedPresence(presence) ? { expressionResults: nestedPresenceExpressionResults(presence.expression, row) } : {}) };
}
/** Read-only row explanation. The API separately binds it to a rechecked full assessment. */
export function explainNestedResourcePresenceRow(csv: ParsedCsv, input: unknown, rowNumber: number, models: NestedResourceDefinition[] = []) {
  if (!Number.isSafeInteger(rowNumber) || rowNumber < 1 || rowNumber > csv.records.length) throw new Error('Choose an existing one-based source data row');
  const definition = normalizeNestedResourceDefinition(input, csv.header.length), row = csv.rows[rowNumber];
  const chain = nestedResourceAncestors(definition, models, csv.header.length);
  let inherited = true;
  const ancestors = chain.map(ancestor => {
    const evaluation = explain(csv, row, ancestor.presence); inherited = inherited && evaluation.matched;
    return { key: ancestor.key, ...evaluation, effectivePresent: inherited };
  });
  const own = explain(csv, row, definition.presence), included = inherited && own.matched;
  const literalCells = definition.assignments.map(assignment => ({ ...cell(csv, row, assignment.columnIndex), propertyIRI: assignment.propertyIRI }));
  const numericInvalidValues = [own, ...ancestors].reduce((total, evaluation) => total + evaluation.conditions.filter(condition => condition.numericStatus === 'invalid').length, 0);
  return { row: rowNumber, rowCount: csv.records.length, key: definition.key, own, ancestors, inheritedPresent: inherited, included,
    missingAncestorKeys: ancestors.filter(ancestor => !ancestor.effectivePresent).map(ancestor => ancestor.key), literalCells, numericInvalidValues,
    excludedNonemptyValues: included ? 0 : literalCells.filter(entry => entry.nonempty).length, observationOnly: true as const };
}
