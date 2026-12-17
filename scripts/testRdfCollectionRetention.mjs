import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { composeInstanceRdf, composedRdfRevisionInput, workbenchDraftJson, inspectPortableRdfCollection,
  isRetainedCollectionPreview, isRetainedCollectionResult, isRetainedCollectionHistory, isRetainedCollectionAttempt,
  RDF_COLLECTION_RETENTION_LIMITS } from '../packages/core/dist/index.js';
import { newPrincipalCredential } from '../services/api/dist/principalStore.js';
const digest = value => createHash('sha256').update(value).digest('hex'), encode = value => Buffer.from(workbenchDraftJson(value));
const absent = async file => { try { await lstat(file); return false; } catch (e) { if (e.code === 'ENOENT') return true; throw e; } };

// Construct historical retention fixtures through the real composer and exact retained format.
// These are synthetic historical bytes; browser tests separately create real reviewed CSV jobs.
async function member(root, anchor, target, value) {
  const inputs = [anchor, target].map((jobId, index) => {
    const turtle = `<https://example.test/${value}/${index}> <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <https://example.test/Record> .\n`;
    return { jobId, turtle, revision: digest(turtle), turtleSha256: digest(turtle), triples: 1, subjects: 1, allSubjects: 1 };
  });
  const built = await composeInstanceRdf(anchor, inputs), nquads = Buffer.from(built.nquads);
  const preview = { schemaVersion: 'sodpub-composed-rdf-preview-1', methodVersion: 'sodpub-composed-rdf-1', jobId: anchor,
    jobIds: [anchor, target].sort(), validationJobIds: [anchor, target].sort(), components: built.components, policy: built.policy, report: built.report,
    nquadsSha256: digest(nquads), bytes: nquads.length, revision: '', observedAt: '2026-10-22T12:00:00.000Z', sample: '',
    limitations: { selection: 'explicit-local-jobs', namedGraphs: 'source-job-provenance', targetTraversal: 'not-performed', domainApproval: 'not-granted', retention: 'not-stored' } };
  preview.revision = digest(encode(composedRdfRevisionInput(preview)));
  const observation = encode(preview), receipt = { schemaVersion: 'sodpub-composed-rdf-receipt-1', jobId: anchor, revision: preview.revision,
    createdAt: preview.observedAt, actor: 'Original producer ' + value, rationale: 'Synthetic original context', preview,
    files: { nquads: { sha256: digest(nquads), bytes: nquads.length }, observation: { sha256: digest(observation), bytes: observation.length } },
    semantics: { retention: 'application-append-only', sourceStatus: 'historical-not-revalidated', approval: 'not-granted' } };
  const directory = path.join(root, anchor, 'rdf-compositions', preview.revision); await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, 'instances.nq'), nquads); await writeFile(path.join(directory, 'observation.json'), observation);
  await writeFile(path.join(directory, 'receipt.json'), encode({ schemaVersion: 'sodpub-composed-rdf-store-1', sha256: digest(encode(receipt)), receipt }));
  return { jobId: anchor, revision: preview.revision, receiptSha256: digest(encode(receipt)) };
}
const fixtureProfileCache = process.env.SODPUB_DCAT_PROFILE_CACHE;

