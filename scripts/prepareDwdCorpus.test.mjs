import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { parse } from 'csv-parse/sync';
import { prepareDwdSample } from './prepareDwdCorpus.mjs';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const source = (count = 31) => Buffer.from('STATIONS_ID;MESS_DATUM;QN_3;  FX;  FM;eor\r\n' +
  Array.from({ length: count }, (_, index) => `         11;202401${String(index + 1).padStart(2, '0')};   10;   8.7;  -999;eor\r\n`).join(''));

test('DWD selection follows fixed hashes and preserves headers, padding and missing codes', () => {
  const bytes = source(), result = prepareDwdSample(bytes);
  assert.deepEqual(prepareDwdSample(bytes), result);
  assert.equal(result.manifest.selectedRows, 20);
  assert.equal(result.manifest.eligibleRows, 31);
  const sha = value => createHash('sha256').update(value).digest('hex');
  const ranked = Array.from({ length: 31 }, (_, index) => ({ row: index + 1,
    hash: sha(JSON.stringify(['sodpub-corpus-pilot-v1', sha(bytes), index + 1])) }))
    .sort((a, b) => a.hash.localeCompare(b.hash)).slice(0, 20).map(r => r.row).sort((a, b) => a - b);
  assert.deepEqual(result.manifest.rows.map(r => r.originalDataRow), ranked);
  const output = parse(result.csv, { delimiter: ';' });
  assert.deepEqual(output[0], ['study_row_id', 'STATIONS_ID', 'MESS_DATUM', 'QN_3', '  FX', '  FM']);
  assert.equal(output[1][1], '         11');
  assert.equal(output[1][5], '  -999');
  assert.equal(new Set(output.slice(1).map(row => row[0])).size, 20);
  assert.equal(result.manifest.outputSha256, sha(result.csv));
  assert.equal(result.manifest.independentReferences, null);
});

test('DWD preparation retains small eligible sets and rejects invalid or ambiguous inputs', () => {
  assert.equal(prepareDwdSample(source(3)).manifest.selectedRows, 3);
  const text = source(3).toString('ascii');
  for (const invalid of [text.replace('QN_3', 'OTHER'), text.replace('20240102', '20240101'),
    text.replace('20240102', '20240230'), text.replace('         11', '         12'),
    text.replaceAll('2024', '2023'), text.replace(';  FM;', ';  FX;')]) {
    assert.throws(() => prepareDwdSample(Buffer.from(invalid)));
  }
  assert.throws(() => prepareDwdSample(Buffer.from([0xff])));
  assert.throws(() => prepareDwdSample(Buffer.from('a;b\n1;2;3\n')));
});

test('DWD CLI replays identically and refuses existing output directories', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'sodpub-dwd-test-'));
  t.after(async () => {
    if (path.dirname(directory) !== os.tmpdir() || !path.basename(directory).startsWith('sodpub-dwd-test-')) throw new Error('Unexpected fixture directory');
    await rm(directory, { recursive: true, force: true });
  });
  const input = path.join(directory, 'product.txt'); await writeFile(input, source());
  const run = output => spawnSync(process.execPath, [fileURLToPath(new URL('./prepareDwdCorpus.mjs', import.meta.url)), input, path.join(directory, output)], { encoding: 'utf8' });
  const first = run('first'); assert.equal(first.status, 0, first.stderr);
  assert.equal(run('second').status, 0);
  for (const file of ['source.csv', 'selection.json']) assert.deepEqual(await readFile(path.join(directory, 'first', file)), await readFile(path.join(directory, 'second', file)));
  const retained = await readFile(path.join(directory, 'first/source.csv'));
  assert.equal(run('first').status, 2);
  assert.deepEqual(await readFile(path.join(directory, 'first/source.csv')), retained);
});

test('retained real candidate and selection manifest match their intake hashes without evaluating content', async () => {
  const intake = JSON.parse(await readFile(new URL('../docs/research/corpus/K4-dwd-2024.intake.json', import.meta.url), 'utf8'));
  const sha = bytes => createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha(await readFile(new URL('../' + intake.sourceCsv, import.meta.url))), intake.sourceCsvSha256);
  assert.equal(sha(await readFile(new URL('../' + intake.selectionFile, import.meta.url))), intake.selectionSha256);
  assert.equal(intake.verification.independentHumanRatings, false);
});
