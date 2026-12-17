import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { readPiveauHistory } from '../services/api/dist/piveauHistory.js';

async function fixture(t) {
  const job = await mkdtemp(path.join(tmpdir(), 'sodpub-piveau-history-'));
  t.after(() => rm(job, { recursive: true, force: true }));
  const root = path.join(job, 'connectors', 'piveau-publications');
  const add = async value => {
    const id = randomUUID(), dir = path.join(root, id);
    await mkdir(dir, { recursive: true });
    if (value !== undefined) await writeFile(path.join(dir, 'result.json'), JSON.stringify({ attemptId: id, ...value }));
    return id;
  };
  return { job, root, add };
}
test('empty history and whitelisted outcomes, including legacy evidence without actor', async t => {
  const { job, add } = await fixture(t);
  assert.equal((await readPiveauHistory(job)).total, 0);
  for (const status of ['accepted', 'rejected', 'uncertain', 'sending']) await add({ status, httpStatus: 202, secret: 'never-return', timestamp: '2026-10-06T10:00:00Z' });
  const result = await readPiveauHistory(job);
  assert.equal(result.total, 4);
  assert.deepEqual(result.attempts.map(a => a.status).sort(), ['accepted', 'rejected', 'sending', 'uncertain']);
  assert.ok(result.attempts.every(a => a.actor === null && a.httpStatus === 202));
  assert.ok(!JSON.stringify(result).includes('never-return'));
});
test('missing, invalid and oversized evidence remain visible as unavailable', async t => {
  const { job, add } = await fixture(t);
  await add(); await add({ status: 'invented' }); await add({ status: 'accepted', attemptId: randomUUID() });
  await add({ status: 'accepted', payload: 'x'.repeat(256 * 1024) });
  const result = await readPiveauHistory(job);
  assert.equal(result.total, 4);
  assert.ok(result.attempts.every(a => a.status === 'unavailable'));
});
test('bounds response to 50 attempts and preserves total', async t => {
  const { job, add } = await fixture(t);
  for (let i = 0; i < 51; i++) await add({ status: 'accepted', actor: 'a'.repeat(300), httpStatus: 999 });
  const result = await readPiveauHistory(job);
  assert.equal(result.total, 51); assert.equal(result.attempts.length, 50); assert.equal(result.truncated, true);
  assert.ok(result.attempts.every(a => a.actor.length === 200 && a.httpStatus === null));
});
test('rejects a history directory redirected outside the job', async t => {
  const { job, root } = await fixture(t);
  const outside = await fixture(t);
  await mkdir(path.dirname(root), { recursive: true });
  await symlink(outside.job, root, 'junction');
  await assert.rejects(() => readPiveauHistory(job), /Invalid history directory/);
});
