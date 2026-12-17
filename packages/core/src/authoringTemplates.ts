import { METADATA_DRAFT_FIELDS, WORKBENCH_DRAFT_LIMITS, isWorkbenchDraftData, type MetadataDraftData, type MappingDraftData } from './workbenchDrafts.js';
import { SEMANTIC_MAPPING_VERSION, SEMANTIC_CATALOG_VERSION, SEMANTIC_TERMS, type SemanticMappingDecision } from './semanticMapping.js';
import { nativeStartUuid } from './nativeStartProtocol.js';
import { preservationHash } from './installationPreservationProtocol.js';

export const AUTHORING_TEMPLATE_LIMITS = { bytes: WORKBENCH_DRAFT_LIMITS.dataBytes, columns: WORKBENCH_DRAFT_LIMITS.decisions,
  label: 4096, adoptionBytes: 8 * 1024 * 1024, readMs: 30000 } as const;
export const AUTHORING_DATATYPE_POLICY = 'sodpub-column-datatypes-1';
export type MetadataAuthoringInput = Pick<MetadataDraftData, 'form' | 'languageTexts' | 'additionalDistributions'>;
export type MetadataTemplateField = typeof METADATA_DRAFT_FIELDS[number] | 'languageTexts' | 'additionalDistributions';
export const METADATA_TEMPLATE_FIELDS: readonly MetadataTemplateField[] = [...METADATA_DRAFT_FIELDS, 'languageTexts', 'additionalDistributions'];
export type MappingTemplateColumn = { index: number; label: string; key: string; decision: SemanticMappingDecision['decision'];
  termId: SemanticMappingDecision['termId']; datatype: 'string' | null };
export type MappingAuthoringInput = { methodVersion: typeof SEMANTIC_MAPPING_VERSION; catalogVersion: typeof SEMANTIC_CATALOG_VERSION;
  datatypePolicyVersion: typeof AUTHORING_DATATYPE_POLICY; columns: MappingTemplateColumn[] };
type Envelope = { schemaVersion: 'sodpub-authoring-template-1'; createdAt: string; origin: { jobId: string; contextRevision: string };
  scope: 'editor-input-only-no-authenticity-lineage-validation-or-approval' };
export type AuthoringTemplate = Envelope & ({ kind: 'metadata'; data: MetadataAuthoringInput } | { kind: 'mapping'; data: MappingAuthoringInput });
export type MappingAuthoringColumn = { index: number; label: string; key: string; automaticEligible: string[]; textEligible: string[] | null };
export type MappingAuthoringContext = { methodVersion: string; catalogVersion: string; datatypePolicyVersion: string; columns: MappingAuthoringColumn[] };
export type MappingTemplatePair = { source: number; target: number };
export type MappingAuthoringDraft = Pick<MappingDraftData, 'decisions' | 'datatypeOverrides'>;
export type AuthoringAdoption = { schemaVersion: 'sodpub-authoring-adoption-local-copy-1'; observedAt: string;
  source: { file: { bytes: number; sha256: string; base64: string }; template: AuthoringTemplate };
  scope: 'browser-editor-adoption-only-not-save-validation-approval-or-lineage' } & (
  { target: { jobId: string; contextRevision: string; kind: 'metadata' }; selection: { fields: MetadataTemplateField[] }; before: MetadataAuthoringInput; after: MetadataAuthoringInput }
  | { target: { jobId: string; contextRevision: string; kind: 'mapping'; mapping: MappingAuthoringContext }; selection: { pairs: MappingTemplatePair[] }; before: MappingAuthoringDraft; after: MappingAuthoringDraft });
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: readonly string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const text = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
const index = (v: unknown, maximum: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) < maximum;
const size = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length;

