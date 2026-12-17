import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCombinedGraphPolicy, assessCombinedGraphPolicy } from './combinedGraphPolicy.js';
import { inspectCombinedRelationGraph } from './combinedRelationGraph.js';
import { createInstanceRdf } from './instanceRdf.js';
import { parseCsvBuffer } from './csv.js';

test('combined export policy is explicit and canonical, with malformed flags rejected', () => {
  for (const value of [undefined, {}, { acyclic: false }]) assert.equal(normalizeCombinedGraphPolicy(value), undefined);
  assert.deepEqual(normalizeCombinedGraphPolicy({ acyclic: true }), { acyclic: true });
  for (const value of [null, true, [], { acyclic: 'true' }, { acyclic: 1 }, { acyclic: true, other: false }]) assert.throws(() => normalizeCombinedGraphPolicy(value), /Invalid/);
  assert.equal(assessCombinedGraphPolicy(undefined, { acyclic: true }).passed, true);
});

test('policy assessment rejects self loops and joint cycles without treating converging paths as cycles', () => {
  const edge = (sourceIRI: string, targetIRI: string) => ({ sourceIRI, targetIRI, propertyIRI: 'https://example.test/next', row: 1, columnIndices: [1] });
  for (const edges of [[edge('a', 'a')], [edge('a', 'b'), edge('b', 'a')]]) {
    assert.equal(assessCombinedGraphPolicy(inspectCombinedRelationGraph(edges), { acyclic: true }).passed, false);
  }
  assert.equal(assessCombinedGraphPolicy(inspectCombinedRelationGraph([edge('a', 'c'), edge('b', 'c')]), { acyclic: true }).passed, true);
});

test('core RDF independently enforces joint acyclicity and retains the chosen policy on successful output', async () => {
  const model = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', classIRI: 'https://example.test/Record', ontologyImportId: 'a'.repeat(64) };
  const parse = (s: string) => parseCsvBuffer(Buffer.from(s));
  const relations = [{ columnIndex: 1, propertyIRI: 'https://example.test/next', referencePolicy: { acyclic: true } }, { columnIndex: 2, propertyIRI: 'https://example.test/back', referencePolicy: { acyclic: true } }];
  const csv = parse('id,next,back\na,b,\nb,,a\n');
  assert.equal((await createInstanceRdf(csv, model, [], relations)).combinedRelations?.cyclicGroups, 1);
  await assert.rejects(() => createInstanceRdf(csv, model, [], relations, { acyclic: true }), /combined|Combined/);
  const good = await createInstanceRdf(csv, model, [], relations.slice(0, 1), { acyclic: true });
  assert.deepEqual(good.graphPolicy, { acyclic: true }); assert.equal(good.graphPolicyAssessment?.passed, true);
});

test('incoming-source policy normalizes zero and combined choices and rejects invalid limits', () => {
  assert.deepEqual(normalizeCombinedGraphPolicy({ maxIncomingSources: 0 }), { maxIncomingSources: 0 });
  assert.deepEqual(normalizeCombinedGraphPolicy({ maxIncomingSources: 100000, acyclic: true }), { acyclic: true, maxIncomingSources: 100000 });
  assert.deepEqual(normalizeCombinedGraphPolicy({ acyclic: false, maxIncomingSources: 2 }), { maxIncomingSources: 2 });
  for (const value of [-1, 100001, 1.5, NaN, Infinity, '2', null, false]) assert.throws(() => normalizeCombinedGraphPolicy({ maxIncomingSources: value }), /Invalid/);
  assert.equal(assessCombinedGraphPolicy(undefined, { maxIncomingSources: 0 }).passed, true);
});

test('connectivity choice is canonical, requires evidence and combines with other selected rules', () => {
  assert.equal(normalizeCombinedGraphPolicy({ connected: false }), undefined);
  assert.deepEqual(normalizeCombinedGraphPolicy({ connected: true, maxIncomingSources: 2, acyclic: true }), { acyclic: true, maxIncomingSources: 2, connected: true });
  for (const connected of ['true', 1, null, []]) assert.throws(() => normalizeCombinedGraphPolicy({ connected }), /Invalid/);
  assert.throws(() => assessCombinedGraphPolicy(undefined, { connected: true }), /connectivity evidence/);
  const report = inspectCombinedRelationGraph([{ sourceIRI: 'a', targetIRI: 'b', propertyIRI: 'p', row: 1, columnIndices: [1] }], ['a', 'b', 'unused']);
  const failed = assessCombinedGraphPolicy(report, { connected: true });
  assert.equal(failed.passed, false); assert.equal(failed.connectivity?.groups, 2);
  assert.equal(assessCombinedGraphPolicy(inspectCombinedRelationGraph([], []), { connected: true }).passed, false);
  const self = inspectCombinedRelationGraph([{ sourceIRI: 'a', targetIRI: 'a', propertyIRI: 'p', row: 1, columnIndices: [1] }], ['a']);
  assert.equal(assessCombinedGraphPolicy(self, { connected: true }).passed, true);
  assert.equal(assessCombinedGraphPolicy(self, { connected: true, acyclic: true }).passed, false);
});

