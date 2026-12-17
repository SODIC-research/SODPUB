import { normalizeReferencePolicy, type ReferencePolicy } from './rowRelations.js';

export const TARGET_RELATION_TEMPLATE_SCHEMA = 'sodpub-target-relation-template-1';
export const SOURCE_CHILD_RELATION_TEMPLATE_SCHEMA = 'sodpub-target-relation-template-2';
export const TARGET_RELATION_TEMPLATE_MAXIMUM = 1024 * 1024;
type Binding = { columnIndex: number; name: string };
export type TargetRelationDraft = { columnIndex: number; columnIndices?: number[]; propertyIRI: string; referencePolicy?: ReferencePolicy; targetResourceKey?: string; sourceResourceKey?: string };
export type TargetRelationTemplateContext = { sourceColumns: readonly string[]; targetIdentifierColumns: readonly Binding[]; targetClassIRIs: readonly string[]; targetPrefix: string; targetResourceKey?: string;
  sourceModel?: { identifierColumns: readonly Binding[]; classIRIs: readonly string[]; iriPrefix: string; resourceKey: string } };
const keyValid = (key: unknown) => key === undefined || typeof key === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(key);
function size(text: string) {
  if (typeof text !== 'string' || text.length > TARGET_RELATION_TEMPLATE_MAXIMUM || new TextEncoder().encode(text).byteLength > TARGET_RELATION_TEMPLATE_MAXIMUM) throw new Error('Target relationship draft exceeds 1 MiB or is not text');
}
function iri(value: unknown): string {
  if (typeof value !== 'string' || !value || value.length > 4096 || /[\u0000-\u0020<>"{}|^`\\]/u.test(value)) throw new Error('Invalid draft IRI');
  new URL(value); return value;
}
function bindings(value: unknown): Binding[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 4) throw new Error('One to four ordered column bindings required');
  const result = Array.from(value, entry => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry) || Object.keys(entry).some(key => !['columnIndex', 'name'].includes(key))
      || !Number.isSafeInteger(entry.columnIndex) || entry.columnIndex < 0 || typeof entry.name !== 'string') throw new Error('Invalid target relationship column binding');
    return { columnIndex: entry.columnIndex as number, name: entry.name as string };
  });
  if (new Set(result.map(entry => entry.columnIndex)).size !== result.length) throw new Error('Distinct column positions required');
  return result;
}
function target(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !['identifierColumns', 'classIRIs', 'iriPrefix', 'resourceKey'].includes(key))) throw new Error('Invalid target model signature');
  const input = value as Record<string, unknown>;
  const identifierColumns = bindings(input.identifierColumns);
  if (!Array.isArray(input.classIRIs) || !input.classIRIs.length || input.classIRIs.length > 4 || new Set(input.classIRIs).size !== input.classIRIs.length || !keyValid(input.resourceKey)) throw new Error('Invalid target classes or resource key');
  const classIRIs = Array.from(input.classIRIs, value => iri(value)).sort();
  if (typeof input.iriPrefix !== 'string' || input.iriPrefix.length > 2000 || /[\s\\]/u.test(input.iriPrefix) || !input.iriPrefix.endsWith('/')) throw new Error('Invalid target prefix');
  const prefix = new URL(input.iriPrefix);
  if (!['http:', 'https:'].includes(prefix.protocol) || prefix.username || prefix.password || prefix.hash || prefix.search) throw new Error('Invalid target prefix');
  return { identifierColumns, classIRIs, iriPrefix: prefix.href, ...(input.resourceKey !== undefined ? { resourceKey: input.resourceKey as string } : {}) };
}
/** Reusable draft bound to source reference columns and a selected target model.
 * Job identities, source values, reviewers and review decisions are not copied. */
