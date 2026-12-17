import { normalizeNestedRelationDefinition, type NestedRelationDefinition } from './nestedRelationDefinition.js';

export const NESTED_RELATION_TEMPLATE_SCHEMA = 'sodpub-nested-relation-template-1';
export const NESTED_RELATION_TEMPLATE_MAXIMUM = 1024 * 1024;
type ColumnBinding = { columnIndex: number; name: string };
export type NestedRelationTemplate = {
  schemaVersion: typeof NESTED_RELATION_TEMPLATE_SCHEMA;
  definition: NestedRelationDefinition;
  identifierColumns: ColumnBinding[];
  referenceColumns: ColumnBinding[];
};
function checkSize(text: string) {
  if (typeof text !== 'string' || text.length > NESTED_RELATION_TEMPLATE_MAXIMUM || new TextEncoder().encode(text).byteLength > NESTED_RELATION_TEMPLATE_MAXIMUM) throw new Error('Relationship template exceeds 1 MiB or is not text');
}
function context(columns: readonly string[], identifiers: readonly number[]) {
  if (!Array.isArray(columns) || !columns.length || Array.from(columns).some(name => typeof name !== 'string')
    || !Array.isArray(identifiers) || !identifiers.length || identifiers.length > 4 || new Set(identifiers).size !== identifiers.length
    || Array.from(identifiers).some(index => !Number.isInteger(index) || index < 0 || index >= columns.length)) throw new Error('Current named columns and ordered identifier positions required');
  return { bind: (indices: readonly number[]) => indices.map(columnIndex => ({ columnIndex, name: columns[columnIndex] })), identifierCount: identifiers.length };
}
function bindings(value: unknown): ColumnBinding[] {
  if (!Array.isArray(value) || value.length > 4) throw new Error('Invalid relationship template column bindings');
  const result = Array.from(value).map(entry => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry) || Object.keys(entry).some(key => !['columnIndex', 'name'].includes(key))
      || !Number.isSafeInteger(entry.columnIndex) || entry.columnIndex < 0 || typeof entry.name !== 'string') throw new Error('Invalid relationship template column binding');
    return { columnIndex: entry.columnIndex as number, name: entry.name as string };
  });
  if (new Set(result.map(entry => entry.columnIndex)).size !== result.length) throw new Error('Duplicate relationship template column binding');
  return result;
}
/** Portable positional draft with exact column names, without decisions or source identity. */
export function createNestedRelationTemplate(input: NestedRelationDefinition, columns: readonly string[], identifiers: readonly number[]): NestedRelationTemplate {
  const ctx = context(columns, identifiers), definition = normalizeNestedRelationDefinition(input, columns.length, ctx.identifierCount);
  const template: NestedRelationTemplate = { schemaVersion: NESTED_RELATION_TEMPLATE_SCHEMA, definition,
    identifierColumns: ctx.bind(identifiers), referenceColumns: ctx.bind(definition.reference.mode === 'columns' ? definition.reference.columnIndices : []) };
  checkSize(JSON.stringify(template, null, 2));
  return template;
}
/** Refuse changed names/positions/order; never silently remap a relationship. */
export function parseNestedRelationTemplate(text: string, columns: readonly string[], identifiers: readonly number[]): NestedRelationDefinition {
  checkSize(text);
  const value = JSON.parse(text.replace(/^\uFEFF/u, ''));
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.schemaVersion !== NESTED_RELATION_TEMPLATE_SCHEMA
    || Object.keys(value).some(key => !['schemaVersion', 'definition', 'identifierColumns', 'referenceColumns'].includes(key))
    || !['definition', 'identifierColumns', 'referenceColumns'].every(key => Object.prototype.hasOwnProperty.call(value, key))) throw new Error('Invalid relationship template envelope');
  const expected = createNestedRelationTemplate(value.definition, columns, identifiers);
  if (JSON.stringify(bindings(value.identifierColumns)) !== JSON.stringify(expected.identifierColumns)
    || JSON.stringify(bindings(value.referenceColumns)) !== JSON.stringify(expected.referenceColumns)) throw new Error('Relationship template column names, positions or identifier order differ from the current model');
  return expected.definition;
}
