import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvBuffer } from './csv.js';
import { inspectOntology } from './ontologyInspection.js';
import { checkOntologyProperty } from './ontologyApplicability.js';
const prefixes = `@prefix ex: <https://example.test/>. @prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>. @prefix xsd: <http://www.w3.org/2001/XMLSchema#>.`;
function assess(values: string[], range = 'string', domain = 'rdfs:domain ex:Record;', type = 'owl:DatatypeProperty') {
  const source = prefixes + `ex:p a ${type}; ${domain} rdfs:range xsd:${range}.`;
  const csv = parseCsvBuffer(Buffer.from('id,value\n' + values.map((value, i) => `${i},${JSON.stringify(value)}`).join('\n') + '\n'));
  return checkOntologyProperty(csv, 1, 'https://example.test/Record', inspectOntology(source, 'https://example.test/').properties[0]);
}
test('direct domains and unchanged string identifiers match; empty cells are separate', () => {
  const report = assess(['001', 'NA', 'null', '-', '']);
  assert.equal(report.status, 'compatible-within-scope');
  assert.deepEqual(report.counts, { empty: 1, valid: 4, invalid: 0, unassessed: 0 });
  assert.equal(report.assignmentsApplied, false);
});
test('all domains must match directly; absent/inherited/complex domains remain unproven, not contradictions', () => {
  for (const domain of ['', 'rdfs:domain ex:Other;', 'rdfs:domain ex:Record, ex:Other;', 'rdfs:domain [ a owl:Class ];']) {
    const report = assess(['ok'], 'string', domain);
    assert.equal(report.domain, 'unproven'); assert.equal(report.status, 'needs-modeling');
  }
  assert.equal(assess(['1'], 'string', 'rdfs:domain ex:Record;', 'owl:ObjectProperty').status, 'needs-modeling');
});
test('integer, decimal and boolean lexical checks do not round numbers or treat NA tokens as missing', () => {
  assert.deepEqual(assess(['+001', '99999999999999999999999999', '1.0', 'NA', ' 2'], 'integer').counts, { empty: 0, valid: 2, invalid: 3, unassessed: 0 });
  assert.deepEqual(assess(['.1', '1.', '-0.1', '1e3', 'Infinity'], 'decimal').counts, { empty: 0, valid: 3, invalid: 2, unassessed: 0 });
  assert.deepEqual(assess(['true', 'false', '0', '1', 'TRUE', 'yes'], 'boolean').counts, { empty: 0, valid: 4, invalid: 2, unassessed: 0 });
});
test('calendar checks detect leap-day errors and distinguish unsupported date forms', () => {
  const report = assess(['2024-02-29', '1900-02-29', '2000-02-29', '2025-04-31', '2025-01-01Z', '0000-01-01', '2025-13-01'], 'date');
  assert.deepEqual(report.counts, { empty: 0, valid: 2, invalid: 3, unassessed: 2 });
});
test('checks beyond samples and bounds findings; entirely empty columns never pass', () => {
  const report = assess([...Array(60).fill('1'), ...Array(25).fill('wrong')], 'integer');
  assert.equal(report.status, 'invalid-values'); assert.equal(report.counts.invalid, 25);
  assert.equal(report.findings.length, 20); assert.equal(report.findings[0].row, 61);
  assert.equal(assess(['', '']).status, 'needs-modeling');
});
