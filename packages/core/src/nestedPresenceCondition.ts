import { normalizeNumericRange, numericRangeMatches, type NumericRange } from './numericRange.js';

export type NestedPresenceCondition = { columnIndex: number } & (
  { equals: string; numericRange?: never; nonempty?: never } |
  { numericRange: NumericRange; equals?: never; nonempty?: never } |
  { nonempty: true; equals?: never; numericRange?: never }
);
export function normalizeNestedPresenceCondition(value: unknown, columns: number): NestedPresenceCondition {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid child presence condition');
  const input = value as Record<string, unknown>;
  const criteria = ['equals', 'numericRange', 'nonempty'].filter(key => input[key] !== undefined);
  if (criteria.length !== 1 || Object.keys(input).some(key => !['columnIndex', criteria[0]].includes(key))
    || !Number.isInteger(input.columnIndex) || (input.columnIndex as number) < 0 || (input.columnIndex as number) >= columns) throw new Error('Choose one explicit criterion and a current column per child presence condition');
  const columnIndex = input.columnIndex as number;
  if (input.numericRange !== undefined) return { columnIndex, numericRange: normalizeNumericRange(input.numericRange) };
  if (input.nonempty !== undefined) {
    if (input.nonempty !== true) throw new Error('A nonempty condition must be enabled');
    return { columnIndex, nonempty: true };
  }
  if (typeof input.equals !== 'string' || input.equals.length > 500) throw new Error('An exact child presence value requires a string of at most 500 characters');
  return { columnIndex, equals: input.equals };
}
export function nestedPresenceConditionMatches(condition: NestedPresenceCondition, row: string[]): boolean {
  const value = row[condition.columnIndex];
  return condition.numericRange !== undefined ? numericRangeMatches(value, condition.numericRange) : condition.nonempty === true ? value !== '' : value === condition.equals;
}
