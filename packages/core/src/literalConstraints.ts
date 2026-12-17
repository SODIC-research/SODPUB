import type { ParsedCsv } from './csv.js';
import { normalizeLiteralLexicalRules, inspectLiteralLexicalValue, type LiteralLexicalRules } from './literalLexical.js';
import { normalizeLiteralLengthRange, literalCodePointLength, type LiteralLengthRange } from './literalLength.js';
import { canonicalDecimal, normalizeNumericRange, numericRangeMatches, type NumericRange } from './numericRange.js';

export const LITERAL_CONSTRAINT_VERSION = 'sodpub-literal-constraints-1';
export const NUMERIC_LITERAL_CONSTRAINT_VERSION = 'sodpub-literal-constraints-2';
export const ALLOWED_LITERAL_CONSTRAINT_VERSION = 'sodpub-literal-constraints-3';
export const LENGTH_LITERAL_CONSTRAINT_VERSION = 'sodpub-literal-constraints-4';
export const LEXICAL_LITERAL_CONSTRAINT_VERSION = 'sodpub-literal-constraints-5';
export type LiteralValuePolicy = { required?: boolean; uniqueValues?: boolean; numericRange?: NumericRange; allowedValues?: string[]; lengthRange?: LiteralLengthRange; lexicalRules?: LiteralLexicalRules };
export const literalConstraintMethodVersion = (policy: LiteralValuePolicy) => policy.lexicalRules ? 'sodpub-ontology-applicability-12' : policy.lengthRange ? 'sodpub-ontology-applicability-11' : policy.allowedValues ? 'sodpub-ontology-applicability-10' : policy.numericRange ? 'sodpub-ontology-applicability-9' : 'sodpub-ontology-applicability-8';
/** Exact lexical choices: sort the set without rewriting any entry. */
export function normalizeAllowedLiteralValues(value: unknown): string[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 100 || Array.from(value).some(v => typeof v !== 'string' || v.length < 1 || v.length > 500)
    || new Set(value).size !== value.length) throw new Error('Allowed values require 1 to 100 distinct nonempty strings of at most 500 characters');
  return [...value].sort();
}
/** Disabled flags are omitted; an omitted policy preserves legacy assessments. */
export function normalizeLiteralValuePolicy(value: unknown): LiteralValuePolicy | undefined {
  if (value === undefined) return undefined;
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.entries(value).some(([key, flag]) => !['required', 'uniqueValues', 'numericRange', 'allowedValues', 'lengthRange', 'lexicalRules'].includes(key) || (['required', 'uniqueValues'].includes(key) && typeof flag !== 'boolean'))) throw new Error('Invalid literal value policy');
  const input = value as LiteralValuePolicy;
  const numericRange = input.numericRange === undefined ? undefined : normalizeNumericRange(input.numericRange);
  const allowedValues = input.allowedValues === undefined ? undefined : normalizeAllowedLiteralValues(input.allowedValues);
  const lengthRange = input.lengthRange === undefined ? undefined : normalizeLiteralLengthRange(input.lengthRange);
  const lexicalRules = input.lexicalRules === undefined ? undefined : normalizeLiteralLexicalRules(input.lexicalRules);
  return input.required || input.uniqueValues || numericRange || allowedValues || lengthRange || lexicalRules ? { ...(input.required ? { required: true } : {}), ...(input.uniqueValues ? { uniqueValues: true } : {}), ...(numericRange ? { numericRange } : {}), ...(allowedValues ? { allowedValues } : {}), ...(lengthRange ? { lengthRange } : {}), ...(lexicalRules ? { lexicalRules } : {}) } : undefined;
}
export function isCanonicalLiteralValuePolicy(value: unknown): boolean {
  try { return JSON.stringify(value) === JSON.stringify(normalizeLiteralValuePolicy(value)); } catch { return false; }
}
export function inspectLiteralConstraints(csv: ParsedCsv, columnIndex: number, policy: LiteralValuePolicy) {
  if (!Number.isInteger(columnIndex) || columnIndex < 0 || columnIndex >= csv.header.length) throw new Error('Invalid column index');
  const rule = normalizeLiteralValuePolicy(policy);
  const firstRows = new Map<string, number>(), duplicatedValues = new Set<string>();
  let missingRequired = 0, duplicateRows = 0;
  let invalidNumericValues = 0, outsideNumericRange = 0;
  const allowed = rule?.allowedValues ? new Set(rule.allowedValues) : undefined;
  let disallowedValues = 0;
  let tooShortValues = 0, tooLongValues = 0;
  let invalidCharacterValues = 0, missingPrefixValues = 0, missingSuffixValues = 0, outerWhitespaceValues = 0;
  const findings: Array<{ row: number; reason: 'required-value-missing' | 'duplicate-value' | 'numeric-value-unassessed' | 'numeric-value-outside-range' | 'value-not-allowed' | 'value-too-short' | 'value-too-long' | 'invalid-characters' | 'missing-prefix' | 'missing-suffix' | 'outer-whitespace'; firstRow?: number; length?: number }> = [];
  csv.rows.slice(1).forEach((row, i) => {
    const value = row[columnIndex], rowNumber = i + 1;
    if (value === '') {
      if (rule?.required) {
        missingRequired++;
        if (findings.length < 20) findings.push({ row: rowNumber, reason: 'required-value-missing' });
      }
      return; // Missing cells do not participate in lexical uniqueness.
    }
    if (rule?.uniqueValues) {
      const firstRow = firstRows.get(value);
      if (firstRow !== undefined) {
        duplicateRows++; duplicatedValues.add(value);
        if (findings.length < 20) findings.push({ row: rowNumber, reason: 'duplicate-value', firstRow });
      } else firstRows.set(value, rowNumber);
    }
    if (rule?.numericRange) {
      if (canonicalDecimal(value) === null) {
        invalidNumericValues++;
        if (findings.length < 20) findings.push({ row: rowNumber, reason: 'numeric-value-unassessed' });
      } else if (!numericRangeMatches(value, rule.numericRange)) {
        outsideNumericRange++;
        if (findings.length < 20) findings.push({ row: rowNumber, reason: 'numeric-value-outside-range' });
      }
    }
    if (allowed && !allowed.has(value)) {
      disallowedValues++;
      if (findings.length < 20) findings.push({ row: rowNumber, reason: 'value-not-allowed' });
    }
    if (rule?.lengthRange) {
      const length = literalCodePointLength(value);
      if (rule.lengthRange.min !== undefined && length < rule.lengthRange.min) {
        tooShortValues++; if (findings.length < 20) findings.push({ row: rowNumber, reason: 'value-too-short', length });
      }
      if (rule.lengthRange.max !== undefined && length > rule.lengthRange.max) {
        tooLongValues++; if (findings.length < 20) findings.push({ row: rowNumber, reason: 'value-too-long', length });
      }
    }
    if (rule?.lexicalRules) {
      const lexical = inspectLiteralLexicalValue(value, rule.lexicalRules);
      if (lexical.invalidCharacters) { invalidCharacterValues++; if (findings.length < 20) findings.push({ row: rowNumber, reason: 'invalid-characters' }); }
      if (lexical.missingPrefix) { missingPrefixValues++; if (findings.length < 20) findings.push({ row: rowNumber, reason: 'missing-prefix' }); }
      if (lexical.missingSuffix) { missingSuffixValues++; if (findings.length < 20) findings.push({ row: rowNumber, reason: 'missing-suffix' }); }
      if (lexical.outerWhitespace) { outerWhitespaceValues++; if (findings.length < 20) findings.push({ row: rowNumber, reason: 'outer-whitespace' }); }
    }
  });
  return { missingRequired, duplicateRows, duplicatedValues: duplicatedValues.size,
    ...(rule?.numericRange ? { invalidNumericValues, outsideNumericRange } : {}), ...(allowed ? { disallowedValues } : {}), ...(rule?.lengthRange ? { tooShortValues, tooLongValues } : {}),
    ...(rule?.lexicalRules ? { invalidCharacterValues, missingPrefixValues, missingSuffixValues, outerWhitespaceValues } : {}), findings };
}
export const hasLiteralConstraintViolations = (report: ReturnType<typeof inspectLiteralConstraints> | undefined) =>
  Boolean(report && (report.missingRequired || report.duplicateRows || report.invalidNumericValues || report.outsideNumericRange || report.disallowedValues || report.tooShortValues || report.tooLongValues
    || report.invalidCharacterValues || report.missingPrefixValues || report.missingSuffixValues || report.outerWhitespaceValues));