async function fixture(t, personal = false) {
  for (const key of Object.keys(process.env)) if (/^(SODPUB_|PIVEAU_|CKAN_|POSTGRES_|S3_|RDF_STORE_|NEO4J_|ZEEBE_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
  if (fixtureProfileCache !== undefined) process.env.SODPUB_DCAT_PROFILE_CACHE = path.resolve(fixtureProfileCache);
  const root = await mkdtemp(path.join(tmpdir(), 'sodpub-collection-retention-'));
  process.env.SODPUB_MONITOR_INTERVAL_MS = '0';
  const people = [];
  if (personal) {
    for (const role of ['admin', 'data-steward', 'auditor']) {
      const { token, credential } = newPrincipalCredential(); people.push({ token, principal: { id: randomUUID(), displayName: role + ' fixture', roles: [role], disabled: false, credentials: [credential] } });
    }
    const file = path.join(root, 'principals.json'); await writeFile(file, JSON.stringify({ schemaVersion: 'sodpub-principals-1', revision: randomUUID(), principals: people.map(item => item.principal) }));
    process.env.SODPUB_AUTH_MODE = 'principals'; process.env.SODPUB_PRINCIPALS_FILE = file;
  } else process.env.SODPUB_AUTH_TOKEN = 'collection-retention-test';
  const { createSodpubApiApp } = await import('../services/api/dist/createApp.js');
  let runtime = await createSodpubApiApp({ dataDir: root, autoApprove: false }), server = runtime.app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await runtime.close();
    assert.equal(path.dirname(await realpath(root)).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
    assert.ok(path.basename(root).startsWith('sodpub-collection-retention-')); assert.equal((await lstat(root)).isSymbolicLink(), false);
    await rm(root, { recursive: true, force: true });
  });
  let base = 'http://127.0.0.1:' + server.address().port + '/api/rdf-collections';
  const headers = personal ? { Authorization: 'Bearer ' + people[0].token } : { Authorization: 'Bearer collection-retention-test', 'x-sodpub-role': 'admin' };
  const get = (suffix = '', auth = headers) => fetch(base + suffix, { headers: auth, signal: AbortSignal.timeout(15000) });
  const post = (suffix, body, auth = headers) => fetch(base + suffix, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  const json = async response => { assert.equal(response.status, 200, await response.clone().text()); return response.json(); };
  const a = randomUUID(), b = randomUUID(), c = randomUUID();
  const entries = [await member(root, a, c, 1), await member(root, b, c, 2)], sameAnchor = [entries[0], await member(root, a, c, 3)];
  return { root, get runtime() { return runtime; }, headers, people, get, post, json, entries, sameAnchor, async restart() {
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await runtime.close();
    assert.equal(await absent(path.join(root, '.api-owner.json')), true);
    runtime = await createSodpubApiApp({ dataDir: root, autoApprove: false }); server = runtime.app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve)); base = 'http://127.0.0.1:' + server.address().port + '/api/rdf-collections';
  } };
}

