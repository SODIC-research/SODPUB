import { normalizeLiteralValuePolicy, type LiteralValuePolicy } from './literalConstraints.js';
import { normalizeLiteralLanguage } from './literalLanguage.js';
import { isConditionalNestedPresence, isExpressionNestedPresence, nestedPresenceMatches, normalizeNestedResourcePresence, type NestedResourcePresence } from './nestedPresence.js';
export { normalizeNestedResourcePresence } from './nestedPresence.js';
export type { NestedResourcePresence } from './nestedPresence.js';

export const NESTED_RESOURCE_VERSION = 'sodpub-nested-resources-1';
export const CONDITIONAL_NESTED_RESOURCE_VERSION = 'sodpub-nested-resources-2';
export const PREDICATE_NESTED_RESOURCE_VERSION = 'sodpub-nested-resources-3';
export const HIERARCHICAL_NESTED_RESOURCE_VERSION = 'sodpub-nested-resources-4';
export const EXPRESSION_NESTED_RESOURCE_VERSION = 'sodpub-nested-resources-5';
export const HIERARCHICAL_EXPRESSION_NESTED_RESOURCE_VERSION = 'sodpub-nested-resources-6';
export type NestedResourceDefinition = {
  key: string; propertyIRI: string; classIRI: string; iriPrefix: string;
  assignments: { columnIndex: number; propertyIRI: string; language?: string; valuePolicy?: LiteralValuePolicy }[];
  presence?: NestedResourcePresence;
  parentKey?: string;
};
export const nestedResourceMethodVersion = (definition: NestedResourceDefinition) => isExpressionNestedPresence(definition.presence) ? definition.parentKey ? HIERARCHICAL_EXPRESSION_NESTED_RESOURCE_VERSION : EXPRESSION_NESTED_RESOURCE_VERSION : definition.parentKey ? HIERARCHICAL_NESTED_RESOURCE_VERSION : isConditionalNestedPresence(definition.presence) ? PREDICATE_NESTED_RESOURCE_VERSION : definition.presence ? CONDITIONAL_NESTED_RESOURCE_VERSION : NESTED_RESOURCE_VERSION;
/** Nonempty criteria use exact empty strings; text/numeric predicates are explicit. */
export const nestedResourcePresent = (definition: NestedResourceDefinition, row: string[]) => !definition.presence || nestedPresenceMatches(definition.presence, row);
function iri(value: unknown): string {
  if (typeof value !== 'string' || !value || value.length > 4096 || /[\u0000-\u0020<>"{}|^`\\]/u.test(value)) throw new Error('Invalid nested resource IRI');
  new URL(value); return value;
}
export function normalizeNestedResourceDefinition(value: unknown, columns: number): NestedResourceDefinition {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !['key', 'propertyIRI', 'classIRI', 'iriPrefix', 'assignments', 'presence', 'parentKey'].includes(key))) throw new Error('Invalid nested resource definition');
  const input = value as Record<string, unknown>;
  if (typeof input.key !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(input.key)) throw new Error('Nested resource key requires 1 to 32 lowercase ASCII letters, digits or hyphens');
  if (input.parentKey !== undefined && (typeof input.parentKey !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(input.parentKey) || input.parentKey === input.key)) throw new Error('Choose a distinct retained parent model key or omit parentKey for the primary row entity');
  if (typeof input.iriPrefix !== 'string' || input.iriPrefix.length > 2000 || /[\s\\]/u.test(input.iriPrefix)) throw new Error('Invalid nested IRI prefix');
  const prefix = new URL(input.iriPrefix);
  if (!['http:', 'https:'].includes(prefix.protocol) || prefix.username || prefix.password || prefix.search || prefix.hash || !input.iriPrefix.endsWith('/')) throw new Error('Nested HTTP(S) prefix must end in / without credentials, query or fragment');
  if (!Array.isArray(input.assignments) || input.assignments.length < 1 || input.assignments.length > 8) throw new Error('Choose 1 to 8 nested literal columns');
  const assignments = input.assignments.map(entry => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry) || Object.keys(entry).some(key => !['columnIndex', 'propertyIRI', 'language', 'valuePolicy'].includes(key))
      || !Number.isInteger(entry.columnIndex) || entry.columnIndex < 0 || entry.columnIndex >= columns) throw new Error('Invalid nested literal column');
    const valuePolicy = normalizeLiteralValuePolicy(entry.valuePolicy);
    const language = normalizeLiteralLanguage(entry.language);
    return { columnIndex: entry.columnIndex as number, propertyIRI: iri(entry.propertyIRI), ...(language ? { language } : {}), ...(valuePolicy ? { valuePolicy } : {}) };
  }).sort((a, b) => a.columnIndex - b.columnIndex);
  if (new Set(assignments.map(entry => entry.columnIndex)).size !== assignments.length) throw new Error('Choose distinct nested columns');
  const presence = normalizeNestedResourcePresence(input.presence, columns);
  return { key: input.key, propertyIRI: iri(input.propertyIRI), classIRI: iri(input.classIRI), iriPrefix: prefix.href, assignments, ...(presence ? { presence } : {}), ...(input.parentKey === undefined ? {} : { parentKey: input.parentKey as string }) };
}
