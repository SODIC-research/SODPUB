import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLiteralValuePolicy, isCanonicalLiteralValuePolicy, inspectLiteralConstraints } from './literalConstraints.js';
import { parseCsvBuffer } from './csv.js';
import { inspectOntology } from './ontologyInspection.js';
import { checkOntologyProperty } from './ontologyApplicability.js';
import { createInstanceRdf } from './instanceRdf.js';
const parse = (s: string) => parseCsvBuffer(Buffer.from(s));
const model = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', classIRI: 'https://example.test/Record', ontologyImportId: 'a'.repeat(64) };
const property = inspectOntology(`@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
  <code> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range <http://www.w3.org/2001/XMLSchema#string>.`, 'https://example.test/').properties[0];

test('disabled value rules preserve legacy reports and invalid policies are rejected', () => {
  for (const value of [undefined, {}, { required: false, uniqueValues: false }]) assert.equal(normalizeLiteralValuePolicy(value), undefined);
  for (const value of [null, [], true, { required: 'true' }, { unique: true }, { required: true, extra: false }]) assert.throws(() => normalizeLiteralValuePolicy(value), /Invalid/);
  assert.deepEqual(normalizeLiteralValuePolicy({ uniqueValues: true, required: true }), { required: true, uniqueValues: true });
  assert.equal(isCanonicalLiteralValuePolicy({ required: false }), false);
  const csv = parse('id,code\n1,A\n2,A\n3,\n');
  const legacy = checkOntologyProperty(csv, 1, model.classIRI, property);
  assert.equal(legacy.status, 'compatible-within-scope');
  assert.deepEqual(checkOntologyProperty(csv, 1, model.classIRI, property, undefined, undefined, { required: false }), legacy);
});

test('value rules count all rows, exact strings and repeated values with bounded first-occurrence findings', () => {
  const csv = parse('id,code\n1,001\n2,1\n3,\n4,001\n5,001\n6, \n7, \n8,\n9,NA\n10,na\n');
  const report = checkOntologyProperty(csv, 1, model.classIRI, property, undefined, undefined, { required: true, uniqueValues: true });
  assert.equal(report.methodVersion, 'sodpub-ontology-applicability-8');
  assert.equal(report.status, 'invalid-values');
  assert.deepEqual(report.constraints, { missingRequired: 2, duplicateRows: 3, duplicatedValues: 2, findings: [
    { row: 3, reason: 'required-value-missing' }, { row: 4, reason: 'duplicate-value', firstRow: 1 },
    { row: 5, reason: 'duplicate-value', firstRow: 1 }, { row: 7, reason: 'duplicate-value', firstRow: 6 }, { row: 8, reason: 'required-value-missing' }
  ] });
  assert.deepEqual(report.counts, { empty: 2, valid: 8, invalid: 0, unassessed: 0 });
  const many = parse('id,code\n' + Array.from({ length: 30 }, (_, i) => `${i},A`).join('\n'));
  const all = inspectLiteralConstraints(many, 1, { uniqueValues: true });
  assert.equal(all.duplicateRows, 29); assert.equal(all.findings.length, 20);
  assert.equal(inspectLiteralConstraints(csv, 1, { uniqueValues: true }).missingRequired, 0);
  assert.equal(inspectLiteralConstraints(csv, 1, { required: true }).duplicateRows, 0);
});

test('value rules preserve domain gates, empty-column rules and datatype assessments', () => {
  const csv = parse('id,code\n1,01\n2,1\n');
  assert.equal(checkOntologyProperty(csv, 1, 'https://example.test/Other', property, undefined, undefined, { required: true }).status, 'needs-modeling');
  assert.equal(checkOntologyProperty(parse('id,code\n1,\n'), 1, model.classIRI, property, undefined, undefined, { uniqueValues: true }).status, 'needs-modeling');
  const integer = { ...property, ranges: [{ kind: 'NamedNode' as const, value: 'http://www.w3.org/2001/XMLSchema#unsignedByte', language: '' }] };
  const report = checkOntologyProperty(csv, 1, model.classIRI, integer, undefined, undefined, { uniqueValues: true });
  assert.equal(report.status, 'compatible-within-scope');
  assert.equal(report.literalPolicyVersion, 'sodpub-integer-literal-1');
  assert.deepEqual(report.integerBounds, { min: '0', max: '255' });
  const conditional = checkOntologyProperty(csv, 1, 'https://example.test/Other', property, undefined,
    [{ classIRI: model.classIRI, columnIndex: 0, equals: '1' }], { required: true });
  assert.equal(conditional.domainMismatchRows, 1);
});

