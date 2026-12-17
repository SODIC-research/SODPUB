import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scoreMappingReview, captureStudyMappings } from './studyMapping.js';
import { studyHash } from './studyBundle.js';
import { parseCsvBuffer } from './csv.js';
import { SEMANTIC_MAPPING_VERSION, SEMANTIC_CATALOG_VERSION, SEMANTIC_TERMS } from './semanticMapping.js';

async function fixture() {
  const source = await readFile(new URL('../../../examples/research/mapping-source.csv', import.meta.url));
  const reference = JSON.parse(await readFile(new URL('../../../examples/research/mapping-reference.json', import.meta.url), 'utf8'));
  const parsed = parseCsvBuffer(source);
  const decisions = [
    { columnIndex: 0, decision: 'accepted', termId: 'dcterms:identifier' },
    { columnIndex: 1, decision: 'accepted', termId: 'dcterms:title' },
    { columnIndex: 2, decision: 'accepted', termId: 'schema:latitude' },
    { columnIndex: 3, decision: 'rejected', termId: null },
    { columnIndex: 4, decision: 'pending', termId: null },
    { columnIndex: 5, decision: 'pending', termId: null }
  ];
  const document = { tableSchema: { columns: parsed.header.map((name, index) => ({ name,
    ...(decisions[index].termId ? { propertyUrl: SEMANTIC_TERMS.find(term => term.id === decisions[index].termId)!.iri } : {}) })) } };
  const csvw = Buffer.from(JSON.stringify(document));
  const review = { sourceSha256: studyHash(source), csvwSha256: studyHash(csvw), actor: 'synthetic-reviewer',
    rationale: 'Synthetic test decisions; no participant observations.', timestamp: '2026-10-02T08:00:00.000Z',
    methodVersion: SEMANTIC_MAPPING_VERSION, catalogVersion: SEMANTIC_CATALOG_VERSION, decisions, history: [] };
  return { source, reference, csvw, review, document };
}

test('review scoring separates wrong assignments, justified rejections and pending decisions', async () => {
  const f = await fixture();
  const result = scoreMappingReview(f.reference, f.source, f.review, f.csvw);
  assert.deepEqual(result.counts, { totalColumns: 6, ambiguousColumns: 1, acceptedColumns: 3, rejectedColumns: 1,
    pendingColumns: 2, assessedAcceptedColumns: 3, correctAssignments: 2, incorrectAssignments: 1,
    assignableColumns: 3, rejectedAssignableColumns: 0, noAssignmentColumns: 2, correctRejections: 1, assessedPendingColumns: 1 });
  assert.deepEqual(result.rates, { assignmentPrecision: 2 / 3, assignableCoverage: 2 / 3, justifiedRejectionRate: 0.5 });
  assert.equal(result.columns[5].correctRejection, null);
  assert.equal(result.columns[2].correctAssignment, false);
  f.review.decisions.reverse();
  assert.deepEqual(scoreMappingReview(f.reference, f.source, f.review, f.csvw), result);
});

test('pending is not correct abstention; ambiguous assignments do not enter precision', async () => {
  const f = await fixture();
  f.review.decisions[4] = { columnIndex: 4, decision: 'accepted', termId: 'schema:name' };
  f.document.tableSchema.columns[4].propertyUrl = 'https://schema.org/name';
  let csvw = Buffer.from(JSON.stringify(f.document)); f.review.csvwSha256 = studyHash(csvw);
  const scored = scoreMappingReview(f.reference, f.source, f.review, csvw);
  assert.equal(scored.counts.acceptedColumns, 4);
  assert.equal(scored.rates.assignmentPrecision, 2 / 3);
  assert.equal(scored.columns[4].correctAssignment, null);
  f.review.decisions.forEach(d => { d.decision = 'pending'; d.termId = null; });
  f.document.tableSchema.columns.forEach(c => { delete c.propertyUrl; });
  csvw = Buffer.from(JSON.stringify(f.document)); f.review.csvwSha256 = studyHash(csvw);
  const pending = scoreMappingReview(f.reference, f.source, f.review, csvw);
  assert.equal(pending.counts.correctRejections, 0);
  assert.deepEqual(pending.rates, { assignmentPrecision: null, assignableCoverage: 0, justifiedRejectionRate: 0 });
  f.reference.targets.forEach((t: { classification: string; acceptedPropertyIris: string[] }) => { t.classification = 'ambiguous'; t.acceptedPropertyIris = []; });
  assert.ok(Object.values(scoreMappingReview(f.reference, f.source, f.review, csvw).rates).every(v => v === null));
});

