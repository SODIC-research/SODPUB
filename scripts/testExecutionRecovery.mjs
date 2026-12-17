import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { fork, spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { appendFile, lstat, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const workspace = fileURLToPath(new URL('../', import.meta.url));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const csv = 'id,stamp,name\n001,2026-10-14T12:34:56.123400+02:00, Alice \n002,2026-10-15T09:00:00Z,Bob\n';
const headers = { Authorization: 'Bearer recovery-fixture-token', 'x-sodpub-role': 'admin' };
const environment = { ...process.env };
for (const key of Object.keys(environment)) {
  if (/^(SODPUB_|PIVEAU_|CKAN_|POSTGRES_|S3_|RDF_STORE_|NEO4J_|ZEEBE_|MINIO_)/.test(key) || key === 'DATABASE_URL') delete environment[key];
}
const evidence = process.env.SODPUB_RECOVERY_TEST_OUTPUT_DIR ? path.resolve(process.env.SODPUB_RECOVERY_TEST_OUTPUT_DIR) : undefined;
if (evidence) {
  const relative = path.relative(path.join(workspace, 'data'), evidence);
  assert.ok(relative && !relative.startsWith('..') && !path.isAbsolute(relative), 'Recovery evidence must stay within workspace/data');
}
const results = [];
let registeredScenarios = 0;
function scenario(name, run) {
  registeredScenarios++;
  test(name, { timeout: 150_000 }, async t => {
    const started = Date.now();
    try { const evidence = await run(t); results.push({ name, passed: true, milliseconds: Date.now() - started, evidence }); }
    catch (error) { results.push({ name, passed: false, error: error.stack }); throw error; }
  });
}
after(async () => {
  if (!evidence) return;
  await mkdir(evidence, { recursive: true });
  await writeFile(path.join(evidence, 'recovery-report.json'), JSON.stringify({
    node: process.version, platform: process.platform, generatedAt: new Date().toISOString(),
    expectedChecks: registeredScenarios,
    passed: results.length === registeredScenarios && results.every(result => result.passed && result.cleanupVerified), checks: results,
    scope: 'Actual termination of isolated API child processes at awaited audit/progress boundaries, explicit offline ownership recovery, local execution and control. Terminal-manifest gaps are constructed offline. No power-loss, arbitrary-instruction interruption, distributed writer or live connector guarantee.'
  }, null, 2) + '\n');
});
async function bounded(action, milliseconds, message) {
  let timer;
  try { return await Promise.race([action, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), milliseconds); })]); }
  finally { clearTimeout(timer); }
}
async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'sodpub-recovery-test-'));
  const children = [];
  t.after(async () => {
    const result = results.find(result => result.name === t.name);
    try {
      const stopped = await Promise.allSettled(children.reverse().map(child => child.stop()));
      const failures = stopped.filter(result => result.status === 'rejected').map(result => result.reason);
      if (children.some(child => !child.exited())) throw new AggregateError(failures, 'A fixture process may still be running; retaining its data');
      assert.equal(path.dirname(await realpath(root)).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
      assert.ok(path.basename(root).startsWith('sodpub-recovery-test-'));
      assert.equal((await lstat(root)).isSymbolicLink(), false);
      await rm(root, { recursive: true, force: true });
      if (failures.length) throw new AggregateError(failures, 'Fixture shutdown failed despite emergency cleanup');
      if (result) result.cleanupVerified = true;
    } catch (error) {
      if (result) { result.passed = false; result.cleanupVerified = false; result.cleanupError = error.message; }
      throw error;
    }
  });
  async function start(expectedError) {
    const processChild = fork(fileURLToPath(new URL('./fixtures/recoveryApi.mjs', import.meta.url)), [root], {
      cwd: workspace, env: environment, execArgv: [], windowsHide: true, stdio: ['ignore', 'pipe', 'pipe', 'ipc']
    });
    let output = '', exited;
    const messages = [];
    processChild.stdout.on('data', bytes => { output = (output + bytes).slice(-16000); });
    processChild.stderr.on('data', bytes => { output = (output + bytes).slice(-16000); });
    processChild.on('message', message => messages.push(message));
    const closed = new Promise((resolve, reject) => {
      processChild.once('error', reject);
      processChild.once('close', (code, signal) => { exited = { code, signal }; resolve(exited); });
    });
    void closed.catch(() => {});
    const receive = async (type, requestId) => {
      const deadline = Date.now() + 25000;
      while (Date.now() < deadline) {
        const index = messages.findIndex(message => message.type === type && (!requestId || requestId === message.requestId));
        if (index >= 0) return messages.splice(index, 1)[0];
        assert.ok(!exited, `Child exited while waiting for ${type}: ${JSON.stringify(exited)} ${output}`);
        const failure = messages.find(message => message.type === 'fixture-error');
        assert.ok(!failure, failure?.error);
        await delay(20);
      }
      assert.fail(`Timed out waiting for child ${type}: ${output}`);
    };
    const child = {
      pid: processChild.pid, receive, exited: () => Boolean(exited),
      async kill() {
        if (exited) return;
        assert.ok(processChild.pid > 0 && processChild.pid !== process.pid);
        // This handle belongs to the exact fixture fork above; no user PID is accepted.
        assert.equal(processChild.kill('SIGKILL'), true);
        await bounded(closed, 10000, 'Fixture termination did not finish');
      },
      async stop() {
        if (exited) return;
        try { processChild.send({ type: 'close' }); await bounded(closed, 15000, 'Fixture close timed out'); }
        catch (error) { await child.kill(); throw error; }
      },
      async arm(eventType, jobId) {
        const requestId = randomUUID(); processChild.send({ type: 'arm', eventType, jobId, requestId }); await receive('armed', requestId);
      },
      async observeOwnership() {
        const requestId = randomUUID(); processChild.send({ type: 'observe-ownership', requestId });
        return (await receive('ownership-observation', requestId)).value;
      },
      async request(endpoint, options = {}, status = 200) {
        const response = await fetch(child.url + endpoint, { ...options, headers: { ...headers, ...options.headers }, signal: AbortSignal.timeout(30000) });
        assert.equal(response.status, status, `${endpoint}: ${response.status} ${response.status === status ? '' : await response.text()}`);
        return response;
      },
      async json(endpoint) { return (await child.request(endpoint)).json(); },
      async post(endpoint, body, status = 202) {
        return (await child.request(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'respond-async' }, body: JSON.stringify(body) }, status)).json();
      }
    };
    children.push(child);
    if (expectedError) {
      const failure = await receive('startup-error'); assert.match(failure.error, expectedError);
      assert.equal((await bounded(closed, 10000, 'Refused API did not exit')).code, 1);
      return;
    }
    const ready = await receive('ready'); assert.equal(ready.pid, processChild.pid); assert.equal(ready.dataDir.toLowerCase(), (await realpath(root)).toLowerCase());
    child.url = ready.url; return child;
  }
  async function cli(command, args = [], success = true) {
    const child = spawn(process.execPath, ['services/api/dist/manageDataOwnership.js', command, '--data-dir', root, ...args], {
      cwd: workspace, env: environment, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']
    });
    let stdout = '', stderr = '';
    child.stdout.on('data', bytes => { stdout += bytes; }); child.stderr.on('data', bytes => { stderr += bytes; });
    const exited = new Promise((resolve, reject) => { child.once('error', reject); child.once('close', code => resolve(code)); });
    let code;
    try { code = await bounded(exited, 15000, 'Ownership CLI timed out'); }
    catch (error) { child.kill('SIGKILL'); await exited; throw error; }
    assert.equal(code, success ? 0 : 1, `${command}: ${stderr}`);
    return success ? JSON.parse(stdout) : stderr;
  }
  const inspect = () => cli('inspect');
  const recoveryArguments = (inspection, recoveryId = randomUUID()) => ['--revision', inspection.revision, '--recovery-id', recoveryId, '--actor', 'Synthetic recovery operator', '--rationale', 'All processes for this isolated fixture are stopped', '--all-processes-stopped', 'true'];
  async function recover() {
    const raw = await readFile(path.join(root, '.api-owner.json'));
    const inspection = await inspect(); assert.equal(inspection.owner.state, 'valid');
    const recoveryId = randomUUID(), result = await cli('recover', recoveryArguments(inspection, recoveryId));
    assert.equal(result.phase, 'recovered');
    const bytes = await readFile(path.join(root, '.api-owner-recoveries', recoveryId + '.json'));
    const receipt = JSON.parse(bytes);
    assert.equal(receipt.phase, 'recovered'); assert.equal(receipt.confirmedStopped, true);
    assert.equal(receipt.retainedBytes.ownerBase64, raw.toString('base64'));
    assert.equal(receipt.inspectionRevision, inspection.revision);
    assert.equal(result.receiptSha256, digest(bytes));
    const after = await inspect(); assert.equal(after.owner.state, 'absent'); assert.equal(after.maintenance.state, 'absent');
    return { recoveryId, receiptSha256: result.receiptSha256 };
  }
  return { root, start, cli, inspect, recover, recoveryArguments };
}
const jobEndpoint = id => '/api/jobs/' + id;
async function upload(child) {
  const form = new FormData(); form.append('file', new Blob([csv]), 'recovery.csv');
  const response = await child.request('/api/jobs', { method: 'POST', headers: { Prefer: 'respond-async' }, body: form }, 201);
  const job = await response.json(); assert.match(job.jobId, /^[a-f0-9-]{36}$/); return job.jobId;
}
async function waitFor(child, id, phase) {
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    const job = await child.json(jobEndpoint(id));
    if (job.status === phase) return child.json(jobEndpoint(id) + '/execution');
    assert.ok(job.status !== 'failed' || phase === 'failed', job.error);
    await delay(40);
  }
  assert.fail('Job did not reach ' + phase);
}
async function review(child, id) {
  const suggestions = await child.json(jobEndpoint(id) + '/suggestions'); let reductions = 0;
  const decisions = suggestions.map(suggestion => ({ suggestionId: suggestion.id,
    accepted: suggestion.rule === 'value.normalize_datetime_to_date' || suggestion.rules?.includes('value.normalize_datetime_to_date') ? reductions++ === 0 : true,
    rationale: 'Explicit synthetic decision before interruption' }));
  assert.equal(reductions, 2);
  await child.post(jobEndpoint(id) + '/review', { decisions }); return decisions;
}
const readState = async (f, id) => JSON.parse(await readFile(path.join(f.root, id, 'execution.json'), 'utf8'));
const controlInput = state => ({ confirmed: true, epoch: state.control.epoch, controlRevision: state.control.revision,
  revision: state.revision, actor: 'Synthetic operator', rationale: 'Explicit isolated control verification' });

