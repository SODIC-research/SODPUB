import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { importLockedProfile, profileDownloadUrl } from './profileAsset.mjs';
import { fileURLToPath } from 'node:url';

test('download relocation is restricted to two pinned assets and preserves lock evidence', async () => {
  const lock = JSON.parse(await readFile(new URL('../infra/shacl/dcat-ap-de-3.0.lock.json', import.meta.url), 'utf8'));
  const before = JSON.stringify(lock);
  const relocated = lock.files.filter(entry => profileDownloadUrl(entry) !== entry.url);
  assert.deepEqual(relocated.map(entry => entry.file).sort(), ['dcat-ap-README.md', 'dcat-ap-SHACL.ttl']);
  for (const entry of relocated) assert.equal(profileDownloadUrl(entry), entry.url.replace('/init-dcat-ap-de/', '/SEMICeu/'));
  const other = relocated[0].url.replace('7600adb91abd4d724625de3325f856806065da73', 'master');
  assert.equal(profileDownloadUrl({ url: other }), other);
  assert.equal(JSON.stringify(lock), before);
});

test('bundled EU graphs and provenance match every normalized profile asset', async t => {
  const { destination } = await fixture(t);
  const directory = fileURLToPath(new URL('../infra/shacl/eu-vocabularies-2026-09-17/', import.meta.url));
  const lock = JSON.parse(await readFile(new URL('../infra/shacl/dcat-ap-de-3.0.lock.json', import.meta.url), 'utf8'));
  const manifest = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
  const files = lock.files.filter(entry => entry.normalization === 'sorted-ground-ntriples-v1');
  assert.equal(files.length, 8);
  assert.deepEqual(manifest.files.map(entry => entry.file), files.map(entry => entry.file));
  for (const entry of files) {
    const record = manifest.files.find(item => item.file === entry.file);
    for (const field of ['url', 'sha256', 'sourceCapturedSha256']) assert.equal(record[field], entry[field]);
    assert.equal(record.bytes, (await readFile(path.join(directory, entry.file))).length);
  }
  await importLockedProfile({ files }, directory, destination);
  assert.equal((await readdir(destination)).length, 8);
});

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'sodpub-profile-import-'));
  t.after(async () => {
    assert.equal(path.dirname(root), path.resolve(os.tmpdir()));
    assert.ok(path.basename(root).startsWith('sodpub-profile-import-'));
    await rm(root, { recursive: true, force: true });
  });
  const source = path.join(root, 'source'), destination = path.join(root, 'target');
  await mkdir(source); await mkdir(destination);
  const files = [];
  for (const file of ['a.ttl', 'b.ttl']) {
    const bytes = Buffer.from('snapshot ' + file);
    await writeFile(path.join(source, file), bytes);
    files.push({ file, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  return { source, destination, lock: { files } };
}

test('offline import preserves exact snapshot bytes and is repeatable', async t => {
  const { source, destination, lock } = await fixture(t);
  await importLockedProfile(lock, source, destination);
  await importLockedProfile(lock, source, destination);
  for (const { file } of lock.files) assert.deepEqual(await readFile(path.join(destination, file)), await readFile(path.join(source, file)));
});

test('offline import checks every source before writing any asset', async t => {
  const { source, destination, lock } = await fixture(t);
  await writeFile(path.join(source, 'b.ttl'), 'changed');
  await assert.rejects(importLockedProfile(lock, source, destination), /Source profile hash mismatch/);
  assert.deepEqual(await readdir(destination), []);
  await rm(path.join(source, 'b.ttl'));
  await assert.rejects(importLockedProfile(lock, source, destination), /ENOENT/);
  assert.deepEqual(await readdir(destination), []);
});

test('offline import does not overwrite an invalid existing cache', async t => {
  const { source, destination, lock } = await fixture(t);
  await writeFile(path.join(destination, 'b.ttl'), 'retained');
  await assert.rejects(importLockedProfile(lock, source, destination), /Existing profile hash mismatch/);
  assert.deepEqual(await readdir(destination), ['b.ttl']);
  assert.equal(await readFile(path.join(destination, 'b.ttl'), 'utf8'), 'retained');
});

test('offline import rejects escaping filenames', async t => {
  const { source, destination } = await fixture(t);
  for (const file of ['../outside', '..', '.', 'sub\\file', '/absolute']) {
    await assert.rejects(importLockedProfile({ files: [{ file }] }, source, destination), /Invalid profile filename/);
  }
});
