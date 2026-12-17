import { createHash } from 'node:crypto';
import { MODELING_OVERVIEW_VERSION, MODELING_OVERVIEW_LIMITS, isModelingOverview, rowSubjectDeclaredClasses, deriveNamedChildSubject,
  type ModelingOverview, type ModelingOverviewNode, type ModelingOverviewRelationship, type ModelingOverviewLiteral, type RowSubjectDefinition } from '@sodpub/core';
import { loadRowSubjectContextUnlocked } from './rowSubjectModels.js';
import { readRowRelationOptionsUnlocked } from './rowRelations.js';
import { readNestedResourceOptionsUnlocked } from './nestedResources.js';
import { readNestedRelationOptionsUnlocked } from './nestedRelations.js';
import { targetSnapshotDefinition } from './targetRelationReviews.js';
import { withMetadataLock } from './metadataMutation.js';
import { RDF_LANG_STRING } from '@sodpub/core';

const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const childId = (key?: string) => key === undefined ? 'primary' : 'child:' + key;
/** One source-owned inventory. Foreign model snapshots remain explicitly unverified.
 * No target lock, remote request, mutation, source-cell examples or approval. */
export const readModelingOverview = (jobDir: string, jobId: string) => withMetadataLock(jobDir, () => readModelingOverviewUnlocked(jobDir, jobId));
/** Caller owns the source lock; a combined semantic handoff additionally owns all referenced target locks. */
export async function readModelingOverviewUnlocked(jobDir: string, jobId: string): Promise<ModelingOverview> {
  const data = await loadRowSubjectContextUnlocked(jobDir, MODELING_OVERVIEW_LIMITS.inputBytes);
  const children = await readNestedResourceOptionsUnlocked(jobDir, data);
  const nested = await readNestedRelationOptionsUnlocked(jobDir, data);
  const rows = data.state.current && !data.state.stale && data.state.current.model.valid ? await readRowRelationOptionsUnlocked(jobDir, data) : null;
  const nodes = new Map<string, ModelingOverviewNode>(), relationships: ModelingOverviewRelationship[] = [], literals: ModelingOverviewLiteral[] = [];
  const current = data.state.current, root = current?.model.definition;
  const describe = (definition?: RowSubjectDefinition) => ({ identifierColumns: definition ? definition.columnIndices ?? [definition.columnIndex] : [],
    classIRIs: definition ? rowSubjectDeclaredClasses(definition) : [], iriPrefix: definition?.iriPrefix ?? null, conditionalRules: definition?.conditionalClasses?.length ?? 0 });
  nodes.set('primary', { id: 'primary', kind: 'primary', status: !current ? 'missing' : data.state.stale || !current.model.valid ? 'stale' : 'current', editor: 'primary', ...describe(root) });
  const localNode = (key?: string) => {
    const id = childId(key);
    if (!nodes.has(id)) nodes.set(id, { id, kind: 'child', key: key!, status: 'missing', editor: 'children', ...describe() });
    return id;
  };
  for (const child of children.active) {
    const d = child.definition;
    const subject = child.assessment?.identityBinding?.childDefinition ?? deriveNamedChildSubject(child.source.parentDefinition, d);
    nodes.set(childId(d.key), { id: childId(d.key), kind: 'child', key: d.key, status: child.stale ? 'stale' : 'current', editor: 'children',
      identifierColumns: subject.columnIndices ?? [subject.columnIndex], classIRIs: [d.classIRI], iriPrefix: d.iriPrefix, conditionalRules: 0 });
  }
  const addRelation = (selection: unknown, entry: Omit<ModelingOverviewRelationship, 'id'>) => relationships.push({ id: hash(['relation', selection]), ...entry });
  const addLiteral = (selection: unknown, entry: Omit<ModelingOverviewLiteral, 'id'>) => literals.push({ id: hash(['literal', selection]), ...entry });
  for (const child of children.active) {
    const d = child.definition, source = localNode(d.parentKey), target = childId(d.key);
    addRelation(['hierarchy', d.key], { source, target, propertyIRI: d.propertyIRI, status: child.stale ? 'stale' : 'current', editor: 'children', mode: 'hierarchy', columnIndices: [] });
    for (const a of d.assignments) addLiteral(['child', d.key, a.columnIndex], { source: target, columnIndex: a.columnIndex, propertyIRI: a.propertyIRI,
      datatype: (child.assessment?.literals.find(literal => literal.columnIndex === a.columnIndex)?.literalDatatype
        ?? child.assessment?.literals.find(literal => literal.columnIndex === a.columnIndex)?.range)?.replace('http://www.w3.org/2001/XMLSchema#', '') ?? null,
      ...(a.language ? { language: a.language } : {}), status: 'retained', editor: 'children', explicitRules: !!a.valuePolicy });
  }
  for (const entry of data.imported.active) addLiteral(['primary', entry.columnIndex], { source: 'primary', columnIndex: entry.columnIndex, propertyIRI: entry.propertyIRI,
    datatype: entry.language ? RDF_LANG_STRING : entry.datatype, ...(entry.language ? { language: entry.language } : {}), status: 'retained', editor: 'literals', explicitRules: !!entry.valuePolicy });
  for (const entry of data.relations.active) {
    const columnIndices = entry.columnIndices ?? [entry.columnIndex];
    const checked = rows?.activeAssignments.find(assignment => JSON.stringify(assignment.columnIndices ?? [assignment.columnIndex]) === JSON.stringify(columnIndices));
    addRelation(['rows', columnIndices], { source: 'primary', target: 'primary', propertyIRI: entry.propertyIRI, status: !checked || checked.stale ? 'stale' : 'current', editor: 'rows', mode: 'columns', columnIndices,
      ...(entry.referencePolicy ? { referencePolicy: entry.referencePolicy } : {}) });
  }
  for (const entry of nested.active) {
    const d = entry.definition;
    addRelation(['nested', d.key], { source: localNode(d.sourceKey), target: localNode(d.targetKey), propertyIRI: d.propertyIRI, status: entry.stale ? 'stale' : 'current', editor: 'child-relations',
      mode: d.reference.mode, columnIndices: d.reference.mode === 'columns' ? d.reference.columnIndices : [], ...(d.referencePolicy ? { referencePolicy: d.referencePolicy } : {}) });
  }
  for (const entry of data.targetRelations.active) {
    const targetSnapshotSha256 = hash(entry.target), id = `target:${entry.targetJobId}:${entry.targetResourceKey ?? 'primary'}:${targetSnapshotSha256}`, definition = targetSnapshotDefinition(entry.target);
    const node: ModelingOverviewNode = { id, kind: 'target', targetJobId: entry.targetJobId, targetSnapshotSha256, ...(entry.targetResourceKey ? { key: entry.targetResourceKey } : {}), status: 'retained', editor: 'targets', ...describe(definition) };
    nodes.set(id, node);
    addRelation(['target', entry.targetJobId, entry.targetResourceKey ?? null, entry.sourceResourceKey ?? null, entry.columnIndices ?? [entry.columnIndex]], {
      source: localNode(entry.sourceResourceKey), target: id, propertyIRI: entry.propertyIRI, status: 'retained', editor: 'targets', mode: 'columns', columnIndices: entry.columnIndices ?? [entry.columnIndex],
      ...(entry.referencePolicy ? { referencePolicy: entry.referencePolicy } : {}) });
  }
  const usedColumns = new Set<number>();
  for (const node of nodes.values()) if (node.kind !== 'target') for (const index of node.identifierColumns) usedColumns.add(index);
  for (const entry of relationships) for (const index of entry.columnIndices) usedColumns.add(index);
  for (const entry of literals) usedColumns.add(entry.columnIndex);
  const payload = { schemaVersion: MODELING_OVERVIEW_VERSION, jobId, modelStateRevision: data.state.revision,
    source: { csvSha256: data.sourceSha256, csvwSha256: data.csvwSha256, rows: data.csv.records.length, columns: data.csv.header.length },
    scope: { primaryAndChildren: 'existing-source-checks' as const, localRelationships: 'existing-source-checks' as const, literalReviews: 'retained-only' as const, separateTargets: 'retained-only' as const, approvalsGranted: false as const, rdfGenerated: false as const },
    nodes: [...nodes.values()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0), relationships: relationships.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0), literals: literals.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    columns: [...usedColumns].sort((a, b) => a - b).map(columnIndex => {
      const name = data.csv.header[columnIndex];
      return { columnIndex, name: name === undefined ? null : { text: name.slice(0, MODELING_OVERVIEW_LIMITS.labelUnits), codeUnits: name.length, truncated: name.length > MODELING_OVERVIEW_LIMITS.labelUnits } };
    }) };
  const result = { ...payload, observedAt: new Date().toISOString(), revision: hash([payload, children.historyRevision, nested.historyRevision]) };
  if (!isModelingOverview(result) || Buffer.byteLength(JSON.stringify(result)) > MODELING_OVERVIEW_LIMITS.responseBytes) throw new Error('Complete modeling overview exceeds its contract or bounds');
  return result;
}