scenario('forced analysis termination keeps ownership blocked until exact offline recovery, then resumes the same input', async t => {
  const f = await fixture(t), child = await f.start();
  await child.arm('execution.step.pre-check.started'); const id = await upload(child);
  const barrier = await child.receive('barrier'); assert.equal(barrier.jobId, id);
  const before = await readState(f, id); assert.equal(before.phase, 'executing'); assert.equal(before.attempt, 1);
  const ownerBytes = await readFile(path.join(f.root, '.api-owner.json')); assert.equal(JSON.parse(ownerBytes).pid, child.pid);
  const live = await f.inspect();
  assert.match(await f.cli('recover', f.recoveryArguments(live), false), /data-owner-process-may-still-exist/);
  await f.start(/data-owner-already-present/);
  await child.kill();
  await f.start(/data-owner-already-present/);
  assert.deepEqual(await readFile(path.join(f.root, '.api-owner.json')), ownerBytes);
  const inspection = await f.inspect();
  assert.match(await f.cli('recover', f.recoveryArguments({ ...inspection, revision: '0'.repeat(64) }), false), /data-owner-inspection-changed/);
  assert.deepEqual(await readFile(path.join(f.root, '.api-owner.json')), ownerBytes);
  const receipt = await f.recover(), restarted = await f.start();
  const state = await waitFor(restarted, id, 'awaiting_review');
  assert.equal(state.attempt, 2); assert.equal(state.sourceSha256, before.sourceSha256);
  assert.ok(state.history.some(entry => entry.event === 'restart.recovery'));
  assert.equal(await readFile(path.join(f.root, id, 'sodpub-output/original/dataset.csv'), 'utf8'), csv);
  return { jobId: id, ...receipt, attempts: state.attempt, liveOwnerRefused: true, staleInspectionRefused: true };
});