export function isMetadataAuthoringInput(v: unknown): v is MetadataAuthoringInput {
  return object(v) && Object.keys(v).every(k => ['form', 'languageTexts', 'additionalDistributions'].includes(k))
    && isWorkbenchDraftData('metadata', { ...v, actor: '', rationale: '' });
}
export function isMappingAuthoringInput(v: unknown): v is MappingAuthoringInput {
  if (!object(v) || !exact(v, ['methodVersion', 'catalogVersion', 'datatypePolicyVersion', 'columns']) || v.methodVersion !== SEMANTIC_MAPPING_VERSION
    || v.catalogVersion !== SEMANTIC_CATALOG_VERSION || v.datatypePolicyVersion !== AUTHORING_DATATYPE_POLICY || !Array.isArray(v.columns)
    || !v.columns.length || v.columns.length > AUTHORING_TEMPLATE_LIMITS.columns) return false;
  const keys = new Set<string>();
  return v.columns.every((c, i) => {
    if (!object(c) || !exact(c, ['index', 'label', 'key', 'decision', 'termId', 'datatype']) || c.index !== i || !text(c.label, AUTHORING_TEMPLATE_LIMITS.label)
      || !text(c.key, AUTHORING_TEMPLATE_LIMITS.label + 16) || keys.has(String(c.key)) || c.datatype !== null && c.datatype !== 'string') return false;
    keys.add(String(c.key));
    return c.decision === 'accepted' ? SEMANTIC_TERMS.some(term => term.id === c.termId)
      : (c.decision === 'pending' || c.decision === 'rejected') && c.termId === null;
  });
}
/** Portable unfinished intent. Original API context is a retained claim, not a live-source assertion. */
export function isAuthoringTemplate(v: unknown): v is AuthoringTemplate {
  return object(v) && exact(v, ['schemaVersion', 'createdAt', 'origin', 'scope', 'kind', 'data']) && v.schemaVersion === 'sodpub-authoring-template-1'
    && typeof v.createdAt === 'string' && v.createdAt.length <= 40 && Number.isFinite(Date.parse(v.createdAt))
    && object(v.origin) && exact(v.origin, ['jobId', 'contextRevision']) && nativeStartUuid(v.origin.jobId) && preservationHash(v.origin.contextRevision)
    && v.scope === 'editor-input-only-no-authenticity-lineage-validation-or-approval'
    && (v.kind === 'metadata' ? isMetadataAuthoringInput(v.data) : v.kind === 'mapping' && isMappingAuthoringInput(v.data));
}
export function createAuthoringTemplate(kind: 'metadata', origin: Envelope['origin'], data: MetadataAuthoringInput): AuthoringTemplate & { kind: 'metadata' };
export function createAuthoringTemplate(kind: 'mapping', origin: Envelope['origin'], data: MappingAuthoringInput): AuthoringTemplate & { kind: 'mapping' };
export function createAuthoringTemplate(kind: 'metadata' | 'mapping', origin: Envelope['origin'], data: MetadataAuthoringInput | MappingAuthoringInput): AuthoringTemplate {
  const value = { schemaVersion: 'sodpub-authoring-template-1', createdAt: new Date().toISOString(), origin: structuredClone(origin), kind,
    data: structuredClone(data), scope: 'editor-input-only-no-authenticity-lineage-validation-or-approval' };
  if (!isAuthoringTemplate(value) || size(value) > AUTHORING_TEMPLATE_LIMITS.bytes) throw new Error('authoring-template-invalid-or-too-large');
  return value;
}
export function applyMetadataTemplate(template: AuthoringTemplate, target: MetadataDraftData, selection: MetadataTemplateField[]): MetadataDraftData {
  if (!isAuthoringTemplate(template) || template.kind !== 'metadata' || !isWorkbenchDraftData('metadata', target) || !selection.length
    || selection.length > METADATA_TEMPLATE_FIELDS.length || new Set(selection).size !== selection.length
    || selection.some(field => !METADATA_TEMPLATE_FIELDS.includes(field))) throw new Error('authoring-template-selection-invalid');
  const next = { ...structuredClone(target), actor: '', rationale: '' };
  for (const field of selection) {
    if (field === 'languageTexts') {
      if (template.data.languageTexts === undefined) throw new Error('authoring-template-field-missing');
      next.languageTexts = structuredClone(template.data.languageTexts);
    } else if (field === 'additionalDistributions') {
      if (template.data.additionalDistributions === undefined) throw new Error('authoring-template-field-missing');
      next.additionalDistributions = structuredClone(template.data.additionalDistributions);
    } else next.form[field] = template.data.form[field];
  }
  if (!isWorkbenchDraftData('metadata', next) || size(next) > WORKBENCH_DRAFT_LIMITS.dataBytes) throw new Error('authoring-template-result-invalid-or-too-large');
  return next;
}
export function assertMappingAuthoringContext(context: MappingAuthoringContext): void {
  if (context.methodVersion !== SEMANTIC_MAPPING_VERSION || context.catalogVersion !== SEMANTIC_CATALOG_VERSION || context.datatypePolicyVersion !== AUTHORING_DATATYPE_POLICY
    || !Array.isArray(context.columns) || !context.columns.length || context.columns.length > AUTHORING_TEMPLATE_LIMITS.columns
    || context.columns.some((c, i) => c.index !== i || !text(c.label, AUTHORING_TEMPLATE_LIMITS.label) || !text(c.key, AUTHORING_TEMPLATE_LIMITS.label + 16)
      || !Array.isArray(c.automaticEligible) || c.textEligible !== null && !Array.isArray(c.textEligible)
      || [...c.automaticEligible, ...(c.textEligible ?? [])].some(term => !SEMANTIC_TERMS.some(t => t.id === term))))
    throw new Error('authoring-template-target-incompatible');
  if (new Set(context.columns.map(c => c.key)).size !== context.columns.length) throw new Error('authoring-template-target-incompatible');
}
export function mappingTemplateCompatibility(source: MappingTemplateColumn, target: MappingAuthoringColumn): 'eligible' | 'datatype-unavailable' | 'term-ineligible' {
  const eligible = source.datatype === 'string' ? target.textEligible : target.automaticEligible;
  return eligible === null ? 'datatype-unavailable' : source.decision === 'accepted' && !eligible.includes(source.termId!) ? 'term-ineligible' : 'eligible';
}
/** Exact nonempty labels unique on both sides supply suggestions only; adoption always needs explicit selection. */
export function suggestMappingTemplatePairs(template: AuthoringTemplate, target: MappingAuthoringContext): MappingTemplatePair[] {
  if (!isAuthoringTemplate(template) || template.kind !== 'mapping') throw new Error('authoring-template-kind-invalid');
  assertMappingAuthoringContext(target);
  const sourceLabels = new Map<string, number[]>(), targetLabels = new Map<string, number[]>();
  for (const [columns, labels] of [[template.data.columns, sourceLabels], [target.columns, targetLabels]] as const)
    for (const column of columns) { const found = labels.get(column.label) ?? []; found.push(column.index); labels.set(column.label, found); }
  return target.columns.flatMap(column => {
    const source = sourceLabels.get(column.label);
    return column.label && source?.length === 1 && targetLabels.get(column.label)?.length === 1 ? [{ source: source[0], target: column.index }] : [];
  });
}
export function applyMappingTemplate(template: AuthoringTemplate, context: MappingAuthoringContext, target: MappingDraftData, pairs: MappingTemplatePair[]): MappingDraftData {
  if (!isAuthoringTemplate(template) || template.kind !== 'mapping' || !isWorkbenchDraftData('mapping', target)) throw new Error('authoring-template-kind-invalid');
  assertMappingAuthoringContext(context);
  const count = context.columns.length;
  if (target.decisions.length !== count || target.decisions.some((decision, i) => decision.columnIndex !== i)
    || target.datatypeOverrides && target.datatypeOverrides.length !== count || !pairs.length || pairs.length > count
    || new Set(pairs.map(p => p.source)).size !== pairs.length || new Set(pairs.map(p => p.target)).size !== pairs.length)
    throw new Error('authoring-template-selection-invalid');
  const next = { ...structuredClone(target), datatypeOverrides: target.datatypeOverrides ? [...target.datatypeOverrides] : context.columns.map(() => null), actor: '', rationale: '' };
  for (const pair of pairs) {
    if (!index(pair.source, template.data.columns.length) || !index(pair.target, count)) throw new Error('authoring-template-selection-invalid');
    const source = template.data.columns[pair.source];
    if (mappingTemplateCompatibility(source, context.columns[pair.target]) !== 'eligible') throw new Error('authoring-template-ineligible');
    next.decisions[pair.target] = { columnIndex: pair.target, decision: source.decision, termId: source.termId };
    next.datatypeOverrides[pair.target] = source.datatype;
  }
  if (!isWorkbenchDraftData('mapping', next) || size(next) > WORKBENCH_DRAFT_LIMITS.dataBytes) throw new Error('authoring-template-result-invalid-or-too-large');
  return next;
}
/** Complete private observation structure; authenticity and a live target state remain outside this guard. */
export function isAuthoringAdoption(v: unknown): v is AuthoringAdoption {
  if (!object(v) || !exact(v, ['schemaVersion', 'observedAt', 'source', 'target', 'selection', 'before', 'after', 'scope'])
    || v.schemaVersion !== 'sodpub-authoring-adoption-local-copy-1' || typeof v.observedAt !== 'string' || v.observedAt.length > 40 || !Number.isFinite(Date.parse(v.observedAt))
    || v.scope !== 'browser-editor-adoption-only-not-save-validation-approval-or-lineage' || !object(v.source) || !exact(v.source, ['file', 'template'])
    || !isAuthoringTemplate(v.source.template) || !object(v.source.file) || !exact(v.source.file, ['bytes', 'sha256', 'base64'])
    || !Number.isSafeInteger(v.source.file.bytes) || Number(v.source.file.bytes) < 1 || Number(v.source.file.bytes) > AUTHORING_TEMPLATE_LIMITS.bytes
    || !preservationHash(v.source.file.sha256) || typeof v.source.file.base64 !== 'string' || v.source.file.base64.length !== 4 * Math.ceil(Number(v.source.file.bytes) / 3)
    || !/^[A-Za-z0-9+/]*={0,2}$/.test(v.source.file.base64)
    || !object(v.target) || !nativeStartUuid(v.target.jobId) || !preservationHash(v.target.contextRevision) || !object(v.selection)) return false;
  if (v.target.kind === 'metadata') return exact(v.target, ['jobId', 'contextRevision', 'kind']) && v.source.template.kind === 'metadata'
    && exact(v.selection, ['fields']) && Array.isArray(v.selection.fields) && v.selection.fields.length > 0 && v.selection.fields.length <= METADATA_TEMPLATE_FIELDS.length
    && new Set(v.selection.fields).size === v.selection.fields.length && v.selection.fields.every(f => METADATA_TEMPLATE_FIELDS.some(known => known === f))
    && isMetadataAuthoringInput(v.before) && isMetadataAuthoringInput(v.after);
  if (v.target.kind !== 'mapping' || !exact(v.target, ['jobId', 'contextRevision', 'kind', 'mapping']) || v.source.template.kind !== 'mapping'
    || !object(v.target.mapping) || !exact(v.target.mapping, ['methodVersion', 'catalogVersion', 'datatypePolicyVersion', 'columns'])
    || !exact(v.selection, ['pairs']) || !Array.isArray(v.selection.pairs) || !v.selection.pairs.length || v.selection.pairs.length > AUTHORING_TEMPLATE_LIMITS.columns
    || !v.selection.pairs.every(p => object(p) && exact(p, ['source', 'target']) && index(p.source, AUTHORING_TEMPLATE_LIMITS.columns) && index(p.target, AUTHORING_TEMPLATE_LIMITS.columns))) return false;
  try { assertMappingAuthoringContext(v.target.mapping as MappingAuthoringContext); } catch { return false; }
  const draft = (data: unknown) => object(data) && Object.keys(data).every(k => ['decisions', 'datatypeOverrides'].includes(k))
    && isWorkbenchDraftData('mapping', { ...data, actor: '', rationale: '' });
  return draft(v.before) && draft(v.after);
}
