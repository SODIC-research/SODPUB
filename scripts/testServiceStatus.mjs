import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, rm, readFile, writeFile, readdir, unlink } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createServiceMonitor, createServiceProbes, httpHealthProbe } from '../services/api/dist/serviceStatus.js';

// No configured user database, endpoint or credential is used by these tests.
for (const key of Object.keys(process.env)) if (/^(POSTGRES_|S3_|PIVEAU_|CKAN_|RDF_STORE_|NEO4J_|ZEEBE_|SODPUB_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
const listen = async (t, handler) => {
  const server = createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); return new Promise((resolve) => server.close(resolve)); });
  return `http://127.0.0.1:${server.address().port}`;
};
const status = async (probe, options = {}) => (await createServiceMonitor([probe], options).snapshot()).services[0];

const temporaryHistory = async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'sodpub-monitor-history-'));
  t.after(async () => {
    if (path.dirname(directory) !== path.resolve(os.tmpdir()) || !path.basename(directory).startsWith('sodpub-monitor-history-')) throw Error('Unexpected monitoring test directory');
    await rm(directory, { recursive: true, force: true });
  });
  return { directory, historyFile: path.join(directory, 'service-status.json') };
};

test('ownership states and uncertain-publication incidents survive a monitoring-store restart', async t => {
  const { historyFile } = await temporaryHistory(t);
  let ownership = { status: 'up', message: 'ownership_held' };
  const probes = [
    { id: 'ownership', method: 'api_data_ownership', run: async () => ownership },
    { id: 'operations', method: 'local_operations', run: async () => ({ status: 'degraded', message: 'operations_publication_inspection' }) }
  ];
  const first = createServiceMonitor(probes, { historyFile, cacheMs: 0, intervalMs: 0 });
  t.after(() => first.close());
  await first.snapshot();
  ownership = { status: 'degraded', message: 'ownership_closing' }; await first.snapshot();
  ownership = { status: 'down', message: 'ownership_lost' };
  const before = await first.snapshot(); await first.close();
  const second = createServiceMonitor(probes, { historyFile, cacheMs: 0, intervalMs: 0 });
  t.after(() => second.close());
  const after = await second.snapshot();
  assert.equal(after.monitoring.persistence.status, 'ok'); assert.equal(after.monitoring.persistence.recovered, false);
  for (const entry of before.events) assert.ok(after.events.some(retained => retained.id === entry.id));
  for (const alert of before.activeAlerts) assert.ok(after.activeAlerts.some(retained => retained.id === alert.id));
  for (const message of ['ownership_held', 'ownership_closing', 'ownership_lost', 'operations_publication_inspection']) assert.ok(after.events.some(entry => entry.message === message));
});

test('confirmed incidents and event identities survive restart; only a healthy check clears them', async (t) => {
  const { historyFile } = await temporaryHistory(t);
  let state = 'down';
  const probe = { id: 'api', method: 'process', run: async () => ({ status: state, message: state === 'up' ? 'api_responded' : 'connection_failed' }) };
  const first = createServiceMonitor([probe], { historyFile, cacheMs: 0 });
  assert.equal((await first.snapshot()).activeAlerts.length, 0);
  const confirmed = await first.snapshot();
  assert.equal(confirmed.activeAlerts.length, 1);
  await first.close();
  const restarted = createServiceMonitor([probe], { historyFile, cacheMs: 0 });
  t.after(() => restarted.close());
  const current = await restarted.snapshot();
  assert.notEqual(current.instanceId, confirmed.instanceId);
  assert.equal(current.activeAlerts[0].id, confirmed.activeAlerts[0].id);
  assert.equal(current.activeAlerts[0].openedAt, confirmed.activeAlerts[0].openedAt);
  assert.ok(current.events.some((event) => event.id === confirmed.events[0].id));
  state = 'unknown';
  assert.equal((await restarted.snapshot()).activeAlerts.length, 1);
  state = 'up';
  const recovered = await restarted.snapshot();
  assert.equal(recovered.activeAlerts.length, 0);
  assert.equal(recovered.monitoring.persistence.status, 'ok');
  assert.equal(JSON.parse(await readFile(historyFile, 'utf8')).alerts.length, 0);
});

