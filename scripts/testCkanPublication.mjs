import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdtemp, rm, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { readCkanHistory } from '../services/api/dist/ckanHistory.js';

const fixtureProfileCache = path.resolve(process.env.SODPUB_DCAT_PROFILE_CACHE ?? 'data/shacl-profiles/dcat-ap-de-3.0');

test('CKAN history retains incomplete evidence and exposes only bounded summary fields', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'sodpub-ckan-history-'));
  t.after(async () => {
    assert.equal(path.dirname(root), path.resolve(os.tmpdir()));
    assert.ok(path.basename(root).startsWith('sodpub-ckan-history-'));
    await rm(root, { recursive: true, force: true });
  });
  assert.deepEqual((await readCkanHistory(root)).attempts, []);
  const base = path.join(root, 'connectors/ckan-publications');
  for (const status of ['completed', 'failed', 'running', 'corrupt']) {
    const id = randomUUID(), dir = path.join(base, id);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'result.json'), status === 'corrupt' ? '{' : JSON.stringify({
      attemptId: id, status, timestamp: '2026-10-06T12:00:00Z', actor: 'reviewer', revision: 'revision',
      remotePackageId: 'remote', error: 'not exposed', token: 'not exposed',
      steps: [{ action: 'resource_create', id: 'resource', localPath: 'metadata/csvw-metadata.json' }]
    }));
  }
  const missing = path.join(base, randomUUID()); await mkdir(missing);
  const result = await readCkanHistory(root);
  assert.equal(result.total, 5);
  assert.equal(result.attempts.filter(a => a.status === 'unavailable').length, 2);
  for (const status of ['running', 'failed', 'completed']) assert.equal(result.attempts.find(a => a.status === status).steps.length, 1);
  assert.equal(JSON.stringify(result).includes('not exposed'), false);
  for (let i = 0; i < 47; i++) await mkdir(path.join(base, randomUUID()));
  const capped = await readCkanHistory(root);
  assert.equal(capped.total, 52); assert.equal(capped.attempts.length, 50); assert.equal(capped.truncated, true);
});

