import test from 'node:test';
import assert from 'node:assert/strict';
import { lstat, mkdtemp, realpath, rm } from 'node:fs/promises';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const fixtureProfileCache = process.env.SODPUB_DCAT_PROFILE_CACHE;

test('TypeScript development API starts, preserves its execution fingerprint across restart and completes retained review', { timeout: 120_000 }, async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'sodpub-development-test-')), children = [];
  const workspace = fileURLToPath(new URL('../', import.meta.url));
  const environment = { ...process.env };
  for (const key of Object.keys(environment)) if (/^(SODPUB_|PIVEAU_|CKAN_|POSTGRES_|S3_|RDF_STORE_|NEO4J_|ZEEBE_|MINIO_)/.test(key) || key === 'DATABASE_URL') delete environment[key];
  const bounded = async (promise, milliseconds, message) => {
    let timer;
    try { return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), milliseconds); })]); }
    finally { clearTimeout(timer); }
  };
  t.after(async () => {
    const outcomes = await Promise.allSettled(children.map(child => child.stop()));
    assert.ok(children.every(child => child.exited()), 'A source API may still be running; retain its isolated data');
    const resolved = await realpath(root);
    assert.equal(path.dirname(resolved).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
    assert.ok(path.basename(resolved).startsWith('sodpub-development-test-'));
    assert.equal((await lstat(root)).isSymbolicLink(), false);
    await rm(root, { recursive: true, force: true });
    for (const outcome of outcomes) if (outcome.status === 'rejected') throw outcome.reason;
  });
  const headers = { Authorization: 'Bearer development-fixture-token', 'x-sodpub-role': 'admin' };
  const start = async () => {
    const processChild = fork(fileURLToPath(new URL('./fixtures/developmentApi.mjs', import.meta.url)), [root], {
      cwd: workspace, env: environment, execArgv: ['--import', 'tsx'], windowsHide: true, stdio: ['ignore', 'pipe', 'pipe', 'ipc']
    });
    let output = '', exited, ready;
    processChild.stdout.on('data', bytes => { output = (output + bytes).slice(-8000); });
    processChild.stderr.on('data', bytes => { output = (output + bytes).slice(-8000); });
    processChild.on('message', message => { if (message.type === 'ready') ready = message; });
    const closed = new Promise((resolve, reject) => {
      processChild.once('error', reject);
      processChild.once('close', (code, signal) => { exited = { code, signal }; resolve(exited); });
    });
    void closed.catch(() => {});
    const child = { exited: () => Boolean(exited), async stop() {
      if (exited) return;
      try {
        if (processChild.connected) processChild.send({ type: 'close' });
        await bounded(closed, 15_000, 'Source API did not close');
        assert.equal(exited.code, 0, output);
      } catch (error) {
        if (!exited) { processChild.kill('SIGKILL'); await bounded(closed, 10_000, 'Source API termination did not finish'); }
        throw error;
      }
    } };
    children.push(child);
    const deadline = Date.now() + 30_000;
    while (!ready && !exited && Date.now() < deadline) await delay(20);
    assert.ok(ready, 'Source API did not start: ' + output);
    return { ...child, url: ready.url };
  };
  const json = async response => { assert.equal(response.ok, true, await response.clone().text()); return response.json(); };
  const waitFor = async (child, jobId, status) => {
    const deadline = Date.now() + 60_000;
    while (Date.now() < deadline) {
      const job = await json(await fetch(child.url + '/api/jobs/' + jobId, { headers, signal: AbortSignal.timeout(10_000) }));
      assert.notEqual(job.status, 'failed', job.error); if (job.status === status) return job;
      await delay(25);
    }
    assert.fail('Source API did not reach ' + status);
  };
  const first = await start();
  assert.equal((await fetch(first.url + '/health')).status, 200);
  const form = new FormData(); form.append('file', new Blob(['id,name\n001, Alice \n002,Bob\n']), 'development.csv');
  const created = await fetch(first.url + '/api/jobs', { method: 'POST', headers: { ...headers, Prefer: 'respond-async' }, body: form });
  assert.equal(created.status, 201); const { jobId } = await created.json();
  await waitFor(first, jobId, 'awaiting_review');
  const state = await json(await fetch(first.url + '/api/jobs/' + jobId + '/execution', { headers }));
  assert.match(state.implementation, /^[a-f0-9]{64}$/);
  await first.stop();
  await assert.rejects(lstat(path.join(root, '.api-owner.json')), { code: 'ENOENT' });
  const second = await start();
  await waitFor(second, jobId, 'awaiting_review');
  const restored = await json(await fetch(second.url + '/api/jobs/' + jobId + '/execution', { headers }));
  assert.equal(restored.implementation, state.implementation); assert.equal(restored.attempt, state.attempt);
  const reviewed = await fetch(second.url + '/api/jobs/' + jobId + '/review', { method: 'POST', headers: { ...headers, Prefer: 'respond-async', 'Content-Type': 'application/json' }, body: JSON.stringify({ acceptAll: true }) });
  assert.equal(reviewed.status, 202); await reviewed.json(); await waitFor(second, jobId, 'completed');
  const response = await fetch(second.url + '/api/jobs/' + jobId + '/artifacts/file?path=' + encodeURIComponent('improved/dataset_improved.csv'), { headers });
  assert.equal(response.status, 200); assert.equal(await response.text(), 'id,name\n001,Alice\n002,Bob\n');
  const download = await fetch(second.url + '/api/jobs/' + jobId + '/download', { headers });
  assert.equal(download.status, 200); assert.equal(Buffer.from(await download.arrayBuffer()).subarray(0, 4).toString('hex'), '504b0304');
  await second.stop();
  await assert.rejects(lstat(path.join(root, '.api-owner.json')), { code: 'ENOENT' });
});