test('core connectivity enforcement includes literal-only rows and excludes unused separate targets', async () => {
  const model = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', classIRI: 'https://example.test/Record', ontologyImportId: 'a'.repeat(64) };
  const parse = (s: string) => parseCsvBuffer(Buffer.from(s));
  const assignment = { columnIndex: 1, propertyIRI: 'https://example.test/name', datatype: 'string' };
  await assert.rejects(() => createInstanceRdf(parse('id,name\na,A\nb,B\n'), model, [assignment], [], { connected: true }), /connectivity/);
  const single = await createInstanceRdf(parse('id,name\na,A\n'), model, [assignment], [], { connected: true });
  assert.equal(single.combinedRelations.connectivity.isolatedEntities, 1); assert.equal(single.graphPolicyAssessment?.passed, true);
  const target = { jobId: 'target', csv: parse('id\nc\nunused\n'), definition: { ...model, iriPrefix: 'https://example.test/places/' } };
  const relations = [{ columnIndex: 1, propertyIRI: 'https://example.test/next', target }];
  const joined = await createInstanceRdf(parse('id,next\na,c\nb,c\n'), model, [], relations, { connected: true, acyclic: true, maxIncomingSources: 2 });
  assert.equal(joined.combinedRelations.connectivity.entities, 3); assert.equal(joined.graphPolicyAssessment?.passed, true);
  await assert.rejects(() => createInstanceRdf(parse('id,next\na,c\nb,\n'), model, [], relations, { connected: true }), /connectivity/);
  await assert.rejects(() => createInstanceRdf(parse('id,next\na,c\nb,c\n'), model, [], relations, { connected: true, maxIncomingSources: 1 }), /connectivity|other export/);
});

test('joint incoming counts deduplicate source IRIs across properties and count all violations beyond bounded examples', () => {
  const edge = (sourceIRI: string, targetIRI: string, propertyIRI = 'p') => ({ sourceIRI, targetIRI, propertyIRI, row: 1, columnIndices: [1] });
  const edges = [edge('a', 'z'), edge('a', 'z', 'q'), edge('a', 'z'), edge('b', 'z')];
  const report = inspectCombinedRelationGraph(edges);
  assert.deepEqual(report.incomingSources.distribution, [{ sources: 2, targets: 1 }]);
  const blocked = assessCombinedGraphPolicy(report, { maxIncomingSources: 1 });
  assert.equal(blocked.passed, false); assert.equal(blocked.incomingSources?.aboveMaximum, 1);
  assert.deepEqual(blocked.incomingSources?.findings, [{ targetIRI: 'z', sources: 2 }]);
  assert.equal(assessCombinedGraphPolicy(report, { maxIncomingSources: 2 }).passed, true);
  const many = inspectCombinedRelationGraph(Array.from({ length: 30 }, (_, i) => [edge('a', 'target' + i), edge('b', 'target' + i)]).flat());
  const assessment = assessCombinedGraphPolicy(many, { maxIncomingSources: 1 });
  assert.equal(assessment.incomingSources?.aboveMaximum, 30); assert.equal(assessment.incomingSources?.findings.length, 20);
  assert.deepEqual(inspectCombinedRelationGraph([...edges].reverse()).incomingSources, report.incomingSources);
  assert.equal(assessCombinedGraphPolicy(inspectCombinedRelationGraph([edge('a', 'a')]), { maxIncomingSources: 1 }).passed, true);
  assert.equal(assessCombinedGraphPolicy(inspectCombinedRelationGraph([edge('a', 'a')]), { acyclic: true, maxIncomingSources: 1 }).passed, false);
});

test('core enforces joint incoming limits across independently unique mappings and separate target datasets', async () => {
  const model = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', classIRI: 'https://example.test/Record', ontologyImportId: 'a'.repeat(64) };
  const csv = parseCsvBuffer(Buffer.from('id,next,other\na,c,\nb,,c\nc,,\n'));
  const relations = [{ columnIndex: 1, propertyIRI: 'https://example.test/next', referencePolicy: { uniqueTargets: true } }, { columnIndex: 2, propertyIRI: 'https://example.test/other', referencePolicy: { uniqueTargets: true } }];
  await assert.rejects(() => createInstanceRdf(csv, model, [], relations, { maxIncomingSources: 1 }), /incoming-source/);
  const good = await createInstanceRdf(csv, model, [], relations, { acyclic: true, maxIncomingSources: 2 });
  assert.equal(good.graphPolicyAssessment?.passed, true); assert.equal(good.graphPolicyAssessment?.incomingSources?.observedMaximum, 2);
  await assert.rejects(() => createInstanceRdf(csv, model, [], relations, { maxIncomingSources: 0 }), /incoming-source/);
  const target = { jobId: 'target', csv: parseCsvBuffer(Buffer.from('id\nc\n')), definition: { ...model, iriPrefix: 'https://example.test/places/' } };
  await assert.rejects(() => createInstanceRdf(csv, model, [], relations.map(r => ({ ...r, target })), { maxIncomingSources: 1 }), /incoming-source/);
});
