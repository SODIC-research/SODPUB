import test from 'node:test';
import assert from 'node:assert/strict';
import { Parser } from 'n3';
import { inspectIntegerLiteral, isRestrictedIntegerRange } from './integerLiteral.js';
import { checkOntologyLiteral, checkOntologyProperty } from './ontologyApplicability.js';
import { inspectOntology } from './ontologyInspection.js';
import { parseCsvBuffer } from './csv.js';
import { createInstanceRdf } from './instanceRdf.js';
const xsd = 'http://www.w3.org/2001/XMLSchema#';
const parse = (s: string) => parseCsvBuffer(Buffer.from(s));
const model = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', classIRI: 'https://example.test/Record', ontologyImportId: 'a'.repeat(64) };
const propertyFor = (type: string) => inspectOntology(`@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
  <count> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range <${xsd + type}>.`, 'https://example.test/').properties[0];

for (const [type, min, max] of [
  ['byte', '-128', '127'], ['short', '-32768', '32767'], ['int', '-2147483648', '2147483647'],
  ['long', '-9223372036854775808', '9223372036854775807'], ['unsignedByte', '0', '255'],
  ['unsignedShort', '0', '65535'], ['unsignedInt', '0', '4294967295'], ['unsignedLong', '0', '18446744073709551615']
]) test(`${type} accepts inclusive bounds and rejects exact adjacent values`, () => {
  assert.equal(propertyFor(type).literalRangeSupported, true);
  for (const value of [min, max]) assert.equal(checkOntologyLiteral(value, xsd + type), 'valid');
  for (const value of [(BigInt(min) - 1n).toString(), (BigInt(max) + 1n).toString()]) {
    assert.deepEqual(inspectIntegerLiteral(value, type), { result: 'invalid', reason: 'integer-bounds' });
  }
});

test('sign restrictions, signed zero and lexical forms use exact values without normalization', () => {
  for (const [type, valid, invalid] of [
    ['nonNegativeInteger', '-000', '-001'], ['positiveInteger', '+001', '-0'],
    ['nonPositiveInteger', '+000', '+001'], ['negativeInteger', '-001', '0']
  ]) {
    assert.equal(propertyFor(type).literalRangeSupported, true);
    assert.equal(checkOntologyLiteral(valid, xsd + type), 'valid');
    assert.equal(checkOntologyLiteral(invalid, xsd + type), 'invalid');
  }
  for (const value of ['0', '+0001', '-000', '18446744073709551615']) assert.equal(checkOntologyLiteral(value, xsd + 'unsignedLong'), 'valid');
  for (const value of ['', ' ', '1 ', ' 1', '1\n', '1\r\n', '1\u2028', '1.0', '1e2', '0x10', '１２', '+', '--1']) {
    assert.deepEqual(inspectIntegerLiteral(value, 'long'), { result: 'invalid', reason: 'integer-format' });
  }
  assert.equal(inspectIntegerLiteral('9'.repeat(500), 'positiveInteger').result, 'valid');
  assert.deepEqual(inspectIntegerLiteral('9'.repeat(501), 'positiveInteger'), { result: 'unassessed', reason: 'integer-length' });
  assert.equal(isRestrictedIntegerRange('https://example.test/unsignedInt'), false);
  assert.equal(isRestrictedIntegerRange(xsd + 'toString'), false);
  assert.throws(() => inspectIntegerLiteral('1', 'toString'), /Unsupported/);
});

test('integer assessments explain invalid, unassessed and empty values with bounded findings and unchanged domain gates', () => {
  const property = propertyFor('unsignedLong');
  const csv = parse('id,count\n1,+001\n2,18446744073709551616\n3,1e2\n4,' + '9'.repeat(501) + '\n5,\n');
  const report = checkOntologyProperty(csv, 1, model.classIRI, property);
  assert.equal(report.methodVersion, 'sodpub-ontology-applicability-7');
  assert.equal(report.literalPolicyVersion, 'sodpub-integer-literal-1');
  assert.deepEqual(report.integerBounds, { min: '0', max: '18446744073709551615' });
  assert.deepEqual(report.counts, { valid: 1, invalid: 2, unassessed: 1, empty: 1 });
  assert.deepEqual(report.findings.map(f => f.reason), ['integer-bounds', 'integer-format', 'integer-length']);
  assert.equal(report.findings[2].value.length, 200);
  const valid = parse('id,count\n1,001\n');
  assert.equal(checkOntologyProperty(valid, 1, model.classIRI, property).status, 'compatible-within-scope');
  assert.equal(checkOntologyProperty(valid, 1, 'https://example.test/Other', property).status, 'needs-modeling');
  const conditional = checkOntologyProperty(valid, 1, 'https://example.test/Other', property, undefined,
    [{ classIRI: model.classIRI, columnIndex: 1, equals: '002' }]);
  assert.equal(conditional.status, 'needs-modeling');
  assert.equal(conditional.domainMismatchRows, 1);
  const many = parse('id,count\n' + Array.from({ length: 25 }, (_, i) => `${i},-1`).join('\n'));
  assert.equal(checkOntologyProperty(many, 1, model.classIRI, property).findings.length, 20);
  assert.equal(checkOntologyProperty(many, 1, model.classIRI, property).counts.invalid, 25);
});

test('RDF retains exact integer lexical forms and independently blocks overflow and unsupported values', async () => {
  const assignments = [{ columnIndex: 1, propertyIRI: 'https://example.test/count', datatype: 'unsignedLong' }];
  const rdf = await createInstanceRdf(parse('id,count\n001,+001\n002,18446744073709551615\n003,-000\n004,\n'), model, assignments);
  const literals = new Parser().parse(rdf.turtle).filter(q => q.predicate.value.endsWith('/count')).map(q => q.object);
  assert.deepEqual(literals.map(l => l.value), ['+001', '18446744073709551615', '-000']);
  assert.ok(literals.every(l => l.termType === 'Literal' && l.datatype.value === xsd + 'unsignedLong'));
  assert.equal(rdf.omittedEmptyValues, 1);
  for (const value of ['18446744073709551616', '-1', '1e2', '9'.repeat(501)]) {
    await assert.rejects(() => createInstanceRdf(parse(`id,count\n001,${value}\n`), model, assignments), /literal policy/);
  }
});
