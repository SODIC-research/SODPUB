import type { ReferencePolicy } from './rowRelations.js';

/** Explicit CSV-cell encoding; never inferred from punctuation or identifier values. */
export const REFERENCE_VALUES_VERSION = 'json-arrays-1' as const;
export const REFERENCE_VALUE_LIMITS = Object.freeze({ perRow: 64, cellCodeUnits: 65536, componentCodeUnits: 4096, references: 100000, inputCodeUnits: 64 * 1024 * 1024 });
export const REFERENCE_VALUE_ISSUES = ['invalid-reference-json', 'reference-list-shape', 'reference-list-lengths', 'reference-list-limit', 'reference-list-component', 'duplicate-list-reference'] as const;
export type ReferenceValueIssue = typeof REFERENCE_VALUE_ISSUES[number];
export type ReferenceValueBudget = { references: number; inputCodeUnits: number };
export const createReferenceValueBudget = (): ReferenceValueBudget => ({ references: 0, inputCodeUnits: 0 });
export type DecodedReferences = { tuples: string[][]; issue?: ReferenceValueIssue; referenceIndex?: number };

/** Composite components are zipped in the selected column order, never multiplied.
 * An invalid row contributes no partial edges. The caller reports or rejects it. */
export function decodeReferenceValues(row: string[], columns: number[], policy?: ReferencePolicy, budget?: ReferenceValueBudget): DecodedReferences {
  const cells = columns.map(column => row[column]);
  if (!policy?.referenceValues) return { tuples: cells.every(value => value === '') ? [] : [cells] };
  if (policy.referenceValues !== REFERENCE_VALUES_VERSION) throw new Error('Unsupported reference value encoding');
  if (budget) {
    budget.inputCodeUnits += cells.reduce((sum, value) => sum + value.length, 0);
    if (budget.inputCodeUnits > REFERENCE_VALUE_LIMITS.inputCodeUnits) throw new Error('Reference list analysis exceeds 64 Mi code units of selected cells');
  }
  if (cells.every(value => value === '')) return { tuples: [] };
  if (cells.some(value => value.length > REFERENCE_VALUE_LIMITS.cellCodeUnits)) return { tuples: [], issue: 'reference-list-limit' };
  let arrays: unknown[];
  try { arrays = cells.map(value => JSON.parse(value)); } catch { return { tuples: [], issue: 'invalid-reference-json' }; }
  if (!arrays.every(Array.isArray)) return { tuples: [], issue: 'reference-list-shape' };
  const components = arrays as unknown[][], count = components[0].length;
  if (components.some(values => values.length !== count)) return { tuples: [], issue: 'reference-list-lengths' };
  if (count > REFERENCE_VALUE_LIMITS.perRow) return { tuples: [], issue: 'reference-list-limit' };
  const tuples: string[][] = [], seen = new Set<string>();
  for (let index = 0; index < count; index++) {
    const tuple = components.map(values => values[index]);
    if (tuple.some(value => typeof value !== 'string' || value === '' || value.length > REFERENCE_VALUE_LIMITS.componentCodeUnits)) return { tuples: [], issue: 'reference-list-component', referenceIndex: index + 1 };
    const strings = tuple as string[], key = JSON.stringify(strings);
    if (seen.has(key)) return { tuples: [], issue: 'duplicate-list-reference', referenceIndex: index + 1 };
    seen.add(key); tuples.push(strings);
  }
  if (budget) {
    budget.references += count;
    if (budget.references > REFERENCE_VALUE_LIMITS.references) throw new Error('Reference list analysis exceeds 100000 references');
  }
  return { tuples };
}

/** Explain a selected one-based item without changing the legacy single-value path. */
export function selectReferenceValue(row: string[], columns: number[], policy?: ReferencePolicy, referenceIndex?: number) {
  const decoded = decodeReferenceValues(row, columns, policy);
  if (!policy?.referenceValues) {
    if (referenceIndex !== undefined) throw new Error('Reference item selection requires JSON-array mode');
    return { components: columns.map(column => row[column]), invalid: false, list: undefined };
  }
  const index = referenceIndex ?? 1;
  if (!Number.isSafeInteger(index) || index < 1 || index > REFERENCE_VALUE_LIMITS.perRow || (!decoded.issue && decoded.tuples.length > 0 && index > decoded.tuples.length) || ((decoded.issue || !decoded.tuples.length) && index !== 1)) throw new Error('Choose an existing one-based reference item, or item 1 to explain an empty/invalid row');
  return { components: decoded.tuples[index - 1] ?? columns.map(() => ''), invalid: !!decoded.issue,
    list: { referenceIndex: index, references: decoded.tuples.length, ...(decoded.issue ? { issue: decoded.issue, ...(decoded.referenceIndex ? { invalidReferenceIndex: decoded.referenceIndex } : {}) } : {}) } };
}
