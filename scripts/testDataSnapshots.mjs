import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, lstat, realpath } from 'node:fs/promises';
import { watch, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { workbenchDraftJson } from '../packages/core/dist/index.js';
import { previewApiDataSnapshot, createApiDataSnapshot, inspectApiDataSnapshot, restoreApiDataSnapshot, verifyApiDataRestoration, inspectApiDataRestoration } from '../services/api/dist/apiDataSnapshots.js';
import { acquireApiDataOwnership, inspectApiDataOwnership } from '../services/api/dist/dataOwnership.js';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const encode = value => Buffer.from(workbenchDraftJson(value));
const fixtureProfileCache = process.env.SODPUB_DCAT_PROFILE_CACHE;

test('offline data snapshots preserve complete local state and restore only to a new guarded directory', { timeout: 120000 }, async t => {
  for (const key of Object.keys(process.env)) if (/^(SODPUB_|PIVEAU_|CKAN_|POSTGRES_|S3_|RDF_STORE_|NEO4J_|ZEEBE_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
  if (fixtureProfileCache !== undefined) process.env.SODPUB_DCAT_PROFILE_CACHE = path.resolve(fixtureProfileCache);
  process.env.SODPUB_MONITOR_INTERVAL_MS = '0';
  const base = await mkdtemp(path.join(tmpdir(), 'sodpub-data-snapshot-')), source = path.join(base, 'source'); await mkdir(source);
  let active;
  t.after(async () => {
    if (active) await active.close();
    assert.equal(path.dirname(await realpath(base)).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
    assert.ok(path.basename(base).startsWith('sodpub-data-snapshot-')); assert.equal((await lstat(base)).isSymbolicLink(), false);
    await rm(base, { recursive: true, force: true });
  });
  const { createSodpubApiApp } = await import('../services/api/dist/createApp.js');
  active = await createSodpubApiApp({ dataDir: source, autoApprove: false });
  const server = active.app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
  const api = 'http://127.0.0.1:' + server.address().port, headers = { 'x-sodpub-role': 'admin' };
  const form = new FormData(); form.append('title', 'Snapshot source job'); form.append('file', new Blob(['postcode,id\n00123,0007\n']), 'leading-zero.csv');
  const uploaded = await fetch(api + '/api/jobs', { method: 'POST', headers, body: form }); assert.equal(uploaded.status, 201); const jobId = (await uploaded.json()).jobId;
  const reviewed = await fetch(api + '/api/jobs/' + jobId + '/review', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ acceptAll: true }) });
  assert.equal(reviewed.status, 200, await reviewed.clone().text());
  const checkpoint = await (await fetch(api + '/api/jobs/' + jobId + '/drafts/metadata', { headers })).json();
  const { METADATA_DRAFT_FIELDS } = await import('../packages/core/dist/index.js');
  const saved = await fetch(api + '/api/jobs/' + jobId + '/drafts/metadata', { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json', 'If-Match': '"' + checkpoint.revision + '"' }, body: JSON.stringify({ requestId: randomUUID(), contextRevision: checkpoint.context.revision,
    data: { form: Object.fromEntries(METADATA_DRAFT_FIELDS.map(field => [field, field === 'title' ? 'Private unfinished metadata' : ''])), actor: 'Snapshot reviewer', rationale: 'Unfinished input' } }) });
  assert.equal(saved.status, 200, await saved.clone().text());
  await t.test('active ownership and missing explicit offline confirmation refuse previews', async () => {
    await assert.rejects(previewApiDataSnapshot(source, false), /confirmation/);
    await assert.rejects(previewApiDataSnapshot(source, true), /already-present/);
  });
  server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await active.close(); active = null;
  const opaque = path.join(source, '.rdf-collections', randomUUID()); await mkdir(opaque, { recursive: true });
  await writeFile(path.join(opaque, 'opaque-fixture.bin'), Buffer.alloc(300000, 91));
  await mkdir(path.join(source, 'empty', 'nested'), { recursive: true });
  let preview, retained;
  const snapshot = path.join(base, 'snapshot'), restored = path.join(base, 'restored');
  const identity = { actor: 'Offline operator', rationale: 'Preserve complete installation data', confirmedStopped: true };
  await t.test('preview binding rejects stale input, overlapping output and existing destinations', async () => {
    preview = await previewApiDataSnapshot(source, true);
    await writeFile(path.join(source, 'later.txt'), 'changed after preview');
    await assert.rejects(createApiDataSnapshot(source, snapshot, { ...identity, revision: preview.revision }), /source-changed/);
    assert.equal(existsSync(snapshot), false);
    preview = await previewApiDataSnapshot(source, true);
    await assert.rejects(createApiDataSnapshot(source, path.join(source, 'recursive'), { ...identity, revision: preview.revision }), /overlaps/);
    await assert.rejects(createApiDataSnapshot(source, base, { ...identity, revision: preview.revision }), /overlaps|exists/);
  });
  await t.test('streaming snapshot preserves files, private checkpoints, opaque namespaces and empty directories', async () => {
    retained = await createApiDataSnapshot(source, snapshot, { ...identity, revision: preview.revision });
    assert.equal(retained.manifest.sourceRevision, preview.revision); assert.equal(retained.manifest.actor, identity.actor);
    assert.ok(retained.manifest.files.some(file => file.path.includes('.drafts/') || file.path.includes('drafts/')));
    assert.ok(retained.manifest.files.some(file => file.path.includes('.rdf-collections/')));
    assert.ok(retained.manifest.directories.includes('empty/nested'));
    assert.equal(retained.manifest.files.some(file => file.path === '.api-owner.json'), false);
    for (const file of retained.manifest.files) assert.equal(digest(await readFile(path.join(snapshot, 'files', ...file.path.split('/')))), file.sha256);
    const ownership = await inspectApiDataOwnership(source); assert.equal(ownership.owner.state, 'absent'); assert.equal(ownership.maintenance.state, 'absent');
  });
  await t.test('complete inspection rejects wrong pins, changed bytes, extra files and changed canonical manifests', async () => {
    await assert.rejects(inspectApiDataSnapshot(snapshot, '0'.repeat(64)), /pin-mismatch/);
    const file = path.join(snapshot, 'files', 'later.txt'), original = await readFile(file); await writeFile(file, 'tampered');
    await assert.rejects(inspectApiDataSnapshot(snapshot), /payload-mismatch/); await writeFile(file, original);
    const extra = path.join(snapshot, 'files', 'unexpected'); await writeFile(extra, 'extra'); await assert.rejects(inspectApiDataSnapshot(snapshot), /payload-mismatch/); await rm(extra);
    const manifest = path.join(snapshot, 'manifest.json'), originalManifest = await readFile(manifest); await writeFile(manifest, JSON.stringify(retained.manifest, null, 2));
    await assert.rejects(inspectApiDataSnapshot(snapshot), /manifest-invalid/); await writeFile(manifest, originalManifest);
    assert.equal((await inspectApiDataSnapshot(snapshot, retained.manifestSha256)).expectedManifest, 'matched');
  });
  await t.test('restore preserves exact historical bytes and adds a separate destination receipt without overwriting', async () => {
    const result = await restoreApiDataSnapshot(snapshot, restored, { ...identity, manifestSha256: retained.manifestSha256 });
    assert.equal(result.snapshotId, retained.manifest.snapshotId); assert.equal(result.files, retained.manifest.files.length);
    for (const file of retained.manifest.files) assert.deepEqual(await readFile(path.join(restored, ...file.path.split('/'))), await readFile(path.join(source, ...file.path.split('/'))));
    assert.deepEqual(await readdir(path.join(restored, 'empty/nested')), []);
    assert.equal(existsSync(path.join(restored, '.api-owner.json')), false); assert.equal((await inspectApiDataRestoration(restored)).state, 'no-barrier');
    const receipt = await readFile(path.join(restored, '.api-data-restorations', result.restorationId + '.json')); assert.equal(digest(receipt), result.receiptSha256);
    assert.equal(JSON.parse(receipt).schemaVersion, 'sodpub-api-data-restoration-1');
    await assert.rejects(restoreApiDataSnapshot(snapshot, restored, { ...identity, manifestSha256: retained.manifestSha256 }), /destination-exists/);
  });
  await t.test('a separate offline verification reconciles the original snapshot and exact restoration receipt', async () => {
    const checked = await verifyApiDataRestoration(snapshot, restored, retained.manifestSha256, true);
    assert.equal(checked.state, 'verified'); assert.equal(checked.snapshotId, retained.manifest.snapshotId);
    const foreign = path.join(restored, 'unrelated.txt'); await writeFile(foreign, 'not in the snapshot');
    await assert.rejects(verifyApiDataRestoration(snapshot, restored, retained.manifestSha256, true), /inventory-mismatch/); await rm(foreign);
    assert.equal((await verifyApiDataRestoration(snapshot, restored, retained.manifestSha256, true)).receiptSha256, checked.receiptSha256);
  });
  await t.test('a restored ordinary API exposes the original job and private unfinished checkpoint', async () => {
    active = await createSodpubApiApp({ dataDir: restored, autoApprove: false }); const restoredServer = active.app.listen(0, '127.0.0.1'); await new Promise(resolve => restoredServer.once('listening', resolve));
    try {
      const restoredApi = 'http://127.0.0.1:' + restoredServer.address().port;
      const jobs = await (await fetch(restoredApi + '/api/jobs', { headers })).json(); assert.ok(jobs.some(job => job.jobId === jobId));
      const draft = await (await fetch(restoredApi + '/api/jobs/' + jobId + '/drafts/metadata', { headers })).json();
      assert.equal(draft.record.data.form.title, 'Private unfinished metadata');
    } finally { restoredServer.closeAllConnections(); await new Promise(resolve => restoredServer.close(resolve)); await active.close(); active = null; }
  });
  await t.test('an actual interrupted restore leaves a barrier and cannot be opened by an API owner', async () => {
    const interrupted = path.join(base, 'interrupted'), controller = new AbortController();
    const watcher = watch(base, { recursive: true }, (_type, filename) => {
      if (String(filename).replaceAll('\\', '/') === 'interrupted/.api-restore-in-progress.json') controller.abort();
    });
    try { await assert.rejects(restoreApiDataSnapshot(snapshot, interrupted, { ...identity, manifestSha256: retained.manifestSha256 }, controller.signal), /cancelled/); }
    finally { watcher.close(); }
    assert.equal((await inspectApiDataRestoration(interrupted)).state, 'blocked-incomplete');
    await assert.rejects(createSodpubApiApp({ dataDir: interrupted, autoApprove: false }), /already-present/);
    assert.equal(existsSync(path.join(interrupted, '.api-owner.json')), true);
    const barrierOnly = path.join(base, 'barrier-only'); await mkdir(barrierOnly);
    await writeFile(path.join(barrierOnly, '.api-restore-in-progress.json'), await readFile(path.join(interrupted, '.api-restore-in-progress.json')));
    await assert.rejects(acquireApiDataOwnership(barrierOnly), /restore-incomplete/);
    assert.equal(existsSync(path.join(barrierOnly, '.api-owner.json')), false);
  });
  await t.test('CLI inspection checks an independent manifest pin and refuses unsupported arguments', async () => {
    const cli = args => spawnSync(process.execPath, ['services/api/dist/manageDataSnapshots.js', ...args], { encoding: 'utf8', windowsHide: true });
    const ok = cli(['inspect', '--snapshot', snapshot, '--manifest-sha256', retained.manifestSha256]); assert.equal(ok.status, 0, ok.stderr); assert.equal(JSON.parse(ok.stdout).manifestSha256, retained.manifestSha256);
    assert.equal(cli(['inspect', '--snapshot', snapshot, '--manifest-sha256', '0'.repeat(64)]).status, 1);
    assert.equal(cli(['inspect', '--snapshot', snapshot, '--unknown', 'true']).status, 2);
  });
});
