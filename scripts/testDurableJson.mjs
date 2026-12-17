import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, mkdir, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { writeDurableJson, retryAtomicReplacement } from '../services/api/dist/durableJson.js';
import { readJson } from '../packages/core/dist/fs.js';

async function directory(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'sodpub-atomic-release-'));
  t.after(async () => {
    assert.equal(path.dirname(root), path.resolve(tmpdir())); assert.ok(path.basename(root).startsWith('sodpub-atomic-release-'));
    await rm(root, { recursive: true, force: true });
  });
  return root;
}
const denial = code => Object.assign(new Error('Synthetic replacement denial'), { code });

test('atomic JSON replacement exposes only whole documents to concurrent readers', async t => {
  const root = await directory(t), file = path.join(root, 'manifest.json');
  await writeDurableJson(file, { sequence: 0, payload: 'x'.repeat(4096) });
  let done = false, reads = 0;
  const reader = (async () => {
    while (!done) {
      const value = await readJson(file);
      assert.ok(Number.isInteger(value.sequence)); assert.equal(value.payload, 'x'.repeat(4096)); reads++;
    }
  })();
  try { for (let sequence = 1; sequence <= 30; sequence++) await writeDurableJson(file, { sequence, payload: 'x'.repeat(4096) }); }
  finally { done = true; await reader; }
  assert.ok(reads > 0); assert.equal(JSON.parse(await readFile(file, 'utf8')).sequence, 30);
  assert.deepEqual(await readdir(root), ['manifest.json']);
});

test('transient Windows replacement denials keep the old destination intact until rename succeeds', async t => {
  const root = await directory(t), file = path.join(root, 'manifest.json'), temporary = path.join(root, 'replacement.tmp');
  for (const code of ['EPERM', 'EACCES', 'EBUSY']) {
    await writeFile(file, 'original'); await writeFile(temporary, 'replacement'); let attempts = 0;
    await retryAtomicReplacement(async () => {
      assert.equal(await readFile(file, 'utf8'), 'original');
      if (++attempts <= 2) throw denial(code);
      await rename(temporary, file);
    }, 'win32');
    assert.equal(attempts, 3); assert.equal(await readFile(file, 'utf8'), 'replacement');
  }
});

test('persistent Windows permission failures are bounded and preserve their original error', async () => {
  const error = denial('EPERM'); let attempts = 0;
  await assert.rejects(retryAtomicReplacement(async () => { attempts++; throw error; }, 'win32'), caught => caught === error);
  assert.equal(attempts, 8);
});

test('unrelated errors and non-Windows permission errors propagate immediately', async () => {
  for (const [platform, code] of [['win32', 'ENOENT'], ['win32', 'ENOSPC'], ['linux', 'EPERM']]) {
    const error = denial(code); let attempts = 0;
    await assert.rejects(retryAtomicReplacement(async () => { attempts++; throw error; }, platform), caught => caught === error);
    assert.equal(attempts, 1);
  }
});

test('failed JSON publication preserves an existing directory and cleans its unique temporary file', async t => {
  const root = await directory(t), target = path.join(root, 'manifest.json');
  await mkdir(target); await writeFile(path.join(target, 'keep.txt'), 'preserve');
  await assert.rejects(writeDurableJson(target, { sequence: 1 }));
  assert.equal(await readFile(path.join(target, 'keep.txt'), 'utf8'), 'preserve');
  assert.deepEqual(await readdir(root), ['manifest.json']);
});
