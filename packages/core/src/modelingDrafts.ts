import type { NumericRange } from './numericRange.js';
import type { NestedPresenceExpression } from './nestedPresenceExpression.js';
import type { SharedNestedResourceDefinition } from './sharedChildDefinition.js';
import { SHARED_CHILD_IDENTITY_VERSION } from './sharedChildIdentityProtocol.js';
import type { NestedRelationDefinition } from './nestedRelationDefinition.js';
import type { LiteralValuePolicy } from './literalConstraints.js';
import type { ReferencePolicy } from './rowRelations.js';

export const MODELING_DRAFT_KINDS = ['row-model', 'child-model', 'child-relation', 'literal-mapping', 'row-relation', 'target-relation'] as const;
export type ModelingDraftKind = typeof MODELING_DRAFT_KINDS[number];
export type ClassConditionDraft = { columnIndex: string; equals?: string; numericRange?: NumericRange };
export type ClassRuleDraft = (ClassConditionDraft & { classIRI: string; and?: ClassConditionDraft[]; expression?: never })
  | { classIRI: string; expression: NestedPresenceExpression; columnIndex?: never; and?: never; equals?: never; numericRange?: never };
export type RowModelDraftData = {
  column: string; additionalColumns: string[]; classKey: string; additionalClasses: string[];
  conditionalClasses: ClassRuleDraft[]; prefix: string; actor: string; rationale: string;
};
export type ChildModelDraftData = { definition: SharedNestedResourceDefinition; editingKey: string; actor: string; rationale: string };
export type ChildRelationDraftData = { definition: NestedRelationDefinition; editingKey: string; actor: string; rationale: string };
export type LiteralMappingDraftData = { column: string; property: string; language?: string; valuePolicy?: LiteralValuePolicy; actor: string; rationale: string };
export type RowRelationDraftData = { column: string; components: string[]; property: string; referencePolicy: ReferencePolicy; actor: string; rationale: string };
export type TargetRelationDraftData = { targetJobId: string; targetResourceKey: string; sourceResourceKey: string; columns: string[]; property: string; referencePolicy: ReferencePolicy; actor: string; rationale: string };
export type ModelingDraftData = RowModelDraftData | ChildModelDraftData | ChildRelationDraftData | LiteralMappingDraftData | RowRelationDraftData | TargetRelationDraftData;

const object = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, allowed: readonly string[]) => Object.keys(v).every(key => allowed.includes(key));
const text = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
const optional = (v: unknown, valid: (v: unknown) => boolean) => v === undefined || valid(v);
const array = (v: unknown, max: number, valid: (v: unknown) => boolean) => Array.isArray(v) && v.length <= max && Array.from(v).every(valid);
const notes = (v: Record<string, unknown>) => text(v.actor, 200) && text(v.rationale, 2000);
const index = (v: unknown, columns: number) => Number.isSafeInteger(v) && Number(v) >= -1 && Number(v) < Math.min(columns, 20000);
const selection = (v: unknown, columns: number) => typeof v === 'string' && (v === '' || /^(0|[1-9][0-9]{0,5})$/.test(v) && Number(v) < Math.min(columns, 20000));
const bound = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1_000_000_000;
const numeric = (v: unknown) => object(v) && keys(v, ['min', 'max', 'minInclusive', 'maxInclusive'])
  && ['min', 'max'].every(key => optional(v[key], value => text(value, 500)))
  && ['minInclusive', 'maxInclusive'].every(key => optional(v[key], value => typeof value === 'boolean'));
const countRange = (v: unknown) => object(v) && keys(v, ['min', 'max']) && ['min', 'max'].every(key => optional(v[key], bound));

