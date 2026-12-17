import test from 'node:test';
import assert from 'node:assert/strict';
import { Parser } from 'n3';
import { canonicalDecimal, normalizeNumericRange, numericRangeMatches } from './numericRange.js';
import { previewRowSubjects } from './rowSubjectModel.js';
import { parseCsvBuffer } from './csv.js';
import { inspectOntology } from './ontologyInspection.js';
import { checkOntologyProperty } from './ontologyApplicability.js';
import { inspectRowRelation } from './rowRelations.js';
import { createInstanceRdf } from './instanceRdf.js';

const parse = (text: string) => parseCsvBuffer(Buffer.from(text));
const base = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', ontologyImportId: 'a'.repeat(64), classIRI: 'https://example.test/Record' };
const special = 'https://example.test/Special';
const rule = { columnIndex: 1, numericRange: { min: '18', max: '65', maxInclusive: false }, classIRI: special };
const definition = { ...base, conditionalClasses: [rule] };

test('decimal bounds compare exact digits, signs and endpoints without floating-point rounding', () => {
  for (const [value, canonical] of [['+0018.00', '18'], ['-.500', '-0.5'], ['-0.00', '0'], ['1.', '1'], ['.0', '0']]) assert.equal(canonicalDecimal(value), canonical);
  const range = normalizeNumericRange({ min: '+0018.00', max: '065', maxInclusive: false, minInclusive: true });
  assert.deepEqual(range, rule.numericRange);
  for (const value of ['18', '018.000', '64.99999999999999999999999']) assert.equal(numericRangeMatches(value, range), true, value);
  for (const value of ['17.99999999999999999999', '65', '-18']) assert.equal(numericRangeMatches(value, range), false, value);
  const precise = normalizeNumericRange({ min: '9007199254740993.00000000000000001', max: '9007199254740993.00000000000000002' });
  assert.equal(numericRangeMatches('9007199254740993.00000000000000001', precise), true);
  assert.equal(numericRangeMatches('9007199254740993.00000000000000003', precise), false);
  assert.equal(numericRangeMatches('9007199254740993', precise), false);
  const negative = normalizeNumericRange({ min: '-10', max: '-0.5', minInclusive: false });
  for (const value of ['-9', '-0.50']) assert.equal(numericRangeMatches(value, negative), true);
  for (const value of ['-10', '-11', '-0.49', '0']) assert.equal(numericRangeMatches(value, negative), false);
  assert.equal(numericRangeMatches('1'.repeat(500), normalizeNumericRange({ min: '0' })), true);
});

test('invalid decimal syntax and malformed or empty ranges fail closed', () => {
  for (const value of ['', ' ', '18 ', ' 18', '18\n', '18\r\n', '18\t', '1,8', '1e2', '0x10', 'NaN', 'Infinity', '--1', '.', '+', '1'.repeat(501), null, 18]) {
    assert.equal(canonicalDecimal(value), null, String(value));
    assert.equal(numericRangeMatches(value, { min: '0' }), false);
    assert.throws(() => normalizeNumericRange({ min: value }));
  }
  for (const range of [null, [], {}, { min: '2', max: '1' }, { min: '1', max: '1', minInclusive: false }, { min: '1', max: '1', maxInclusive: false },
    { min: '1', maxInclusive: false }, { min: '1', minInclusive: 'true' }, { max: '1', minInclusive: true }, { min: '1', extra: true }]) assert.throws(() => normalizeNumericRange(range));
  assert.equal(numericRangeMatches('01.00', normalizeNumericRange({ min: '1', max: '1' })), true);
  assert.equal(numericRangeMatches('-1000', normalizeNumericRange({ max: '0' })), true);
});

