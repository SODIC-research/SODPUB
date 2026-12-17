import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvBuffer } from './csv.js';
import { profileCsv } from './profiling.js';
import { createSemanticMappingSuggestions, validateSemanticMappingDecisions, SEMANTIC_TERMS } from './semanticMapping.js';

const suggest = (csv: string) => {
  const parsed = parseCsvBuffer(Buffer.from(csv));
  return createSemanticMappingSuggestions(profileCsv(parsed), parsed.records);
};

test('mapping uses complete label tokens, abstains on unknowns and never uses classes as properties', () => {
  const result = suggest('id,monkey,template,update,unknown,license,year\n1,x,y,z,text,CC-BY,2025\n');
  assert.equal(result.mappings[0].candidatePredicate, 'dcterms:identifier');
  for (const column of result.mappings.slice(1)) assert.deepEqual(column.candidates, [], column.sourceName);
  assert.ok(result.mappings.every((column) => column.reviewRequired));
  assert.ok(!JSON.stringify(result).includes('schema:Text'));
  assert.ok(!JSON.stringify(result).includes('confidence'));
});

test('German/English labels, camel case and ambiguous labels preserve their evidence', () => {
  const result = suggest('DisplayName,Bezeichnung,Beschreibung,startDate\nAlice,Example,Details,2026-01-01\n');
  assert.equal(result.mappings[0].candidatePredicate, 'schema:name');
  assert.equal(result.mappings[1].status, 'ambiguous');
  assert.deepEqual(result.mappings[1].candidates.map((candidate) => candidate.termId), ['dcterms:title', 'schema:name']);
  assert.equal(result.mappings[1].candidatePredicate, null);
  assert.equal(result.mappings[2].candidatePredicate, 'dcterms:description');
  assert.equal(result.mappings[3].candidates[0].termId, 'schema:startDate');
  assert.equal(result.mappings[3].candidates[0].match, 'exact-label');
});

test('coordinate compatibility checks all retained values, including values beyond profile examples', () => {
  const result = suggest('latitude,longitude\n1,170\n2,171\n3,172\n4,173\n5,174\n999,175\n');
  assert.deepEqual(result.mappings[0].candidates, []);
  assert.ok(!result.mappings[0].eligibleTermIds.includes('schema:latitude'));
  assert.equal(result.mappings[1].candidatePredicate, 'schema:longitude');
  const missing = suggest('latitude,note\n50.8,a\nNA,b\n');
  assert.equal(missing.mappings[0].candidatePredicate, 'schema:latitude');
});

test('wrong datatypes and empty columns cannot become assignments', () => {
  const result = suggest('latitude,date,postal_code,description\nnorth,2025,01234,\n');
  assert.ok(result.mappings.every((column) => column.candidates.length === 0));
  assert.deepEqual(result.mappings[3].eligibleTermIds, []);
  for (const value of ['2026-02-30', '31.01.2026']) assert.deepEqual(suggest('start_date\n' + value + '\n').mappings[0].candidates, []);
});

test('duplicate labels are identified by position and remain independently reviewable', () => {
  const result = suggest('name,name\nAlice,Bob\n');
  assert.deepEqual(result.mappings.map((column) => column.columnIndex), [0, 1]);
  const decisions = validateSemanticMappingDecisions([
    { columnIndex: 1, decision: 'rejected', termId: null },
    { columnIndex: 0, decision: 'accepted', termId: 'schema:name' }
  ], result);
  assert.equal(decisions[0].termId, 'schema:name');
  assert.equal(decisions[1].termId, null);
});

test('review rejects incomplete, duplicate, injected and incompatible assignments', () => {
  const result = suggest('latitude\n50.8\n');
  for (const input of [[], [null], [{ columnIndex: -1, decision: 'accepted', termId: 'schema:latitude' }],
    [{ columnIndex: 0, decision: 'accepted', termId: 'schema:Text' }],
    [{ columnIndex: 0, decision: 'accepted', termId: 'https://evil.invalid/predicate' }],
    [{ columnIndex: 0, decision: 'accepted', termId: 'schema:name' }],
    [{ columnIndex: 0, decision: 'pending', termId: 'schema:latitude' }]]) {
    assert.throws(() => validateSemanticMappingDecisions(input, result));
  }
  const duplicate = suggest('name,name\nAlice,Bob\n');
  assert.throws(() => validateSemanticMappingDecisions([{ columnIndex: 0, decision: 'pending', termId: null }, { columnIndex: 0, decision: 'pending', termId: null }], duplicate));
  assert.equal(new Set(SEMANTIC_TERMS.map((term) => term.iri)).size, SEMANTIC_TERMS.length);
});