test('background checks detect an incident without requests, serialize probes and stop cleanly', async (t) => {
  const { historyFile } = await temporaryHistory(t);
  let calls = 0, running = 0, maxRunning = 0;
  const probe = { id: 'api', method: 'process', run: async () => {
    calls++; running++; maxRunning = Math.max(maxRunning, running);
    await new Promise((resolve) => setTimeout(resolve, 8)); running--;
    return { status: 'down', message: 'connection_failed' };
  } };
  const monitor = createServiceMonitor([probe], { historyFile, intervalMs: 10, cacheMs: 0 });
  t.after(() => monitor.close());
  await monitor.start();
  const deadline = Date.now() + 2500;
  while (calls < 3 && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 15));
  assert.ok(calls >= 3);
  const saved = JSON.parse(await readFile(historyFile, 'utf8'));
  assert.equal(saved.alerts.length, 1);
  await Promise.all([monitor.snapshot(), monitor.snapshot()]);
  assert.equal(maxRunning, 1);
  await monitor.close();
  const stopped = calls;
  await new Promise((resolve) => setTimeout(resolve, 45));
  assert.equal(calls, stopped);
  assert.equal((await monitor.snapshot()).monitoring.backgroundEnabled, false);
});

test('corrupt history is preserved separately and cannot inject arbitrary messages', async (t) => {
  const { historyFile, directory } = await temporaryHistory(t);
  const corrupt = '{"schemaVersion":1,"events":[{"message":"private injected credential"}],"alerts":[]}';
  await writeFile(historyFile, corrupt);
  const monitor = createServiceMonitor([{ id: 'api', method: 'process', run: async () => ({ status: 'up', message: 'api_responded' }) }], { historyFile });
  t.after(() => monitor.close());
  const snapshot = await monitor.snapshot();
  assert.equal(snapshot.monitoring.persistence.recovered, true);
  assert.equal(snapshot.monitoring.persistence.status, 'ok');
  assert.doesNotMatch(JSON.stringify(snapshot), /injected|credential/);
  const quarantine = (await readdir(directory)).find((name) => name.includes('.invalid-'));
  assert.ok(quarantine);
  assert.equal(await readFile(path.join(directory, quarantine), 'utf8'), corrupt);
  assert.equal(JSON.parse(await readFile(historyFile, 'utf8')).events[0].message, 'api_responded');
});

test('write failures remain visible without making services fail and pending history retries', async (t) => {
  const { directory } = await temporaryHistory(t);
  const parent = path.join(directory, 'blocked');
  const monitor = createServiceMonitor([{ id: 'api', method: 'process', run: async () => ({ status: 'up', message: 'api_responded' }) }], { historyFile: path.join(parent, 'history.json') });
  t.after(() => monitor.close());
  await monitor.init();
  await writeFile(parent, 'obstructing fixture');
  const failed = await monitor.snapshot();
  assert.equal(failed.services[0].status, 'up');
  assert.equal(failed.monitoring.persistence.status, 'error');
  await unlink(parent);
  await monitor.flush();
  assert.equal((await monitor.snapshot()).monitoring.persistence.status, 'ok');
  assert.ok(JSON.parse(await readFile(path.join(parent, 'history.json'), 'utf8')).events.some((event) => event.id === failed.events[0].id));
});

test('unreadable or oversized history is not overwritten', async (t) => {
  const { historyFile } = await temporaryHistory(t);
  const content = 'x'.repeat(512 * 1024 + 1);
  await writeFile(historyFile, content);
  const monitor = createServiceMonitor([{ id: 'api', method: 'process', run: async () => ({ status: 'up', message: 'api_responded' }) }], { historyFile });
  t.after(() => monitor.close());
  const snapshot = await monitor.snapshot();
  assert.equal(snapshot.monitoring.persistence.status, 'error');
  assert.equal(await readFile(historyFile, 'utf8'), content);
});

test('shutdown flushes bounded HTTP error history even without a dashboard request', async (t) => {
  const { historyFile } = await temporaryHistory(t);
  const probe = { id: 'api', method: 'process', run: async () => ({ status: 'up', message: 'api_responded' }) };
  const monitor = createServiceMonitor([probe], { historyFile });
  await monitor.init();
  for (let i = 0; i < 130; i++) monitor.recordHttpError(503);
  await monitor.close();
  const saved = JSON.parse(await readFile(historyFile, 'utf8'));
  assert.equal(saved.events.length, 100);
  assert.ok(saved.events.every((event) => event.httpStatus === 503));
  const restarted = createServiceMonitor([probe], { historyFile });
  t.after(() => restarted.close());
  const snapshot = await restarted.snapshot();
  assert.equal(snapshot.events.length, 100);
  assert.ok(snapshot.events.some((event) => event.id === saved.events[0].id));
});

test('HTTP probes observe failure and recovery; unchanged results do not flood history', async (t) => {
  let code = 200;
  const url = await listen(t, (_req, res) => { res.writeHead(code); res.end('private upstream error body'); });
  let now = Date.now();
  const monitor = createServiceMonitor([httpHealthProbe('frontend', url)], { cacheMs: 0, now: () => now++ });
  assert.equal((await monitor.snapshot()).services[0].status, 'up');
  code = 503;
  assert.equal((await monitor.snapshot()).services[0].status, 'down');
  await monitor.snapshot();
  code = 200;
  const recovered = await monitor.snapshot();
  assert.equal(recovered.services[0].status, 'up');
  assert.deepEqual(recovered.events.map((e) => e.status), ['up', 'down', 'up']);
  assert.doesNotMatch(JSON.stringify(recovered), /private upstream|127\.0\.0\.1/);
});

