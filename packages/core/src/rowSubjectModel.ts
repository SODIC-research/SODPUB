import type { ParsedCsv } from './csv.js';
import { canonicalDecimal, normalizeNumericRange, numericRangeMatches, type NumericRange } from './numericRange.js';
import { normalizeNestedPresenceExpression, nestedPresenceExpressionMatches, type NestedPresenceExpression } from './nestedPresenceExpression.js';
import { inspectNestedPresenceConditions } from './nestedPresence.js';
import { inspectNamedClassAssignments } from './ontologyDisjointness.js';
import type { NamedRdfsContext } from './ontologyHierarchy.js';

export const ROW_SUBJECT_MODEL_VERSION = 'sodpub-row-subject-model-1';
export const COMPOSITE_ROW_SUBJECT_MODEL_VERSION = 'sodpub-row-subject-model-2';
export const MULTI_CLASS_ROW_SUBJECT_MODEL_VERSION = 'sodpub-row-subject-model-3';
export const CONDITIONAL_ROW_SUBJECT_MODEL_VERSION = 'sodpub-row-subject-model-4';
export type ClassCondition = { columnIndex: number } & ({ equals: string; numericRange?: never } | { equals?: never; numericRange: NumericRange });
export type LegacyConditionalClassRule = ClassCondition & { classIRI: string; and?: ClassCondition[]; expression?: never };
export type ExpressionConditionalClassRule = { classIRI: string; expression: NestedPresenceExpression; columnIndex?: never; equals?: never; numericRange?: never; and?: never };
export type ConditionalClassRule = LegacyConditionalClassRule | ExpressionConditionalClassRule;
export const hasExpressionClassRules = (rules?: ConditionalClassRule[]) => !!rules?.some(r => r.expression !== undefined);
export const hasCompoundClassRules = (rules?: ConditionalClassRule[]) => !!rules?.some(r => r.and !== undefined);
const expressionHasNumeric = (expression: NestedPresenceExpression): boolean => expression.operator === 'condition' ? expression.condition.numericRange !== undefined
  : expression.operator === 'not' ? expressionHasNumeric(expression.operand) : expression.operands.some(expressionHasNumeric);
export const hasNumericClassRules = (rules?: ConditionalClassRule[]) => !!rules?.some(r => r.expression !== undefined ? expressionHasNumeric(r.expression) : [r, ...(r.and ?? [])].some(c => c.numericRange !== undefined));
/** Invalid nonempty numbers cannot become a class match through NOT or another OR branch. */
function invalidExpressionNumber(expression: NestedPresenceExpression, row: string[]): boolean {
  if (expression.operator === 'condition') {
    const condition = expression.condition, value = row[condition.columnIndex];
    return condition.numericRange !== undefined && value !== '' && canonicalDecimal(value) === null;
  }
  return expression.operator === 'not' ? invalidExpressionNumber(expression.operand, row) : expression.operands.some(operand => invalidExpressionNumber(operand, row));
}
export const classRuleMatches = (rule: ConditionalClassRule, row: string[]) => rule.expression !== undefined
  ? !invalidExpressionNumber(rule.expression, row) && nestedPresenceExpressionMatches(rule.expression, row)
  : [rule, ...(rule.and ?? [])].every(c => c.numericRange !== undefined ? numericRangeMatches(row[c.columnIndex], c.numericRange) : row[c.columnIndex] === c.equals);