scenario('forced termination after ZIP publication preserves sealed decisions and completed jobs are never replayed', async t => {
  const f = await fixture(t), child = await f.start(), id = await upload(child);
  await waitFor(child, id, 'awaiting_review'); await child.arm('execution.step.packaging.completed', id);
  const decisions = await review(child, id); await child.receive('barrier');
  const before = await readState(f, id); assert.equal(before.phase, 'executing'); assert.equal(before.operation, 'complete');
  const submission = await readFile(path.join(f.root, id, 'review-submission.json'));
  assert.equal(digest(submission), before.submissionSha256);
  assert.ok((await readFile(path.join(f.root, id, 'sodpub-output.zip'))).length > 10000);
  await child.kill(); await f.recover(); const restarted = await f.start();
  const completed = await waitFor(restarted, id, 'completed'); assert.equal(completed.attempt, 2);
  assert.deepEqual(await readFile(path.join(f.root, id, 'review-submission.json')), submission);
  const artifact = name => restarted.request(jobEndpoint(id) + '/artifacts/file?path=' + encodeURIComponent(name));
  assert.equal(await (await artifact('improved/dataset_improved.csv')).text(), 'id,stamp,name\n001,2026-10-14,Alice\n002,2026-10-15T09:00:00Z,Bob\n');
  const saved = await (await artifact('provenance/review-decisions.json')).json();
  for (const decision of decisions) assert.equal(saved.find(item => item.suggestionId === decision.suggestionId).accepted, decision.accepted);
  const zip = Buffer.from(await (await restarted.request(jobEndpoint(id) + '/download')).arrayBuffer());
  assert.equal(digest(zip), completed.packageSha256);
  await restarted.post(jobEndpoint(id) + '/review', { decisions }, 409);
  const terminalBytes = await readFile(path.join(f.root, id, 'execution.json'));
  await restarted.kill(); await f.recover(); const final = await f.start(); await waitFor(final, id, 'completed');
  assert.deepEqual(await readFile(path.join(f.root, id, 'execution.json')), terminalBytes);
  assert.equal(digest(await readFile(path.join(f.root, id, 'sodpub-output.zip'))), completed.packageSha256);
  return { jobId: id, submissionSha256: digest(submission), packageSha256: completed.packageSha256, attempts: completed.attempt, completedReceiptUnchanged: true };
});