test('concurrent requests share one probe and respect cache expiry', async () => {
  let calls = 0, now = Date.now();
  const probe = { id: 'api', method: 'test', run: async () => { calls++; await new Promise((resolve) => setTimeout(resolve, 15)); return { status: 'up', message: 'api_responded' }; } };
  const monitor = createServiceMonitor([probe], { now: () => now });
  await Promise.all(Array.from({ length: 15 }, () => monitor.snapshot()));
  assert.equal(calls, 1);
  now += 4999; await monitor.snapshot(); assert.equal(calls, 1);
  now += 1; await monitor.snapshot(); assert.equal(calls, 2);
});

test('timeouts abort requests; one failed service does not hide other results', async (t) => {
  const hanging = await listen(t, () => undefined);
  const monitor = createServiceMonitor([httpHealthProbe('frontend', hanging), { id: 'api', method: 'process', run: async () => ({ status: 'up', message: 'api_responded' }) }], { timeoutMs: 60 });
  const snapshot = await monitor.snapshot();
  assert.equal(snapshot.services[0].status, 'down');
  assert.equal(snapshot.services[0].message, 'timeout');
  assert.equal(snapshot.services[1].status, 'up');
});

test('HTTP denial, CKAN error envelopes and malformed replies cannot appear healthy', async (t) => {
  let code = 403, body = '{}';
  const url = await listen(t, (_req, res) => { res.writeHead(code); res.end(body); });
  assert.equal((await status(httpHealthProbe('ckan', url, true))).status, 'degraded');
  code = 200; body = '{"success":false,"error":{"message":"secret"}}';
  assert.equal((await status(httpHealthProbe('ckan', url, true))).message, 'invalid_response');
  body = 'not JSON';
  assert.equal((await status(httpHealthProbe('ckan', url, true))).status, 'degraded');
  body = 'x'.repeat(70 * 1024);
  assert.equal((await status(httpHealthProbe('ckan', url, true))).status, 'degraded');
  body = '{"success":true,"result":{"site_title":"fixture"}}';
  assert.equal((await status(httpHealthProbe('ckan', url, true))).status, 'up');
});

test('invalid credentials in probe URLs and redirects are not followed or disclosed', async (t) => {
  let hits = 0;
  const target = await listen(t, (_req, res) => { hits++; res.end('ok'); });
  const redirect = await listen(t, (_req, res) => { res.writeHead(302, { location: target }); res.end(); });
  assert.equal((await status(httpHealthProbe('frontend', redirect))).status, 'down');
  const invalid = await status(httpHealthProbe('frontend', target.replace('http://', 'http://user:secret@')));
  assert.equal(invalid.status, 'unknown');
  assert.equal(hits, 0);
  assert.doesNotMatch(JSON.stringify(invalid), /secret|127\.0\.0\.1/);
});

test('disabled and unobserved services remain distinct; inaccessible data and absent profiles fail', async () => {
  const probes = createServiceProbes({ dataDir: path.join(os.tmpdir(), 'sodpub-missing-' + crypto.randomUUID()), auditEnabled: false, env: { SODPUB_DCAT_PROFILE_CACHE: 'data/no-such-dashboard-profile', S3_ENDPOINT: 'http://unused', RDF_STORE_GRAPH_STORE_ENDPOINT: 'http://unused' } });
  const snapshot = await createServiceMonitor(probes).snapshot();
  const services = Object.fromEntries(snapshot.services.map((entry) => [entry.id, entry]));
  assert.equal(services.postgres.status, 'disabled');
  assert.equal(services.worker.status, 'unknown');
  assert.equal(services.rdf.status, 'unknown');
  assert.equal(services.storage.message, 'incomplete_configuration');
  assert.equal(services.data.status, 'down');
  assert.equal(services.profile.status, 'degraded');
});

test('configured S3 performs a read-only bucket check and handles denied access', async (t) => {
  let responseCode = 200;
  const requests = [];
  const endpoint = await listen(t, (req, res) => { requests.push(req.method); res.writeHead(responseCode); res.end(); });
  const probe = createServiceProbes({ dataDir: '.', auditEnabled: false, env: { S3_ENDPOINT: endpoint, S3_BUCKET: 'fixture', S3_ACCESS_KEY_ID: 'synthetic-key', S3_SECRET_ACCESS_KEY: 'synthetic-secret' } }).find((entry) => entry.id === 'storage');
  assert.equal((await status(probe)).status, 'up');
  responseCode = 403;
  const denied = await status(probe);
  assert.equal(denied.status, 'degraded');
  assert.equal(denied.message, 'access_denied');
  assert.ok(requests.every((method) => method === 'HEAD'));
  assert.doesNotMatch(JSON.stringify(denied), /synthetic-key|synthetic-secret|127\.0\.0\.1/);
});

