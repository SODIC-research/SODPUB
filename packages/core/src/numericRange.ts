export type NumericRange = { min?: string; max?: string; minInclusive?: boolean; maxInclusive?: boolean };

/** Explicit decimal syntax, without locale guessing or floating-point conversion. */
export function canonicalDecimal(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 500 || value.trim() !== value || !/^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(value)) return null;
  const negative = value.startsWith('-');
  const [whole, fraction = ''] = value.replace(/^[+-]/, '').split('.');
  const integer = whole.replace(/^0+/, '') || '0', decimal = fraction.replace(/0+$/, '');
  return (negative && (integer !== '0' || decimal) ? '-' : '') + integer + (decimal ? '.' + decimal : '');
}

/** Inputs are canonical decimals. Compare digits directly, preserving arbitrary precision. */
function compareDecimals(left: string, right: string): number {
  const leftNegative = left.startsWith('-'), rightNegative = right.startsWith('-');
  if (leftNegative !== rightNegative) return leftNegative ? -1 : 1;
  const [li, lf = ''] = left.replace(/^-/, '').split('.'), [ri, rf = ''] = right.replace(/^-/, '').split('.');
  const length = Math.max(lf.length, rf.length), l = lf.padEnd(length, '0'), r = rf.padEnd(length, '0');
  const comparison = li.length !== ri.length ? Math.sign(li.length - ri.length) : li !== ri ? (li < ri ? -1 : 1) : l === r ? 0 : l < r ? -1 : 1;
  return leftNegative ? -comparison : comparison;
}

export function normalizeNumericRange(value: unknown): NumericRange {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.keys(value).some(k => !['min', 'max', 'minInclusive', 'maxInclusive'].includes(k))) throw new Error('Invalid numeric range');
  const input = value as NumericRange;
  if (input.min === undefined && input.max === undefined) throw new Error('A numeric range needs at least one bound');
  for (const [bound, inclusive] of [['min', 'minInclusive'], ['max', 'maxInclusive']] as const) {
    if (input[inclusive] !== undefined && (typeof input[inclusive] !== 'boolean' || input[bound] === undefined)) throw new Error('Invalid numeric range inclusivity');
  }
  const min = input.min === undefined ? undefined : canonicalDecimal(input.min), max = input.max === undefined ? undefined : canonicalDecimal(input.max);
  if (min === null || max === null) throw new Error('Numeric bounds require decimal strings of at most 500 characters');
  if (min !== undefined && max !== undefined) {
    const order = compareDecimals(min, max);
    if (order > 0 || (order === 0 && (input.minInclusive === false || input.maxInclusive === false))) throw new Error('Numeric range is empty or reversed');
  }
  return { ...(min === undefined ? {} : { min }), ...(max === undefined ? {} : { max }),
    ...(input.minInclusive === false ? { minInclusive: false } : {}), ...(input.maxInclusive === false ? { maxInclusive: false } : {}) };
}

/** The range must have been validated and canonicalized. Invalid/empty cells never match. */
export function numericRangeMatches(value: unknown, range: NumericRange): boolean {
  const decimal = canonicalDecimal(value);
  if (decimal === null) return false;
  if (range.min !== undefined) {
    const order = compareDecimals(decimal, range.min);
    if (order < 0 || (order === 0 && range.minInclusive === false)) return false;
  }
  if (range.max !== undefined) {
    const order = compareDecimals(decimal, range.max);
    if (order > 0 || (order === 0 && range.maxInclusive === false)) return false;
  }
  return true;
}
