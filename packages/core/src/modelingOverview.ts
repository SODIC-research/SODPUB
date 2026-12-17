import { isCanonicalReferencePolicy, type ReferencePolicy } from './rowRelations.js';
import { isCanonicalLiteralLanguage } from './literalLanguage.js';

export const MODELING_OVERVIEW_VERSION = 'sodpub-modeling-overview-1' as const;
export const MODELING_OVERVIEW_LIMITS = Object.freeze({ inputBytes: 8 * 1024 * 1024, responseBytes: 1024 * 1024, nodes: 512, relationships: 512, literals: 256, columns: 2500, labelUnits: 120 });
export const MODELING_OVERVIEW_EDITORS = ['primary', 'literals', 'rows', 'targets', 'children', 'child-relations'] as const;
export type ModelingOverviewEditor = typeof MODELING_OVERVIEW_EDITORS[number];
export type ModelingOverviewStatus = 'current' | 'stale' | 'retained' | 'missing';
export type ModelingOverviewNode = { id: string; kind: 'primary' | 'child' | 'target'; status: ModelingOverviewStatus; editor: ModelingOverviewEditor;
  key?: string; targetJobId?: string; targetSnapshotSha256?: string; identifierColumns: number[]; classIRIs: string[]; iriPrefix: string | null; conditionalRules: number };
export type ModelingOverviewRelationship = { id: string; source: string; target: string; propertyIRI: string; status: ModelingOverviewStatus; editor: ModelingOverviewEditor;
  mode: 'hierarchy' | 'same-row' | 'columns'; columnIndices: number[]; referencePolicy?: ReferencePolicy };