function normalizeClassCondition(csv: Pick<ParsedCsv, 'header'>, value: Record<string, any>): ClassCondition {
  if (!Number.isInteger(value.columnIndex) || value.columnIndex < 0 || value.columnIndex >= csv.header.length
    || (value.equals !== undefined) === (value.numericRange !== undefined)) throw new Error('Invalid conditional class conditions');
  if (value.numericRange !== undefined) return { columnIndex: value.columnIndex, numericRange: normalizeNumericRange(value.numericRange) };
  if (typeof value.equals !== 'string' || value.equals.length > 500) throw new Error('Invalid conditional class conditions');
  return { columnIndex: value.columnIndex, equals: value.equals };
}
export function conditionalClassMatchReport(rule: ConditionalClassRule, rows: string[][]) {
  if (rule.expression !== undefined) {
    const report = inspectNestedPresenceConditions({ mode: 'expression', expression: rule.expression }, rows)!;
    return { ...rule, matchedRows: rows.reduce((count, row) => count + Number(classRuleMatches(rule, row)), 0),
      numericInvalidRows: report.numericInvalidRows, numericInvalidValues: report.numericInvalidValues, numericEmptyValues: report.numericEmptyValues,
      numericFindings: report.numericFindings, expressionReport: { conditions: report.conditions, ...report.expression! } };
  }
  const numeric = [rule, ...(rule.and ?? [])].filter(c => c.numericRange !== undefined);
  let matchedRows = 0, numericInvalidRows = 0;
  const numericFindings: Array<{ row: number; columnIndex: number; value: string }> = [];
  rows.forEach((row, index) => {
    if (classRuleMatches(rule, row)) matchedRows++;
    let invalid = false;
    for (const condition of numeric) if (canonicalDecimal(row[condition.columnIndex]) === null) {
      invalid = true;
      if (numericFindings.length < 20) numericFindings.push({ row: index + 1, columnIndex: condition.columnIndex, value: (row[condition.columnIndex] ?? '').slice(0, 200) });
    }
    if (invalid) numericInvalidRows++;
  });
  return { ...rule, matchedRows, ...(numeric.length ? { numericInvalidRows, numericFindings } : {}) };
}
export type RowSubjectDefinition = { columnIndex: number; columnIndices?: number[]; iriPrefix: string; ontologyImportId: string; classIRI: string; additionalClassIRIs?: string[]; conditionalClasses?: ConditionalClassRule[] };
export const rowSubjectClasses = (definition: Pick<RowSubjectDefinition, 'classIRI' | 'additionalClassIRIs'>) => [definition.classIRI, ...(definition.additionalClassIRIs ?? [])];
export const rowSubjectDeclaredClasses = (definition: RowSubjectDefinition) => [...new Set([...rowSubjectClasses(definition), ...(definition.conditionalClasses ?? []).map(r => r.classIRI)])];
export const rowSubjectClassesForRow = (definition: Pick<RowSubjectDefinition, 'classIRI' | 'additionalClassIRIs' | 'conditionalClasses'>, row: string[]) =>
  [...new Set([...rowSubjectClasses(definition), ...(definition.conditionalClasses ?? []).filter(r => classRuleMatches(r, row)).map(r => r.classIRI)])];
