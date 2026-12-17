import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { inspectOntology } from './ontologyInspection.js';

const prefixes = `@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .`;
const base = 'https://example.test/vocabulary/';

test('inspection preserves source bytes, resolves relative IRIs and retains conjunctive domains', () => {
  const turtle = prefixes + `
<Record> a owl:Class; rdfs:label "Datensatz"@de .
<identifier> a owl:DatatypeProperty; rdfs:domain <Record>, <IdentifiedThing>; rdfs:range xsd:string .
<identifier> rdfs:range xsd:string .`;
  const report = inspectOntology(turtle, base);
  assert.equal(report.sourceSha256, createHash('sha256').update(turtle).digest('hex'));
  assert.equal(report.classes[0].iri, base + 'Record');
  assert.equal(report.classes[0].labels[0].language, 'de');
  assert.deepEqual(report.properties[0].domains.map(d => d.value), [base + 'Record', base + 'IdentifiedThing']);
  assert.equal(report.properties[0].ranges.length, 1);
  assert.equal(report.properties[0].literalRangeSupported, true);
  assert.equal(report.properties[0].applicability, 'requires-row-subject-review');
  assert.equal(report.assignmentsApplied, false);
});

test('object properties, complex domains and unsupported ranges remain unassigned; imports stay local', () => {
  const turtle = prefixes + `
<> owl:imports <https://unreachable.invalid/ontology> .
<related> a owl:ObjectProperty; rdfs:range <Record> .
<complex> a owl:DatatypeProperty; rdfs:domain [ owl:unionOf (<A> <B>) ]; rdfs:range xsd:string .
<ambiguous> rdfs:range xsd:string, xsd:integer .`;
  const report = inspectOntology(turtle, base);
  assert.deepEqual(report, inspectOntology(turtle, base));
  assert.equal(report.importsResolved, false);
  assert.deepEqual(report.imports, ['https://unreachable.invalid/ontology']);
  assert.ok(report.properties.every(p => !p.literalRangeSupported));
  assert.ok(report.properties.find(p => p.iri.endsWith('/related'))!.reasons.includes('object-property-needs-entity-model'));
  assert.ok(report.properties.find(p => p.iri.endsWith('/complex'))!.reasons.includes('complex-domain'));
});

test('rejects malformed/oversized input and unsafe base IRIs; does not mistake literal types for classes', () => {
  for (const turtle of ['', 'not turtle', '#' + 'x'.repeat(262144)]) assert.throws(() => inspectOntology(turtle, base));
  for (const iri of ['relative', 'file:///tmp/', 'https://user:secret@example.test/', base + '#fragment']) {
    assert.throws(() => inspectOntology(prefixes, iri));
  }
  assert.throws(() => inspectOntology(prefixes + Array.from({ length: 201 }, (_, i) => `<C${i}> a owl:Class .`).join('\n'), base), /200/);
  assert.throws(() => inspectOntology(prefixes + Array.from({ length: 201 }, (_, i) => `<p${i}> a owl:DatatypeProperty .`).join('\n'), base), /200/);
  assert.throws(() => inspectOntology('<a> <b> <c>.\n'.repeat(10001), base), /10000/);
  assert.equal(inspectOntology(prefixes + '<Fake> a "http://www.w3.org/2002/07/owl#Class" .', base).classes.length, 0);
});