for (const damaged of ['original CSV', 'preparation evidence']) scenario(`recovery refuses changed ${damaged} without replacing sealed review decisions`, async t => {
  const f = await fixture(t), child = await f.start(), id = await upload(child);
  await waitFor(child, id, 'awaiting_review'); await child.arm('pipeline.completion.started', id);
  await review(child, id); await child.receive('barrier');
  const submission = await readFile(path.join(f.root, id, 'review-submission.json'));
  await child.kill();
  const target = path.join(f.root, id, 'sodpub-output', damaged === 'original CSV' ? 'original/dataset.csv' : 'provenance/suggestions.json');
  const originalBytes = await readFile(target);
  await appendFile(target, '\n');
  await f.recover(); const restarted = await f.start(); const state = await waitFor(restarted, id, 'failed');
  assert.match(state.error, damaged === 'original CSV' ? /Original dataset or job inputs changed/ : /Preparation evidence changed/);
  await restarted.post(jobEndpoint(id) + '/execution/retry', { revision: state.revision, confirmed: true }, 409);
  assert.deepEqual(await readFile(path.join(f.root, id, 'review-submission.json')), submission);
  await restarted.request(jobEndpoint(id) + '/download', {}, 409);
  await restarted.stop(); await writeFile(target, originalBytes);
  const restored = await f.start(), failed = await waitFor(restored, id, 'failed');
  await restored.post(jobEndpoint(id) + '/execution/retry', { revision: '0'.repeat(64), confirmed: true }, 409);
  await restored.post(jobEndpoint(id) + '/execution/retry', { revision: failed.revision, confirmed: true });
  await waitFor(restored, id, 'completed');
  assert.deepEqual(await readFile(path.join(f.root, id, 'review-submission.json')), submission);
  return { jobId: id, refused: damaged, submissionSha256: digest(submission), automaticReplacement: false, explicitRetryAfterExactRestoration: true };
});