test('CKAN uses current approved metadata, binds previews and retains partial publication evidence', async (t) => {
  for (const key of Object.keys(process.env)) if (/^(SODPUB_|CKAN_|POSTGRES_|NEO4J_|S3_|RDF_STORE_|ZEEBE_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
  process.env.SODPUB_AUTH_REQUIRED = 'true'; process.env.SODPUB_AUTH_TOKEN = 'ckan-fixture-token';
  process.env.SODPUB_MONITOR_INTERVAL_MS = '0'; process.env.SODPUB_DCAT_PROFILE_CACHE = fixtureProfileCache;
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'sodpub-ckan-test-'));
  const calls = []; let remote = null; let mode = 'ok'; let failedResource = false;
  const uploads = new Map();
  const remoteServer = createServer(async (req, res) => {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    const bytes = Buffer.concat(chunks); const action = req.url.split('/').at(-1);
    calls.push(action);
    const respond = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
    const error = (status, type) => respond(status, { success: false, error: { __type: type } });
    if (action === 'package_show') {
      if (mode === 'auth') return error(403, 'Authorization Error');
      if (mode === 'malformed') return respond(200, { result: {} });
      if (!remote) return error(404, 'Not Found Error');
      return respond(200, { success: true, result: remote });
    }
    if (action === 'package_create' || action === 'package_patch') {
      if (mode === 'validation') return error(409, 'Validation Error');
      const payload = JSON.parse(bytes.toString());
      remote = { ...(remote ?? { id: 'fixture-package', resources: [] }), ...payload };
      return respond(200, { success: true, result: remote });
    }
    if (action === 'resource_create' || action === 'resource_patch') {
      const form = await new Response(bytes, { headers: { 'content-type': req.headers['content-type'] } }).formData();
      if (mode === 'partial' && !failedResource && form.get('sodpub_path') === 'metadata/csvw-metadata.json') { failedResource = true; return error(503, 'Unavailable'); }
      const id = form.get('id') ?? 'resource-' + (remote.resources.length + 1);
      const entry = { id, sodpub_path: form.get('sodpub_path'), name: form.get('name') };
      const index = remote.resources.findIndex((item) => item.id === id);
      if (index < 0) remote.resources.push(entry); else remote.resources[index] = entry;
      uploads.set(entry.sodpub_path, Buffer.from(await form.get('upload').arrayBuffer()));
      return respond(200, { success: true, result: { id } });
    }
    error(404, 'Not Found Error');
  });
  await new Promise((resolve) => remoteServer.listen(0, '127.0.0.1', resolve));
  process.env.CKAN_BASE_URL = 'http://127.0.0.1:' + remoteServer.address().port;
  process.env.CKAN_API_KEY = 'fixture-remote-secret'; process.env.CKAN_OWNER_ORG = 'fixture-office';
  process.env.CKAN_LICENSE_URI = 'http://dcat-ap.de/def/licenses/cc-by/4.0'; process.env.CKAN_LICENSE_ID = 'cc-by';
  const { createSodpubApiApp } = await import('../services/api/dist/createApp.js');
  const runtime = await createSodpubApiApp({ dataDir, autoApprove: false });
  const server = createServer(runtime.app); await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await runtime.close();
    await Promise.all([server, remoteServer].map((item) => new Promise((resolve, reject) => item.close((error) => error ? reject(error) : resolve()))));
    assert.equal(path.dirname(path.resolve(dataDir)), path.resolve(os.tmpdir()));
    assert.ok(path.basename(dataDir).startsWith('sodpub-ckan-test-'));
    await rm(dataDir, { recursive: true, force: true });
  });
  const headers = { Authorization: 'Bearer ckan-fixture-token', 'x-sodpub-role': 'data-steward' };
  const base = 'http://127.0.0.1:' + server.address().port + '/api/jobs';
  const form = new FormData(); form.set('title', 'Upload title'); form.set('description', 'Upload description');
  form.set('file', new Blob(['id,name\n1,Alice\n2,Bob\n']), 'fixture.csv');
  const created = await fetch(base, { method: 'POST', headers, body: form }); assert.equal(created.status, 201);
  const jobId = (await created.json()).jobId; const job = base + '/' + jobId;
  const jobDir = path.join(dataDir, jobId, 'sodpub-output');
  const get = async (route) => (await fetch(job + route, { headers })).json();
  const post = async (route, body = {}, role = 'data-steward') => {
    const response = await fetch(job + route, { method: 'POST', headers: { ...headers, 'x-sodpub-role': role, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: response.status, body: await response.json() };
  };
  const preview = () => get('/ckan/preview');
  const publish = async (revision) => post('/ckan/publish?dryRun=false', { revision: revision ?? (await preview()).revision, actor: 'fixture-publisher' });
  const file = (name) => readFile(path.join(jobDir, name));
  const save = async (fields) => post('/publication-metadata/update', { ...fields, actor: 'fixture-steward', rationale: 'Synthetic test review', draftRevision: (await get('/publication-metadata')).draftRevision });
  const approve = async () => {
    const metadata = await get('/publication-metadata');
    const result = await post('/metadata-materialization/run', { draftRevision: metadata.draftRevision });
    assert.equal(result.body.approvalState?.readyForHarvesting, true, JSON.stringify(result.body));
    for (const role of (await get('/approval/signoffs')).requiredRoles) {
      assert.equal((await post('/approval/signoff', { role, actor: 'fixture-reviewer', rationale: 'Test approval', decision: 'approved' }, role)).status, 200);
    }
  };

  await t.test('preview requires authentication, an appropriate role and a completed CSV review', async () => {
    assert.equal((await fetch(job + '/ckan/history')).status, 401);
    assert.equal((await fetch(job + '/ckan/history', { headers: { ...headers, 'x-sodpub-role': 'operator' } })).status, 403);
    assert.deepEqual((await get('/ckan/history')).attempts, []);
    assert.equal((await fetch(job + '/ckan/preview')).status, 401);
    assert.equal((await fetch(job + '/ckan/preview', { headers: { ...headers, 'x-sodpub-role': 'operator' } })).status, 403);
    assert.equal((await fetch(job + '/ckan/preview', { headers })).status, 409);
    assert.equal((await post('/review', { acceptAll: true })).status, 200);
    const before = await file('connectors/ckan-action-payload.json');
    const state = await preview();
    assert.equal(state.package.license_id, ''); assert.equal(state.readyForPublication, false);
    assert.deepEqual(await file('connectors/ckan-action-payload.json'), before);
    assert.equal((await publish()).status, 409); assert.deepEqual(calls, []);
  });
  await t.test('edited metadata propagate to artifacts and previews without guessing a portal license', async () => {
    const state = await preview();
    const saved = await save({ title: 'Reviewed title', description: 'Reviewed description', license: process.env.CKAN_LICENSE_URI,
      publisher: 'City office', themes: ['ECON'], keywords: ['Budget', 'Public finances'], contactPoint: 'Data team', contactEmail: 'data@example.org', reviewed: true });
    assert.equal(saved.status, 200);
    const next = await preview();
    assert.equal(next.package.name, state.package.name); assert.notEqual(next.revision, state.revision);
    assert.equal(next.package.title, 'Reviewed title'); assert.equal(next.package.notes, 'Reviewed description');
    assert.equal(next.package.license_id, 'cc-by');
    assert.equal(JSON.parse(await file('connectors/ckan-action-payload.json')).packageCreateOrUpdate.title, 'Reviewed title');
    const plan = JSON.parse(await file('connectors/ckan-upload-plan.json'));
    assert.equal(plan.dataset.title, 'Reviewed title');
    assert.deepEqual(plan.steps.slice(2).map((item) => item.payloadSource), next.resources.map((item) => item.localPath));
    process.env.CKAN_LICENSE_URI = 'https://other.invalid/license';
    assert.equal((await preview()).package.license_id, '');
    assert.equal((await publish()).status, 409);
    process.env.CKAN_LICENSE_URI = 'http://dcat-ap.de/def/licenses/cc-by/4.0';
    assert.deepEqual(calls, []); await approve();
  });
  await t.test('dry-run makes no remote calls; stale or absent revisions cannot publish', async () => {
    const state = await preview(); assert.equal(state.readyForPublication, true);
    const dry = await post('/ckan/publish'); assert.equal(dry.status, 200); assert.equal(dry.body.dryRun, true);
    assert.equal((await fetch(job + '/ckan/publish', { method: 'POST', headers })).status, 200);
    assert.equal(dry.body.preview.revision, state.revision);
    assert.equal((await post('/ckan/publish?dryRun=false')).status, 409);
    assert.equal((await publish('old')).status, 409);
    assert.equal((await post('/ckan/publish?dryRun=false', { revision: state.revision }, 'operator')).status, 403);
    assert.deepEqual(calls, []);
  });
  await t.test('publication uploads exact current files and ignores altered legacy execution payloads', async () => {
    await writeFile(path.join(jobDir, 'connectors/ckan-action-payload.json'), JSON.stringify({ packageCreateOrUpdate: { title: 'STALE' }, resources: [{ localPath: '../../secret' }] }));
    const state = await preview(); const result = await publish();
    assert.equal(result.status, 200, JSON.stringify(result.body));
    assert.equal(remote.title, 'Reviewed title'); assert.equal(remote.license_id, 'cc-by');
    assert.equal(remote.resources.length, 6);
    for (const resource of state.resources) {
      assert.deepEqual(uploads.get(resource.localPath), await file(resource.localPath));
      assert.equal(createHash('sha256').update(uploads.get(resource.localPath)).digest('hex'), resource.sha256);
    }
    const request = await file('connectors/ckan-publications/' + result.body.attemptId + '/request.json');
    assert.ok(!request.toString().includes(process.env.CKAN_API_KEY));
    assert.equal(JSON.parse(await file('connectors/ckan-publications/' + result.body.attemptId + '/result.json')).status, 'completed');
    const callsBeforeHistory = calls.length;
    const history = await get('/ckan/history');
    assert.equal(history.attempts[0].status, 'completed');
    assert.equal(history.attempts[0].steps.length, 7);
    assert.equal(calls.length, callsBeforeHistory);
  });
  await t.test('repeat publication patches owned resources and preserves unrelated portal metadata', async () => {
    remote.extras.push({ key: 'portal-note', value: 'retain' });
    remote.resources.push({ id: 'unrelated', url: 'https://example.org/external' });
    remote.custom_field = 'retain'; calls.length = 0;
    assert.equal((await publish()).status, 200);
    assert.equal(remote.resources.length, 7); assert.equal(remote.custom_field, 'retain');
    assert.equal(remote.extras.find((item) => item.key === 'portal-note').value, 'retain');
    assert.deepEqual(calls, ['package_show', 'package_patch', ...Array(6).fill('resource_patch')]);
    const old = await preview();
    await save({ title: 'Reviewed new title', keywords: [], contactPoint: null, contactEmail: null, reviewed: true }); await approve();
    assert.equal((await publish(old.revision)).status, 409);
    assert.equal((await publish()).status, 200);
    assert.equal(remote.name, old.package.name); assert.equal(remote.title, 'Reviewed new title');
    assert.deepEqual(remote.tags, []); assert.equal(remote.maintainer, '');
  });
  await t.test('authorization, malformed responses and foreign ownership never trigger a write fallback', async () => {
    for (const failure of ['auth', 'malformed']) {
      mode = failure; calls.length = 0; assert.equal((await publish()).status, 500); assert.deepEqual(calls, ['package_show']);
    }
    mode = 'ok'; const marker = remote.extras.find((item) => item.key === 'sodpub_job_id'); marker.value = 'another-job';
    calls.length = 0; assert.equal((await publish()).status, 500); assert.deepEqual(calls, ['package_show']); marker.value = jobId;
    mode = 'validation'; calls.length = 0; assert.equal((await publish()).status, 500); assert.deepEqual(calls, ['package_show', 'package_patch']); mode = 'ok';
  });
  await t.test('partial upload failure retains completed steps and retry repairs without duplicating resources', async () => {
    remote = null; uploads.clear(); calls.length = 0; mode = 'partial';
    const result = await publish(); assert.equal(result.status, 500); assert.equal(remote.resources.length, 1);
    const attempts = await readdir(path.join(jobDir, 'connectors/ckan-publications'));
    const records = await Promise.all(attempts.map(async (id) => JSON.parse(await file('connectors/ckan-publications/' + id + '/result.json'))));
    assert.ok(records.some((record) => record.status === 'failed' && record.steps.some((step) => step.action === 'resource_create')));
    mode = 'ok'; assert.equal((await publish()).status, 200); assert.equal(remote.resources.length, 6);
    assert.equal(new Set(remote.resources.map((item) => item.sodpub_path)).size, 6);
  });
  await t.test('changed resources invalidate preview revision before any remote operation', async () => {
    const state = await preview(); const csvwPath = path.join(jobDir, 'metadata/csvw-metadata.json');
    await writeFile(csvwPath, (await file('metadata/csvw-metadata.json')).toString() + '\n');
    calls.length = 0; assert.equal((await publish(state.revision)).status, 409); assert.deepEqual(calls, []);
    assert.notEqual((await preview()).revision, state.revision);
  });
});
