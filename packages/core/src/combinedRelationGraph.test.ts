import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectCombinedRelationGraph, type CombinedRelationEdge } from './combinedRelationGraph.js';
import { createInstanceRdf } from './instanceRdf.js';
import { parseCsvBuffer } from './csv.js';

const edge = (sourceIRI: string, targetIRI: string, row = 1, propertyIRI = 'https://example.test/next'): CombinedRelationEdge =>
  ({ sourceIRI, targetIRI, row, propertyIRI, columnIndices: [1] });

test('weak connectivity includes isolated source rows, ignores direction and bounds deterministic group examples', () => {
  const edges = [edge('a', 'c'), edge('b', 'c'), edge('self', 'self')];
  const report = inspectCombinedRelationGraph(edges, ['a', 'b', 'c', 'isolated', 'self']).connectivity;
  assert.equal(report.entities, 5); assert.equal(report.groups, 3); assert.equal(report.isolatedEntities, 1); assert.equal(report.largestGroup, 3);
  assert.deepEqual(report.findings, [{ representativeIRI: 'a', entities: 3, isolated: false }, { representativeIRI: 'isolated', entities: 1, isolated: true }, { representativeIRI: 'self', entities: 1, isolated: false }]);
  assert.deepEqual(inspectCombinedRelationGraph([...edges].reverse(), ['self', 'isolated', 'c', 'b', 'a']).connectivity, report);
  const empty = inspectCombinedRelationGraph([], ['b', 'a', 'a']).connectivity;
  assert.equal(empty.groups, 2); assert.equal(empty.isolatedEntities, 2); assert.equal(empty.entities, 2);
  const many = inspectCombinedRelationGraph([], Array.from({ length: 30 }, (_, i) => 'source' + i)).connectivity;
  assert.equal(many.groups, 30); assert.equal(many.findings.length, 20);
  assert.throws(() => inspectCombinedRelationGraph([], Array(100001).fill('a')), /100000 source/);
});

test('combined graph detects cycles across properties, branching paths and self loops without counting inbound tails', () => {
  const report = inspectCombinedRelationGraph([
    edge('tail', 'a'), edge('a', 'b', 2), edge('a', 'c', 2), edge('b', 'a', 3, 'https://example.test/previous'),
    edge('b', 'c', 3), edge('c', 'b', 4), edge('c', 'sink', 4), edge('self', 'self', 5)
  ]);
  assert.equal(report.cyclicGroups, 2); assert.equal(report.cyclicEntities, 4);
  assert.equal(report.cyclicReferences, 6); assert.equal(report.cyclicRelations, 6);
  assert.equal(report.participatingEntities, 6);
  assert.ok(report.findings.every(f => f.sourceIRI !== 'tail' && f.targetIRI !== 'sink'));
  // Distinct directed paths to a sink are not cycles.
  assert.equal(inspectCombinedRelationGraph([edge('a', 'b'), edge('a', 'c'), edge('c', 'b'), edge('b', 'd')]).cyclicGroups, 0);
  assert.equal(inspectCombinedRelationGraph([]).cyclicGroups, 0);
});

test('combined graph distinguishes duplicate source references from distinct RDF statements and bounds findings', () => {
  const report = inspectCombinedRelationGraph([edge('a', 'a'), { ...edge('a', 'a'), columnIndices: [2] }, edge('a', 'a', 1, 'https://example.test/other')]);
  assert.equal(report.resolvedReferences, 3); assert.equal(report.distinctRelations, 2);
  assert.equal(report.cyclicReferences, 3); assert.equal(report.cyclicRelations, 2);
  const many = inspectCombinedRelationGraph(Array.from({ length: 30 }, (_, i) => edge(String(i), String((i + 1) % 30), i + 1)));
  assert.equal(many.cyclicGroups, 1); assert.equal(many.cyclicEntities, 30); assert.equal(many.findings.length, 20);
  assert.deepEqual(many.findings.map(f => f.row), Array.from({ length: 20 }, (_, i) => i + 1));
});

test('iterative combined analysis handles a long branching chain and its closing edge', () => {
  const edges = Array.from({ length: 20000 }, (_, i) => edge(String(i), String(i + 1), i + 1));
  assert.equal(inspectCombinedRelationGraph(edges).cyclicGroups, 0);
  const closed = inspectCombinedRelationGraph([...edges, edge('20000', '0', 20001)]);
  assert.equal(closed.cyclicEntities, 20001); assert.equal(closed.cyclicReferences, 20001);
  assert.throws(() => inspectCombinedRelationGraph(Array(100001).fill(edge('a', 'b'))), /100000/);
});

test('RDF records combined cycles across individually acyclic mappings without silently enforcing a global rule', async () => {
  const csv = parseCsvBuffer(Buffer.from('id,next,previous\na,b,\nb,,a\n'));
  const definition = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', classIRI: 'https://example.test/Record', ontologyImportId: 'a'.repeat(64) };
  const relations = [{ columnIndex: 1, propertyIRI: 'https://example.test/next', referencePolicy: { acyclic: true } }, { columnIndex: 2, propertyIRI: 'https://example.test/previous', referencePolicy: { acyclic: true } }];
  const rdf = await createInstanceRdf(csv, definition, [], relations);
  assert.equal(rdf.combinedRelations?.cyclicGroups, 1); assert.equal(rdf.combinedRelations?.cyclicReferences, 2);
  assert.equal(rdf.emittedRelations, 2);
  const removed = await createInstanceRdf(csv, definition, [], relations.slice(0, 1));
  assert.equal(removed.combinedRelations?.cyclicGroups, 0);
  const target = { jobId: 'external', csv: parseCsvBuffer(Buffer.from('id\nb\n')), definition: { ...definition, iriPrefix: 'https://example.test/targets/' } };
  const cross = await createInstanceRdf(csv, definition, [], [{ ...relations[0], referencePolicy: undefined, target }]);
  assert.equal(cross.combinedRelations?.cyclicGroups, 0);
  assert.equal(cross.combinedRelations?.participatingEntities, 2);
});