test('RDF independently enforces required and lexical uniqueness rules and retains them in evidence', async () => {
  const assignment = { columnIndex: 1, propertyIRI: property.iri, datatype: 'string', valuePolicy: { required: true, uniqueValues: true } };
  for (const body of ['1,A\n2,\n', '1,A\n2,A\n']) {
    await assert.rejects(() => createInstanceRdf(parse('id,code\n' + body), model, [assignment]), /literal value constraints/);
  }
  const rdf = await createInstanceRdf(parse('id,code\n001,01\n002,1\n'), model, [assignment]);
  assert.deepEqual(rdf.mappedColumns[0].valuePolicy, assignment.valuePolicy);
  assert.equal(rdf.emittedCells, 2);
  const optional = await createInstanceRdf(parse('id,code\n001,\n002,\n003,A\n'), model, [{ ...assignment, valuePolicy: { uniqueValues: true } }]);
  assert.equal(optional.omittedEmptyValues, 2);
});

test('numeric value rules canonicalize exact bounds and reject malformed intervals', () => {
  assert.deepEqual(normalizeLiteralValuePolicy({ numericRange: { min: '+000.00', max: '0100.0', minInclusive: true, maxInclusive: false } }),
    { numericRange: { min: '0', max: '100', maxInclusive: false } });
  for (const numericRange of [null, {}, { min: 0 }, { min: '1e2' }, { min: '1', max: '0' }, { min: '1', max: '1', maxInclusive: false }, { minInclusive: false }, { min: '9'.repeat(501) }]) {
    assert.throws(() => normalizeLiteralValuePolicy({ numericRange }));
  }
  assert.equal(isCanonicalLiteralValuePolicy({ numericRange: { min: '+00' } }), false);
});

test('numeric value rules compare exact fractions, limits and signs while keeping lexical uniqueness separate', () => {
  const csv = parse('id,code\n1,0\n2,-0\n3,100\n4,100.00000000000000000001\n5,-0.00000000000000000001\n6,1e2\n7,\n8,100\n');
  const policy = { required: true, uniqueValues: true, numericRange: { min: '0', max: '100' } };
  const report = checkOntologyProperty(csv, 1, model.classIRI, property, undefined, undefined, policy);
  assert.equal(report.methodVersion, 'sodpub-ontology-applicability-9');
  assert.equal(report.constraintPolicyVersion, 'sodpub-literal-constraints-2');
  assert.equal(report.status, 'invalid-values');
  assert.equal(report.constraints?.outsideNumericRange, 2);
  assert.equal(report.constraints?.invalidNumericValues, 1);
  assert.equal(report.constraints?.missingRequired, 1);
  assert.equal(report.constraints?.duplicateRows, 1);
  const endpoints = inspectLiteralConstraints(parse('id,code\n1,0\n2,100\n3,50.000000000000000001\n'), 1,
    { numericRange: { min: '0', max: '100', minInclusive: false, maxInclusive: false } });
  assert.equal(endpoints.outsideNumericRange, 2);
  const huge = inspectLiteralConstraints(parse('id,code\n1,9007199254740993\n2,9007199254740994\n'), 1, { numericRange: { max: '9007199254740993' } });
  assert.equal(huge.outsideNumericRange, 1);
  const many = inspectLiteralConstraints(parse('id,code\n' + Array.from({length: 30}, (_, i) => `${i},-1`).join('\n')), 1,
    { uniqueValues: true, numericRange: { min: '0' } });
  assert.equal(many.outsideNumericRange, 30); assert.equal(many.duplicateRows, 29); assert.equal(many.findings.length, 20);
});

test('numeric value rules supplement datatype checks and independently gate RDF without rewriting cells', async () => {
  const numericRange = { min: '0', max: '1', minInclusive: false };
  const assignment = { columnIndex: 1, propertyIRI: property.iri, datatype: 'decimal', valuePolicy: { numericRange } };
  for (const value of ['0', '1.00000000000000000001', '1e0', ' '.repeat(2), '9'.repeat(501)]) {
    await assert.rejects(() => createInstanceRdf(parse(`id,code\n1,${value}\n`), model, [assignment]), /literal value constraints/);
  }
  const rdf = await createInstanceRdf(parse('id,code\n001,+00.5000\n002,1.0\n003,\n'), model, [assignment]);
  assert.ok(rdf.turtle.includes('"+00.5000"')); assert.equal(rdf.omittedEmptyValues, 1);
  assert.deepEqual(rdf.mappedColumns[0].valuePolicy, { numericRange });
  await assert.rejects(() => createInstanceRdf(parse('id,code\n1,0.5\n'), model, [{ ...assignment, datatype: 'integer' }]), /literal policy/);
});