export function normalizeConditionalClasses(csv: Pick<ParsedCsv, 'header'>, uniformClasses: string[], value: unknown): ConditionalClassRule[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || !value.length || value.length > 8) throw new Error('Choose one to eight conditional class rules');
  const rules = value.map((r): ConditionalClassRule => {
    if (r && typeof r === 'object' && !Array.isArray(r) && r.expression !== undefined) {
      if (Object.keys(r).some(k => !['classIRI', 'expression'].includes(k)) || typeof r.classIRI !== 'string' || !r.classIRI || uniformClasses.includes(r.classIRI)) throw new Error('Invalid expression class rule');
      return { classIRI: r.classIRI, expression: normalizeNestedPresenceExpression(r.expression, csv.header.length) };
    }
    if (!r || typeof r !== 'object' || Array.isArray(r) || Object.keys(r).some(k => !['columnIndex', 'equals', 'numericRange', 'classIRI', 'and'].includes(k))
      || typeof r.classIRI !== 'string' || !r.classIRI || uniformClasses.includes(r.classIRI)) throw new Error('Invalid conditional class rule');
    const conditions: ClassCondition[] = [normalizeClassCondition(csv, r)];
    if (r.and !== undefined) {
      if (!Array.isArray(r.and) || r.and.length < 1 || r.and.length > 3 || r.and.some((c: any) => !c || typeof c !== 'object' || Array.isArray(c)
        || Object.keys(c).some(k => !['columnIndex', 'equals', 'numericRange'].includes(k)))) throw new Error('Invalid compound class conditions');
      conditions.push(...r.and.map((c: Record<string, any>) => normalizeClassCondition(csv, c)));
      if (new Set(conditions.map(c => c.columnIndex)).size !== conditions.length) throw new Error('Compound class conditions require distinct columns');
      conditions.sort((a, b) => a.columnIndex - b.columnIndex);
    }
    return { ...conditions[0], classIRI: r.classIRI, ...(conditions.length > 1 ? { and: conditions.slice(1) } : {}) } as ConditionalClassRule;
  });
  if (new Set([...uniformClasses, ...rules.map(r => r.classIRI)]).size > 4 || new Set(rules.map(r => JSON.stringify(r))).size !== rules.length) throw new Error('Choose at most four distinct classes and do not repeat conditional rules');
  return rules.sort((a, b) => {
    const key = (r: ConditionalClassRule) => r.expression !== undefined ? [r.classIRI, r.expression] : [r.classIRI, r.columnIndex, r.equals, r.and, ...(r.numericRange ? [r.numericRange] : [])];
    const left = JSON.stringify(key(a)), right = JSON.stringify(key(b));
    return left < right ? -1 : left > right ? 1 : 0;
  });
}
export const rowSubjectModelVersion = (definition: RowSubjectDefinition) => hasExpressionClassRules(definition.conditionalClasses) ? 'sodpub-row-subject-model-7' : hasNumericClassRules(definition.conditionalClasses) ? 'sodpub-row-subject-model-6' : hasCompoundClassRules(definition.conditionalClasses) ? 'sodpub-row-subject-model-5' : definition.conditionalClasses !== undefined ? CONDITIONAL_ROW_SUBJECT_MODEL_VERSION : definition.additionalClassIRIs !== undefined ? MULTI_CLASS_ROW_SUBJECT_MODEL_VERSION
  : definition.columnIndices === undefined ? ROW_SUBJECT_MODEL_VERSION : COMPOSITE_ROW_SUBJECT_MODEL_VERSION;
export const rowSubjectIRI = (prefix: string, value: string) => prefix + encodeURIComponent(value).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
/** Components are separately escaped path segments in the explicitly reviewed order. */
export const rowSubjectIRIFromRow = (definition: RowSubjectDefinition, values: string[]) => definition.iriPrefix
  + (definition.columnIndices ?? [definition.columnIndex]).map(index => rowSubjectIRI('', values[index])).join('/');