function condition(v: unknown, columns: number) {
  if (!object(v) || !index(v.columnIndex, columns)) return false;
  const criteria = ['equals', 'numericRange', 'nonempty'].filter(key => v[key] !== undefined);
  return criteria.length === 1 && keys(v, ['columnIndex', criteria[0]])
    && (criteria[0] === 'equals' ? text(v.equals, 500) : criteria[0] === 'numericRange' ? numeric(v.numericRange) : v.nonempty === true);
}
function expression(v: unknown, columns: number) {
  let nodes = 0, leaves = 0;
  const visit = (v: unknown, depth: number): boolean => {
    if (++nodes > 24 || depth > 4 || !object(v)) return false;
    if (v.operator === 'condition') return ++leaves <= 8 && keys(v, ['operator', 'condition']) && condition(v.condition, columns);
    if (v.operator === 'not') return keys(v, ['operator', 'operand']) && visit(v.operand, depth + 1);
    return (v.operator === 'all' || v.operator === 'any') && keys(v, ['operator', 'operands']) && array(v.operands, 8, operand => visit(operand, depth + 1));
  };
  return visit(v, 1);
}
function classCondition(v: unknown, columns: number, root = false) {
  return object(v) && keys(v, root ? ['columnIndex', 'equals', 'numericRange', 'classIRI', 'and'] : ['columnIndex', 'equals', 'numericRange'])
    && selection(v.columnIndex, columns) && (v.numericRange === undefined ? text(v.equals, 500) : v.equals === undefined && numeric(v.numericRange));
}
function classRule(v: unknown, columns: number) {
  if (!object(v) || !text(v.classIRI, 4096)) return false;
  return v.expression !== undefined ? keys(v, ['classIRI', 'expression']) && expression(v.expression, columns)
    : classCondition(v, columns, true) && optional(v.and, list => array(list, 3, entry => classCondition(entry, columns)));
}
function presence(v: unknown, columns: number) {
  if (!object(v)) return false;
  if (v.mode === 'expression') return keys(v, ['mode', 'expression']) && expression(v.expression, columns);
  if (v.mode === 'all-conditions' || v.mode === 'any-conditions') return keys(v, ['mode', 'conditions']) && array(v.conditions, 4, entry => condition(entry, columns));
  return (v.mode === 'all-nonempty' || v.mode === 'any-nonempty') && keys(v, ['mode', 'columnIndices']) && array(v.columnIndices, 8, entry => index(entry, columns));
}
function literalPolicy(v: unknown) {
  if (!object(v) || !keys(v, ['required', 'uniqueValues', 'numericRange', 'allowedValues', 'lengthRange', 'lexicalRules'])) return false;
  if (!['required', 'uniqueValues'].every(key => optional(v[key], value => typeof value === 'boolean'))
    || !optional(v.numericRange, numeric) || !optional(v.allowedValues, list => array(list, 100, entry => text(entry, 500))) || !optional(v.lengthRange, countRange)) return false;
  const rules = v.lexicalRules;
  return rules === undefined || object(rules) && keys(rules, ['characterSet', 'prefix', 'suffix', 'noOuterWhitespace'])
    && optional(rules.characterSet, value => ['ascii-digits', 'ascii-letters', 'ascii-alphanumeric'].includes(String(value)))
    && ['prefix', 'suffix'].every(key => optional(rules[key], value => text(value, 500))) && optional(rules.noOuterWhitespace, value => value === true);
}
function referencePolicy(v: unknown) {
  return object(v) && keys(v, ['required', 'forbidSelfReferences', 'uniqueTargets', 'acyclic', 'requireAllTargets', 'targetCardinality', 'referenceValues'])
    && ['required', 'forbidSelfReferences', 'uniqueTargets', 'acyclic', 'requireAllTargets'].every(key => optional(v[key], value => typeof value === 'boolean'))
    && optional(v.targetCardinality, countRange) && optional(v.referenceValues, value => value === 'json-arrays-1');
}