test('numeric rules canonicalize mixed AND conditions and retain bounded invalid-cell findings', () => {
  const csv = parse('id,age,state\n001,018.00,active\n002,65,active\n003,,inactive\n004,"18,5",active\n005,18,inactive\n');
  const compound = { ...rule, and: [{ columnIndex: 2, equals: 'active' }] };
  const model = previewRowSubjects(csv, { ...base, conditionalClasses: [compound] });
  assert.equal(model.methodVersion, 'sodpub-row-subject-model-6'); assert.equal(model.valid, true);
  assert.deepEqual(model.examples.map(e => e.classIRIs?.includes(special)), [true, false, false, false, false]);
  assert.equal(model.conditionalClassMatches?.[0].matchedRows, 1);
  assert.equal(model.conditionalClassMatches?.[0].numericInvalidRows, 2);
  assert.deepEqual(model.conditionalClassMatches?.[0].numericFindings, [{ row: 3, columnIndex: 1, value: '' }, { row: 4, columnIndex: 1, value: '18,5' }]);
  const reversed = { columnIndex: 2, equals: 'active', classIRI: special, and: [{ columnIndex: 1, numericRange: { min: '+0018.0', max: '65.00', maxInclusive: false, minInclusive: true } }] };
  assert.deepEqual(model, previewRowSubjects(csv, { ...base, conditionalClasses: [reversed] }));
  assert.throws(() => previewRowSubjects(csv, { ...base, conditionalClasses: [compound, reversed] }), /repeat conditional/);
  for (const invalid of [{ ...rule, equals: '18' }, { ...rule, numericRange: undefined }, { ...rule, and: [{ columnIndex: 1, equals: '18' }] }]) {
    assert.throws(() => previewRowSubjects(csv, { ...base, conditionalClasses: [invalid] }));
  }
  const many = parse('id,age,state\n' + Array.from({ length: 25 }, (_, i) => `${i},invalid,invalid`).join('\n'));
  const report = previewRowSubjects(many, { ...base, conditionalClasses: [{ ...rule, and: [{ columnIndex: 2, numericRange: { min: '0' } }] }] }).conditionalClassMatches![0];
  assert.equal(report.numericInvalidRows, 25); assert.equal(report.numericFindings?.length, 20);
});

test('numeric types propagate through literal and relationship checks and precise RDF evidence', async () => {
  const csv = parse('id,age,parent\n001,18,002\n002,64,001\n003,65,\n004,,\n');
  const properties = inspectOntology(`@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
    <value> a owl:DatatypeProperty; rdfs:domain <Special>; rdfs:range <http://www.w3.org/2001/XMLSchema#string>.
    <related> a owl:ObjectProperty; rdfs:domain <Special>; rdfs:range <Special>.`, 'https://example.test/').properties;
  const literal = properties.find(p => p.iri.endsWith('/value'))!, relation = properties.find(p => p.iri.endsWith('/related'))!;
  const check = checkOntologyProperty(csv, 1, base.classIRI, literal, undefined, [rule]);
  assert.equal(check.methodVersion, 'sodpub-ontology-applicability-5'); assert.equal(check.domainMismatchRows, 1);
  const local = inspectRowRelation(csv, definition, 2, relation);
  assert.equal(local.methodVersion, 'sodpub-row-relation-check-9'); assert.equal(local.status, 'compatible-within-scope');
  assert.equal(inspectRowRelation(csv, definition, 2, relation, undefined, undefined, { acyclic: true }).status, 'constraint-violations');
  const target = { csv, definition: { ...definition, iriPrefix: 'https://example.test/targets/' } };
  const cross = inspectRowRelation(csv, definition, 2, relation, undefined, target);
  assert.equal(cross.methodVersion, 'sodpub-target-row-relation-check-7'); assert.equal(cross.status, 'compatible-within-scope');
  const badTarget = { ...target, definition: { ...target.definition, conditionalClasses: [{ ...rule, numericRange: { min: '64' } }] } };
  assert.equal(inspectRowRelation(csv, definition, 2, relation, undefined, badTarget).typeMismatchCounts?.target, 1);
  const rdf = await createInstanceRdf(csv, definition, [{ columnIndex: 0, propertyIRI: 'https://example.test/id', datatype: 'string' }]);
  assert.equal(rdf.methodVersion, 'sodpub-instance-rdf-36');
  assert.deepEqual(rdf.conditionalClassMatches, previewRowSubjects(csv, definition).conditionalClassMatches);
  const graph = new Parser().parse(rdf.turtle);
  assert.deepEqual(graph.filter(q => q.object.value === special).map(q => q.subject.value), [base.iriPrefix + '001', base.iriPrefix + '002']);
  assert.equal(graph.find(q => q.subject.value.endsWith('/001') && q.predicate.value.endsWith('/id'))?.object.value, '001');
});