scenario('paused and cancelled review boundaries survive forced stops and require current explicit controls', async t => {
  const f = await fixture(t), child = await f.start(), pausedId = await upload(child);
  await waitFor(child, pausedId, 'awaiting_review');
  const initial = await child.json(jobEndpoint(pausedId) + '/execution'); const pauseInput = controlInput(initial);
  await child.post(jobEndpoint(pausedId) + '/execution/pause', pauseInput); await waitFor(child, pausedId, 'paused');
  await child.kill(); await f.recover(); const restarted = await f.start();
  const paused = await waitFor(restarted, pausedId, 'paused'); assert.equal(paused.resumePhase, 'awaiting_review');
  await restarted.post(jobEndpoint(pausedId) + '/execution/resume', pauseInput, 409);
  await restarted.post(jobEndpoint(pausedId) + '/execution/resume', controlInput(paused));
  await waitFor(restarted, pausedId, 'awaiting_review');
  const cancelledId = await upload(restarted); await waitFor(restarted, cancelledId, 'awaiting_review');
  const cancelInput = controlInput(await restarted.json(jobEndpoint(cancelledId) + '/execution'));
  await restarted.post(jobEndpoint(cancelledId) + '/execution/cancel', cancelInput); await waitFor(restarted, cancelledId, 'cancelled');
  await restarted.kill(); await f.recover(); const final = await f.start();
  const cancelled = await waitFor(final, cancelledId, 'cancelled'); assert.equal(cancelled.control.canResume, false); assert.equal(cancelled.retryable, false);
  await final.post(jobEndpoint(cancelledId) + '/execution/resume', controlInput(cancelled), 409);
  await final.post(jobEndpoint(cancelledId) + '/review', { decisions: [] }, 409);
  assert.equal(await readFile(path.join(f.root, cancelledId, 'sodpub-output/original/dataset.csv'), 'utf8'), csv);
  return { pausedId, cancelledId, pauseRetained: true, staleResumeRefused: true, cancellationTerminal: true };
});

for (const damaged of [false, true]) scenario(`terminal-journal reconciliation ${damaged ? 'blocks a damaged ZIP' : 'repairs a missing manifest completion without rerunning'}`, async t => {
  const f = await fixture(t), child = await f.start(), id = await upload(child);
  await waitFor(child, id, 'awaiting_review'); await review(child, id); const completed = await waitFor(child, id, 'completed');
  await child.stop();
  const terminalBytes = await readFile(path.join(f.root, id, 'execution.json'));
  const manifestPath = path.join(f.root, id, 'manifest.json'), manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  // Construct the state of a crash between the terminal journal and lifecycle writes.
  // This is deliberately distinguished from the real process terminations above.
  manifest.status = 'running'; delete manifest.packagePath; await writeFile(manifestPath, JSON.stringify(manifest, null, 2));
  if (damaged) await appendFile(path.join(f.root, id, 'sodpub-output.zip'), 'synthetic damage');
  const restarted = await f.start();
  if (damaged) {
    assert.notEqual((await restarted.json(jobEndpoint(id))).status, 'completed');
    const state = await restarted.json(jobEndpoint(id) + '/execution'); assert.match(state.storageError, /package changed before manifest recovery/);
    await restarted.request(jobEndpoint(id) + '/download', {}, 409);
  } else {
    await waitFor(restarted, id, 'completed');
    assert.equal(digest(await readFile(path.join(f.root, id, 'sodpub-output.zip'))), completed.packageSha256);
  }
  assert.deepEqual(await readFile(path.join(f.root, id, 'execution.json')), terminalBytes);
  return { jobId: id, constructedManifestGap: true, damagedPackage: damaged, originalExecutionJournalUnchanged: true };
});

