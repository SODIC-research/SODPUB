import { normalizeConditionalClasses, type ConditionalClassRule } from './rowSubjectModel.js';
import { nestedPresenceExpressionNodes } from './nestedPresenceExpression.js';

export const CONDITIONAL_CLASS_TEMPLATE_SCHEMA = 'sodpub-conditional-class-template-1';
export const CONDITIONAL_CLASS_TEMPLATE_MAXIMUM = 1024 * 1024;
type ColumnBinding = { columnIndex: number; name: string };
export type ConditionalClassTemplate = {
  schemaVersion: typeof CONDITIONAL_CLASS_TEMPLATE_SCHEMA;
  rules: ConditionalClassRule[];
  columns: ColumnBinding[];
};
function checkSize(text: string) {
  if (typeof text !== 'string' || text.length > CONDITIONAL_CLASS_TEMPLATE_MAXIMUM || new TextEncoder().encode(text).byteLength > CONDITIONAL_CLASS_TEMPLATE_MAXIMUM) throw new Error('Class rule template exceeds 1 MiB or is not text');
}
/** Drafts bind only referenced column positions/names, never row values or decisions. */
export function createConditionalClassTemplate(input: unknown, columns: readonly string[], uniformClasses: string[]): ConditionalClassTemplate {
  if (!Array.isArray(columns) || !columns.length || Array.from(columns).some(name => typeof name !== 'string')
    || !Array.isArray(uniformClasses) || !uniformClasses.length || uniformClasses.length > 4
    || Array.from(uniformClasses).some(iri => typeof iri !== 'string' || !iri) || new Set(uniformClasses).size !== uniformClasses.length) throw new Error('Current column names and uniform classes required');
  const rules = normalizeConditionalClasses({ header: [...columns] }, uniformClasses, input);
  if (!rules) throw new Error('At least one class rule required');
  const indices = [...new Set(rules.flatMap(rule => rule.expression !== undefined
    ? nestedPresenceExpressionNodes(rule.expression).flatMap(entry => entry.expression.operator === 'condition' ? [entry.expression.condition.columnIndex] : [])
    : [rule.columnIndex, ...(rule.and ?? []).map(condition => condition.columnIndex)]))].sort((a, b) => a - b);
  const template: ConditionalClassTemplate = { schemaVersion: CONDITIONAL_CLASS_TEMPLATE_SCHEMA, rules, columns: indices.map(columnIndex => ({ columnIndex, name: columns[columnIndex] })) };
  checkSize(JSON.stringify(template, null, 2));
  return template;
}
export function parseConditionalClassTemplate(text: string, columns: readonly string[], uniformClasses: string[]): ConditionalClassRule[] {
  checkSize(text);
  const value = JSON.parse(text.replace(/^\uFEFF/u, ''));
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.schemaVersion !== CONDITIONAL_CLASS_TEMPLATE_SCHEMA
    || Object.keys(value).some(key => !['schemaVersion', 'rules', 'columns'].includes(key))
    || !['rules', 'columns'].every(key => Object.prototype.hasOwnProperty.call(value, key))
    || !Array.isArray(value.columns) || value.columns.length < 1 || value.columns.length > 64) throw new Error('Invalid class rule template envelope');
  const bindings: ColumnBinding[] = Array.from(value.columns, (entry: any) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry) || Object.keys(entry).some(key => !['columnIndex', 'name'].includes(key))
      || !Number.isSafeInteger(entry.columnIndex) || entry.columnIndex < 0 || typeof entry.name !== 'string') throw new Error('Invalid class rule column binding');
    return { columnIndex: entry.columnIndex, name: entry.name };
  });
  const expected = createConditionalClassTemplate(value.rules, columns, uniformClasses);
  if (JSON.stringify(bindings) !== JSON.stringify(expected.columns)) throw new Error('Class rule column names or positions differ; no automatic remapping');
  return expected.rules;
}
