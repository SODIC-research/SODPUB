import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const fixtureProfileCache = path.resolve(process.env.SODPUB_DCAT_PROFILE_CACHE ?? 'data/shacl-profiles/dcat-ap-de-3.0');

test('piveau metadata publication binds approvals, target and exact RDF with retained outcomes', async t => {
  for (const key of Object.keys(process.env)) if (/^(SODPUB_|PIVEAU_|CKAN_|POSTGRES_|S3_|NEO4J_|RDF_STORE_|ZEEBE_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
  process.env.SODPUB_AUTH_REQUIRED = 'true'; process.env.SODPUB_AUTH_TOKEN = 'piveau-fixture';
  process.env.SODPUB_MONITOR_INTERVAL_MS = '0'; process.env.SODPUB_DCAT_PROFILE_CACHE = fixtureProfileCache;
  const directory = await mkdtemp(path.join(os.tmpdir(), 'sodpub-piveau-'));
  const calls = []; let mode = 'ok';
  const remote = createServer(async (req, res) => {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    calls.push({ url: req.url, method: req.method, headers: req.headers, body: Buffer.concat(chunks) });
    if (mode === 'disconnect') { req.socket.destroy(); return; }
    if (mode === 'redirect') { res.writeHead(307, { Location: '/unexpected' }); res.end(); return; }
    res.writeHead(mode === 'unchanged' ? 304 : mode === 'reject' ? 403 : 201); res.end();
  });
  await new Promise(resolve => remote.listen(0, '127.0.0.1', resolve));
  const { createSodpubApiApp } = await import('../services/api/dist/createApp.js');
  const runtime = await createSodpubApiApp({ dataDir: directory, autoApprove: false });
  const server = createServer(runtime.app); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await runtime.close(); await Promise.all([server, remote].map(s => new Promise(resolve => s.close(resolve))));
    assert.equal(path.dirname(directory), path.resolve(os.tmpdir())); assert.ok(path.basename(directory).startsWith('sodpub-piveau-'));
    await rm(directory, { recursive: true, force: true });
  });
  const headers = { Authorization: 'Bearer piveau-fixture', 'x-sodpub-role': 'data-steward' };
  const base = `http://127.0.0.1:${server.address().port}/api/jobs`;
  const form = new FormData(); form.set('title', 'piveau fixture'); form.set('description', 'Synthetic data');
  form.set('file', new Blob(['id,name\n001,Alice\n']), 'fixture.csv');
  const created = await fetch(base, { method: 'POST', headers, body: form }); assert.equal(created.status, 201);
  const id = (await created.json()).jobId, job = base + '/' + id;
  const jobDir = path.join(directory, id, 'sodpub-output');
  const get = async route => { const r = await fetch(job + route, { headers }); assert.equal(r.status, 200); return r.json(); };
  const post = async (route, body = {}, role = 'data-steward') => {
    const r = await fetch(job + route, { method: 'POST', headers: { ...headers, 'x-sodpub-role': role, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  };
  const preview = () => get('/piveau/preview');
  await t.test('authorization and unconfigured gates prevent remote calls', async () => {
    assert.equal((await fetch(job + '/piveau/preview')).status, 401);
    assert.equal((await fetch(job + '/piveau/status')).status, 401);
    assert.equal((await fetch(job + '/piveau/status', { headers: { ...headers, 'x-sodpub-role': 'operator' } })).status, 403);
    assert.equal((await fetch(job + '/piveau/status', { headers })).status, 400);
    assert.equal((await post('/piveau/publish', {}, 'operator')).status, 403);
    assert.equal((await post('/review', { acceptAll: true })).status, 200);
    assert.equal((await preview()).readyForPublication, false);
    assert.equal((await post('/piveau/publish')).body.dryRun, true);
    assert.equal((await post('/piveau/publish?dryRun=false')).status, 409);
    assert.equal((await post('/piveau/publish?dryRun=invalid')).status, 400);
    assert.equal(calls.length, 0);
  });
  process.env.PIVEAU_BASE_URL = `http://127.0.0.1:${remote.address().port}/repo`;
  process.env.PIVEAU_API_KEY = 'secret-piveau-key'; process.env.PIVEAU_CATALOGUE_ID = 'sodpub-test';
  await t.test('requires an explicit hosted distribution and approved metadata', async () => {
    assert.ok((await preview()).blockingReasons.includes('piveau-distribution-url-required'));
    const draft = await get('/publication-metadata');
    assert.equal((await post('/publication-metadata/update', { draftRevision: draft.draftRevision, actor: 'reviewer', rationale: 'Hosted synthetic CSV',
      license: 'http://dcat-ap.de/def/licenses/cc-by/4.0', distributionUrl: 'https://data.example.net/fixture.csv', reviewed: true })).status, 200);
    const current = await get('/publication-metadata');
    const validation = await post('/metadata-materialization/run', { draftRevision: current.draftRevision });
    assert.equal(validation.body.approvalState.readyForHarvesting, true);
    for (const role of (await get('/approval/signoffs')).requiredRoles) assert.equal((await post('/approval/signoff',
      { role, actor: 'reviewer', rationale: 'Synthetic approval', decision: 'approved' }, role)).status, 200);
    assert.equal((await preview()).readyForPublication, true); assert.equal(calls.length, 0);
  });
  const payload = async () => ({ revision: (await preview()).revision, actor: 'publisher', confirmed: true });
  await t.test('dry-run, stale target and missing confirmation cannot publish', async () => {
    const old = await payload();
    assert.equal((await post('/piveau/publish', old)).body.dryRun, true);
    process.env.PIVEAU_CATALOGUE_ID = 'changed';
    assert.equal((await post('/piveau/publish?dryRun=false', old)).status, 409);
    process.env.PIVEAU_CATALOGUE_ID = 'sodpub-test';
    assert.equal((await post('/piveau/publish?dryRun=false', { ...await payload(), confirmed: false })).status, 400);
    assert.equal(calls.length, 0);
  });
  await t.test('queued publication retains exact intent, completes accepted metadata transfer and reconciles without another PUT', async () => {
    const current = await get('/operations/preview?kind=piveau-publication'); assert.equal(current.ready, true);
    const intent = { operationId: randomUUID(), kind: 'piveau-publication', revision: current.revision, draftRevision: current.draftRevision,
      publicationRevision: current.publication.revision, actor: 'queued-publisher', rationale: 'Explicit queued portal verification', confirmed: true };
    const before = calls.length, acceptance = await post('/operations', intent); assert.equal(acceptance.status, 202);
    let observed;
    for (let attempt = 0; attempt < 300; attempt++) { observed = await get('/operations/' + intent.operationId); if (!['queued', 'running'].includes(observed.record.phase)) break; await new Promise(resolve => setTimeout(resolve, 50)); }
    assert.equal(observed.record.phase, 'succeeded', JSON.stringify(observed));
    assert.equal(observed.record.result.publication.outcome, 'accepted'); assert.equal(observed.record.result.publication.attemptId, intent.operationId);
    assert.equal(calls.length, before + 1);
    const repeated = await post('/operations', intent); assert.equal(repeated.status, 200); assert.equal(calls.length, before + 1);
    assert.equal((await get('/piveau/history')).attempts.find(row => row.attemptId === intent.operationId).status, 'accepted');
  });
  await t.test('sends exact approved Turtle with stable originalId and no CSV upload', async () => {
    const start = calls.length;
    const result = await post('/piveau/publish?dryRun=false', await payload());
    assert.equal(result.status, 200); assert.equal(result.body.status, 'accepted'); assert.equal(result.body.fileUpload, false);
    assert.equal(calls.length, start + 1); assert.equal(calls[start].method, 'PUT');
    assert.equal(calls[start].url, '/repo/catalogues/sodpub-test/datasets/origin?originalId=sodpub-' + id);
    assert.equal(calls[start].headers['x-api-key'], process.env.PIVEAU_API_KEY);
    assert.equal(calls[start].headers['content-type'], 'text/turtle');
    assert.deepEqual(calls[start].body, await readFile(path.join(jobDir, 'metadata/dcat-ap-de.ttl')));
    const request = await readFile(path.join(jobDir, 'connectors/piveau-publications', result.body.attemptId, 'request.json'), 'utf8');
    assert.ok(!request.includes(process.env.PIVEAU_API_KEY));
    mode = 'unchanged';
    const again = await post('/piveau/publish?dryRun=false', await payload());
    assert.equal(again.body.status, 'accepted'); assert.equal(again.body.httpStatus, 304); assert.equal(calls[start + 1].url, calls[start].url);
    const history = await get('/piveau/history');
    const retained = history.attempts.find(a => a.attemptId === again.body.attemptId);
    assert.equal(retained.status, 'accepted'); assert.equal(retained.httpStatus, 304);
  });
  await t.test('retains rejection and uncertain transport outcomes without retries or redirects', async () => {
    for (const [remoteMode, expected] of [['reject', 'rejected'], ['disconnect', 'uncertain'], ['redirect', 'uncertain']]) {
      mode = remoteMode; const before = calls.length;
      const result = await post('/piveau/publish?dryRun=false', await payload());
      assert.equal(result.body.status, expected); assert.equal(calls.length, before + 1);
      const stored = JSON.parse(await readFile(path.join(jobDir, 'connectors/piveau-publications', result.body.attemptId, 'result.json'), 'utf8'));
      assert.equal(stored.status, expected);
    }
    assert.equal((await readdir(path.join(jobDir, 'connectors/piveau-publications'))).length, 6);
  });
});
