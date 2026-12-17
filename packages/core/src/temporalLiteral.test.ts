import test from 'node:test';
import assert from 'node:assert/strict';
import { Parser } from 'n3';
import { inspectTemporalLiteral } from './temporalLiteral.js';
import { checkOntologyLiteral, checkOntologyProperty } from './ontologyApplicability.js';
import { inspectOntology } from './ontologyInspection.js';
import { parseCsvBuffer } from './csv.js';
import { createInstanceRdf } from './instanceRdf.js';
const xsd = 'http://www.w3.org/2001/XMLSchema#';
const parse = (s: string) => parseCsvBuffer(Buffer.from(s));
const ontology = inspectOntology(`@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
  <stamp> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range <${xsd}dateTime>.
  <clock> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range <${xsd}time>.`, 'https://example.test/');
const model = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', classIRI: 'https://example.test/Record', ontologyImportId: 'a'.repeat(64) };

test('temporal literals retain fractional precision, explicit offsets, absent zones and end-of-day forms', () => {
  for (const value of ['00:00:00', '23:59:59Z', '10:20:30.00012345678901234567890+02:00', '24:00:00.000-14:00', '10:20:30+14:00', '10:20:30-00:00']) {
    assert.equal(checkOntologyLiteral(value, xsd + 'time'), 'valid', value);
    assert.equal(checkOntologyLiteral('2024-02-29T' + value, xsd + 'dateTime'), 'valid', value);
  }
  assert.deepEqual(inspectTemporalLiteral('10:00:00', 'time'), { result: 'valid', hasTimezone: false });
  assert.deepEqual(inspectTemporalLiteral('2000-02-29T10:00:00Z', 'dateTime'), { result: 'valid', hasTimezone: true });
  assert.equal(checkOntologyLiteral('9999-12-31T24:00:00', xsd + 'dateTime'), 'valid');
});

test('temporal findings distinguish calendar, clock, offset and format errors from bounded-scope limits', () => {
  for (const value of ['1900-02-29T10:00:00Z', '2025-04-31T10:00:00', '2024-00-10T10:00:00', '2024-02-00T10:00:00']) assert.deepEqual(inspectTemporalLiteral(value, 'dateTime'), { result: 'invalid', reason: 'temporal-calendar' });
  for (const value of ['24:00:00.01', '24:00:01', '25:00:00', '12:60:00', '12:00:60']) assert.deepEqual(inspectTemporalLiteral(value, 'time'), { result: 'invalid', reason: 'temporal-clock' });
  for (const value of ['10:00:00+14:01', '10:00:00-15:00', '10:00:00+01:60']) assert.deepEqual(inspectTemporalLiteral(value, 'time'), { result: 'invalid', reason: 'temporal-offset' });
  for (const value of ['', '10:00', '1:00:00', '10:00:00z', '10:00:00 Europe/Berlin', '10:00:00,1Z', '10:00:00+0200', '10:00:00Z\n', ' 10:00:00']) assert.deepEqual(inspectTemporalLiteral(value, 'time'), { result: 'invalid', reason: 'temporal-format' });
  for (const value of ['0000-01-01T10:00:00', '-0001-01-01T10:00:00', '10000-01-01T10:00:00']) assert.deepEqual(inspectTemporalLiteral(value, 'dateTime'), { result: 'unassessed', reason: 'temporal-year-scope' });
  assert.deepEqual(inspectTemporalLiteral('10:00:00.' + '1'.repeat(500), 'time'), { result: 'unassessed', reason: 'temporal-length' });
  for (const value of ['2024-01-01t10:00:00', '2024-01-01 10:00:00', '2024-01-01T10:00:00Z\n']) assert.equal(checkOntologyLiteral(value, xsd + 'dateTime'), 'invalid');
});

test('temporal property assessments report all rows and zone counts, cap findings, and preserve domain checks', () => {
  const property = ontology.properties.find(p => p.iri.endsWith('/stamp'))!;
  assert.equal(property.literalRangeSupported, true);
  const csv = parse('id,value\n1,2024-02-29T01:02:03Z\n2,2024-02-29T01:02:03\n3,2025-02-29T01:02:03\n4,0000-01-01T01:02:03\n5,\n');
  const report = checkOntologyProperty(csv, 1, model.classIRI, property);
  assert.equal(report.methodVersion, 'sodpub-ontology-applicability-6');
  assert.equal(report.literalPolicyVersion, 'sodpub-temporal-literal-1');
  assert.deepEqual(report.counts, { empty: 1, valid: 2, invalid: 1, unassessed: 1 });
  assert.deepEqual(report.temporalCounts, { withTimezone: 1, withoutTimezone: 1 });
  assert.equal(report.findings[0].reason, 'temporal-calendar'); assert.equal(report.findings[1].reason, 'temporal-year-scope');
  const valid = parse('id,value\n1,2024-02-29T01:02:03Z\n');
  assert.equal(checkOntologyProperty(valid, 1, model.classIRI, property).status, 'compatible-within-scope');
  assert.equal(checkOntologyProperty(valid, 1, 'https://example.test/Other', property).status, 'needs-modeling');
  const many = parse('id,value\n' + Array.from({ length: 25 }, (_, i) => `${i},2025-02-29T00:00:00`).join('\n'));
  assert.equal(checkOntologyProperty(many, 1, model.classIRI, property).findings.length, 20);
  assert.equal(checkOntologyProperty(many, 1, model.classIRI, property).counts.invalid, 25);
});

test('RDF emits exact temporal lexemes with correct datatype IRIs and independently rejects invalid values', async () => {
  const stamp = '2024-02-29T23:59:59.000123456789+02:00', clock = '24:00:00.000Z';
  const assignments = [{ columnIndex: 1, propertyIRI: 'https://example.test/stamp', datatype: 'dateTime' }, { columnIndex: 2, propertyIRI: 'https://example.test/clock', datatype: 'time' }];
  const rdf = await createInstanceRdf(parse(`id,stamp,clock\n001,${stamp},${clock}\n002,,12:00:00\n`), model, assignments);
  const quads = new Parser().parse(rdf.turtle);
  for (const [property, value, datatype] of [['stamp', stamp, 'dateTime'], ['clock', clock, 'time']]) {
    const object = quads.find(q => q.subject.value.endsWith('/001') && q.predicate.value.endsWith('/' + property))!.object;
    assert.equal(object.termType, 'Literal'); assert.equal(object.value, value);
    assert.equal(object.termType === 'Literal' && object.datatype.value, xsd + datatype);
  }
  assert.equal(rdf.omittedEmptyValues, 1);
  for (const bad of ['2025-02-29T10:00:00Z', '0000-01-01T10:00:00Z']) await assert.rejects(() => createInstanceRdf(parse(`id,stamp,clock\n001,${bad},12:00:00\n`), model, assignments), /literal policy/);
});