scenario('background ownership loss stops domain work, preserves a replacement claim and keeps authenticated diagnostics available', async t => {
  const f = await fixture(t), child = await f.start(), id = await upload(child);
  await waitFor(child, id, 'awaiting_review');
  const manifestPath = path.join(f.root, id, 'manifest.json'), before = await readFile(manifestPath);
  const ownerPath = path.join(f.root, '.api-owner.json'), owner = JSON.parse(await readFile(ownerPath, 'utf8'));
  const foreign = JSON.stringify({ ...owner, id: randomUUID() }, null, 2);
  await writeFile(ownerPath, foreign);
  const deadline = Date.now() + 10000;
  let observation;
  while (Date.now() < deadline) {
    observation = await child.observeOwnership();
    if (observation.state === 'lost') break;
    await delay(200);
  }
  assert.equal(observation.state, 'lost', 'Background checks must detect loss without HTTP requests');
  const blocked = await (await child.request('/api/jobs', {}, 503)).json(); assert.equal(blocked.error, 'data-owner-unavailable');
  const health = await (await child.request('/health', {}, 503)).json(); assert.equal(health.dataOwnership.state, 'lost');
  assert.deepEqual(Object.keys(health.dataOwnership).sort(), ['checkedAt', 'error', 'state']);
  assert.equal((await child.json('/api/ops/data-ownership')).owner.id, owner.id);
  await child.request('/api/ops/data-ownership', { headers: { Authorization: '' } }, 401);
  await child.request('/api/auth/session');
  assert.equal(await readFile(ownerPath, 'utf8'), foreign);
  assert.deepEqual(await readFile(manifestPath), before);
  await child.kill(); await f.recover(); const restarted = await f.start(); await waitFor(restarted, id, 'awaiting_review');
  return { jobId: id, backgroundDetectionWithoutHttp: true, domainRequestsBlocked: true, foreignClaimPreserved: true, originalManifestUnchanged: true };
});

scenario('clean shutdown drains accepted review work and leaves the next queued job for checked restart', async t => {
  const f = await fixture(t), child = await f.start(), id = await upload(child);
  await waitFor(child, id, 'awaiting_review'); await child.arm('pipeline.completion.started', id);
  await review(child, id); await child.receive('barrier');
  const queuedId = await upload(child);
  assert.equal((await readState(f, queuedId)).phase, 'queued');
  await child.stop();
  const inspection = await f.inspect(); assert.equal(inspection.owner.state, 'absent');
  const completed = await readState(f, id), queued = await readState(f, queuedId);
  assert.equal(completed.phase, 'completed'); assert.equal(queued.phase, 'queued'); assert.equal(queued.attempt, 0);
  const terminalBytes = await readFile(path.join(f.root, id, 'execution.json'));
  const restarted = await f.start(); await waitFor(restarted, queuedId, 'awaiting_review');
  await waitFor(restarted, id, 'completed');
  assert.deepEqual(await readFile(path.join(f.root, id, 'execution.json')), terminalBytes);
  return { completedJob: id, deferredJob: queuedId, activeReviewDrained: true, queuedAttemptBeforeRestart: 0, offlineRecoveryRequired: false };
});
