import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLiteralLengthRange, literalCodePointLength } from './literalLength.js';
import { normalizeLiteralValuePolicy, inspectLiteralConstraints, hasLiteralConstraintViolations } from './literalConstraints.js';
import { parseCsvBuffer } from './csv.js';
import { createInstanceRdf } from './instanceRdf.js';
import { inspectOntology } from './ontologyInspection.js';
import { checkOntologyProperty } from './ontologyApplicability.js';

const parse = (s: string) => parseCsvBuffer(Buffer.from(s));
test('length bounds are explicit inclusive integers with canonical order and strict validation', () => {
  assert.deepEqual(normalizeLiteralLengthRange({ max: 5, min: 5 }), { min: 5, max: 5 });
  assert.deepEqual(normalizeLiteralValuePolicy({ lengthRange: { max: 0 } }), { lengthRange: { max: 0 } });
  for (const value of [null, [], {}, { min: -1 }, { min: 1.5 }, { max: 1000001 }, { min: '5' }, { min: NaN }, { min: Infinity }, { min: 5, max: 4 }, { min: 1, other: 2 }]) assert.throws(() => normalizeLiteralLengthRange(value));
  assert.deepEqual(normalizeLiteralLengthRange({ min: 0, max: 1000000 }), { min: 0, max: 1000000 });
});
test('unchanged lexical lengths count Unicode code points rather than bytes, UTF16 units or graphemes', () => {
  assert.equal(literalCodePointLength('\u{1F600}'), 1);
  assert.equal(literalCodePointLength('e\u0301'), 2);
  assert.equal(literalCodePointLength('\u00e9'), 1);
  assert.equal(literalCodePointLength(' 001 '), 5);
  assert.equal(literalCodePointLength('+001'), 4);
  assert.equal(literalCodePointLength('\u{1F469}\u200d\u{1F4BB}'), 3);
});
test('length findings retain actual counts, omit empty cells and combine all selected rules', () => {
  const csv = parse('id,code\na,001\nb,1\nc,0001\nd,\ne,001\n');
  const report = inspectLiteralConstraints(csv, 1, { lengthRange: { min: 3, max: 3 }, required: true, uniqueValues: true, allowedValues: ['001'], numericRange: { min: '0', max: '2' } });
  assert.equal(report.tooShortValues, 1); assert.equal(report.tooLongValues, 1); assert.equal(report.missingRequired, 1); assert.equal(report.duplicateRows, 1);
  assert.ok(report.findings.some(f => f.row === 2 && f.reason === 'value-too-short' && f.length === 1));
  assert.ok(report.findings.some(f => f.row === 3 && f.reason === 'value-too-long' && f.length === 4));
  assert.equal(hasLiteralConstraintViolations(report), true);
  const empty = inspectLiteralConstraints(parse('id,code\na,\n'), 1, { lengthRange: { min: 3 } });
  assert.equal(hasLiteralConstraintViolations(empty), false);
  assert.equal(inspectLiteralConstraints(parse('id,code\na,x\n'), 1, { lengthRange: { max: 0 } }).tooLongValues, 1);
  const many = inspectLiteralConstraints(parse('id,code\n' + Array.from({ length: 30 }, (_, i) => `${i},x`).join('\n')), 1, { lengthRange: { min: 2 } });
  assert.equal(many.tooShortValues, 30); assert.equal(many.findings.length, 20);
});
test('assessments bind length policy version while RDF independently enforces and preserves exact values', async () => {
  const model = { columnIndex: 0, iriPrefix: 'https://example.test/rows/', classIRI: 'https://example.test/Record', ontologyImportId: 'a'.repeat(64) };
  const property = inspectOntology(`@prefix owl: <http://www.w3.org/2002/07/owl#>. @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#>.
    <code> a owl:DatatypeProperty; rdfs:domain <Record>; rdfs:range <http://www.w3.org/2001/XMLSchema#string>.`, 'https://example.test/').properties[0];
  const csv = parse('id,code\na,001\nb,002\n'), valuePolicy = { lengthRange: { min: 3, max: 3 } };
  const report = checkOntologyProperty(csv, 1, model.classIRI, property, undefined, undefined, valuePolicy);
  assert.equal(report.methodVersion, 'sodpub-ontology-applicability-11'); assert.equal(report.constraintPolicyVersion, 'sodpub-literal-constraints-4');
  const assignment = { columnIndex: 1, propertyIRI: property.iri, datatype: 'string', valuePolicy };
  const rdf = await createInstanceRdf(csv, model, [assignment]);
  assert.ok(rdf.turtle.includes('001')); assert.deepEqual(rdf.mappedColumns[0].valuePolicy, valuePolicy);
  await assert.rejects(() => createInstanceRdf(parse('id,code\na,01\n'), model, [assignment]), /value|rule|constraint/i);
  const numeric = { ...assignment, datatype: 'integer' };
  assert.ok((await createInstanceRdf(csv, model, [numeric])).turtle.includes('001'));
});
