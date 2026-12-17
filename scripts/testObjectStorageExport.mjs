import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { readObjectStorageHistory } from '../services/api/dist/objectStorageHistory.js';
import { exportDirectoryToObjectStorage, readObjectStoragePreview } from '../services/api/dist/objectStorage.js';

test('S3 export isolates attempts, retains partial evidence and rejects linked artifacts', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'sodpub-storage-'));
  const envKeys = ['S3_ENDPOINT', 'S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'S3_PREFIX', 'S3_REGION', 'S3_FORCE_PATH_STYLE'];
  const previous = envKeys.map(key => process.env[key]);
  const calls = []; let failAt = -1;
  const server = createServer(async (req, res) => {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    calls.push({ method: req.method, url: req.url, body: Buffer.concat(chunks) });
    res.writeHead(calls.length === failAt ? 503 : 200); res.end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
    envKeys.forEach((key, i) => { if (previous[i] === undefined) delete process.env[key]; else process.env[key] = previous[i]; });
    assert.equal(path.dirname(directory), path.resolve(os.tmpdir()));
    await rm(directory, { recursive: true, force: true });
  });
  Object.assign(process.env, { S3_ENDPOINT: `http://127.0.0.1:${server.address().port}`, S3_BUCKET: 'fixture',
    S3_ACCESS_KEY_ID: 'fixture-key', S3_SECRET_ACCESS_KEY: 'fixture-secret', S3_PREFIX: 'shared', S3_REGION: 'us-east-1', S3_FORCE_PATH_STYLE: 'true' });
  const jobA = path.join(directory, 'a'), jobB = path.join(directory, 'b');
  for (const job of [jobA, jobB]) { await mkdir(job); await writeFile(path.join(job, 'a.csv'), 'id\n001\n'); await writeFile(path.join(job, 'b.txt'), 'evidence'); }
  const idA = randomUUID(), idB = randomUUID();
  const preview = await readObjectStoragePreview(idA, jobA);
  assert.equal(preview.totalObjects, 2); assert.equal(calls.length, 0);
  const review = { revision: preview.revision, actor: 'fixture reviewer', confirmed: true };
  await assert.rejects(() => exportDirectoryToObjectStorage(idA, jobA, { ...review, confirmed: false }), /confirmation/);
  await writeFile(path.join(jobA, 'a.csv'), 'id\n002\n');
  await assert.rejects(() => exportDirectoryToObjectStorage(idA, jobA, review), /preview changed/);
  await writeFile(path.join(jobA, 'a.csv'), 'id\n001\n');
  process.env.S3_BUCKET = 'changed';
  await assert.rejects(() => exportDirectoryToObjectStorage(idA, jobA, review), /preview changed/);
  process.env.S3_BUCKET = 'fixture';
  assert.equal(calls.length, 0);
  const first = await exportDirectoryToObjectStorage(idA, jobA, review);
  const receipt = JSON.parse(await readFile(path.join(jobA, 'connectors/object-storage-publications', first.attemptId, 'result.json'), 'utf8'));
  assert.equal(receipt.actor, review.actor); assert.equal(receipt.revision, preview.revision);
  assert.equal(first.status, 'completed'); assert.equal(first.uploadedObjects, 2);
  assert.ok(first.prefix.startsWith('shared/' + idA + '/'));
  assert.ok(calls.every(c => c.method === 'PUT' && c.url.startsWith('/fixture/' + first.prefix)));
  assert.ok(calls[0].body.includes(Buffer.from('001')));
  const second = await exportDirectoryToObjectStorage(idB, jobB);
  assert.notEqual(first.prefix, second.prefix);
  const before = calls.length; failAt = before + 2;
  const failed = await exportDirectoryToObjectStorage(idA, jobA);
  assert.equal(failed.status, 'uncertain'); assert.equal(failed.uploadedObjects, 1);
  assert.equal(calls.length, before + 2); assert.notEqual(first.prefix, failed.prefix);
  const evidence = JSON.parse(await readFile(path.join(jobA, 'connectors/object-storage-publications', failed.attemptId, 'result.json'), 'utf8'));
  assert.deepEqual(evidence.confirmedPaths, ['a.csv']); assert.equal(evidence.pendingPath, 'b.txt');
  assert.ok(!JSON.stringify(evidence).includes('fixture-secret'));
  const history = await readObjectStorageHistory(jobA);
  assert.equal(history.total, 2);
  assert.equal(history.attempts.find(a => a.attemptId === failed.attemptId).uploadedObjects, 1);
  assert.ok(!JSON.stringify(history).includes('fixture-secret'));
  const invalidId = randomUUID(), invalidDir = path.join(jobA, 'connectors/object-storage-publications', invalidId);
  await mkdir(invalidDir);
  await writeFile(path.join(invalidDir, 'result.json'), JSON.stringify({ attemptId: invalidId, status: 'completed', uploadedObjects: 1, totalObjects: 2 }));
  assert.equal((await readObjectStorageHistory(jobA)).attempts.find(a => a.attemptId === invalidId).status, 'unavailable');

  await symlink(jobB, path.join(jobA, 'linked'), 'junction');
  const count = calls.length;
  await assert.rejects(() => exportDirectoryToObjectStorage(idA, jobA), /Linked/);
  assert.equal(calls.length, count);
});