test('runtime events are bounded, detached from returned objects, and exclude error text', async () => {
  const monitor = createServiceMonitor([{ id: 'neo4j', method: 'test', run: async () => { throw new Error('postgres://user:secret@private-host/customer-data'); } }]);
  const initial = await monitor.snapshot();
  initial.services[0].status = 'up'; initial.events[0].message = 'modified';
  assert.equal((await monitor.snapshot()).services[0].status, 'down');
  for (let i = 0; i < 150; i++) monitor.recordHttpError(500);
  monitor.recordHttpError(404);
  const current = await monitor.snapshot();
  assert.equal(current.events.length, 100);
  assert.ok(current.events.every((entry) => entry.httpStatus === 500));
  assert.doesNotMatch(JSON.stringify(current), /secret|private-host|customer-data|modified/);
});

test('status route enforces authentication and role; request failures enter the journal without sensitive payloads', async (t) => {
  process.env.SODPUB_AUTH_TOKEN = 'status-test-token';
  process.env.SODPUB_DCAT_PROFILE_CACHE = 'data/no-such-dashboard-profile';
  const directory = await mkdtemp(path.join(os.tmpdir(), 'sodpub-status-test-'));
  const { createSodpubApiApp } = await import('../services/api/dist/createApp.js');
  const { app, close } = await createSodpubApiApp({ dataDir: directory });
  app.get('/api/test-failure', (_req, res) => res.status(500).json({ error: 'never expose secret payload' }));
  const base = await listen(t, app);
  t.after(async () => {
    await close();
    if (path.dirname(directory) !== path.resolve(os.tmpdir()) || !path.basename(directory).startsWith('sodpub-status-test-')) throw Error('Unexpected test directory');
    await rm(directory, { recursive: true, force: true });
    delete process.env.SODPUB_AUTH_TOKEN; delete process.env.SODPUB_DCAT_PROFILE_CACHE;
  });
  const url = base + '/api/ops/services';
  assert.equal((await fetch(url)).status, 401);
  const headers = { Authorization: 'Bearer status-test-token' };
  assert.equal((await fetch(url, { headers })).status, 403);
  headers['x-sodpub-role'] = 'auditor';
  const spec = await (await fetch(base + '/api/docs/openapi.json', { headers })).json();
  assert.ok(spec.paths['/api/ops/services']?.get);
  const first = await fetch(url, { headers });
  assert.equal(first.status, 200); assert.equal(first.headers.get('cache-control'), 'no-store');
  assert.equal((await first.json()).services.find((entry) => entry.id === 'api').status, 'up');
  await fetch(base + '/api/test-failure?private=secret', { headers });
  const current = await (await fetch(url, { headers })).json();
  assert.ok(current.events.some((entry) => entry.message === 'api_request_failed' && entry.httpStatus === 500));
  assert.doesNotMatch(JSON.stringify(current), /secret|test-failure|status-test-token/);
});

 test('piveau catalogue probe separates configuration, denial, missing catalogue and reachability', async t => {
  const probe = env => createServiceProbes({ dataDir: '.', auditEnabled: false, env }).find(p => p.id === 'piveau');
  assert.equal((await status(probe({}))).status, 'disabled');
  assert.equal((await status(probe({ PIVEAU_API_KEY: 'secret' }))).message, 'incomplete_configuration');
  let code = 200, content = 'text/turtle', calls = 0;
  const url = await listen(t, (req, res) => {
    calls++; assert.equal(req.method, 'HEAD'); assert.equal(req.url, '/repo/catalogues/test');
    assert.equal(req.headers['x-api-key'], 'secret');
    res.writeHead(code, { 'Content-Type': content }); res.end();
  });
  const env = { PIVEAU_BASE_URL: url + '/repo/', PIVEAU_API_KEY: 'secret', PIVEAU_CATALOGUE_ID: 'test' };
  assert.equal((await status(probe(env))).message, 'piveau_catalogue_responded');
  for (const [value, message] of [[401, 'access_denied'], [403, 'access_denied'], [404, 'resource_missing'], [503, 'http_error']]) {
    code = value; assert.equal((await status(probe(env))).message, message);
  }
  code = 200; content = 'text/html'; assert.equal((await status(probe(env))).message, 'invalid_response');
  const before = calls;
  assert.equal((await status(probe({ ...env, PIVEAU_BASE_URL: url + '?secret=x' }))).message, 'invalid_configuration');
  assert.equal(calls, before);
 });
