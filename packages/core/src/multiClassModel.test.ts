import test from 'node:test';
import assert from 'node:assert/strict';
import { Parser } from 'n3';
import { parseCsvBuffer } from './csv.js';
import { previewRowSubjects } from './rowSubjectModel.js';
import { inspectOntology } from './ontologyInspection.js';
import { checkOntologyProperty } from './ontologyApplicability.js';
import { inspectRowRelation } from './rowRelations.js';
import { createInstanceRdf } from './instanceRdf.js';

const base = 'https://example.test/';
const definition = { columnIndex: 0, classIRI: base + 'Record', ontologyImportId: 'a'.repeat(64), iriPrefix: base + 'rows/' };
const multiple = { ...definition, additionalClassIRIs: [base + 'Spatial', base + 'Labeled'] };
const csv = (text: string) => parseCsvBuffer(Buffer.from(text));
const prefixes = '@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.';
const property = (text: string) => inspectOntology(prefixes + text, base).properties[0];

test('multiple reviewed classes canonicalize without changing row identity or legacy policy', () => {
  const rows = csv('id,name\n001,A\n002,B\n');
  const legacy = previewRowSubjects(rows, definition), multi = previewRowSubjects(rows, multiple);
  assert.equal(legacy.methodVersion, 'sodpub-row-subject-model-1'); assert.ok(!('additionalClassIRIs' in legacy.definition));
  assert.equal(multi.methodVersion, 'sodpub-row-subject-model-3');
  assert.deepEqual(multi.definition.additionalClassIRIs, [base + 'Labeled', base + 'Spatial']);
  assert.deepEqual(multi.examples, legacy.examples);
  assert.deepEqual(previewRowSubjects(rows, { ...multiple, additionalClassIRIs: [...multiple.additionalClassIRIs].reverse() }), multi);
  const composite = previewRowSubjects(rows, { ...multiple, columnIndices: [0, 1] });
  assert.equal(composite.examples[0].subjectIRI, base + 'rows/001/A'); assert.equal(composite.methodVersion, multi.methodVersion);
  for (const additionalClassIRIs of [null, [], 'Spatial', [definition.classIRI], [''], [7], [base + 'Spatial', base + 'Spatial'], ['A', 'B', 'C', 'D']]) {
    assert.throws(() => previewRowSubjects(rows, { ...definition, additionalClassIRIs }), /additional classes/);
  }
});

test('literal domains require every named class; reviewed extra classes do not imply inheritance', () => {
  const rows = csv('id,name\n001,A\n');
  const prop = property('<name> a owl:DatatypeProperty; rdfs:domain <Record>, <Labeled>; rdfs:range <http://www.w3.org/2001/XMLSchema#string>.');
  assert.equal(checkOntologyProperty(rows, 1, definition.classIRI, prop).status, 'needs-modeling');
  const result = checkOntologyProperty(rows, 1, definition.classIRI, prop, multiple.additionalClassIRIs);
  assert.equal(result.status, 'compatible-within-scope'); assert.equal(result.methodVersion, 'sodpub-ontology-applicability-2');
  assert.deepEqual(result.classIRIs, [definition.classIRI, ...multiple.additionalClassIRIs]);
  const complex = property('<name> a owl:DatatypeProperty; rdfs:domain [ a owl:Class ]; rdfs:range <http://www.w3.org/2001/XMLSchema#string>.');
  assert.equal(checkOntologyProperty(rows, 1, definition.classIRI, complex, multiple.additionalClassIRIs).domain, 'unproven');
  const inherited = property('<Spatial> rdfs:subClassOf <Parent>. <name> rdfs:domain <Parent>; rdfs:range <http://www.w3.org/2001/XMLSchema#string>.');
  assert.equal(checkOntologyProperty(rows, 1, definition.classIRI, inherited, multiple.additionalClassIRIs).domain, 'unproven');
});

test('relationship domains and ranges match all explicit types on the correct source and target', () => {
  const rows = csv('id,parent\n001,002\n002,001\n');
  const prop = property('<related> a owl:ObjectProperty; rdfs:domain <Record>, <Spatial>; rdfs:range <Labeled>.');
  assert.equal(inspectRowRelation(rows, definition, 1, prop).status, 'needs-modeling');
  const same = inspectRowRelation(rows, multiple, 1, prop);
  assert.equal(same.status, 'compatible-within-scope'); assert.equal(same.methodVersion, 'sodpub-row-relation-check-3');
  const targetDefinition = { ...definition, classIRI: base + 'Place', additionalClassIRIs: [base + 'Labeled'], iriPrefix: base + 'places/' };
  const target = { csv: csv('id\n002\n001\n'), definition: targetDefinition };
  const cross = inspectRowRelation(rows, multiple, 1, prop, undefined, target);
  assert.equal(cross.status, 'compatible-within-scope'); assert.equal(cross.methodVersion, 'sodpub-target-row-relation-check-2');
  assert.deepEqual(cross.targetClassIRIs, [base + 'Place', base + 'Labeled']);
  assert.equal(inspectRowRelation(rows, definition, 1, prop, undefined, target).domain, 'unproven');
  assert.equal(inspectRowRelation(rows, multiple, 1, prop, undefined, { ...target, definition: { ...targetDefinition, additionalClassIRIs: undefined } }).range, 'unproven');
});

test('RDF emits all reviewed types per subject and includes them in its statement limit', async () => {
  const rows = csv('id,parent\n001,002\n002,001\n');
  const result = await createInstanceRdf(rows, multiple, [], [{ columnIndex: 1, propertyIRI: base + 'related' }]);
  const graph = new Parser().parse(result.turtle);
  assert.equal(result.subjects, 2); assert.equal(result.triples, 8);
  const types = graph.filter(q => q.predicate.value.endsWith('#type'));
  assert.equal(types.length, 6);
  for (const identifier of ['001', '002']) assert.deepEqual(types.filter(q => q.subject.value === definition.iriPrefix + identifier).map(q => q.object.value).sort(), [definition.classIRI, ...multiple.additionalClassIRIs].sort());
  const oversized = csv('id,parent\n' + Array.from({ length: 25001 }, (_, i) => `${i},0`).join('\n'));
  await assert.rejects(() => createInstanceRdf(oversized, multiple, [], [{ columnIndex: 1, propertyIRI: base + 'related' }]), /100000/);
});