/** Editor-safe shapes only: keep order, empty choices and invalid finite bounds for renewed review. */
export function isRowModelDraftData(v: unknown, columns = 20000): v is RowModelDraftData {
  if (!object(v) || !notes(v) || !keys(v, ['column', 'additionalColumns', 'classKey', 'additionalClasses', 'conditionalClasses', 'prefix', 'actor', 'rationale'])
    || !selection(v.column, columns) || !array(v.additionalColumns, 3, value => selection(value, columns)) || !text(v.classKey, 10000)
    || !array(v.additionalClasses, 3, value => text(value, 4096)) || !array(v.conditionalClasses, 4, value => classRule(value, columns)) || !text(v.prefix, 2000)) return false;
  if (v.classKey === '') return true;
  try { const pair: unknown = JSON.parse(v.classKey as string); return Array.isArray(pair) && pair.length === 2 && pair.every(value => text(value, 4096)); } catch { return false; }
}
export function isChildModelDraftData(v: unknown, columns = 20000): v is ChildModelDraftData {
  if (!object(v) || !notes(v) || !keys(v, ['definition', 'editingKey', 'actor', 'rationale']) || !text(v.editingKey, 32) || !object(v.definition)) return false;
  const d = v.definition;
  return keys(d, ['key', 'propertyIRI', 'classIRI', 'iriPrefix', 'assignments', 'presence', 'parentKey', 'identity']) && text(d.key, 32) && (!v.editingKey || v.editingKey === d.key)
    // Drafts preserve unselected (-1) and temporarily repeated positions. The
    // actual model normalizer requires a complete distinct tuple before preview.
    && optional(d.identity, value => object(value) && keys(value, ['schemaVersion', 'columnIndices', 'literalConflict'])
      && value.schemaVersion === SHARED_CHILD_IDENTITY_VERSION && value.literalConflict === 'reject'
      && array(value.columnIndices, 4, column => index(column, columns)) && (value.columnIndices as unknown[]).length > 0)
    && text(d.propertyIRI, 4096) && text(d.classIRI, 4096) && text(d.iriPrefix, 2000) && optional(d.parentKey, value => text(value, 32))
    && array(d.assignments, 8, entry => object(entry) && keys(entry, ['columnIndex', 'propertyIRI', 'language', 'valuePolicy']) && index(entry.columnIndex, columns)
      && text(entry.propertyIRI, 4096) && optional(entry.language, value => text(value, 63)) && optional(entry.valuePolicy, literalPolicy)) && Array.isArray(d.assignments) && d.assignments.length > 0
    && optional(d.presence, value => presence(value, columns));
}
export function isChildRelationDraftData(v: unknown, columns = 20000): v is ChildRelationDraftData {
  if (!object(v) || !notes(v) || !keys(v, ['definition', 'editingKey', 'actor', 'rationale']) || !text(v.editingKey, 32) || !object(v.definition)) return false;
  const d = v.definition, ref = d.reference;
  return keys(d, ['key', 'sourceKey', 'targetKey', 'propertyIRI', 'reference', 'referencePolicy']) && text(d.key, 32) && (!v.editingKey || v.editingKey === d.key) && text(d.propertyIRI, 4096)
    && ['sourceKey', 'targetKey'].every(key => optional(d[key], value => text(value, 32))) && optional(d.referencePolicy, referencePolicy) && object(ref)
    && (ref.mode === 'same-row' ? keys(ref, ['mode']) : ref.mode === 'columns' && keys(ref, ['mode', 'columnIndices']) && array(ref.columnIndices, 4, entry => index(entry, columns)));
}
export function isModelingDraftData(kind: ModelingDraftKind, v: unknown, columns = 20000): v is ModelingDraftData {
  switch (kind) {
    case 'row-model': return isRowModelDraftData(v, columns);
    case 'child-model': return isChildModelDraftData(v, columns);
    case 'child-relation': return isChildRelationDraftData(v, columns);
    case 'literal-mapping': return isLiteralMappingDraftData(v, columns);
    case 'row-relation': return isRowRelationDraftData(v, columns);
    case 'target-relation': return isTargetRelationDraftData(v, columns);
  }
}

export function isLiteralMappingDraftData(v: unknown, columns = 20000): v is LiteralMappingDraftData {
  return object(v) && keys(v, ['column', 'property', 'language', 'valuePolicy', 'actor', 'rationale']) && notes(v)
    && selection(v.column, columns) && text(v.property, 4096) && optional(v.language, value => text(value, 63)) && optional(v.valuePolicy, literalPolicy);
}
export function isRowRelationDraftData(v: unknown, columns = 20000): v is RowRelationDraftData {
  return object(v) && keys(v, ['column', 'components', 'property', 'referencePolicy', 'actor', 'rationale']) && notes(v)
    && selection(v.column, columns) && array(v.components, 3, value => selection(value, columns)) && text(v.property, 4096) && referencePolicy(v.referencePolicy);
}
/** Only source-bound unfinished choices. The selected target must be loaded again before assessment. */
export function isTargetRelationDraftData(v: unknown, columns = 20000): v is TargetRelationDraftData {
  return object(v) && keys(v, ['targetJobId', 'targetResourceKey', 'sourceResourceKey', 'columns', 'property', 'referencePolicy', 'actor', 'rationale']) && notes(v)
    && typeof v.targetJobId === 'string' && (v.targetJobId === '' || /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v.targetJobId))
    && text(v.targetResourceKey, 32) && text(v.sourceResourceKey, 32) && array(v.columns, 4, value => selection(value, columns))
    && text(v.property, 4096) && referencePolicy(v.referencePolicy);
}
