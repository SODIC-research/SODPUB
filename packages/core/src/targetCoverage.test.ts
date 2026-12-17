import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvBuffer } from './csv.js';
import { inspectOntology } from './ontologyInspection.js';
import { inspectRowRelation, normalizeReferencePolicy } from './rowRelations.js';
import { createInstanceRdf } from './instanceRdf.js';

const parse = (text: string) => parseCsvBuffer(Buffer.from(text));
const definition = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', ontologyImportId: 'a'.repeat(64), classIRI: 'https://example.test/Record' };
const property = inspectOntology(`@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
  <related> a owl:ObjectProperty; rdfs:domain <Record>; rdfs:range <Record>.`, 'https://example.test/').properties[0];
const policy = { requireAllTargets: true };

test('target coverage counts distinct targets with bounded findings and preserves legacy reports', () => {
  const csv = parse('id,parent\n001,001\n002,001\n003,\n');
  const report = inspectRowRelation(csv, definition, 1, property, undefined, undefined, policy);
  assert.equal(report.methodVersion, 'sodpub-row-relation-check-10');
  assert.equal(report.status, 'constraint-violations');
  assert.equal(report.constraintViolations?.unreferencedTargets, 2);
  assert.deepEqual(report.targetCoverage, { totalTargets: 3, referencedTargets: 1, unreferencedTargets: 2,
    findings: [{ targetRow: 2, targetIRI: definition.iriPrefix + '002' }, { targetRow: 3, targetIRI: definition.iriPrefix + '003' }] });
  assert.ok(report.reasons.includes('unreferenced-targets'));
  const many = parse('id,parent\n' + Array.from({ length: 30 }, (_, i) => `${i},0`).join('\n'));
  const bounded = inspectRowRelation(many, definition, 1, property, undefined, undefined, policy);
  assert.equal(bounded.targetCoverage?.unreferencedTargets, 29); assert.equal(bounded.targetCoverage?.findings.length, 20);
  for (const flags of [{}, { uniqueTargets: true }, { acyclic: true }, { required: true, forbidSelfReferences: true }]) {
    assert.deepEqual(inspectRowRelation(csv, definition, 1, property, undefined, undefined, { ...flags, requireAllTargets: false }),
      inspectRowRelation(csv, definition, 1, property, undefined, undefined, flags));
  }
  assert.equal(normalizeReferencePolicy({ requireAllTargets: false }), undefined);
  for (const value of [null, 1, 'true', []]) assert.throws(() => normalizeReferencePolicy({ requireAllTargets: value }));
  const unresolved = inspectRowRelation(parse('id,parent\na,unknown\nb,\n'), definition, 1, property, undefined, undefined, policy);
  assert.equal(unresolved.status, 'unresolved-targets'); assert.equal(unresolved.targetCoverage?.unreferencedTargets, 2);
});

test('local coverage permits cycles and self references while independent constraints still apply', () => {
  const csv = parse('id,parent\na,b\nb,a\n');
  const report = inspectRowRelation(csv, definition, 1, property, undefined, undefined, { ...policy, uniqueTargets: true, required: true, forbidSelfReferences: true });
  assert.equal(report.status, 'compatible-within-scope'); assert.equal(report.targetCoverage?.unreferencedTargets, 0);
  const cyclic = inspectRowRelation(csv, definition, 1, property, undefined, undefined, { ...policy, acyclic: true });
  assert.equal(cyclic.status, 'constraint-violations'); assert.equal(cyclic.constraintViolations?.cycles, 1);
  assert.equal(inspectRowRelation(parse('id,parent\na,a\n'), definition, 1, property, undefined, undefined, policy).status, 'compatible-within-scope');
  assert.equal(inspectRowRelation(parse('id,parent\na,a\n'), definition, 1, property, undefined, undefined, { ...policy, forbidSelfReferences: true }).status, 'constraint-violations');
});

test('cross-dataset coverage uses exact composite identities and includes targets outside conditional classes', () => {
  const target = { csv: parse('area,id,kind\n001,01,special\n1,01,ordinary\n'), definition: { ...definition, columnIndices: [0, 1], iriPrefix: 'https://example.test/targets/',
    conditionalClasses: [{ columnIndex: 2, equals: 'special', classIRI: 'https://example.test/Special' }] } };
  const source = parse('id,area,ref\na,001,01\nb,,\n');
  const report = inspectRowRelation(source, definition, 1, property, [1, 2], target, policy);
  assert.equal(report.methodVersion, 'sodpub-target-row-relation-check-8'); assert.equal(report.targetCoverage?.unreferencedTargets, 1);
  assert.deepEqual(report.targetCoverage?.findings, [{ targetRow: 2, targetIRI: 'https://example.test/targets/1/01' }]);
  const covered = parse('id,area,ref\na,001,01\nb,1,01\nc,,\nd,001,01\n');
  const complete = inspectRowRelation(covered, definition, 1, property, [1, 2], target, policy);
  assert.equal(complete.status, 'compatible-within-scope'); assert.equal(complete.counts.empty, 1);
  assert.equal(complete.targetCoverage?.referencedTargets, 2);
  assert.equal(inspectRowRelation(covered, definition, 1, property, [1, 2], target, { ...policy, uniqueTargets: true }).status, 'constraint-violations');
  assert.equal(inspectRowRelation(covered, definition, 1, property, [1, 2], target, { ...policy, required: true }).status, 'constraint-violations');
});

test('RDF enforces complete coverage per selection, retains counts and never merges mappings', async () => {
  const link = { columnIndex: 1, propertyIRI: property.iri, referencePolicy: policy };
  const csv = parse('id,parent\na,b\nb,a\n');
  const result = await createInstanceRdf(csv, definition, [], [link]);
  assert.deepEqual(result.relationColumns[0].targetCoverage, { totalTargets: 2, referencedTargets: 2, unreferencedTargets: 0 });
  assert.deepEqual(result.relationColumns[0].referencePolicy, policy);
  const split = parse('id,p,q\na,b,\nb,,a\n');
  await assert.rejects(() => createInstanceRdf(split, definition, [], [link, { ...link, columnIndex: 2 }]), /unreferenced target/);
  assert.equal((await createInstanceRdf(split, definition, [], [{ ...link, referencePolicy: undefined }])).relationColumns[0].targetCoverage, undefined);
  const target = { jobId: 'target', csv: parse('id\n001\n1\n'), definition: { ...definition, iriPrefix: 'https://example.test/targets/' } };
  await assert.rejects(() => createInstanceRdf(parse('id,ref\na,001\nb,001\n'), definition, [], [{ ...link, target }]), /unreferenced target/);
  const cross = await createInstanceRdf(parse('id,ref\na,001\nb,1\nc,\nd,001\n'), definition, [], [{ ...link, target }]);
  assert.equal(cross.relationColumns[0].targetCoverage?.referencedTargets, 2); assert.equal(cross.omittedEmptyReferences, 1);
  assert.equal(cross.subjects, 4); // Target resources are not copied.
  await assert.rejects(() => createInstanceRdf(csv, definition, [], [{ ...link, referencePolicy: { ...policy, acyclic: true } }]), /forbidden cycle/);
});