test('asynchronous CSV analysis and explicit review finish under concurrent status reads without losing timestamp decisions', { timeout: 120_000 }, async t => {
  for (const key of Object.keys(process.env)) if (/^(SODPUB_|PIVEAU_|CKAN_|POSTGRES_|S3_|RDF_STORE_|NEO4J_|ZEEBE_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
  if (fixtureProfileCache !== undefined) process.env.SODPUB_DCAT_PROFILE_CACHE = path.resolve(fixtureProfileCache);
  process.env.SODPUB_AUTH_TOKEN = 'async-execution-fixture'; process.env.SODPUB_MONITOR_INTERVAL_MS = '0';
  const root = await mkdtemp(path.join(tmpdir(), 'sodpub-execution-release-'));
  const { createSodpubApiApp } = await import('../services/api/dist/createApp.js');
  const runtime = await createSodpubApiApp({ dataDir: root, autoApprove: false });
  const server = runtime.app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await runtime.close();
    assert.equal(path.dirname(root), path.resolve(tmpdir())); assert.ok(path.basename(root).startsWith('sodpub-execution-release-'));
    await rm(root, { recursive: true, force: true });
  });
  const api = `http://127.0.0.1:${server.address().port}/api/jobs`, headers = { Authorization: 'Bearer async-execution-fixture', 'x-sodpub-role': 'data-steward,operator' };
  const form = new FormData(); form.append('file', new Blob(['id,stamp,name\n001,2026-10-14T12:34:56.123400+02:00, Alice \n002,2026-10-15T09:00:00Z,Bob\n']), 'timestamps.csv');
  const created = await fetch(api, { method: 'POST', headers: { ...headers, Prefer: 'respond-async' }, body: form });
  assert.equal(created.status, 201); const jobId = (await created.json()).jobId, base = api + '/' + jobId;
  const waitFor = async status => {
    const deadline = Date.now() + 90_000;
    while (Date.now() < deadline) {
      const [response, list] = await Promise.all([fetch(base, { headers }), fetch(api, { headers })]);
      assert.equal(response.status, 200); assert.equal(list.status, 200);
      const job = await response.json(); assert.ok((await list.json()).some(item => item.jobId === jobId));
      assert.notEqual(job.status, 'failed', job.error); if (job.status === status) return job;
      await delay(25);
    }
    assert.fail('Asynchronous job did not reach ' + status);
  };
  await waitFor('awaiting_review');
  const suggestions = await (await fetch(base + '/suggestions', { headers })).json(); let reductions = 0;
  const decisions = suggestions.map(suggestion => {
    const reduction = suggestion.rule === 'value.normalize_datetime_to_date' || suggestion.rules?.includes('value.normalize_datetime_to_date');
    return { suggestionId: suggestion.id, accepted: reduction ? reductions++ === 0 : true, rationale: 'Explicit synthetic timestamp decision' };
  });
  assert.equal(reductions, 2);
  const reviewed = await fetch(base + '/review', { method: 'POST', headers: { ...headers, Prefer: 'respond-async', 'Content-Type': 'application/json' }, body: JSON.stringify({ decisions }) });
  assert.equal(reviewed.status, 202); await reviewed.json(); await waitFor('completed');
  const artifact = async file => {
    const response = await fetch(base + '/artifacts/file?path=' + encodeURIComponent(file), { headers });
    assert.equal(response.status, 200); return response;
  };
  assert.equal(await (await artifact('improved/dataset_improved.csv')).text(), 'id,stamp,name\n001,2026-10-14,Alice\n002,2026-10-15T09:00:00Z,Bob\n');
  const saved = await (await artifact('provenance/review-decisions.json')).json();
  for (const decision of decisions) assert.equal(saved.find(item => item.suggestionId === decision.suggestionId).accepted, decision.accepted);
  assert.equal((await fetch(base + '/download', { headers })).status, 200);
});
