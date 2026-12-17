import test from 'node:test';
import assert from 'node:assert/strict';
import { Parser } from 'n3';
import { parseCsvBuffer } from './csv.js';
import { previewRowSubjects, rowSubjectClassesForRow } from './rowSubjectModel.js';
import { inspectOntology } from './ontologyInspection.js';
import { checkOntologyProperty } from './ontologyApplicability.js';
import { inspectRowRelation } from './rowRelations.js';
import { createInstanceRdf } from './instanceRdf.js';

const parse = (text: string) => parseCsvBuffer(Buffer.from(text));
const base = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', ontologyImportId: 'a'.repeat(64), classIRI: 'https://example.test/Record' };
const special = 'https://example.test/Special';
const rule = { columnIndex: 1, equals: '01', classIRI: special };
const definition = { ...base, conditionalClasses: [rule] };
const properties = inspectOntology(`@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
  <value> a owl:DatatypeProperty; rdfs:domain <Special>; rdfs:range <http://www.w3.org/2001/XMLSchema#string>.
  <related> a owl:ObjectProperty; rdfs:domain <Special>; rdfs:range <Special>.`, 'https://example.test/').properties;
const literal = properties.find(p => p.iri.endsWith('/value'))!, relation = properties.find(p => p.iri.endsWith('/related'))!;

test('AND conditions require every exact value and canonicalize all condition positions', () => {
  const csv = parse('id,kind,state,value\na,01,active,x\nb,01,inactive,x\nc,1,active,x\nd,01,active,\n');
  const compound = { ...rule, and: [{ columnIndex: 2, equals: 'active' }] };
  const model = previewRowSubjects(csv, { ...base, conditionalClasses: [compound] });
  assert.equal(model.methodVersion, 'sodpub-row-subject-model-5'); assert.equal(model.conditionalClassMatches?.[0].matchedRows, 2);
  assert.deepEqual(model, previewRowSubjects(csv, { ...base, conditionalClasses: [{ ...compound, columnIndex: 2, equals: 'active', and: [{ columnIndex: 1, equals: '01' }] }] }));
  assert.deepEqual(model.examples.map(e => e.classIRIs?.includes(special)), [true, false, false, true]);
  const report = checkOntologyProperty(csv, 3, base.classIRI, literal, undefined, [compound]);
  assert.equal(report.methodVersion, 'sodpub-ontology-applicability-4'); assert.equal(report.domainMismatchRows, 2);
  assert.throws(() => previewRowSubjects(csv, { ...base, conditionalClasses: [compound, { ...compound, columnIndex: 2, equals: 'active', and: [{ columnIndex: 1, equals: '01' }] }] }), /repeat conditional/);
  for (const and of [null, [], {}, [null], [{ columnIndex: 1, equals: '01' }], [{ columnIndex: 2, equals: 1 }], [{ columnIndex: 5, equals: 'x' }], [{ columnIndex: 2, equals: 'x', extra: true }], [{ columnIndex: 2, equals: 'x'.repeat(501) }], Array(4).fill({ columnIndex: 2, equals: 'x' })]) {
    assert.throws(() => previewRowSubjects(csv, { ...base, conditionalClasses: [{ ...rule, and }] }), /conditions/);
  }
});

test('AND rules propagate through relationship eligibility, RDF types and retained match evidence', async () => {
  const compound = { ...base, conditionalClasses: [{ ...rule, and: [{ columnIndex: 2, equals: 'active' }] }] };
  const csv = parse('id,kind,state,parent\na,01,active,b\nb,01,inactive,a\n');
  const report = inspectRowRelation(csv, compound, 3, relation);
  assert.equal(report.methodVersion, 'sodpub-row-relation-check-7'); assert.equal(report.status, 'needs-modeling');
  assert.deepEqual(report.typeMismatchCounts, { source: 1, target: 1 });
  const target = { csv, definition: { ...compound, iriPrefix: 'https://example.test/targets/' } };
  assert.equal(inspectRowRelation(csv, compound, 3, relation, undefined, target).methodVersion, 'sodpub-target-row-relation-check-6');
  const rdf = await createInstanceRdf(csv, compound, [{ columnIndex: 0, propertyIRI: 'https://example.test/id', datatype: 'string' }]);
  assert.equal(rdf.triples, 5); assert.equal(rdf.conditionalClassMatches?.[0].matchedRows, 1);
  assert.deepEqual(rdf.conditionalClassMatches?.[0].and, [{ columnIndex: 2, equals: 'active' }]);
  assert.deepEqual(new Parser().parse(rdf.turtle).filter(q => q.object.value === special).map(q => q.subject.value), [base.iriPrefix + 'a']);
});