/** One subject per row; identifiers retain their exact lexical form. No RDF is emitted. */
export function previewRowSubjects(csv: ParsedCsv, input: Record<string, unknown>, ontology?: NamedRdfsContext) {
  if (!Number.isInteger(input.columnIndex) || (input.columnIndex as number) < 0 || (input.columnIndex as number) >= csv.header.length) throw new Error('Invalid identifier column');
  const columnIndices = input.columnIndices;
  if (columnIndices !== undefined && (!Array.isArray(columnIndices) || columnIndices.length < 2 || columnIndices.length > 4
    || columnIndices[0] !== input.columnIndex || new Set(columnIndices).size !== columnIndices.length
    || columnIndices.some(index => !Number.isInteger(index) || index < 0 || index >= csv.header.length))) throw new Error('Choose two to four distinct ordered identifier columns, starting with columnIndex');
  if (typeof input.iriPrefix !== 'string' || input.iriPrefix.length > 2000 || /[\s\\]/u.test(input.iriPrefix)) throw new Error('Invalid IRI prefix');
  const prefix = new URL(input.iriPrefix);
  if (!['http:', 'https:'].includes(prefix.protocol) || prefix.username || prefix.password || prefix.search || prefix.hash || !input.iriPrefix.endsWith('/')) throw new Error('Use an HTTP(S) IRI prefix ending in /, without query, fragment or credentials');
  if (typeof input.ontologyImportId !== 'string' || !/^[a-f0-9]{64}$/.test(input.ontologyImportId) || typeof input.classIRI !== 'string' || !input.classIRI) throw new Error('An imported class is required');
  const additional = input.additionalClassIRIs;
  if (additional !== undefined && (!Array.isArray(additional) || additional.length < 1 || additional.length > 3
    || new Set(additional).size !== additional.length || additional.some(iri => typeof iri !== 'string' || !iri || iri === input.classIRI))) throw new Error('Choose one to three distinct additional classes, excluding the primary class');
  const definition: RowSubjectDefinition = { columnIndex: input.columnIndex as number, iriPrefix: prefix.href, ontologyImportId: input.ontologyImportId, classIRI: input.classIRI };
  if (columnIndices !== undefined) definition.columnIndices = [...columnIndices as number[]];
  // Additional class membership is a set; canonical order keeps equivalent previews identical.
  if (additional !== undefined) definition.additionalClassIRIs = [...additional as string[]].sort();
  const conditionalClasses = normalizeConditionalClasses(csv, rowSubjectClasses(definition), input.conditionalClasses);
  if (conditionalClasses) definition.conditionalClasses = conditionalClasses;
  const seen = new Map<string, number>();
  const issues: Array<{ row: number; code: 'empty' | 'whitespace' | 'dot-segment' | 'too-long' | 'duplicate'; firstRow?: number }> = [];
  const counts = { empty: 0, whitespace: 0, 'dot-segment': 0, 'too-long': 0, duplicate: 0 };
  const examples: Array<{ row: number; identifier: string; subjectIRI: string; classIRIs?: string[] }> = [];
  const add = (row: number, code: keyof typeof counts, firstRow?: number) => { counts[code]++; if (issues.length < 20) issues.push({ row, code, ...(firstRow === undefined ? {} : { firstRow }) }); };
  csv.rows.slice(1).forEach((values, index) => {
    const row = index + 1, components = (definition.columnIndices ?? [definition.columnIndex]).map(column => values[column]);
    if (components.some(value => !value || !value.trim())) { add(row, 'empty'); return; }
    if (components.some(value => value !== value.trim() || /[\u0000-\u001f\u007f]/u.test(value))) { add(row, 'whitespace'); return; }
    if (components.some(value => value === '.' || value === '..')) { add(row, 'dot-segment'); return; }
    const subjectIRI = rowSubjectIRIFromRow(definition, values);
    if (subjectIRI.length > 4096) { add(row, 'too-long'); return; }
    if (seen.has(subjectIRI)) { add(row, 'duplicate', seen.get(subjectIRI)); return; }
    seen.set(subjectIRI, row);
    if (examples.length < 5) examples.push({ row, identifier: (definition.columnIndices ? JSON.stringify(components) : components[0]).slice(0, 200), subjectIRI,
      ...(conditionalClasses ? { classIRIs: rowSubjectClassesForRow(definition, values) } : {}) });
  });
  const conditionalClassMatches = conditionalClasses?.map(rule => conditionalClassMatchReport(rule, csv.rows.slice(1)));
  const expressionsValid = !conditionalClassMatches?.some(rule => rule.expression !== undefined && rule.numericInvalidRows > 0);
  const classCheck = inspectNamedClassAssignments((function* () { for (let i = 1; i < csv.rows.length; i++) yield { row: i, classIRIs: rowSubjectClassesForRow(definition, csv.rows[i]) }; })(), ontology);
  return { methodVersion: rowSubjectModelVersion(definition), definition, rowCount: csv.records.length, uniqueSubjects: seen.size,
    ...(conditionalClassMatches ? { conditionalClassMatches } : {}),
    ...(classCheck ? { classCheck } : {}),
    valid: csv.records.length > 0 && Object.values(counts).every(n => n === 0) && expressionsValid && !classCheck?.conflictingRows, counts, issues, examples,
    assignmentsApplied: false as const };
}
