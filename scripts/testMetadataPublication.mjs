import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { replayDcatAssessment } from '../packages/core/dist/index.js';

// Isolated local API; never use configured databases or external connectors.
const profileCache = path.resolve(process.env.SODPUB_DCAT_PROFILE_CACHE ?? 'data/shacl-profiles/dcat-ap-de-3.0');
for (const key of Object.keys(process.env)) if (/^(POSTGRES_|S3_|CKAN_|RDF_STORE_|NEO4J_|ZEEBE_|SODPUB_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
process.env.SODPUB_AUTH_TOKEN = 'metadata-test-token';
process.env.SODPUB_DCAT_PROFILE_CACHE = profileCache;
const { createSodpubApiApp } = await import('../services/api/dist/createApp.js');

test('official metadata validation controls API publication readiness for the current evidence', async (t) => {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'sodpub-metadata-test-'));
  const { app, close } = await createSodpubApiApp({ dataDir, autoApprove: false });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await close();
    if (path.resolve(path.dirname(dataDir)) !== path.resolve(os.tmpdir()) || !path.basename(dataDir).startsWith('sodpub-metadata-test-')) throw new Error('Unexpected test directory');
    await rm(dataDir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${server.address().port}/api/jobs`;
  const headers = { Authorization: 'Bearer metadata-test-token', 'x-sodpub-role': 'admin' };
  const post = async (url, body, role = 'admin') => {
    const response = await fetch(url, { method: 'POST', headers: { ...headers, 'x-sodpub-role': role, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: response.status, data: await response.json() };
  };
  const upload = new FormData();
  upload.append('title', 'Metadata validation fixture'); upload.append('description', 'Synthetic data');
  upload.append('file', new Blob(['name\nAlice\n']), 'fixture.csv');
  const created = await fetch(base, { method: 'POST', headers, body: upload });
  assert.equal(created.status, 201);
  const jobId = (await created.json()).jobId;
  const job = base + '/' + jobId;
  const completed = await post(job + '/review', { decisions: [] });
  assert.equal(completed.status, 200, JSON.stringify(completed.data));
  const jobDir = path.join(dataDir, jobId, 'sodpub-output');
  const read = async () => (await fetch(job + '/publication-metadata', { headers })).json();
  const save = async (patch, revision) => post(job + '/publication-metadata/update', { actor: 'test-steward', rationale: 'Synthetic validation fixture', draftRevision: revision ?? (await read()).draftRevision, ...patch });
  const validate = async () => post(job + '/metadata-materialization/run', { draftRevision: (await read()).draftRevision });
  const signoffs = async () => (await fetch(job + '/approval/signoffs', { headers })).json();
  const decision = async () => JSON.parse(await readFile(path.join(jobDir, 'approval/final-publication-decision.json')));
  const approve = async (role, revision) => post(job + '/approval/signoff', { role, actor: 'fixture-reviewer', decision: 'approved', rationale: 'Synthetic fixture review', draftRevision: revision ?? (await read()).draftRevision });
  let firstAssessment;

  await t.test('unvalidated metadata and unauthorized validation cannot grant approval', async () => {
    assert.equal((await read()).officialValidation.status, 'not-run');
    assert.equal((await read()).approvalState.readyForHarvesting, false);
    assert.equal((await post(job + '/metadata-materialization/run', {}, 'operator')).status, 403);
    assert.equal((await post(job + '/ckan/publish?dryRun=false', {})).status, 409);
    const state = await (await fetch(job + '/release-freeze', { headers })).json();
    assert.equal(state.readiness.readyToFreeze, false);
    assert.ok(state.readiness.blockingChecks.includes('metadata-approved-for-harvesting'));
  });
  await t.test('structured metadata passes real official shapes and retains a replayable snapshot', async () => {
    const saved = await save({ license: 'http://dcat-ap.de/def/licenses/cc-by/4.0', publisher: 'Example publisher', themes: ['TRAN', 'http://publications.europa.eu/resource/authority/data-theme/ECON', 'https://publications.europa.eu/resource/authority/data-theme/TRAN'],
      contactPoint: 'Data office', contactEmail: 'data@example.org', temporalStart: '2024-02-29', temporalEnd: '2025-12-31', spatialCoverage: 'Berlin', reviewed: true });
    assert.equal(saved.status, 200, JSON.stringify(saved.data));
    assert.equal(saved.data.approvalState.readyForHarvesting, false);
    assert.deepEqual(saved.data.draft.themes, ['TRAN', 'ECON']);
    const checked = await validate();
    assert.equal(checked.status, 200, JSON.stringify(checked.data));
    assert.equal(checked.data.officialValidation.conforms, true, JSON.stringify(checked.data.officialValidation));
    assert.equal(checked.data.approvalState.readyForHarvesting, true);
    firstAssessment = checked.data.officialValidation.assessmentPath;
    assert.equal((await replayDcatAssessment(path.dirname(path.join(jobDir, firstAssessment)))).inputHashesVerified, true);
    const release = await (await fetch(job + '/public-release', { headers })).json();
    assert.equal(release.readyForPublicRelease, false, 'metadata conformance does not replace publication approvals');
  });
  await t.test('malformed input is rejected without changing valid metadata or approval', async () => {
    const before = await read();
    for (const patch of [{ reviewed: 'false' }, { temporalStart: '2025-02-29' }, { temporalStart: '2026-01-01' }, { contactEmail: 'bad' }, { distributionUrl: 'https://example.org/> <urn:p> "' }, { title: null }, { themes: [true] }, { themes: ["NOT_A_THEME"] }, { themes: ["https://example.org/ECON"] }, { themes: ["http://publications.europa.eu/resource/authority/data-theme/http%3A%2F%2Fpublications.europa.eu%2Fresource%2Fauthority%2Fdata-theme%2FECON"] }]) {
      assert.equal((await save(patch)).status, 400, JSON.stringify(patch));
      assert.equal((await read()).draftRevision, before.draftRevision);
    }
    assert.equal((await read()).approvalState.readyForHarvesting, true);
  });
  await t.test('concurrent edits have revision protection and invalidate old approval', async () => {
    const revision = (await read()).draftRevision;
    const results = await Promise.all([save({ title: 'Changed A' }, revision), save({ title: 'Changed B' }, revision)]);
    assert.deepEqual(results.map((result) => result.status).sort(), [200, 409]);
    const state = await read();
    assert.equal(state.draft.reviewed, false);
    assert.equal(state.officialValidation.status, 'stale');
    assert.equal(state.approvalState.readyForHarvesting, false);
    assert.equal((await post(job + '/metadata-materialization/run', { draftRevision: revision })).status, 409);
    assert.equal((await post(job + '/release-freeze/run', {})).status, 400);
  });
  await t.test('SHACL findings, including legacy license tokens, block approval', async () => {
    assert.equal((await save({ license: 'CC-BY-4.0', reviewed: true })).status, 200);
    const result = await validate();
    assert.equal(result.status, 200);
    assert.equal(result.data.officialValidation.status, 'completed');
    assert.equal(result.data.officialValidation.conforms, false);
    assert.ok(result.data.officialValidation.assessment.counts.violations > 0);
    assert.equal(result.data.approvalState.readyForHarvesting, false);
    assert.equal((await post(job + '/ckan/publish?dryRun=false', {})).status, 409);
  });
  await t.test('missing profile fails closed and can recover without a network request', async () => {
    assert.equal((await save({ license: 'http://dcat-ap.de/def/licenses/cc-by/4.0', reviewed: true })).status, 200);
    process.env.SODPUB_DCAT_PROFILE_CACHE = path.join(dataDir, 'missing-profile');
    const result = await validate();
    assert.equal(result.status, 200);
    assert.equal(result.data.officialValidation.status, 'error');
    assert.equal(result.data.approvalState.readyForHarvesting, false);
    process.env.SODPUB_DCAT_PROFILE_CACHE = profileCache;
    const recovered = await validate();
    assert.equal(recovered.data.approvalState.readyForHarvesting, true);
    assert.notEqual(recovered.data.officialValidation.assessmentPath, firstAssessment);
    assert.equal((await replayDcatAssessment(path.dirname(path.join(jobDir, firstAssessment)))).conforms, true);
  });
  await t.test('signoffs cannot retain publication approval after a metadata edit', async () => {
    const ledger = await (await fetch(job + '/approval/signoffs', { headers })).json();
    for (const role of ledger.requiredRoles) {
      const result = await post(job + '/approval/signoff', { role, actor: 'fixture-reviewer', decision: 'approved', rationale: 'Synthetic fixture review' });
      assert.equal(result.status, 200);
    }
    assert.equal(JSON.parse(await readFile(path.join(jobDir, 'approval/final-publication-decision.json'))).readyForPublication, true);
    await save({ description: 'Changed after all signoffs' });
    assert.equal(JSON.parse(await readFile(path.join(jobDir, 'approval/final-publication-decision.json'))).readyForPublication, false);
    assert.equal((await post(job + '/ckan/publish?dryRun=false', {})).status, 409);
    await save({ reviewed: true });
    assert.equal((await validate()).data.approvalState.readyForHarvesting, true);
    assert.equal((await decision()).readyForPublication, false, 'revalidation must not revive approvals of old metadata');
    const stale = await signoffs();
    assert.deepEqual(stale.validation.staleRoles, ledger.requiredRoles);
    assert.equal(stale.validation.valid, false);
    assert.equal((await post(job + '/ckan/publish?dryRun=false', {})).status, 409);
    const freeze = await (await fetch(job + '/release-freeze', { headers })).json();
    assert.equal(freeze.state.finalPublicationDecision.readyForPublication, false);
    assert.equal((await post(job + '/release-freeze/run', {})).status, 400);
    for (const role of ledger.requiredRoles) assert.equal((await approve(role)).status, 200);
    assert.equal((await decision()).readyForPublication, true);
    const renewed = await signoffs();
    assert.equal(renewed.validation.valid, true);
    assert.deepEqual(renewed.validation.staleRoles, []);
    assert.ok(renewed.history.some((record) => record.metadataBinding.draftSha256 !== renewed.draftRevision));
    assert.equal(JSON.parse(await readFile(path.join(jobDir, 'package-refresh/package-refresh-status.json'))).stale, true);
  });
  await t.test('revalidating identical metadata preserves bound signoffs', async () => {
    const before = await signoffs();
    const previousAssessment = (await read()).officialValidation.assessmentPath;
    assert.equal((await validate()).data.approvalState.readyForHarvesting, true);
    assert.notEqual((await read()).officialValidation.assessmentPath, previousAssessment);
    const after = await signoffs();
    assert.deepEqual(after.records, before.records);
    assert.equal(after.validation.valid, true);
    assert.equal((await decision()).readyForPublication, true);
  });
  await t.test('each required role must renew its own approval of changed metadata', async () => {
    const file = path.join(jobDir, 'approval/signoff-ledger.json');
    const ledger = JSON.parse(await readFile(file));
    if (!ledger.requiredRoles.includes('privacy-reviewer')) {
      ledger.requiredRoles.push('privacy-reviewer');
      ledger.records.push({ role: 'privacy-reviewer', actor: null, decision: 'pending', rationale: null, timestamp: null });
      await writeFile(file, JSON.stringify(ledger));
    }
    await approve('privacy-reviewer');
    assert.equal((await decision()).readyForPublication, true);
    const revision = (await read()).draftRevision;
    const results = await Promise.all([
      save({ title: 'Version requiring both roles', reviewed: true }, revision),
      approve('data-steward', revision)
    ]);
    assert.equal(results[0].status, 200);
    assert.ok([200, 409].includes(results[1].status));
    await validate();
    assert.equal((await decision()).readyForPublication, false);
    await approve('data-steward');
    assert.deepEqual((await signoffs()).validation.staleRoles, ['privacy-reviewer']);
    assert.equal((await decision()).readyForPublication, false);
    await approve('privacy-reviewer');
    assert.equal((await decision()).readyForPublication, true);
  });
  await t.test('role substitution, malformed decisions and stale revisions cannot change the ledger', async () => {
    const file = path.join(jobDir, 'approval/signoff-ledger.json');
    const before = await readFile(file, 'utf8');
    const input = { role: 'data-steward', actor: 'fixture-reviewer', decision: 'approved', rationale: 'Synthetic review' };
    assert.equal((await post(job + '/approval/signoff', input, 'privacy-reviewer')).status, 403);
    assert.equal((await post(job + '/approval/signoff', { ...input, role: 'admin' }, 'data-steward')).status, 403);
    for (const patch of [{ actor: {} }, { rationale: '  ' }, { decision: ['approved'] }, { decision: 'unknown' }]) {
      assert.equal((await post(job + '/approval/signoff', { ...input, ...patch })).status, 400);
    }
    assert.equal((await approve('data-steward', '0'.repeat(64))).status, 409);
    assert.equal(await readFile(file, 'utf8'), before);
    assert.equal((await post(job + '/approval/signoff', input, 'auditor, data-steward')).status, 200);
  });
  await t.test('legacy unbound approvals fail closed without rewriting historical records on read', async () => {
    const file = path.join(jobDir, 'approval/signoff-ledger.json');
    const original = await readFile(file);
    const legacy = JSON.parse(original);
    for (const record of legacy.records) delete record.metadataBinding;
    const bytes = JSON.stringify(legacy);
    try {
      await writeFile(file, bytes);
      const state = await signoffs();
      assert.equal(state.metadataReady, true);
      assert.equal(state.validation.valid, false);
      assert.deepEqual(state.validation.staleRoles, legacy.requiredRoles);
      assert.equal((await post(job + '/ckan/publish?dryRun=false', {})).status, 409);
      assert.equal(await readFile(file, 'utf8'), bytes);
    } finally { await writeFile(file, original); }
  });
  await t.test('signoffs recorded before validation need explicit renewal afterwards', async () => {
    await save({ description: 'New metadata requiring review', reviewed: true });
    const ledger = await signoffs();
    for (const role of ledger.requiredRoles) {
      const result = await approve(role);
      assert.equal(result.status, 200);
      assert.equal(result.data.ledger.records.find((record) => record.role === role).metadataBinding, null);
    }
    assert.equal((await validate()).data.approvalState.readyForHarvesting, true);
    assert.equal((await decision()).readyForPublication, false);
    for (const role of ledger.requiredRoles) await approve(role);
    assert.equal((await decision()).readyForPublication, true);
  });
  await t.test('rejections remain blocking after revalidation and are retained when replaced', async () => {
    const input = { role: 'data-steward', actor: 'fixture-reviewer', decision: 'requires-changes', rationale: 'Synthetic unresolved concern' };
    assert.equal((await post(job + '/approval/signoff', input, 'data-steward')).status, 200);
    await validate();
    assert.equal((await decision()).readyForPublication, false);
    assert.ok((await decision()).blockingReasons.includes('blocking-signoff:data-steward'));
    await approve('data-steward');
    assert.equal((await decision()).readyForPublication, true);
    assert.ok((await signoffs()).history.some((record) => record.decision === 'requires-changes' && record.rationale === input.rationale));
  });
  await t.test('changed RDF bytes and damaged report evidence fail closed', async () => {
    await save({ reviewed: true }); await validate();
    const file = path.join(jobDir, 'metadata/dcat-ap-de.ttl');
    const original = await readFile(file);
    await writeFile(file, Buffer.concat([original, Buffer.from('\n# changed bytes\n')]));
    assert.equal((await read()).officialValidation.status, 'stale');
    await writeFile(file, original);
    const state = await read();
    assert.equal(state.approvalState.readyForHarvesting, true);
    const assessmentDir = path.join(jobDir, path.dirname(state.officialValidation.assessmentPath));
    const lock = JSON.parse(await readFile(path.join(assessmentDir, 'profile.lock.json')));
    for (const relative of ['report.ttl', 'input.ttl', 'draft.json', 'profile.lock.json', 'profile/' + lock.files[0].file]) {
      const target = path.join(assessmentDir, relative);
      const bytes = await readFile(target);
      await writeFile(target, '# damaged');
      assert.equal((await read()).officialValidation.status, 'error', relative);
      assert.equal((await read()).approvalState.readyForHarvesting, false, relative);
      await writeFile(target, bytes);
    }
  });
});
