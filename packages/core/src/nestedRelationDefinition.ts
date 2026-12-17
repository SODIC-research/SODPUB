import { normalizeReferencePolicy, type ReferencePolicy } from './rowRelations.js';

export const NESTED_RELATION_VERSION = 'sodpub-nested-relations-1';
export type NestedRelationDefinition = {
  key: string; sourceKey?: string; targetKey?: string; propertyIRI: string;
  reference: { mode: 'same-row' } | { mode: 'columns'; columnIndices: number[] };
  referencePolicy?: ReferencePolicy;
};
const keyValid = (value: unknown): value is string => typeof value === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(value);
export function normalizeNestedRelationDefinition(value: unknown, columns: number, identifierCount?: number): NestedRelationDefinition {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !['key', 'sourceKey', 'targetKey', 'propertyIRI', 'reference', 'referencePolicy'].includes(key))) throw new Error('Invalid nested relationship definition');
  const input = value as Record<string, unknown>;
  if (!keyValid(input.key) || (input.sourceKey !== undefined && !keyValid(input.sourceKey)) || (input.targetKey !== undefined && !keyValid(input.targetKey))) throw new Error('Relationship/source/target keys require lowercase model keys');
  if (input.sourceKey === undefined && input.targetKey === undefined) throw new Error('Choose a child model as source or target; use row relationships for primary-to-primary links');
  if (typeof input.propertyIRI !== 'string' || !input.propertyIRI || input.propertyIRI.length > 4096 || /[\u0000-\u0020<>"{}|^`\\]/u.test(input.propertyIRI)) throw new Error('Invalid nested relationship property IRI');
  new URL(input.propertyIRI);
  if (!input.reference || typeof input.reference !== 'object' || Array.isArray(input.reference)) throw new Error('Explicit reference mode required');
  const ref = input.reference as Record<string, unknown>;
  let reference: NestedRelationDefinition['reference'];
  if (ref.mode === 'same-row' && Object.keys(ref).every(key => key === 'mode')) reference = { mode: 'same-row' };
  else if (ref.mode === 'columns' && Object.keys(ref).every(key => ['mode', 'columnIndices'].includes(key)) && Array.isArray(ref.columnIndices)
    && ref.columnIndices.length >= 1 && ref.columnIndices.length <= 4 && (identifierCount === undefined || ref.columnIndices.length === identifierCount)
    && new Set(ref.columnIndices).size === ref.columnIndices.length && Array.from(ref.columnIndices).every(index => Number.isInteger(index) && index >= 0 && index < columns)) reference = { mode: 'columns', columnIndices: [...ref.columnIndices] };
  else throw new Error('Choose the same source row or ordered reference columns matching the primary identifier tuple');
  const referencePolicy = normalizeReferencePolicy(input.referencePolicy);
  if (reference.mode === 'same-row' && referencePolicy?.referenceValues) throw new Error('JSON reference arrays require explicit reference columns');
  if (referencePolicy?.acyclic && input.sourceKey !== input.targetKey) throw new Error('Per-selection cycle checks require the same child source and target model; use joint export policies for combined cycles');
  return { key: input.key, ...(input.sourceKey === undefined ? {} : { sourceKey: input.sourceKey as string }), ...(input.targetKey === undefined ? {} : { targetKey: input.targetKey as string }), propertyIRI: input.propertyIRI, reference,
    ...(referencePolicy ? { referencePolicy } : {}) };
}
// Keep existing child-source assessments byte-compatible. Omission of sourceKey
// explicitly selects the primary row model and uses the new assessment version.
export const nestedRelationMethodVersion = (definition: NestedRelationDefinition) => definition.referencePolicy?.referenceValues ? 'sodpub-nested-relations-3' : definition.sourceKey === undefined ? 'sodpub-nested-relations-2' : NESTED_RELATION_VERSION;
export const nestedRelationSelectionKey = (definition: NestedRelationDefinition) => JSON.stringify([definition.sourceKey ?? null, definition.targetKey ?? null, definition.propertyIRI, definition.reference]);
