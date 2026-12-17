import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { METADATA_DRAFT_FIELDS } from '../packages/core/dist/index.js';
import { newPrincipalCredential } from '../services/api/dist/principalStore.js';

const fixtureProfileCache = path.resolve(process.env.SODPUB_DCAT_PROFILE_CACHE ?? 'data/shacl-profiles/dcat-ap-de-3.0');

test('single-owner API and personal workbench checkpoints preserve isolation, exact retries and conflicting edits', { timeout: 90_000 }, async t => {
  for (const key of Object.keys(process.env)) if (/^(SODPUB_|PIVEAU_|CKAN_|POSTGRES_|S3_|RDF_STORE_|NEO4J_|ZEEBE_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
  const root = await mkdtemp(path.join(tmpdir(), 'sodpub-workbench-release-'));
  const people = ['Admin fixture', 'Steward fixture'].map((displayName, index) => {
    const { token, credential } = newPrincipalCredential();
    return { token, principal: { id: randomUUID(), displayName, roles: index ? ['data-steward'] : ['admin'], disabled: false, credentials: [credential] } };
  });
  const store = path.join(root, 'fixture-principals.json');
  await writeFile(store, JSON.stringify({ schemaVersion: 'sodpub-principals-1', revision: randomUUID(), principals: people.map(person => person.principal) }));
  process.env.SODPUB_AUTH_MODE = 'principals'; process.env.SODPUB_PRINCIPALS_FILE = store; process.env.SODPUB_MONITOR_INTERVAL_MS = '0';
  process.env.SODPUB_DCAT_PROFILE_CACHE = fixtureProfileCache;
  const { createSodpubApiApp } = await import('../services/api/dist/createApp.js');
  let runtime = await createSodpubApiApp({ dataDir: root, autoApprove: false });
  const server = runtime.app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await runtime.close();
    assert.equal(path.dirname(root), path.resolve(tmpdir())); assert.ok(path.basename(root).startsWith('sodpub-workbench-release-'));
    await rm(root, { recursive: true, force: true });
  });
  await assert.rejects(() => createSodpubApiApp({ dataDir: root }), /ownership|owner/i);
  const base = 'http://127.0.0.1:' + server.address().port, auth = i => ({ Authorization: 'Bearer ' + people[i].token });
  const form = new FormData(); form.append('title', 'Original metadata'); form.append('file', new Blob(['name\nAlice\n']), 'fixture.csv');
  const upload = await fetch(base + '/api/jobs', { method: 'POST', headers: auth(0), body: form }); assert.equal(upload.status, 201);
  const job = base + '/api/jobs/' + (await upload.json()).jobId;
  assert.equal((await fetch(job + '/review', { method: 'POST', headers: { ...auth(0), 'Content-Type': 'application/json' }, body: JSON.stringify({ acceptAll: true }) })).status, 200);
  const endpoint = job + '/drafts/metadata', read = async i => (await fetch(endpoint, { headers: auth(i) })).json();
  const initial = await read(0); assert.equal(initial.record, null); assert.equal(initial.owner.id, people[0].principal.id);
  const data = { form: Object.fromEntries(METADATA_DRAFT_FIELDS.map(field => [field, field === 'title' ? 'Unfinished private title' : ''])), actor: 'Unfinished note', rationale: 'Not an approval' };
  const intent = { requestId: randomUUID(), contextRevision: initial.context.revision, data };
  const put = (body, revision, i = 0) => fetch(endpoint, { method: 'PUT', headers: { ...auth(i), 'Content-Type': 'application/json', 'If-Match': '"' + revision + '"' }, body: JSON.stringify(body) });
  const savedResponse = await put(intent, initial.revision); assert.equal(savedResponse.status, 200, await savedResponse.clone().text()); const saved = await savedResponse.json();
  assert.equal(saved.record.verifiedActor.principalId, people[0].principal.id);
  assert.equal((await read(1)).record, null);
  assert.equal((await put(intent, initial.revision)).status, 200);
  const replay = await (await put(intent, initial.revision)).json(); assert.equal(replay.reused, true); assert.equal(replay.record.version, saved.record.version);
  assert.equal((await put({ ...intent, data: { ...data, actor: 'Changed intent' } }, initial.revision)).status, 409);
  const outcomes = await Promise.all([1, 2].map(index => put({ ...intent, requestId: randomUUID(), data: { ...data, actor: 'Concurrent ' + index } }, saved.revision)));
  assert.deepEqual(outcomes.map(response => response.status).sort(), [200, 412]);
  const current = await read(0); const download = await fetch(endpoint + '/saved?version=' + current.record.version, { headers: auth(0) }); assert.equal(download.status, 200);
  const bytes = Buffer.from(await download.arrayBuffer()); assert.equal(createHash('sha256').update(bytes).digest('hex'), download.headers.get('x-sodpub-sha256'));
  assert.equal((await fetch(endpoint + '/saved?version=' + current.record.version, { headers: auth(1) })).status, 404);
  const metadata = await (await fetch(job + '/publication-metadata', { headers: auth(0) })).json(); assert.equal(metadata.draft.title, 'Original metadata');
  const inventory = await (await fetch(job + '/drafts', { headers: auth(0) })).json(); assert.equal(inventory.items.length, 9); assert.equal(inventory.counts.saved, 1);
  const deleted = await fetch(endpoint, { method: 'DELETE', headers: { ...auth(0), 'Content-Type': 'application/json', 'If-Match': '"' + current.revision + '"' }, body: JSON.stringify({ requestId: randomUUID() }) });
  assert.equal(deleted.status, 200); assert.equal((await deleted.json()).record.data, null);
  assert.notEqual((await fetch(endpoint + '/saved?version=' + current.record.version, { headers: auth(0) })).status, 200);
  const beforeMonitoring = await runtime.serviceMonitor.snapshot();
  assert.ok(beforeMonitoring.events.some(entry => entry.message === 'ownership_held'));
  await runtime.close(); runtime = await createSodpubApiApp({ dataDir: root, autoApprove: false });
  const afterMonitoring = await runtime.serviceMonitor.snapshot();
  assert.notEqual(afterMonitoring.instanceId, beforeMonitoring.instanceId);
  assert.equal(afterMonitoring.monitoring.persistence.status, 'ok');
  assert.equal(afterMonitoring.monitoring.persistence.recovered, false);
  for (const entry of beforeMonitoring.events) assert.ok(afterMonitoring.events.some(retained => retained.id === entry.id), 'A valid pre-restart monitoring event was lost');
  // A clean owner release permits a fresh API owner; no retained requests are replayed here.
});
