import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvBuffer } from './csv.js';
import { previewRowSubjects } from './rowSubjectModel.js';

const definition = { columnIndex: 0, iriPrefix: 'https://example.test/entities/', ontologyImportId: 'a'.repeat(64), classIRI: 'https://example.test/Record' };
const preview = (source: string, input = definition) => previewRowSubjects(parseCsvBuffer(Buffer.from(source)), input);

test('row subjects preserve lexical identifiers, leading zeros and reserved characters', () => {
  const model = preview('id,name\n001,A\n1,B\na/b,C\n%2F,D\nMünchen,E\n');
  assert.equal(model.valid, true);
  assert.deepEqual(model.examples.map(e => e.subjectIRI), ['001', '1', 'a%2Fb', '%252F', 'M%C3%BCnchen'].map(s => definition.iriPrefix + s));
  assert.equal(model.assignmentsApplied, false);
});

test('full-column checks block empty, repeated, whitespace and dot-segment identifiers', () => {
  const source = 'id,name\n' + Array.from({ length: 60 }, (_, i) => `${i},record`).join('\n') + '\n0,repeat\n,missing\n 1,space\n.,dot\n..,dot\n';
  const model = preview(source);
  assert.equal(model.valid, false);
  assert.equal(model.counts.duplicate, 1); assert.equal(model.counts.empty, 1);
  assert.equal(model.counts.whitespace, 1); assert.equal(model.counts['dot-segment'], 2);
  assert.deepEqual(model.issues[0], { row: 61, code: 'duplicate', firstRow: 1 });
  assert.equal(model.examples.length, 5);
});

test('empty datasets are invalid and column identity is positional even for duplicate labels', () => {
  assert.equal(preview('id,name\n').valid, false);
  const csv = 'id,id\nduplicate,001\nduplicate,002\n';
  assert.equal(preview(csv).valid, false);
  assert.equal(preview(csv, { ...definition, columnIndex: 1 }).valid, true);
});

test('IRI construction rejects unsafe prefixes and bounds issue output and subject lengths', () => {
  for (const iriPrefix of ['file:///tmp/', 'https://user:pass@example.test/', 'https://example.test/?query/', 'https://example.test/#fragment/', 'https://example.test/no-slash', ' https://example.test/', 'https://example.test\\path/']) {
    assert.throws(() => preview('id\n1\n', { ...definition, iriPrefix }));
  }
  for (const columnIndex of [-1, 1, 0.5, NaN]) assert.throws(() => preview('id\n1\n', { ...definition, columnIndex }));
  const duplicates = preview('id\n' + '1\n'.repeat(100));
  assert.equal(duplicates.counts.duplicate, 99); assert.equal(duplicates.issues.length, 20);
  assert.equal(preview('id\n' + 'x'.repeat(4096) + '\n').counts['too-long'], 1);
});

test('composite subjects preserve ordered components and avoid delimiter collisions while keeping single keys unchanged', () => {
  const csv = parseCsvBuffer(Buffer.from('area,id\n001,01\n001,02\na/b,c\na,b/c\n%2F,c\n'));
  const model = previewRowSubjects(csv, { ...definition, columnIndices: [0, 1] });
  assert.equal(model.valid, true); assert.equal(model.methodVersion, 'sodpub-row-subject-model-2');
  assert.deepEqual(model.examples.map(e => e.subjectIRI), ['001/01', '001/02', 'a%2Fb/c', 'a/b%2Fc', '%252F/c'].map(value => definition.iriPrefix + value));
  assert.equal(model.examples[0].identifier, '["001","01"]');
  const reversed = previewRowSubjects(csv, { ...definition, columnIndex: 1, columnIndices: [1, 0] });
  assert.equal(reversed.examples[0].subjectIRI, definition.iriPrefix + '01/001');
  const single = preview('id\na/b\n');
  assert.equal(single.methodVersion, 'sodpub-row-subject-model-1');
  assert.deepEqual(single.definition, definition); assert.equal(single.examples[0].subjectIRI, definition.iriPrefix + 'a%2Fb');
});

test('composite keys reject incomplete/unsafe components, repeated tuples and invalid column declarations', () => {
  const csv = parseCsvBuffer(Buffer.from('area,id\n001,01\n001,01\n002,\n003, .\n004,..\n'));
  const model = previewRowSubjects(csv, { ...definition, columnIndices: [0, 1] });
  assert.equal(model.valid, false); assert.equal(model.counts.duplicate, 1); assert.equal(model.counts.empty, 1);
  assert.equal(model.counts.whitespace, 1); assert.equal(model.counts['dot-segment'], 1);
  for (const columnIndices of [null, [], [0], [0, 0], [1, 0], [0, 2], [0, 0.5], [0, '1'], [0, 1, 2, 3, 4]]) {
    assert.throws(() => previewRowSubjects(csv, { ...definition, columnIndices }), /distinct ordered/);
  }
  const tooLong = previewRowSubjects(parseCsvBuffer(Buffer.from('a,b\n' + 'x'.repeat(2050) + ',' + 'y'.repeat(2050))), { ...definition, columnIndices: [0, 1] });
  assert.equal(tooLong.counts['too-long'], 1);
});
