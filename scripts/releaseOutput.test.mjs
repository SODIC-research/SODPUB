import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm, readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { reserveReleaseOutput } from './releaseOutput.mjs';

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'sodpub-release-output-'));
  t.after(async () => {
    assert.equal(path.resolve(path.dirname(root)), path.resolve(os.tmpdir()));
    assert.ok(path.basename(root).startsWith('sodpub-release-output-'));
    await rm(root, { recursive: true, force: true });
  });
  return root;
}

test('release reservations never overwrite an existing snapshot', async t => {
  const root = await fixture(t);
  const output = await reserveReleaseOutput(root, '1.2.3');
  await writeFile(path.join(output, 'evidence.txt'), 'retained snapshot');
  await assert.rejects(reserveReleaseOutput(root, '1.2.3'), /will not be overwritten/);
  assert.equal(await readFile(path.join(output, 'evidence.txt'), 'utf8'), 'retained snapshot');
  assert.deepEqual(await readdir(output), ['evidence.txt']);
  assert.notEqual(await reserveReleaseOutput(root, '1.2.4'), output);
});

test('concurrent release reservations have exactly one owner', async t => {
  const root = await fixture(t);
  const attempts = await Promise.allSettled([reserveReleaseOutput(root, '1.2.3'), reserveReleaseOutput(root, '1.2.3')]);
  assert.equal(attempts.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(attempts.filter(r => r.status === 'rejected').length, 1);
});

test('invalid release versions fail before creating output directories', async t => {
  const root = await fixture(t);
  for (const version of ['../outside', '1.2.3/other', '', 'v1.2.3']) {
    await assert.rejects(reserveReleaseOutput(root, version), /Invalid release version/);
  }
  assert.deepEqual(await readdir(root), []);
});
