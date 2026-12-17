import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { parse } from 'csv-parse/sync';
import { prepareAccidentSample } from './prepareAccidentCorpus.mjs';

const header = 'UIDENTSTLAE;ULAND;UJAHR;UMONAT;USTUNDE;UWOCHENTAG;UKATEGORIE;UART\r\n';
const source = count => Buffer.from(header + 'outside;13;2024;01;00;1;3;0\r\n' + 'old;14;2023;01;00;1;3;0\r\n' +
  Array.from({ length: count }, (_, index) => `00${index};14;2024;01;00;1;3;0\r\n`).join(''));
const sha = value => createHash('sha256').update(value).digest('hex');

test('accident sample uses original row hashes after geographic/year filtering and preserves codes', () => {
  const bytes = source(35), result = prepareAccidentSample(bytes);
  assert.deepEqual(prepareAccidentSample(bytes), result);
  assert.equal(result.manifest.sourceRows, 37); assert.equal(result.manifest.eligibleRows, 35);
  assert.equal(result.manifest.selectedRows, 20);
  const expected = Array.from({ length: 35 }, (_, index) => ({ row: index + 3,
    hash: sha(JSON.stringify(['sodpub-corpus-pilot-v1', sha(bytes), index + 3])) }))
    .sort((a, b) => a.hash.localeCompare(b.hash)).slice(0, 20).map(r => r.row).sort((a, b) => a - b);
  assert.deepEqual(result.manifest.rows.map(r => r.originalDataRow), expected);
  const rows = parse(result.csv, { delimiter: ';' });
  assert.deepEqual(rows[1].slice(1), ['14', '01', '00', '1', '3', '0']);
  assert.equal(new Set(rows.slice(1).map(row => row[0])).size, 20);
  assert.equal(result.manifest.outputSha256, sha(result.csv));
});

test('accident preparation retains questionable values and small cohorts; rejects malformed sources', () => {
  const bytes = Buffer.from(header + '001;14;2024;99; 00 ;;;0\r\n');
  const result = prepareAccidentSample(bytes);
  assert.equal(result.manifest.selectedRows, 1);
  assert.deepEqual(parse(result.csv, { delimiter: ';' })[1].slice(1), ['14', '99', ' 00 ', '', '', '0']);
  assert.equal(result.manifest.independentReferences, null);
  for (const invalid of [Buffer.from([0xff]), Buffer.from(header), source(0),
    Buffer.from(source(2).toString().replace('UJAHR', 'ULAND')), Buffer.from('a;b\n1;2;3\n')]) assert.throws(() => prepareAccidentSample(invalid));
});

test('accident CLI replays identically and refuses overwrites', async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'sodpub-accident-test-'));
  t.after(async () => {
    if (path.dirname(dir) !== os.tmpdir() || !path.basename(dir).startsWith('sodpub-accident-test-')) throw new Error('Unexpected fixture directory');
    await rm(dir, { recursive: true, force: true });
  });
  await writeFile(path.join(dir, 'input.csv'), source(30));
  const run = name => spawnSync(process.execPath, [fileURLToPath(new URL('./prepareAccidentCorpus.mjs', import.meta.url)), path.join(dir, 'input.csv'), path.join(dir, name)], { encoding: 'utf8' });
  const first = run('first'); assert.equal(first.status, 0, first.stderr); assert.equal(run('second').status, 0);
  for (const name of ['source.csv', 'selection.json']) assert.deepEqual(await readFile(path.join(dir, 'first', name)), await readFile(path.join(dir, 'second', name)));
  assert.equal(run('first').status, 2);
  assert.deepEqual(await readFile(path.join(dir, 'first/source.csv')), await readFile(path.join(dir, 'second/source.csv')));
});

test('retained accident candidate and manifest match provenance hashes without scoring real data', async () => {
  const intake = JSON.parse(await readFile(new URL('../docs/research/corpus/K5-unfallatlas-2024.intake.json', import.meta.url), 'utf8'));
  assert.equal(sha(await readFile(new URL('../' + intake.sourceCsv, import.meta.url))), intake.sourceCsvSha256);
  assert.equal(sha(await readFile(new URL('../' + intake.selectionFile, import.meta.url))), intake.selectionSha256);
  assert.equal(intake.verification.independentHumanRatings, false);
  assert.equal(intake.verification.sodpubSuggestionsInspected, false);
});