test('review scoring rejects stale hashes, incompatible decisions and inconsistent CSVW', async () => {
  const f = await fixture();
  for (const change of [ { sourceSha256: '0'.repeat(64) }, { csvwSha256: '0'.repeat(64) }, { methodVersion: 'old' },
    { catalogVersion: 'old' }, { actor: '' }, { rationale: '' }, { timestamp: 'bad' },
    { decisions: f.review.decisions.slice(1) }, { decisions: Array(6).fill(f.review.decisions[0]) } ]) {
    assert.throws(() => scoreMappingReview(f.reference, f.source, { ...f.review, ...change }, f.csvw));
  }
  for (const change of [(d: typeof f.document) => { d.tableSchema.columns[0].propertyUrl = 'https://schema.org/name'; },
    (d: typeof f.document) => { d.tableSchema.columns[0].name = 'other'; },
    (d: typeof f.document) => { d.tableSchema.columns[3].propertyUrl = 'https://schema.org/name'; },
    (d: typeof f.document) => { Object.assign(d.tableSchema, { propertyUrl: 'https://schema.org/name' }); }]) {
    const doc = structuredClone(f.document); change(doc); const csvw = Buffer.from(JSON.stringify(doc));
    assert.throws(() => scoreMappingReview(f.reference, f.source, { ...f.review, csvwSha256: studyHash(csvw) }, csvw));
  }
  assert.throws(() => scoreMappingReview(f.reference, f.source, captureStudyMappings(f.source, f.reference.datasetId), f.csvw));
});

test('rejecting an assignable column is a missed assignment, not a justified rejection', async () => {
  const f = await fixture();
  f.review.decisions[0] = { columnIndex: 0, decision: 'rejected', termId: null };
  delete f.document.tableSchema.columns[0].propertyUrl;
  const csvw = Buffer.from(JSON.stringify(f.document)); f.review.csvwSha256 = studyHash(csvw);
  const result = scoreMappingReview(f.reference, f.source, f.review, csvw);
  assert.equal(result.counts.rejectedAssignableColumns, 1);
  assert.equal(result.counts.correctRejections, 1);
  assert.equal(result.columns[0].correctRejection, false);
  assert.equal(result.rates.assignableCoverage, 1 / 3);
});

test('review CLI writes reproducible bound reports and refuses overwrites or malformed evidence', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'sodpub-review-score-'));
  t.after(async () => {
    if (path.dirname(dir) !== os.tmpdir() || !path.basename(dir).startsWith('sodpub-review-score-')) throw new Error('Unexpected fixture directory');
    await rm(dir, { recursive: true, force: true });
  });
  const f = await fixture();
  await writeFile(path.join(dir, 'source.csv'), f.source);
  await writeFile(path.join(dir, 'reference.json'), JSON.stringify(f.reference));
  await writeFile(path.join(dir, 'review.json'), JSON.stringify(f.review));
  await writeFile(path.join(dir, 'csvw.json'), f.csvw);
  const run = (output: string) => spawnSync(process.execPath, [fileURLToPath(new URL('./studyCli.js', import.meta.url)), 'score-mapping-review',
    ...['reference.json', 'source.csv', 'review.json', 'csvw.json', output].map(file => path.join(dir, file))], { encoding: 'utf8' });
  const child = run('report.json'); assert.equal(child.status, 0, child.stderr);
  const bytes = await readFile(path.join(dir, 'report.json'));
  const report = JSON.parse(bytes.toString('utf8'));
  assert.equal(report.reviewSha256, studyHash(await readFile(path.join(dir, 'review.json'))));
  assert.equal(report.referenceSha256, studyHash(await readFile(path.join(dir, 'reference.json'))));
  assert.equal(report.evidenceKind, 'synthetic');
  assert.equal(run('report.json').status, 2);
  assert.equal(run('replay.json').status, 0);
  assert.deepEqual(await readFile(path.join(dir, 'replay.json')), bytes);
  await writeFile(path.join(dir, 'csvw.json'), '{}');
  assert.equal(run('bad.json').status, 2);
  await assert.rejects(readFile(path.join(dir, 'bad.json')), { code: 'ENOENT' });
});
