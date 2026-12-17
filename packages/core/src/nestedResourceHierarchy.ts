import { normalizeNestedResourceDefinition, type NestedResourceDefinition } from './nestedResourceDefinition.js';

export const NESTED_RESOURCE_MAX_DEPTH = 3;
/** Resolve topology without inspecting column/literal drafts, root child first. */
export function nestedResourceAncestorKeys(definition: Pick<NestedResourceDefinition, 'key' | 'parentKey'>, models: Pick<NestedResourceDefinition, 'key' | 'parentKey'>[]): string[] {
  if (!Array.isArray(models) || models.length > 4 || new Set(models.map(entry => entry.key)).size !== models.length) throw new Error('At most four distinct nested resource models');
  const visited = new Set([definition.key]), ancestors: string[] = [];
  let key = definition.parentKey;
  while (key !== undefined) {
    if (visited.has(key)) throw new Error('Nested resource hierarchy contains a cycle');
    visited.add(key);
    const input = models.find(entry => entry.key === key);
    if (!input) throw new Error('Nested parent model unavailable: ' + key);
    ancestors.unshift(input.key);
    if (ancestors.length >= NESTED_RESOURCE_MAX_DEPTH) throw new Error('At most three child nesting levels');
    key = input.parentKey;
  }
  return ancestors;
}
/** Resolve and normalize the actual ancestors; unrelated stale columns stay removable. */
export function nestedResourceAncestors(definition: Pick<NestedResourceDefinition, 'key' | 'parentKey'>, models: NestedResourceDefinition[], columns: number): NestedResourceDefinition[] {
  return nestedResourceAncestorKeys(definition, models).map(key => normalizeNestedResourceDefinition(models.find(entry => entry.key === key)!, columns));
}
/** Stable topological order: keep the original order among equally deep models. */
export function orderNestedResourceDefinitions(models: NestedResourceDefinition[], columns: number): NestedResourceDefinition[] {
  if (!Array.isArray(models) || models.length > 4) throw new Error('At most four nested resource models');
  const normalized = models.map(entry => normalizeNestedResourceDefinition(entry, columns));
  return normalized.map(definition => ({ definition, depth: nestedResourceAncestors(definition, normalized, columns).length }))
    .sort((a, b) => a.depth - b.depth).map(entry => entry.definition);
}