test('retained RDF collection lifecycle preserves originals, independent downloads and explicit partial finalization', { timeout: 90000 }, async t => {
  const f = await fixture(t), store = path.join(f.root, '.rdf-collections'); let input, retained, zip;
  await t.test('read-only preview, selection validation and authorization', async () => {
    assert.equal((await f.get('', {})).status, 401);
    assert.equal((await f.get('', { ...f.headers, 'x-sodpub-role': 'operator' })).status, 403);
    assert.equal((await f.post('/preview?unexpected=true', { entries: f.entries })).status, 422);
    for (const entries of [[], [f.entries[0]], [f.entries[0], f.entries[0]], f.entries.map(item => ({ ...item, extra: true }))]) assert.equal((await f.post('/preview', { entries })).status, 422);
    const preview = await f.json(await f.post('/preview', { entries: [...f.entries].reverse() })); assert.ok(isRetainedCollectionPreview(preview));
    assert.equal(preview.format, 'sodpub-rdf-multi-anchor-collection-1'); assert.equal(await absent(store), true);
    input = { collectionId: randomUUID(), entries: preview.entries, previewRevision: preview.revision, title: 'Research collection', actor: 'Collection curator', rationale: 'Preserve exact original contexts', confirmed: true };
    for (const body of [{ ...input, confirmed: false }, { ...input, title: '' }, { ...input, extra: true }]) assert.equal((await f.post('', body)).status, 422);
    assert.equal((await f.post('', { ...input, previewRevision: '0'.repeat(64) })).status, 409); assert.equal(await absent(store), true);
  });
  await t.test('concurrent exact requests create once; original receipt and ZIP are pinned', async () => {
    const results = await Promise.all([f.post('', input), f.post('', input)]); const values = await Promise.all(results.map(f.json));
    assert.ok(values.every(isRetainedCollectionResult)); assert.deepEqual(values.map(item => item.alreadyRetained).sort(), [false, true]);
    retained = values[0]; assert.equal(retained.receipt.actor, 'Collection curator');
    assert.equal(retained.receiptSha256, digest(encode(retained.receipt))); assert.equal((await readdir(store)).length, 1);
    assert.deepEqual(values[0].receipt, values[1].receipt); assert.equal((await f.post('', { ...input, title: 'Different intent' })).status, 409);
    const download = await f.get('/' + input.collectionId + '/download?receiptSha256=' + retained.receiptSha256); assert.equal(download.status, 200);
    zip = Buffer.from(await download.arrayBuffer()); assert.equal(digest(zip), retained.receipt.preview.collectionSha256);
    const report = await inspectPortableRdfCollection(zip, digest); assert.equal(report.members.length, 2);
    assert.deepEqual(report.members.map(item => item.entry.actor).sort(), ['Original producer 1', 'Original producer 2']);
    assert.equal((await f.get('/' + input.collectionId + '/download?receiptSha256=' + '0'.repeat(64))).status, 409);
    assert.equal((await f.get('/' + input.collectionId + '/download')).status, 422);
    assert.equal((await f.get('/' + input.collectionId + '?unknown=true')).status, 422);
    const history = await f.json(await f.get()); assert.ok(isRetainedCollectionHistory(history)); assert.equal(history.entries.length, 1); assert.equal(history.entries[0].status, 'verified');
  });
  await t.test('single-anchor collections retain their existing portable format', async () => {
    const preview = await f.json(await f.post('/preview', { entries: f.sameAnchor })); assert.equal(preview.format, 'sodpub-rdf-collection-1');
    const result = await f.json(await f.post('', { ...input, collectionId: randomUUID(), entries: preview.entries, previewRevision: preview.revision }));
    assert.equal(result.receipt.preview.format, 'sodpub-rdf-collection-1'); assert.equal(result.receipt.preview.entries.length, 2);
  });
  await t.test('historical collection and exact intent reconciliation survive removed anchor directories', async () => {
    const ids = [...new Set(f.entries.map(item => item.jobId))];
    for (const id of ids) await rename(path.join(f.root, id), path.join(f.root, '.offline-' + id));
    try {
      const response = await f.get('/' + input.collectionId + '/download?receiptSha256=' + retained.receiptSha256); assert.equal(response.status, 200); assert.deepEqual(Buffer.from(await response.arrayBuffer()), zip);
      const reconciled = await f.json(await f.post('', input)); assert.equal(reconciled.alreadyRetained, true); assert.deepEqual(reconciled.receipt, retained.receipt);
      assert.equal((await f.post('', { ...input, collectionId: randomUUID() })).status, 503);
      assert.equal((await f.json(await f.get())).entries.filter(item => item.status === 'verified').length, 2);
    } finally { for (const id of ids) await rename(path.join(f.root, '.offline-' + id), path.join(f.root, id)); }
  });
  await t.test('damaged bytes prevent detail and download; history reports damage rather than absence', async () => {
    const file = path.join(store, input.collectionId, 'collection.zip'), damaged = Buffer.from(zip); damaged[damaged.length - 1] ^= 1; await writeFile(file, damaged);
    try {
      assert.equal((await f.get('/' + input.collectionId)).status, 503);
      assert.equal((await f.get('/' + input.collectionId + '/download?receiptSha256=' + retained.receiptSha256)).status, 503);
      const history = await f.json(await f.get()); assert.equal(history.entries.find(item => item.collectionId === input.collectionId).status, 'damaged');
    } finally { await writeFile(file, zip); }
  });
  await t.test('a clean API restart preserves original collection receipts and checked bytes', async () => {
    await f.restart();
    const detail = await f.json(await f.get('/' + input.collectionId)); assert.deepEqual(detail.receipt, retained.receipt);
    const response = await f.get('/' + input.collectionId + '/download?receiptSha256=' + retained.receiptSha256);
    assert.equal(response.status, 200); assert.deepEqual(Buffer.from(await response.arrayBuffer()), zip);
  });
  await t.test('complete partial attempts require exact explicit finalization and preserve the original producer', async () => {
    const final = path.join(store, input.collectionId), partial = path.join(store, '.partial-' + input.collectionId);
    await rename(final, partial);
    const observation = await f.json(await f.get('/' + input.collectionId + '/attempt')); assert.ok(isRetainedCollectionAttempt(observation)); assert.equal(observation.state, 'partial-complete');
    assert.equal((await f.post('', input)).status, 409);
    const finalize = { actor: 'Recovery steward', rationale: 'Checked complete existing attempt', confirmed: true, receiptSha256: retained.receiptSha256, requestSha256: retained.receipt.requestSha256 };
    assert.equal((await f.post('/' + input.collectionId + '/finalize', { ...finalize, receiptSha256: '0'.repeat(64) })).status, 409);
    assert.equal(await absent(final), true);
    const result = await f.json(await f.post('/' + input.collectionId + '/finalize', finalize)); assert.ok(isRetainedCollectionResult(result)); assert.deepEqual(result.receipt, retained.receipt);
    assert.equal(result.receiptSha256, retained.receiptSha256); assert.equal(result.alreadyRetained, false);
    const again = await f.json(await f.post('/' + input.collectionId + '/finalize', finalize)); assert.equal(again.alreadyRetained, true); assert.equal(again.auditRecorded, null);
    assert.equal(await absent(partial), true);
  });
  await t.test('separate audit failure does not undo retention or reattribute a reused collection', async () => {
    const original = f.runtime.audit.recordEvent;
    f.runtime.audit.recordEvent = async event => { if (event.eventType === 'rdf_collection.retained') throw new Error('Synthetic audit failure'); return original(event); };
    const independent = { ...input, collectionId: randomUUID(), title: 'Separately audited collection' };
    try {
      const first = await f.json(await f.post('', independent)); assert.equal(first.auditRecorded, false);
      const again = await f.json(await f.post('', independent)); assert.equal(again.alreadyRetained, true); assert.equal(again.auditRecorded, null); assert.deepEqual(first.receipt, again.receipt);
      assert.equal((await f.json(await f.get('/' + independent.collectionId))).receiptSha256, first.receiptSha256);
    } finally { f.runtime.audit.recordEvent = original; }
  });
  await t.test('incomplete attempts, unknown files and total quota cannot be hidden or automatically repaired', async () => {
    const id = randomUUID(); await mkdir(path.join(store, '.partial-' + id));
    const observation = await f.json(await f.get('/' + id + '/attempt')); assert.equal(observation.state, 'partial-incomplete'); assert.equal(observation.detail, null);
    assert.equal((await f.post('/' + id + '/finalize', { actor: 'Steward', rationale: 'No missing files may be reconstructed', confirmed: true, receiptSha256: retained.receiptSha256, requestSha256: retained.receipt.requestSha256 })).status, 503);
    const unknown = path.join(store, 'unexpected.txt'); await writeFile(unknown, 'not a collection'); assert.equal((await f.get()).status, 503); await rm(unknown);
    while ((await readdir(store)).length < RDF_COLLECTION_RETENTION_LIMITS.entries) await mkdir(path.join(store, '.partial-' + randomUUID()));
    const history = await f.json(await f.get()); assert.equal(history.entries.length + history.incomplete.length, 20);
    assert.equal((await f.post('', { ...input, collectionId: randomUUID() })).status, 413); assert.equal((await readdir(store)).length, 20);
  });
});

test('personal collection receipts bind the authenticated curator and exact retries ignore authentication timestamps', { timeout: 60000 }, async t => {
  const f = await fixture(t, true), preview = await f.json(await f.post('/preview', { entries: f.entries }));
  const input = { collectionId: randomUUID(), entries: preview.entries, previewRevision: preview.revision, title: 'Personal collection', actor: 'Forged name is ignored', rationale: 'Server-authenticated curator', confirmed: true };
  const first = await f.json(await f.post('', input)); assert.equal(first.receipt.actor, 'principal:' + f.people[0].principal.id);
  assert.equal(first.receipt.identityMode, 'principals'); assert.equal(first.receipt.verifiedActor.principalId, f.people[0].principal.id);
  const second = await f.json(await f.post('', input)); assert.equal(second.alreadyRetained, true); assert.deepEqual(second.receipt, first.receipt);
  assert.equal((await f.post('', input, { Authorization: 'Bearer ' + f.people[1].token })).status, 409);
  assert.equal((await f.get('', { Authorization: 'Bearer ' + f.people[2].token })).status, 403);
  assert.equal((await f.json(await f.get())).entries[0].identity, 'authenticated');
});