test('allowed values are bounded exact sets with canonical order and no silent normalization', () => {
  assert.deepEqual(normalizeLiteralValuePolicy({ allowedValues: ['open', ' closed ', 'closed'] }), { allowedValues: [' closed ', 'closed', 'open'] });
  for (const allowedValues of [null, 'A', [], [''], [1], ['A', 'A'], ['x'.repeat(501)], Array(1), Array.from({ length: 101 }, (_, i) => String(i))]) {
    assert.throws(() => normalizeLiteralValuePolicy({ allowedValues }));
  }
  assert.equal(normalizeLiteralValuePolicy({ allowedValues: Array.from({ length: 100 }, (_, i) => String(i)) })?.allowedValues?.length, 100);
  assert.equal(normalizeLiteralValuePolicy({ allowedValues: ['x'.repeat(500)] })?.allowedValues?.[0].length, 500);
  assert.equal(isCanonicalLiteralValuePolicy({ allowedValues: ['B', 'A'] }), false);
  assert.equal(isCanonicalLiteralValuePolicy({ allowedValues: ['A', 'B'] }), true);
});

test('allowed-value checks distinguish case, whitespace, Unicode and numeric spellings and handle missing cells separately', () => {
  const csv = parse('id,code\n1,open\n2,Open\n3,open \n4,\n5,01\n6,1\n7,é\n8,e\u0301\n9,"a\nb"\n');
  const policy = { required: true, allowedValues: ['open', '01', 'é', 'a\nb'] };
  const report = checkOntologyProperty(csv, 1, model.classIRI, property, undefined, undefined, policy);
  assert.equal(report.methodVersion, 'sodpub-ontology-applicability-10');
  assert.equal(report.constraintPolicyVersion, 'sodpub-literal-constraints-3');
  assert.equal(report.status, 'invalid-values');
  assert.equal(report.constraints?.disallowedValues, 4); assert.equal(report.constraints?.missingRequired, 1);
  assert.deepEqual(report.constraints?.findings.map(f => f.row), [2, 3, 4, 6, 8]);
  const optional = inspectLiteralConstraints(csv, 1, { allowedValues: policy.allowedValues });
  assert.equal(optional.missingRequired, 0); assert.equal(optional.disallowedValues, 4);
  const many = inspectLiteralConstraints(parse('id,code\n' + Array.from({ length: 25 }, (_, i) => `${i},bad`).join('\n')), 1, { allowedValues: ['good'] });
  assert.equal(many.disallowedValues, 25); assert.equal(many.findings.length, 20);
});

test('allowed values supplement range, uniqueness, domain and datatype checks', async () => {
  const csv = parse('id,code\n1,01\n2,01\n3,2\n');
  const policy = { uniqueValues: true, numericRange: { min: '0', max: '1' }, allowedValues: ['01', '2'] };
  const report = checkOntologyProperty(csv, 1, model.classIRI, property, undefined, undefined, policy);
  assert.equal(report.constraints?.disallowedValues, 0);
  assert.equal(report.constraints?.outsideNumericRange, 1); assert.equal(report.constraints?.duplicateRows, 1);
  const valid = parse('id,code\n1,01\n');
  assert.equal(checkOntologyProperty(valid, 1, 'https://example.test/Other', property, undefined, undefined, policy).status, 'needs-modeling');
  const assignment = { columnIndex: 1, propertyIRI: property.iri, datatype: 'string', valuePolicy: { allowedValues: ['01'] } };
  await assert.rejects(() => createInstanceRdf(parse('id,code\n1,1\n'), model, [assignment]), /literal value constraints/);
  const rdf = await createInstanceRdf(valid, model, [assignment]);
  assert.ok(rdf.turtle.includes('"01"')); assert.deepEqual(rdf.mappedColumns[0].valuePolicy, assignment.valuePolicy);
  await assert.rejects(() => createInstanceRdf(parse('id,code\n1,A\n'), model,
    [{ ...assignment, datatype: 'integer', valuePolicy: { allowedValues: ['A'] } }]), /literal policy/);
});
