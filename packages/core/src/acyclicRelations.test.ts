import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvBuffer } from './csv.js';
import { inspectOntology } from './ontologyInspection.js';
import { inspectRowRelation } from './rowRelations.js';
import { createInstanceRdf } from './instanceRdf.js';

const parse = (s: string) => parseCsvBuffer(Buffer.from(s));
const definition = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', ontologyImportId: 'a'.repeat(64), classIRI: 'https://example.test/Record' };
const property = inspectOntology(`@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
  <parent> a owl:ObjectProperty; rdfs:domain <Record>; rdfs:range <Record>.`, 'https://example.test/').properties[0];
const inspect = (s: string, policy: unknown = { acyclic: true }) => inspectRowRelation(parse(s), definition, 1, property, undefined, undefined, policy);

test('acyclic review reports exact cycle edges, excluding inbound tails and counting self cycles', () => {
  const csv = 'id,parent\ntail,a\na,b\nb,a\nself,self\nroot,\nleaf,root\n';
  const report = inspect(csv);
  assert.equal(report.methodVersion, 'sodpub-row-relation-check-8'); assert.equal(report.status, 'constraint-violations');
  assert.equal(report.constraintViolations?.cycles, 2); assert.equal(report.constraintViolations?.cyclicReferences, 3);
  assert.deepEqual(report.cycleFindings, [{ row: 2, targetRow: 3 }, { row: 3, targetRow: 2 }, { row: 4, targetRow: 4 }]);
  assert.ok(!report.reasons.includes('self-references'));
  for (const policy of [{}, { uniqueTargets: true }, { required: true, forbidSelfReferences: true }]) {
    assert.deepEqual(inspect(csv, { ...policy, acyclic: false }), inspect(csv, policy));
  }
  assert.throws(() => inspect(csv, { acyclic: 'true' }), /Invalid reference policy/);
  const unresolved = inspect(csv + 'missing,unknown\n');
  assert.equal(unresolved.status, 'unresolved-targets'); assert.equal(unresolved.constraintViolations?.cycles, 2);
});

test('long paths are stack safe and full cycle counts are retained beyond the display limit', () => {
  const rows = Array.from({ length: 30000 }, (_, i) => `${i},${i === 29999 ? '' : i + 1}`);
  const report = inspect('id,parent\n' + rows.join('\n'));
  assert.equal(report.status, 'compatible-within-scope'); assert.equal(report.constraintViolations?.cycles, 0);
  rows[29999] = '29999,0';
  const loop = inspect('id,parent\n' + rows.join('\n'));
  assert.equal(loop.constraintViolations?.cycles, 1); assert.equal(loop.constraintViolations?.cyclicReferences, 30000);
  assert.equal(loop.cycleFindings?.length, 20);
  const many = inspect('id,parent\n' + Array.from({ length: 25 }, (_, i) => `${i},${i}`).join('\n'));
  assert.equal(many.constraintViolations?.cycles, 25); assert.equal(many.cycleFindings?.length, 20);
});

test('composite keys preserve exact identities and separate targets cannot request cycle checks', () => {
  const csv = parse('area,id,p,q\n001,01,1,01\n1,01,,\n');
  const model = { ...definition, columnIndices: [0, 1] };
  assert.equal(inspectRowRelation(csv, model, 2, property, [2, 3], undefined, { acyclic: true }).status, 'compatible-within-scope');
  const cyclic = parse('area,id,p,q\n001,01,1,01\n1,01,001,01\n');
  assert.equal(inspectRowRelation(cyclic, model, 2, property, [2, 3], undefined, { acyclic: true }).constraintViolations?.cycles, 1);
  assert.throws(() => inspectRowRelation(csv, model, 2, property, [2, 3], { csv, definition: model }, { acyclic: true }), /only within one dataset/);
});

test('RDF enforces cycle rules independently per relationship, preserving empty endpoints and legacy cycles', async () => {
  const relation = { columnIndex: 1, propertyIRI: property.iri, referencePolicy: { acyclic: true } };
  const cycle = parse('id,parent\na,b\nb,a\n');
  await assert.rejects(() => createInstanceRdf(cycle, definition, [], [relation]), /forbidden cycle/);
  await assert.rejects(() => createInstanceRdf(parse('id,parent\na,a\n'), definition, [], [relation]), /forbidden cycle/);
  assert.equal((await createInstanceRdf(cycle, definition, [], [{ ...relation, referencePolicy: undefined }])).emittedRelations, 2);
  // The union is cyclic, but neither reviewed column selection is cyclic by itself.
  const separate = await createInstanceRdf(parse('id,p,q\na,b,\nb,,a\n'), definition, [], [relation, { ...relation, columnIndex: 2 }]);
  assert.equal(separate.emittedRelations, 2); assert.equal(separate.omittedEmptyReferences, 2);
  assert.deepEqual(separate.relationColumns[0].referencePolicy, { acyclic: true });
  await assert.rejects(() => createInstanceRdf(cycle, definition, [], [{ ...relation, target: { jobId: 'target', csv: cycle, definition: { ...definition, iriPrefix: 'https://example.test/target/' } } }]), /only within one dataset/);
});