export type ModelingOverviewLiteral = { id: string; source: string; columnIndex: number; propertyIRI: string; datatype: string | null; language?: string; status: ModelingOverviewStatus; editor: 'literals' | 'children'; explicitRules: boolean };
export type ModelingOverview = {
  schemaVersion: typeof MODELING_OVERVIEW_VERSION; jobId: string; revision: string; modelStateRevision: string; observedAt: string;
  source: { csvSha256: string; csvwSha256: string; rows: number; columns: number };
  scope: { primaryAndChildren: 'existing-source-checks'; localRelationships: 'existing-source-checks'; literalReviews: 'retained-only'; separateTargets: 'retained-only'; approvalsGranted: false; rdfGenerated: false };
  nodes: ModelingOverviewNode[]; relationships: ModelingOverviewRelationship[]; literals: ModelingOverviewLiteral[];
  columns: { columnIndex: number; name: { text: string; codeUnits: number; truncated: boolean } | null }[];
};
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const exact = (value: Record<string, unknown>, keys: string[]) => Object.keys(value).every(key => keys.includes(key));
const text = (value: unknown, maximum: number): value is string => typeof value === 'string' && value.length > 0 && value.length <= maximum;
const count = (value: unknown, maximum = Number.MAX_SAFE_INTEGER): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= maximum;
const digest = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const uuid = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
const status = (value: unknown) => typeof value === 'string' && ['current', 'stale', 'retained', 'missing'].includes(value);
const editor = (value: unknown) => typeof value === 'string' && MODELING_OVERVIEW_EDITORS.includes(value as ModelingOverviewEditor);
const iri = (value: unknown): value is string => {
  if (!text(value, 4096) || /[\u0000-\u0020<>"{}|^`\\]/u.test(value)) return false;
  try { new URL(value); return true; } catch { return false; }
};
const columns = (value: unknown, size: number, maximum: number): value is number[] => Array.isArray(value) && value.length <= maximum && new Set(value).size === value.length && value.every(index => count(index, size - 1));

/** Complete bounded display contract, never a model, importable draft or export approval. */
export function isModelingOverview(value: unknown): value is ModelingOverview {
  if (!object(value) || !exact(value, ['schemaVersion', 'jobId', 'revision', 'modelStateRevision', 'observedAt', 'source', 'scope', 'nodes', 'relationships', 'literals', 'columns'])
    || value.schemaVersion !== MODELING_OVERVIEW_VERSION || !uuid(value.jobId) || !digest(value.revision) || !digest(value.modelStateRevision)
    || !text(value.observedAt, 40) || !Number.isFinite(Date.parse(value.observedAt)) || !object(value.source) || !exact(value.source, ['csvSha256', 'csvwSha256', 'rows', 'columns'])
    || !digest(value.source.csvSha256) || !digest(value.source.csvwSha256) || !count(value.source.rows) || !count(value.source.columns, 20000) || value.source.columns < 1
    || !object(value.scope) || !exact(value.scope, ['primaryAndChildren', 'localRelationships', 'literalReviews', 'separateTargets', 'approvalsGranted', 'rdfGenerated'])
    || value.scope.primaryAndChildren !== 'existing-source-checks' || value.scope.localRelationships !== 'existing-source-checks' || value.scope.literalReviews !== 'retained-only' || value.scope.separateTargets !== 'retained-only'
    || value.scope.approvalsGranted !== false || value.scope.rdfGenerated !== false || !Array.isArray(value.nodes) || !value.nodes.length || value.nodes.length > MODELING_OVERVIEW_LIMITS.nodes
    || !Array.isArray(value.relationships) || value.relationships.length > MODELING_OVERVIEW_LIMITS.relationships || !Array.isArray(value.literals) || value.literals.length > MODELING_OVERVIEW_LIMITS.literals
    || !Array.isArray(value.columns) || value.columns.length > MODELING_OVERVIEW_LIMITS.columns) return false;
  const size = value.source.columns, nodes = new Set<string>();
  for (const node of value.nodes) {
    if (!object(node) || !exact(node, ['id', 'kind', 'status', 'editor', 'key', 'targetJobId', 'targetSnapshotSha256', 'identifierColumns', 'classIRIs', 'iriPrefix', 'conditionalRules'])
      || !text(node.id, 160) || nodes.has(node.id) || typeof node.kind !== 'string' || !['primary', 'child', 'target'].includes(node.kind) || !status(node.status) || !editor(node.editor)
      || (node.key !== undefined && (!text(node.key, 32) || !/^[a-z][a-z0-9-]{0,31}$/.test(node.key))) || (node.targetJobId !== undefined && (!uuid(node.targetJobId) || node.targetJobId === value.jobId))
      || !columns(node.identifierColumns, 20000, 4) || !Array.isArray(node.classIRIs) || node.classIRIs.length > 12 || !node.classIRIs.every(iri)
      || !(node.iriPrefix === null || iri(node.iriPrefix)) || !count(node.conditionalRules, 8)) return false;
    if (node.kind === 'primary' && (node.id !== 'primary' || node.targetJobId !== undefined || node.targetSnapshotSha256 !== undefined || node.key !== undefined || node.editor !== 'primary')) return false;
    if (node.kind === 'child' && (!node.key || node.id !== 'child:' + node.key || node.targetJobId !== undefined || node.targetSnapshotSha256 !== undefined || node.editor !== 'children')) return false;
    if (node.kind === 'target' && (!node.targetJobId || !digest(node.targetSnapshotSha256) || node.id !== `target:${node.targetJobId}:${node.key ?? 'primary'}:${node.targetSnapshotSha256}` || node.status !== 'retained' || node.editor !== 'targets')) return false;
    if (node.status === 'current' && (!node.identifierColumns.length || !node.classIRIs.length || node.iriPrefix === null)) return false;
    nodes.add(node.id);
  }
  if (value.nodes.filter(node => node.kind === 'primary').length !== 1) return false;
  const identifiers = new Set<string>(), usedColumns = new Set<number>();
  for (const node of value.nodes) if (node.kind !== 'target') for (const index of node.identifierColumns) usedColumns.add(index);
  for (const entry of value.relationships) {
    if (!object(entry) || !exact(entry, ['id', 'source', 'target', 'propertyIRI', 'status', 'editor', 'mode', 'columnIndices', 'referencePolicy'])
      || !digest(entry.id) || identifiers.has(entry.id) || typeof entry.source !== 'string' || entry.source.startsWith('target:') || !nodes.has(entry.source) || typeof entry.target !== 'string' || !nodes.has(entry.target) || !iri(entry.propertyIRI) || !status(entry.status) || !editor(entry.editor)
      || typeof entry.mode !== 'string' || !['hierarchy', 'same-row', 'columns'].includes(entry.mode) || !columns(entry.columnIndices, 20000, 4) || !isCanonicalReferencePolicy(entry.referencePolicy)
      || (entry.mode === 'columns' ? entry.columnIndices.length < 1 : entry.columnIndices.length !== 0)) return false;
    if (entry.target.startsWith('target:') && (entry.status !== 'retained' || entry.editor !== 'targets')) return false;
    identifiers.add(entry.id); for (const index of entry.columnIndices) usedColumns.add(index);
  }
  for (const entry of value.literals) {
    if (!object(entry) || !exact(entry, ['id', 'source', 'columnIndex', 'propertyIRI', 'datatype', 'status', 'editor', 'explicitRules', ...(entry.language !== undefined ? ['language'] : [])]) || !digest(entry.id) || identifiers.has(entry.id) || !isCanonicalLiteralLanguage(entry.language)
      || typeof entry.source !== 'string' || !nodes.has(entry.source) || entry.source.startsWith('target:') || !count(entry.columnIndex, 19999) || !iri(entry.propertyIRI)
      || !(entry.datatype === null || text(entry.datatype, 160)) || entry.status !== 'retained' || typeof entry.editor !== 'string' || !['literals', 'children'].includes(entry.editor) || typeof entry.explicitRules !== 'boolean') return false;
    identifiers.add(entry.id); usedColumns.add(entry.columnIndex);
  }
  const displayed = new Set<number>();
  for (const column of value.columns) {
    if (!object(column) || !exact(column, ['columnIndex', 'name']) || !count(column.columnIndex, 19999) || displayed.has(column.columnIndex)) return false;
    if (column.columnIndex >= size ? column.name !== null : !object(column.name) || !exact(column.name, ['text', 'codeUnits', 'truncated'])
      || typeof column.name.text !== 'string' || column.name.text.length > MODELING_OVERVIEW_LIMITS.labelUnits || !count(column.name.codeUnits) || typeof column.name.truncated !== 'boolean'
      || column.name.text.length !== Math.min(column.name.codeUnits, MODELING_OVERVIEW_LIMITS.labelUnits) || column.name.truncated !== (column.name.codeUnits > MODELING_OVERVIEW_LIMITS.labelUnits)) return false;
    displayed.add(column.columnIndex);
  }
  return displayed.size === usedColumns.size && [...usedColumns].every(index => displayed.has(index));
}