test('conditional types use exact lexical values, canonical rule order and per-row deduplication', () => {
  const csv = parse('id,kind,other\na,01,x\nb,1,x\nc, 01,x\nd,,\ne,ON,x\nf,on,x\n');
  const rules = [rule, { columnIndex: 2, equals: 'x', classIRI: special }, { columnIndex: 1, equals: '', classIRI: 'https://example.test/Empty' }];
  const model = previewRowSubjects(csv, { ...base, conditionalClasses: rules });
  assert.equal(model.methodVersion, 'sodpub-row-subject-model-4'); assert.equal(model.valid, true);
  assert.deepEqual(model, previewRowSubjects(csv, { ...base, conditionalClasses: [...rules].reverse() }));
  assert.deepEqual(rowSubjectClassesForRow(definition, csv.rows[1]), [base.classIRI, special]);
  for (const row of csv.rows.slice(2)) assert.deepEqual(rowSubjectClassesForRow(definition, row), [base.classIRI]);
  assert.equal(model.examples[0].classIRIs?.filter(c => c === special).length, 1);
  assert.deepEqual(model.examples.map(e => e.subjectIRI), previewRowSubjects(csv, base).examples.map(e => e.subjectIRI));
  assert.equal(model.conditionalClassMatches?.find(r => r.equals === '01')?.matchedRows, 1);
  const zero = previewRowSubjects(csv, { ...base, conditionalClasses: [{ ...rule, equals: 'absent' }] });
  assert.equal(zero.valid, true); assert.equal(zero.conditionalClassMatches?.[0].matchedRows, 0);
});

test('conditional definitions reject malformed, redundant and over-limit rules', () => {
  const csv = parse('id,kind\na,01\n');
  for (const conditionalClasses of [null, [], {}, [null], [rule, rule], [{ ...rule, columnIndex: 2 }], [{ ...rule, columnIndex: '1' }],
    [{ ...rule, equals: 1 }], [{ ...rule, equals: 'x'.repeat(501) }], [{ ...rule, classIRI: base.classIRI }], [{ ...rule, operator: 'contains' }],
    Array.from({ length: 9 }, (_, i) => ({ ...rule, equals: String(i) })), Array.from({ length: 4 }, (_, i) => ({ ...rule, classIRI: special + i }))]) {
    assert.throws(() => previewRowSubjects(csv, { ...base, conditionalClasses }), /conditional|distinct/);
  }
  assert.throws(() => previewRowSubjects(csv, { ...definition, additionalClassIRIs: [special] }), /conditional/);
});

test('literal domains use actual classes of nonempty cells and retain all mismatch counts', () => {
  const valid = checkOntologyProperty(parse('id,kind,value\na,01,yes\nb,1,\n'), 2, base.classIRI, literal, undefined, [rule]);
  assert.equal(valid.methodVersion, 'sodpub-ontology-applicability-3'); assert.equal(valid.status, 'compatible-within-scope');
  const invalid = checkOntologyProperty(parse('id,kind,value\n' + Array.from({ length: 25 }, (_, i) => `${i},1,yes`).join('\n')), 2, base.classIRI, literal, undefined, [rule]);
  assert.equal(invalid.status, 'needs-modeling'); assert.equal(invalid.domainMismatchRows, 25); assert.equal(invalid.domainFindings?.length, 20);
  assert.deepEqual(invalid.domainFindings?.[0], { row: 1, missingClassIRIs: [special] });
});

test('relationship domains and ranges check each resolved source/target pair, including separate conditional targets', () => {
  const valid = inspectRowRelation(parse('id,kind,parent\na,01,b\nb,01,a\nc,1,\n'), definition, 2, relation);
  assert.equal(valid.methodVersion, 'sodpub-row-relation-check-6'); assert.equal(valid.status, 'compatible-within-scope');
  const invalid = inspectRowRelation(parse('id,kind,parent\na,01,b\nb,1,a\n'), definition, 2, relation);
  assert.equal(invalid.status, 'needs-modeling'); assert.deepEqual(invalid.typeMismatchCounts, { source: 1, target: 1 });
  assert.deepEqual(invalid.typeFindings?.[0], { row: 1, targetRow: 2, side: 'target', missingClassIRIs: [special] });
  const target = { csv: parse('id,kind\nt,01\nu,1\n'), definition: { ...definition, iriPrefix: 'https://example.test/targets/' } };
  const cross = inspectRowRelation(parse('id,kind,parent\na,01,t\n'), definition, 2, relation, undefined, target, { required: true, uniqueTargets: true });
  assert.equal(cross.methodVersion, 'sodpub-target-row-relation-check-5'); assert.equal(cross.status, 'compatible-within-scope');
  assert.equal(inspectRowRelation(parse('id,kind,parent\na,01,u\n'), definition, 2, relation, undefined, target).status, 'needs-modeling');
});

test('RDF emits only matching conditional types, deduplicates overlapping rules and preserves composite IRIs', async () => {
  const csv = parse('id,kind,value\n001,01,A\n001,1,B\n');
  const model = { ...definition, columnIndices: [0, 1], conditionalClasses: [rule, { columnIndex: 2, equals: 'A', classIRI: special }] };
  const rdf = await createInstanceRdf(csv, model, [{ columnIndex: 2, propertyIRI: 'https://example.test/value', datatype: 'string' }]);
  const types = new Parser().parse(rdf.turtle).filter(q => q.predicate.value.endsWith('#type'));
  assert.equal(rdf.triples, 5); assert.equal(types.length, 3);
  assert.deepEqual(types.filter(q => q.object.value === special).map(q => q.subject.value), ['https://example.test/rows/001/01']);
  const large = parse('id,kind,value\n' + Array.from({ length: 40000 }, (_, i) => `${i},${i === 0 ? '01' : '1'},x`).join('\n'));
  assert.equal((await createInstanceRdf(large, definition, [{ columnIndex: 2, propertyIRI: 'https://example.test/value', datatype: 'string' }])).triples, 80001);
});