export function createTargetRelationTemplate(value: unknown, context: TargetRelationTemplateContext) {
  if (!Array.isArray(context.sourceColumns) || !context.sourceColumns.length || Array.from(context.sourceColumns).some(name => typeof name !== 'string')) throw new Error('Current source columns required');
  const signature = target({ identifierColumns: context.targetIdentifierColumns, classIRIs: context.targetClassIRIs, iriPrefix: context.targetPrefix, ...(context.targetResourceKey !== undefined ? { resourceKey: context.targetResourceKey } : {}) });
  const sourceSignature = context.sourceModel === undefined ? undefined : target(context.sourceModel);
  if (sourceSignature && (sourceSignature.resourceKey === undefined || sourceSignature.identifierColumns.some(column => context.sourceColumns[column.columnIndex] !== column.name))) throw new Error('Explicit source child and exact source identifier bindings required');
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !['columnIndex', 'columnIndices', 'propertyIRI', 'referencePolicy', 'targetResourceKey', 'sourceResourceKey'].includes(key))) throw new Error('Invalid target relationship draft');
  const input = value as Record<string, unknown>;
  if (!keyValid(input.targetResourceKey) || input.targetResourceKey !== context.targetResourceKey || !Number.isSafeInteger(input.columnIndex)) throw new Error('Target model or first reference position differs');
  if (!keyValid(input.sourceResourceKey) || input.sourceResourceKey !== sourceSignature?.resourceKey) throw new Error('Explicit source model differs');
  const count = signature.identifierColumns.length;
  const positions = input.columnIndices === undefined ? [input.columnIndex as number] : input.columnIndices;
  if (!Array.isArray(positions) || positions.length !== count || positions[0] !== input.columnIndex || (input.columnIndices !== undefined && count < 2)
    || Array.from(positions).some(index => !Number.isSafeInteger(index) || index < 0 || index >= context.sourceColumns.length)
    || new Set(positions).size !== positions.length) throw new Error('Reference tuple must match the ordered target identifier components');
  const referencePolicy = normalizeReferencePolicy(input.referencePolicy);
  if (referencePolicy?.acyclic) throw new Error('Per-selection acyclicity is unavailable for separate targets');
  const definition: TargetRelationDraft = { columnIndex: input.columnIndex as number, ...(count > 1 ? { columnIndices: [...positions] } : {}), propertyIRI: iri(input.propertyIRI),
    ...(referencePolicy ? { referencePolicy } : {}), ...(input.targetResourceKey !== undefined ? { targetResourceKey: input.targetResourceKey as string } : {}), ...(sourceSignature ? { sourceResourceKey: sourceSignature.resourceKey } : {}) };
  const result = { schemaVersion: sourceSignature ? SOURCE_CHILD_RELATION_TEMPLATE_SCHEMA : TARGET_RELATION_TEMPLATE_SCHEMA, definition, referenceColumns: positions.map(columnIndex => ({ columnIndex, name: context.sourceColumns[columnIndex] })), target: signature, ...(sourceSignature ? { source: sourceSignature } : {}) };
  size(JSON.stringify(result, null, 2));
  return result;
}
export function parseTargetRelationTemplate(text: string, context: TargetRelationTemplateContext): TargetRelationDraft {
  size(text);
  const value = JSON.parse(text.replace(/^\uFEFF/u, ''));
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![TARGET_RELATION_TEMPLATE_SCHEMA, SOURCE_CHILD_RELATION_TEMPLATE_SCHEMA].includes(value.schemaVersion)
    || Object.keys(value).some(key => !['schemaVersion', 'definition', 'referenceColumns', 'target', ...(value.schemaVersion === SOURCE_CHILD_RELATION_TEMPLATE_SCHEMA ? ['source'] : [])].includes(key))
    || !['definition', 'referenceColumns', 'target'].every(key => Object.prototype.hasOwnProperty.call(value, key))) throw new Error('Invalid target relationship template envelope');
  const expected = createTargetRelationTemplate(value.definition, context);
  if (value.schemaVersion !== expected.schemaVersion || (expected.source && JSON.stringify(target(value.source)) !== JSON.stringify(expected.source))) throw new Error('Source model signature or draft protocol differs');
  if (JSON.stringify(bindings(value.referenceColumns)) !== JSON.stringify(expected.referenceColumns) || JSON.stringify(target(value.target)) !== JSON.stringify(expected.target)) throw new Error('Source columns or selected target model signature differ; no automatic remapping');
  return expected.definition;
}
