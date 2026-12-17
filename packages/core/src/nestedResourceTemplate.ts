import { normalizeNestedResourceDefinition } from './nestedResourceDefinition.js';
import { normalizeSharedNestedResourceDefinition, type SharedNestedResourceDefinition } from './sharedChildDefinition.js';

export const NESTED_RESOURCE_TEMPLATE_SCHEMA = 'sodpub-nested-resource-template-1';
export const SHARED_NESTED_RESOURCE_TEMPLATE_SCHEMA = 'sodpub-nested-resource-template-2';
export const NESTED_RESOURCE_TEMPLATE_MAXIMUM = 1024 * 1024;
function checkSize(text: string) {
  if (text.length > NESTED_RESOURCE_TEMPLATE_MAXIMUM || new TextEncoder().encode(text).byteLength > NESTED_RESOURCE_TEMPLATE_MAXIMUM) throw new Error('Child model template exceeds 1 MiB');
}
/** A portable positional model draft, without source identity, actors or decisions. */
export function createNestedResourceTemplate(definition: SharedNestedResourceDefinition, columns: number) {
  const canonical = normalizeSharedNestedResourceDefinition(definition, columns);
  const template = { schemaVersion: canonical.identity ? SHARED_NESTED_RESOURCE_TEMPLATE_SCHEMA : NESTED_RESOURCE_TEMPLATE_SCHEMA, definition: canonical };
  checkSize(JSON.stringify(template, null, 2));
  return template;
}
export function parseNestedResourceTemplate(text: string, columns: number): SharedNestedResourceDefinition {
  checkSize(text);
  const value = JSON.parse(text);
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![NESTED_RESOURCE_TEMPLATE_SCHEMA, SHARED_NESTED_RESOURCE_TEMPLATE_SCHEMA].includes(value.schemaVersion)
    || !Object.prototype.hasOwnProperty.call(value, 'definition') || Object.keys(value).some(key => !['schemaVersion', 'definition'].includes(key))) throw new Error('Invalid child model template');
  if (value.schemaVersion === NESTED_RESOURCE_TEMPLATE_SCHEMA) return normalizeNestedResourceDefinition(value.definition, columns);
  const definition = normalizeSharedNestedResourceDefinition(value.definition, columns);
  if (!definition.identity) throw new Error('Version 2 child templates require an explicit own identity');
  return definition;
}
