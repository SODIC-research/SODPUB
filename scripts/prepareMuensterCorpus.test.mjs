import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { parse } from 'csv-parse/sync';
import { prepareMuensterSample } from './prepareMuensterCorpus.mjs';

const header = '\ufeffZEIT;RAUM;MERKMAL;WERT\r\n';
const source = count => Buffer.from(header + '2023;outside;population;1\r\n' +
  Array.from({ length: count }, (_, index) => `2024;01 Münster ${index};Haushalte;001\r\n`).join(''));
const sha = value => createHash('sha256').update(value).digest('hex');

test('muenster sample uses original row hashes after year filtering and preserves UTF-8 and codes', () => {
  const bytes = source(35), result = prepareMuensterSample(bytes);
  assert.deepEqual(prepareMuensterSample(bytes), result);
  assert.equal(result.manifest.sourceRows, 36); assert.equal(result.manifest.eligibleRows, 35);
  assert.equal(result.manifest.selectedRows, 20);
  const expected = Array.from({ length: 35 }, (_, index) => ({ row: index + 2,
    hash: sha(JSON.stringify(['sodpub-corpus-pilot-v1', sha(bytes), index + 2])) }))
    .sort((a, b) => a.hash.localeCompare(b.hash)).slice(0, 20).map(r => r.row).sort((a, b) => a - b);
  assert.deepEqual(result.manifest.rows.map(r => r.originalDataRow), expected);
  const rows = parse(result.csv, { delimiter: ';' });
  assert.deepEqual(rows[1].slice(1), ['2024', '01 Münster ' + (expected[0] - 2), 'Haushalte', '001']);
  assert.equal(new Set(rows.slice(1).map(row => row[0])).size, 20);
  assert.equal(result.manifest.outputSha256, sha(result.csv));
});

test('muenster preparation retains questionable values and small cohorts; rejects malformed sources', () => {
  const bytes = Buffer.from(header + '2024;01 Münster; ; 00 \r\n');
  const result = prepareMuensterSample(bytes);
  assert.equal(result.manifest.selectedRows, 1);
  assert.deepEqual(parse(result.csv, { delimiter: ';' })[1].slice(1), ['2024', '01 Münster', ' ', ' 00 ']);
  assert.equal(result.manifest.independentReferences, null);
  for (const invalid of [Buffer.from([0xff]), Buffer.from(header), source(0),
    Buffer.from(source(2).toString().replace('WERT', 'RAUM')), Buffer.from('a;b\n1;2;3\n')]) assert.throws(() => prepareMuensterSample(invalid));
});

test('muenster CLI replays identically and refuses overwrites', async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'sodpub-muenster-test-'));
  t.after(async () => {
    if (path.dirname(dir) !== os.tmpdir() || !path.basename(dir).startsWith('sodpub-muenster-test-')) throw new Error('Unexpected fixture directory');
    await rm(dir, { recursive: true, force: true });
  });
  await writeFile(path.join(dir, 'input.csv'), source(30));
  const run = name => spawnSync(process.execPath, [fileURLToPath(new URL('./prepareMuensterCorpus.mjs', import.meta.url)), path.join(dir, 'input.csv'), path.join(dir, name)], { encoding: 'utf8' });
  const first = run('first'); assert.equal(first.status, 0, first.stderr); assert.equal(run('second').status, 0);
  for (const name of ['source.csv', 'selection.json']) assert.deepEqual(await readFile(path.join(dir, 'first', name)), await readFile(path.join(dir, 'second', name)));
  assert.equal(run('first').status, 2);
  assert.deepEqual(await readFile(path.join(dir, 'first/source.csv')), await readFile(path.join(dir, 'second/source.csv')));
});

test('retained muenster candidate and manifest match provenance hashes without scoring real data', async () => {
  const intake = JSON.parse(await readFile(new URL('../docs/research/corpus/K2-muenster-2024.intake.json', import.meta.url), 'utf8'));
  assert.equal(sha(await readFile(new URL('../' + intake.sourceCsv, import.meta.url))), intake.sourceCsvSha256);
  assert.equal(sha(await readFile(new URL('../' + intake.selectionFile, import.meta.url))), intake.selectionSha256);
  assert.equal(intake.verification.independentHumanRatings, false);
  assert.equal(intake.verification.sodpubSuggestionsInspected, false);
});
