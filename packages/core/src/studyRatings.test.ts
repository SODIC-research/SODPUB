import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createStudyRatingSheet } from './studyRatings.js';
import { studyTable } from './studyBundle.js';
import { validateStudyReference } from './studyScoring.js';

test('rating sheets preserve every source value and position without supplying judgments', () => {
  const bytes = Buffer.from('\uFEFFid;Wert;Wert;\r\n001;" a ";"z;z";\r\n002;-999;"mehr\nzeilig";0\r\n');
  const sheet = createStudyRatingSheet(bytes, 'practice', 0);
  assert.equal(sheet.sourceSha256, createHash('sha256').update(bytes).digest('hex'));
  assert.equal(sheet.targets.length, 12);
  assert.deepEqual(sheet.targets.slice(0, 4).map(t => t.before), ['id', 'Wert', 'Wert', '']);
  assert.deepEqual(sheet.targets.slice(4).map(t => t.before), ['001', ' a ', 'z;z', '', '002', '-999', 'mehr\nzeilig', '0']);
  assert.deepEqual(sheet.targets.filter(t => t.kind === 'cell').map(t => t.rowId), ['001', '001', '001', '001', '002', '002', '002', '002']);
  for (const target of sheet.targets) {
    assert.equal(target.classification, null);
    assert.equal(target.acceptedValues, null);
    assert.equal(target.origin, null);
    assert.equal(target.evidence, null);
  }
  assert.equal(sheet.assessorId, null);
  assert.equal(sheet.independenceDeclaration, null);
  assert.throws(() => validateStudyReference(sheet, studyTable(bytes), sheet.sourceSha256), /schema version/);
});

test('rating sheets reject ambiguous alignment, empty sources and invalid input', () => {
  for (const csv of ['id,v\na,1\na,2\n', 'id,v\n,1\n', 'id,v\n', 'id,v\na,1,extra\n']) {
    assert.throws(() => createStudyRatingSheet(Buffer.from(csv), 'D1', 0));
  }
  const bytes = Buffer.from('id,v\na,1\n');
  for (const column of [-1, 0.5, 2, NaN, Infinity]) assert.throws(() => createStudyRatingSheet(bytes, 'D1', column));
  assert.throws(() => createStudyRatingSheet(bytes, ' ', 0));
  assert.throws(() => createStudyRatingSheet(Buffer.from([0xff, 0xfe, 0x61]), 'D1', 0));
});
