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

test('target cardinality canonicalizes zero minima and rejects malformed bounds without changing legacy rules', () => {
  assert.equal(normalizeReferencePolicy({ targetCardinality: { min: 0 } }), undefined);
  assert.deepEqual(normalizeReferencePolicy({ targetCardinality: { max: 2, min: 0 } }), { targetCardinality: { max: 2 } });
  assert.deepEqual(normalizeReferencePolicy({ targetCardinality: { max: 0 } }), { targetCardinality: { max: 0 } });
  assert.deepEqual(normalizeReferencePolicy({ required: true, targetCardinality: { min: 0 } }), { required: true });
  for (const targetCardinality of [null, false, [], {}, { min: '1' }, { max: 1.1 }, { min: -1 }, { min: 100001 }, { min: 2, max: 1 }, { min: 1, typo: true }, { max: NaN }]) {
    assert.throws(() => normalizeReferencePolicy({ targetCardinality }));
  }
  const csv = parse('id,parent\na,a\nb,a\n');
  assert.deepEqual(inspectRowRelation(csv, definition, 1, property, undefined, undefined, { targetCardinality: { min: 0 } }), inspectRowRelation(csv, definition, 1, property));
});

test('local cardinality counts every target, preserves zero references and reports both bounds in target order', () => {
  const csv = parse('id,parent\na,a\nb,a\nc,b\nd,\n');
  const report = inspectRowRelation(csv, definition, 1, property, undefined, undefined, { targetCardinality: { min: 1, max: 1 } });
  assert.equal(report.methodVersion, 'sodpub-row-relation-check-11');
  assert.equal(report.status, 'constraint-violations');
  assert.deepEqual(report.targetCardinality, { min: 1, max: 1, totalTargets: 4, withinBounds: 1, belowMinimum: 2, aboveMaximum: 1, findings: [
    { targetRow: 1, targetIRI: definition.iriPrefix + 'a', references: 2, reason: 'above-maximum' },
    { targetRow: 3, targetIRI: definition.iriPrefix + 'c', references: 0, reason: 'below-minimum' },
    { targetRow: 4, targetIRI: definition.iriPrefix + 'd', references: 0, reason: 'below-minimum' }
  ] });
  const many = inspectRowRelation(parse('id,parent\n' + Array.from({ length: 30 }, (_, i) => `${i},0`).join('\n')), definition, 1, property, undefined, undefined, { targetCardinality: { min: 1 } });
  assert.equal(many.targetCardinality?.belowMinimum, 29); assert.equal(many.targetCardinality?.findings.length, 20);
  const unresolved = inspectRowRelation(parse('id,parent\na,unknown\n'), definition, 1, property, undefined, undefined, { targetCardinality: { min: 1 } });
  assert.equal(unresolved.status, 'unresolved-targets'); assert.equal(unresolved.targetCardinality?.belowMinimum, 1);
});

test('separate composite target cardinality is inclusive and counts unused conditional targets', () => {
  const target = { csv: parse('area,id,kind\n001,01,special\n1,01,ordinary\n'), definition: { ...definition, columnIndices: [0, 1], iriPrefix: 'https://example.test/targets/',
    conditionalClasses: [{ columnIndex: 2, equals: 'special', classIRI: 'https://example.test/Special' }] } };
  const source = parse('id,area,ref\na,001,01\nb,001,01\nc,1,01\nd,1,01\ne,,\n');
  const policy = { targetCardinality: { min: 2, max: 2 } };
  const report = inspectRowRelation(source, definition, 1, property, [1, 2], target, policy);
  assert.equal(report.methodVersion, 'sodpub-target-row-relation-check-9'); assert.equal(report.status, 'compatible-within-scope');
  assert.equal(report.targetCardinality?.withinBounds, 2);
  const onlyFirst = inspectRowRelation(parse('id,area,ref\na,001,01\nb,001,01\n'), definition, 1, property, [1, 2], target, policy);
  assert.equal(onlyFirst.targetCardinality?.belowMinimum, 1);
  assert.equal(onlyFirst.targetCardinality?.findings[0].targetIRI, 'https://example.test/targets/1/01');
  for (const extra of [{ uniqueTargets: true }, { required: true }]) assert.equal(inspectRowRelation(source, definition, 1, property, [1, 2], target, { ...policy, ...extra }).status, 'constraint-violations');
});

test('RDF independently enforces target cardinality per selection and retains successful counts', async () => {
  const target = { jobId: 'target', csv: parse('id\n001\n1\n'), definition: { ...definition, iriPrefix: 'https://example.test/targets/' } };
  const link = { columnIndex: 1, propertyIRI: property.iri, referencePolicy: { targetCardinality: { min: 2, max: 2 } }, target };
  const source = parse('id,ref\na,001\nb,001\nc,1\nd,1\n');
  const rdf = await createInstanceRdf(source, definition, [], [link]);
  assert.equal(rdf.relationColumns[0].targetCardinality?.withinBounds, 2); assert.equal(rdf.subjects, 4);
  assert.deepEqual(rdf.relationColumns[0].referencePolicy, link.referencePolicy);
  for (const csv of ['id,ref\na,001\nb,1\n', 'id,ref\na,001\nb,001\nc,001\nd,1\ne,1\n']) {
    await assert.rejects(() => createInstanceRdf(parse(csv), definition, [], [link]), /target cardinality/);
  }
  const split = parse('id,p,q\na,001,1\nb,1,001\n');
  await assert.rejects(() => createInstanceRdf(split, definition, [], [link, { ...link, columnIndex: 2 }]), /target cardinality/);
  const local = parse('id,parent\na,b\nb,a\n');
  assert.equal((await createInstanceRdf(local, definition, [], [{ ...link, target: undefined, referencePolicy: { targetCardinality: { min: 1, max: 1 } } }])).relationColumns[0].targetCardinality?.withinBounds, 2);
  await assert.rejects(() => createInstanceRdf(local, definition, [], [{ ...link, target: undefined, referencePolicy: { targetCardinality: { min: 1 }, acyclic: true } }]), /forbidden cycle/);
});
