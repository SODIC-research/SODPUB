import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { inflateRawSync } from 'node:zlib';

// Read selected JSON entries from our small, generated ZIP fixture (no extraction).
const zipJson = (zip, name) => {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(end >= 0, 'ZIP end record');
  let offset = zip.readUInt32LE(end + 16);
  while (zip.readUInt32LE(offset) === 0x02014b50) {
    const length = zip.readUInt16LE(offset + 28);
    const entry = zip.subarray(offset + 46, offset + 46 + length).toString('utf8');
    if (entry === name) {
      const local = zip.readUInt32LE(offset + 42);
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const bytes = zip.subarray(start, start + zip.readUInt32LE(offset + 20));
      const method = zip.readUInt16LE(offset + 10);
      assert.ok(method === 0 || method === 8);
      return JSON.parse((method === 8 ? inflateRawSync(bytes) : bytes).toString('utf8'));
    }
    offset += 46 + length + zip.readUInt16LE(offset + 30) + zip.readUInt16LE(offset + 32);
  }
  assert.fail('Missing ZIP entry: ' + name);
};

const fixtureProfileCache = path.resolve(process.env.SODPUB_DCAT_PROFILE_CACHE ?? 'data/shacl-profiles/dcat-ap-de-3.0');

for (const key of Object.keys(process.env)) if (/^(POSTGRES_|S3_|CKAN_|RDF_STORE_|NEO4J_|ZEEBE_|SODPUB_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
process.env.SODPUB_AUTH_TOKEN = 'semantic-mapping-test-token';
process.env.SODPUB_DCAT_PROFILE_CACHE = fixtureProfileCache;
const { createSodpubApiApp } = await import('../services/api/dist/createApp.js');

test('column mappings require review, retain evidence and invalidate older publication approvals', async (t) => {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'sodpub-mapping-test-'));
  const { app, close } = await createSodpubApiApp({ dataDir, autoApprove: false });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve)); await close();
    assert.equal(path.dirname(path.resolve(dataDir)), path.resolve(os.tmpdir()));
    assert.ok(path.basename(dataDir).startsWith('sodpub-mapping-test-'));
    await rm(dataDir, { recursive: true, force: true });
  });
  const headers = { Authorization: 'Bearer semantic-mapping-test-token', 'x-sodpub-role': 'data-steward' };
  const base = `http://127.0.0.1:${server.address().port}/api/jobs`;
  const upload = new FormData(); upload.append('title', 'Semantic mapping fixture'); upload.append('description', 'Synthetic data');
  upload.append('file', new Blob(['id,bezeichnung,latitude,monkey\n1,A,50.8,x\n2,B,51.2,y\n']), 'mapping.csv');
  const created = await fetch(base, { method: 'POST', headers, body: upload });
  assert.equal(created.status, 201);
  const jobId = (await created.json()).jobId;
  const job = base + '/' + jobId;
  const jobDir = path.join(dataDir, jobId, 'sodpub-output');
  const post = async (route, body, role = 'data-steward') => {
    const response = await fetch(job + route, { method: 'POST', headers: { ...headers, 'x-sodpub-role': role, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: response.status, body: await response.json() };
  };
  const get = async (route) => (await fetch(job + route, { headers })).json();
  const file = async (name) => readFile(path.join(jobDir, name), 'utf8');
  const mappingState = () => get('/semantic-mappings');
  const metadata = () => get('/publication-metadata');
  const payload = (state, decisions = state.decisions) => ({ revision: state.revision, confirmed: true, actor: 'mapping-reviewer', rationale: 'Reviewed synthetic row subjects and coordinate system', decisions });

  await t.test('requires completed review and authorization', async () => {
    assert.equal((await fetch(job + '/semantic-mappings', { headers })).status, 409);
    assert.equal((await fetch(job + '/semantic-mappings')).status, 401);
    assert.equal((await post('/semantic-mappings', {}, 'operator')).status, 403);
    assert.equal((await post('/review', { acceptAll: true })).status, 200);
  });
  await t.test('reading suggestions never assigns a property or changes persisted evidence', async () => {
    const before = await file('metadata/csvw-metadata.json');
    const state = await mappingState();
    assert.ok(state.decisions.every((decision) => decision.decision === 'pending'));
    assert.equal(state.suggestions.mappings[1].status, 'ambiguous');
    assert.equal(state.columnEvidence[1].columnIndex, 1);
    assert.deepEqual(state.columnEvidence[1].examples, ['A', 'B']);
    assert.equal(state.columnEvidence[1].nonEmptyCount, 2);
    assert.equal(state.suggestions.mappings[3].status, 'unmapped');
    assert.equal(await file('metadata/csvw-metadata.json'), before);
  });
  await t.test('rejects invalid or stale writes without changing CSVW or metadata', async () => {
    const state = await mappingState();
    const before = [await file('metadata/csvw-metadata.json'), await file('metadata-stewardship/publication-metadata-draft.json')];
    assert.equal((await post('/semantic-mappings', { ...payload(state), confirmed: false })).status, 400);
    assert.equal((await post('/semantic-mappings', { ...payload(state), revision: 'old' })).status, 409);
    const bad = structuredClone(state.decisions); bad[0] = { columnIndex: 0, decision: 'accepted', termId: 'schema:Text' };
    assert.equal((await post('/semantic-mappings', payload(state, bad))).status, 400);
    assert.deepEqual([await file('metadata/csvw-metadata.json'), await file('metadata-stewardship/publication-metadata-draft.json')], before);
  });
  let approvedDraftRevision;
  await t.test('creates a real official approval before testing its invalidation', async () => {
    const saved = await post('/publication-metadata/update', { actor: 'test-steward', rationale: 'Prepare a validated baseline', draftRevision: (await metadata()).draftRevision,
      license: 'http://dcat-ap.de/def/licenses/cc-by/4.0', publisher: 'Example office', themes: ['TRAN'], reviewed: true });
    assert.equal(saved.status, 200);
    const validation = await post('/metadata-materialization/run', { draftRevision: saved.body.draftRevision });
    assert.equal(validation.body.officialValidation.conforms, true, JSON.stringify(validation.body.officialValidation));
    const ledger = await get('/approval/signoffs');
    for (const role of ledger.requiredRoles) assert.equal((await post('/approval/signoff', { role, actor: 'test-reviewer', rationale: 'Synthetic baseline', decision: 'approved' }, role)).status, 200);
    assert.equal(JSON.parse(await file('approval/final-publication-decision.json')).readyForPublication, true);
    approvedDraftRevision = (await metadata()).draftRevision;
  });
  let accepted;
  await t.test('applies only accepted properties, refreshes the ZIP and revokes old approval', async () => {
    const state = await mappingState();
    const decisions = structuredClone(state.decisions);
    decisions[0] = { columnIndex: 0, decision: 'accepted', termId: 'dcterms:identifier' };
    decisions[1] = { columnIndex: 1, decision: 'rejected', termId: null };
    decisions[2] = { columnIndex: 2, decision: 'accepted', termId: 'schema:latitude' };
    const saved = await post('/semantic-mappings', payload(state, decisions));
    assert.equal(saved.status, 200, JSON.stringify(saved.body)); accepted = saved.body;
    const csvw = JSON.parse(await file('metadata/csvw-metadata.json'));
    assert.deepEqual(csvw.tableSchema.columns.map((column) => column.propertyUrl ?? null), ['http://purl.org/dc/terms/identifier', null, 'https://schema.org/latitude', null]);
    assert.equal(accepted.stale, false);
    const current = await metadata();
    assert.notEqual(current.draftRevision, approvedDraftRevision);
    assert.equal(current.draft.reviewed, false);
    assert.equal(current.approvalState.readyForHarvesting, false);
    assert.equal(JSON.parse(await file('approval/final-publication-decision.json')).readyForPublication, false);
    assert.equal((await post('/ckan/publish?dryRun=false', {})).status, 409);
    assert.equal(JSON.parse(await file('package-refresh/package-integrity-validation-state.json')).valid, true);
    const zip = await fetch(job + '/download', { headers });
    assert.equal(zip.status, 200);
    const bytes = Buffer.from(await zip.arrayBuffer());
    assert.deepEqual(zipJson(bytes, 'sodpub-output/metadata/csvw-metadata.json'), csvw);
    assert.equal(zipJson(bytes, 'sodpub-output/metadata/semantic-mapping-review.json').decisions[2].termId, 'schema:latitude');
    assert.equal(JSON.parse(await file('manifest.json')).artifacts.semanticMappingReview, 'metadata/semantic-mapping-review.json');
  });
  await t.test('serializes conflicting reviewers and can remove a previously accepted assignment', async () => {
    const decisions = structuredClone(accepted.decisions); decisions[2] = { columnIndex: 2, decision: 'rejected', termId: null };
    const results = await Promise.all([post('/semantic-mappings', payload(accepted, decisions)), post('/semantic-mappings', { ...payload(accepted, decisions), actor: 'second-reviewer' })]);
    assert.deepEqual(results.map((result) => result.status).sort(), [200, 409]);
    const current = await mappingState();
    assert.equal(current.history.length, 2);
    assert.equal(current.history[0].decisions[2].termId, 'schema:latitude');
    assert.equal(JSON.parse(await file('metadata/csvw-metadata.json')).tableSchema.columns[2].propertyUrl, undefined);
  });
  await t.test('edited source data make saved mappings stale instead of auto-accepting them', async () => {
    const saved = await post('/publication-metadata/update', { actor: 'reviewer', rationale: 'Review current mapped metadata', reviewed: true, draftRevision: (await metadata()).draftRevision });
    const validation = await post('/metadata-materialization/run', { draftRevision: saved.body.draftRevision });
    assert.equal(validation.body.approvalState.readyForHarvesting, true);
    assert.equal((await get('/approval/signoffs')).validation.valid, false, 'new metadata validation cannot revive old signoffs');
    const current = await mappingState();
    await writeFile(path.join(jobDir, 'improved/dataset_improved.csv'), (await file('improved/dataset_improved.csv')).replace('50.8', '150.8'));
    const stale = await mappingState();
    assert.equal(stale.stale, true);
    assert.ok(stale.decisions.every((decision) => decision.decision === 'pending'));
    assert.equal((await metadata()).semanticMappingIntegrity.current, false);
    assert.equal((await metadata()).approvalState.readyForHarvesting, false);
    assert.equal((await post('/semantic-mappings', payload(current))).status, 409);
  });
  await t.test('explicit text datatypes preserve zeros, recheck property compatibility and can return to inference', async () => {
    const upload = new FormData(); upload.append('title', 'Text datatype fixture'); upload.append('description', 'Synthetic identifiers');
    upload.append('file', new Blob(['id,plz,latitude\n00123,01234,50.8\n00456,04567,51.2\n']), 'types.csv');
    const created = await fetch(base, { method: 'POST', headers, body: upload });
    const id = (await created.json()).jobId, endpoint = base + '/' + id;
    const send = async (route, data) => {
      const response = await fetch(endpoint + route, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      return { status: response.status, body: await response.json() };
    };
    assert.equal((await send('/review', { acceptAll: true })).status, 200);
    const dir = path.join(dataDir, id, 'sodpub-output');
    const bytes = () => readFile(path.join(dir, 'improved/dataset_improved.csv'));
    const original = await bytes(); assert.match(original.toString(), /00123,01234/);
    const state = await (await fetch(endpoint + '/semantic-mappings', { headers })).json();
    assert.equal(state.datatypeOptions[1].automatic.inferredDatatype, 'integer');
    assert.ok(!state.datatypeOptions[1].automatic.eligibleTermIds.includes('schema:postalCode'));
    assert.ok(state.datatypeOptions[1].text.eligibleTermIds.includes('schema:postalCode'));
    const decisions = ['dcterms:identifier', 'schema:postalCode', 'schema:latitude'].map((termId, columnIndex) => ({ columnIndex, decision: 'accepted', termId }));
    const request = { revision: state.revision, confirmed: true, actor: 'type-reviewer', rationale: 'Keep identifiers textual', decisions, datatypeOverrides: ['string', 'string', null] };
    const before = await readFile(path.join(dir, 'metadata/csvw-metadata.json'));
    for (const datatypeOverrides of [['string'], ['integer', 'string', null], ['string', 'string', 'string']]) {
      assert.equal((await send('/semantic-mappings', { ...request, datatypeOverrides })).status, 400);
      assert.deepEqual(await readFile(path.join(dir, 'metadata/csvw-metadata.json')), before);
    }
    const saved = await send('/semantic-mappings', request); assert.equal(saved.status, 200, JSON.stringify(saved.body));
    assert.equal(saved.body.stale, false); assert.deepEqual(saved.body.datatypeOverrides, ['string', 'string', null]);
    const csvw = JSON.parse(await readFile(path.join(dir, 'metadata/csvw-metadata.json'), 'utf8'));
    assert.deepEqual(csvw.tableSchema.columns.map(c => c.datatype), ['string', 'string', 'decimal']);
    assert.equal(csvw.tableSchema.columns[1].propertyUrl, 'https://schema.org/postalCode');
    assert.deepEqual(await bytes(), original);
    assert.equal((await send('/semantic-mappings', request)).status, 409);
    const reopened = await (await fetch(endpoint + '/semantic-mappings', { headers })).json();
    assert.deepEqual(reopened.datatypeOverrides, saved.body.datatypeOverrides);
    const restored = await send('/semantic-mappings', { ...request, revision: reopened.revision, datatypeOverrides: [null, null, null], decisions: reopened.decisions.map(d => d.columnIndex === 1 ? { ...d, decision: 'pending', termId: null } : d) });
    assert.equal(restored.status, 200, JSON.stringify(restored.body));
    assert.equal(JSON.parse(await readFile(path.join(dir, 'metadata/csvw-metadata.json'), 'utf8')).tableSchema.columns[1].datatype, 'integer');
    assert.deepEqual(await bytes(), original);
  });

});
