import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { readObjectStorageHistory } from '../services/api/dist/objectStorageHistory.js';

async function fixture(t) {
  const job = await mkdtemp(path.join(tmpdir(), 'sodpub-storage-history-'));
  t.after(async () => {
    assert.equal(path.dirname(job), path.resolve(tmpdir()));
    assert.ok(path.basename(job).startsWith('sodpub-storage-history-'));
    await rm(job, { recursive: true, force: true });
  });
  const root = path.join(job, 'connectors', 'object-storage-publications');
  const add = async value => {
    const attemptId = randomUUID(), directory = path.join(root, attemptId);
    await mkdir(directory, { recursive: true });
    if (value) await writeFile(path.join(directory, 'result.json'), JSON.stringify({ attemptId, ...value }));
    return attemptId;
  };
  return { job, root, add };
}
test('missing or contradictory receipts remain visible and cannot claim completion', async t => {
  const { job, add } = await fixture(t);
  assert.equal((await readObjectStorageHistory(job)).total, 0);
  await add();
  for (const values of [[1, 2], [3, 2], [-1, 0], [0.5, 1]]) {
    await add({ status: 'completed', uploadedObjects: values[0], totalObjects: values[1] });
  }
  await add({ status: 'sending', uploadedObjects: 0, totalObjects: 1, secret: 'never-return' });
  const result = await readObjectStorageHistory(job);
  assert.equal(result.attempts.filter(a => a.status === 'unavailable').length, 5);
  assert.equal(result.attempts.filter(a => a.status === 'sending').length, 1);
  assert.ok(!JSON.stringify(result).includes('never-return'));
});
test('history keeps at most 50 attempts while reporting the full count', async t => {
  const { job, add } = await fixture(t);
  for (let i = 0; i < 51; i++) await add({ status: 'completed', uploadedObjects: 2, totalObjects: 2 });
  const result = await readObjectStorageHistory(job);
  assert.equal(result.total, 51); assert.equal(result.attempts.length, 50); assert.equal(result.truncated, true);
});
test('history refuses a directory redirected outside its job', async t => {
  const { job, root } = await fixture(t), outside = await fixture(t);
  await mkdir(path.dirname(root), { recursive: true });
  await symlink(outside.job, root, 'junction');
  await assert.rejects(() => readObjectStorageHistory(job), /Invalid history directory/);
});
