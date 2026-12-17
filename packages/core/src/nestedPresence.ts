import { canonicalDecimal } from './numericRange.js';
import { normalizeNestedPresenceCondition as normalizeCondition, nestedPresenceConditionMatches, type NestedPresenceCondition } from './nestedPresenceCondition.js';
import { normalizeNestedPresenceExpression, nestedPresenceExpressionMatches, nestedPresenceExpressionNodes, nestedPresenceExpressionResults, type NestedPresenceExpression } from './nestedPresenceExpression.js';
export { nestedPresenceConditionMatches } from './nestedPresenceCondition.js';
export type { NestedPresenceCondition } from './nestedPresenceCondition.js';
export type ConditionalNestedPresence = { mode: 'all-conditions' | 'any-conditions'; conditions: NestedPresenceCondition[] };
export type NonemptyNestedPresence = { mode: 'any-nonempty' | 'all-nonempty'; columnIndices: number[] };
export type ExpressionNestedPresence = { mode: 'expression'; expression: NestedPresenceExpression };
export type NestedResourcePresence = NonemptyNestedPresence | ConditionalNestedPresence | ExpressionNestedPresence;
export const isConditionalNestedPresence = (presence?: NestedResourcePresence): presence is ConditionalNestedPresence => presence?.mode === 'all-conditions' || presence?.mode === 'any-conditions';
export const isExpressionNestedPresence = (presence?: NestedResourcePresence): presence is ExpressionNestedPresence => presence?.mode === 'expression';
export function normalizeNestedResourcePresence(value: unknown, columns: number): NestedResourcePresence | undefined {
  if (value === undefined) return undefined;
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid child presence rule');
  const input = value as Record<string, unknown>;
  if (input.mode === 'expression') {
    if (Object.keys(input).some(key => !['mode', 'expression'].includes(key))) throw new Error('Invalid child expression presence fields');
    return { mode: 'expression', expression: normalizeNestedPresenceExpression(input.expression, columns) };
  }
  if (input.mode === 'all-conditions' || input.mode === 'any-conditions') {
    if (Object.keys(input).some(key => !['mode', 'conditions'].includes(key)) || !Array.isArray(input.conditions) || input.conditions.length < 1 || input.conditions.length > 4) throw new Error('Choose one to four explicit child presence conditions');
    const conditions = Array.from(input.conditions, entry => normalizeCondition(entry, columns)).sort((a, b) => {
      const left = JSON.stringify(a), right = JSON.stringify(b);
      return a.columnIndex - b.columnIndex || (left < right ? -1 : left > right ? 1 : 0);
    });
    if (new Set(conditions.map(entry => JSON.stringify(entry))).size !== conditions.length) throw new Error('Do not repeat equivalent child presence conditions');
    return { mode: input.mode, conditions };
  }
  if (Object.keys(input).some(key => !['mode', 'columnIndices'].includes(key)) || !['any-nonempty', 'all-nonempty'].includes(input.mode as string) || !Array.isArray(input.columnIndices)
    || input.columnIndices.length < 1 || input.columnIndices.length > 8
    || Array.from(input.columnIndices).some(index => !Number.isInteger(index) || index < 0 || index >= columns)
    || new Set(input.columnIndices).size !== input.columnIndices.length) throw new Error('Choose one to eight distinct presence columns and any/all nonempty mode');
  return { mode: input.mode as NonemptyNestedPresence['mode'], columnIndices: [...input.columnIndices].sort((a, b) => a - b) };
}
/** Call with normalized definitions and parsed rows; never rewrite lexical values. */
export function nestedPresenceMatches(presence: NestedResourcePresence, row: string[]): boolean {
  if (isExpressionNestedPresence(presence)) return nestedPresenceExpressionMatches(presence.expression, row);
  if (isConditionalNestedPresence(presence)) return presence.mode === 'all-conditions'
    ? presence.conditions.every(entry => nestedPresenceConditionMatches(entry, row)) : presence.conditions.some(entry => nestedPresenceConditionMatches(entry, row));
  return presence.mode === 'any-nonempty' ? presence.columnIndices.some(index => row[index] !== '') : presence.columnIndices.every(index => row[index] !== '');
}
/** Inspect all numeric conditions, even when another AND/OR operand decides a row. */
export function inspectNestedPresenceConditions(presence: NestedResourcePresence | undefined, rows: string[][]) {
  if (!isConditionalNestedPresence(presence) && !isExpressionNestedPresence(presence)) return undefined;
  const expressionNodes = isExpressionNestedPresence(presence) ? nestedPresenceExpressionNodes(presence.expression) : undefined;
  const leafConditions: (NestedPresenceCondition & { expressionPath?: number[] })[] = isConditionalNestedPresence(presence) ? presence.conditions : expressionNodes!.flatMap(entry => entry.expression.operator === 'condition' ? [{ ...entry.expression.condition, expressionPath: entry.path }] : []);
  const conditions = leafConditions.map(condition => ({ ...condition, matchedRows: 0,
    ...(condition.numericRange ? { numericInvalidValues: 0, numericEmptyValues: 0 } : {}) }));
  const nodeCounts = expressionNodes?.map(entry => ({ path: entry.path, operator: entry.expression.operator, matchedRows: 0 }));
  let numericInvalidRows = 0, numericInvalidValues = 0, numericEmptyValues = 0;
  const numericFindings: { row: number; conditionIndex: number; columnIndex: number; value: string; truncated?: true; expressionPath?: number[] }[] = [];
  rows.forEach((row, index) => {
    if (isExpressionNestedPresence(presence)) nestedPresenceExpressionResults(presence.expression, row).forEach((entry, i) => { if (entry.matched) nodeCounts![i].matchedRows++; });
    let invalid = false;
    conditions.forEach((condition, conditionIndex) => {
      if (nestedPresenceConditionMatches(condition, row)) condition.matchedRows++;
      if (condition.numericRange === undefined) return;
      const value = row[condition.columnIndex];
      if (value === '') { numericEmptyValues++; condition.numericEmptyValues!++; }
      else if (canonicalDecimal(value) === null) {
        invalid = true; numericInvalidValues++; condition.numericInvalidValues!++;
        if (numericFindings.length < 20) numericFindings.push({ row: index + 1, conditionIndex, columnIndex: condition.columnIndex, value: value.slice(0, 200), ...(value.length > 200 ? { truncated: true } : {}), ...(condition.expressionPath ? { expressionPath: condition.expressionPath } : {}) });
      }
    });
    if (invalid) numericInvalidRows++;
  });
  return { conditions, numericInvalidRows, numericInvalidValues, numericEmptyValues, numericFindings,
    ...(nodeCounts ? { expression: { matchedRows: nodeCounts[0].matchedRows, nodes: nodeCounts } } : {}) };
}
