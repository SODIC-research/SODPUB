import test from 'node:test';
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const workspace = fileURLToPath(new URL('../', import.meta.url));
const headers = { Authorization: 'Bearer supervisor-fixture-token', 'x-sodpub-role': 'admin' };
async function until(check, description, timeout = 25_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) { const result = await check(); if (result) return result; await delay(20); }
  assert.fail('Timed out: ' + description);
}
const exists = async file => { try { await lstat(file); return true; } catch (error) { if (error.code === 'ENOENT') return false; throw error; } };
const alive = pid => { try { process.kill(pid, 0); return true; } catch (error) { if (error.code === 'ESRCH') return false; throw error; } };

async function fixture(t, mode = 'api') {
  const root = await mkdtemp(path.join(tmpdir(), 'sodpub-supervisor-test-'));
  await mkdir(path.join(root, 'watched'));
  let code, output = '';
  const events = [], spawned = [];
  const child = fork(fileURLToPath(new URL('./fixtures/developmentSupervisor.mjs', import.meta.url)), [root, mode], {
    cwd: workspace, execArgv: [], windowsHide: true, stdio: ['ignore', 'pipe', 'pipe', 'ipc']
  });
  for (const stream of [child.stdout, child.stderr]) stream.on('data', bytes => { output = (output + bytes).slice(-16000); });
  child.on('message', event => { events.push(event); if (event.type === 'spawned') spawned.push(event.pid); });
  child.once('error', error => { output += error.message; });
  // A descendant may still hold inherited stdout after the supervisor itself has exited.
  child.once('exit', exit => { code = exit; });
  const event = (type, after = 0, role = 'api') => until(() => {
    const found = events.slice(after).find(value => value.type === type && (!value.role || value.role === role));
    if (!found) assert.equal(code, undefined, 'Supervisor exited: ' + output);
    return found;
  }, type + '\n' + output);
  const stop = async () => {
    if (code === undefined && child.connected) child.send({ type: 'stop' });
    await until(() => code !== undefined, 'supervisor close\n' + output + '\n' + JSON.stringify(events), 40_000);
    return code;
  };
  t.after(async () => {
    let failure;
    try { await stop(); } catch (error) { failure = error; }
    if (code === undefined) { child.kill('SIGKILL'); await until(() => code !== undefined, 'emergency supervisor cleanup'); }
    for (const pid of spawned) {
      try { await until(() => !alive(pid), 'owned child exit', 8000); }
      catch (error) { failure ??= error; process.kill(pid, 'SIGKILL'); await until(() => !alive(pid), 'emergency child cleanup'); }
    }
    assert.equal(path.dirname(await realpath(root)).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
    assert.ok(path.basename(root).startsWith('sodpub-supervisor-test-')); assert.equal((await lstat(root)).isSymbolicLink(), false);
    await rm(root, { recursive: true, force: true });
    if (failure) throw failure;
  });
  return { root, child, events, spawned, event, stop, output: () => output,
    async ready(after = 0) { const value = await event('ready', after); return { ...value, url: 'http://127.0.0.1:' + value.port }; },
    async touch(text = '') { await writeFile(path.join(root, 'watched', 'reload.ts'), text); },
    async owner() { return JSON.parse(await readFile(path.join(root, '.api-owner.json'), 'utf8')); }
  };
}
async function json(response) { assert.equal(response.ok, true, await response.clone().text()); return response.json(); }
const fetchAt = (api, endpoint, options = {}) => fetch(api.url + endpoint, { ...options, headers: { ...headers, ...options.headers }, signal: AbortSignal.timeout(15_000) });
async function state(api, jobId, status) {
  return until(async () => {
    const job = await json(await fetchAt(api, '/api/jobs/' + jobId)); assert.notEqual(job.status, 'failed', job.error);
    return job.status === status && job;
  }, 'job ' + status, 60_000);
}

test('development watcher serializes real source API reloads and retains review/fingerprint/CSV', { timeout: 120_000 }, async t => {
  const f = await fixture(t); let api = await f.ready();
  assert.equal((await f.owner()).pid, api.pid);
  const form = new FormData(); form.append('file', new Blob(['id,name\n001, Alice \n002,Bob\n']), 'supervisor.csv');
  const { jobId } = await json(await fetchAt(api, '/api/jobs', { method: 'POST', headers: { Prefer: 'respond-async' }, body: form }));
  await state(api, jobId, 'awaiting_review');
  const original = await json(await fetchAt(api, '/api/jobs/' + jobId + '/execution'));
  for (let index = 0; index < 3; index++) {
    const previous = api, from = f.events.length;
    await f.touch('// source event ' + index); api = await f.ready(from);
    assert.notEqual(api.pid, previous.pid); assert.equal(alive(previous.pid), false); assert.equal((await f.owner()).pid, api.pid);
    const released = f.events.findIndex(value => value.type === 'released' && value.pid === previous.pid);
    const replacement = f.events.findIndex(value => value.type === 'spawned' && value.pid === api.pid);
    assert.ok(released >= 0 && replacement > released, 'Replacement follows confirmed release and exit');
    const retained = await json(await fetchAt(api, '/api/jobs/' + jobId + '/execution'));
    assert.equal(retained.implementation, original.implementation); assert.equal(retained.attempt, original.attempt);
  }
  const review = await fetchAt(api, '/api/jobs/' + jobId + '/review', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'respond-async' }, body: JSON.stringify({ acceptAll: true }) });
  assert.equal(review.status, 202); await review.json(); await state(api, jobId, 'completed');
  const artifact = await fetchAt(api, '/api/jobs/' + jobId + '/artifacts/file?path=' + encodeURIComponent('improved/dataset_improved.csv'));
  assert.equal(await artifact.text(), 'id,name\n001,Alice\n002,Bob\n');
  const download = await fetchAt(api, '/api/jobs/' + jobId + '/download');
  assert.equal(download.status, 200); assert.ok((await download.arrayBuffer()).byteLength > 0);
  assert.equal(await f.stop(), 0, f.output()); assert.equal(await exists(path.join(f.root, '.api-owner.json')), false);
  assert.equal(await exists(path.join(f.root, '.api-owner-recoveries')), false, 'Clean reload never uses offline recovery');
});

test('development reload waits for a live multipart parser and actual API exit before replacement', { timeout: 90_000 }, async t => {
  const f = await fixture(t), api = await f.ready();
  const boundary = 'sodpub-slow-development-upload';
  const body = Buffer.from('--' + boundary + '\r\nContent-Disposition: form-data; name="file"; filename="slow.csv"\r\nContent-Type: text/csv\r\n\r\nid,name\n001,Alice\n\r\n--' + boundary + '--\r\n');
  const request = http.request(api.url + '/api/jobs', { method: 'POST', headers: { ...headers, 'Content-Type': 'multipart/form-data; boundary=' + boundary, 'Content-Length': body.length } });
  const responded = new Promise((resolve, reject) => { request.on('response', response => { response.resume(); response.on('end', () => resolve(response.statusCode)); }); request.on('error', reject); });
  void responded.catch(() => {}); t.after(() => request.destroy());
  const cut = body.indexOf('001,Alice'); request.write(body.subarray(0, cut));
  await until(async () => (await readdir(path.join(f.root, 'uploads'))).length > 0, 'partial upload parser');
  const from = f.events.length; await f.touch('// reload during multipart upload');
  await delay(450);
  assert.equal(f.events.slice(from).some(event => event.type === 'spawned'), false);
  assert.equal(alive(api.pid), true); assert.equal((await f.owner()).pid, api.pid);
  request.end(body.subarray(cut)); assert.equal(await responded, 503);
  const next = await f.ready(from); assert.notEqual(next.pid, api.pid); assert.equal(alive(api.pid), false);
  assert.deepEqual(await readdir(path.join(f.root, 'uploads')), []);
  assert.equal(await f.stop(), 0, f.output()); assert.equal(await exists(path.join(f.root, '.api-owner.json')), false);
});

test('unexpected API termination retains ownership and blocks all reloads', { timeout: 60_000 }, async t => {
  const f = await fixture(t), api = await f.ready(), original = await readFile(path.join(f.root, '.api-owner.json'));
  process.kill(api.pid, 'SIGKILL'); await f.event('blocked'); assert.equal(await f.stop(), 1);
  await f.touch('// never replace an unclean writer'); await delay(350);
  assert.equal(f.spawned.length, 1); assert.deepEqual(await readFile(path.join(f.root, '.api-owner.json')), original);
  assert.equal(await exists(path.join(f.root, '.api-owner-recoveries')), false);
});

test('loss of the owning supervisor drains the actual API through private IPC disconnect', { timeout: 60_000 }, async t => {
  const f = await fixture(t), api = await f.ready(); f.child.send({ type: 'crash-supervisor' });
  assert.equal(await f.stop(), 17);
  await until(() => !alive(api.pid), 'disconnected API exit', 15_000);
  assert.equal(await exists(path.join(f.root, '.api-owner.json')), false, f.output() + '\n' + JSON.stringify(f.events));
});

test('stop during API startup does not leave a writer or schedule a replacement', { timeout: 60_000 }, async t => {
  const f = await fixture(t); await f.event('spawned');
  assert.equal(await f.stop(), 0, f.output()); assert.equal(f.spawned.length, 1);
  assert.equal(await exists(path.join(f.root, '.api-owner.json')), false);
});

for (const mode of ['wrong-ack', 'ack-without-exit']) test('replacement refuses ' + mode, { timeout: 60_000 }, async t => {
  const f = await fixture(t, mode); await f.ready();
  await f.touch('// request guarded restart'); await f.event('blocked'); assert.equal(await f.stop(), 1);
  assert.equal(f.spawned.length, 1); assert.equal(await exists(path.join(f.root, '.api-owner.json')), true);
});

test('root development starter closes real Vite and API together', { timeout: 90_000 }, async t => {
  const f = await fixture(t, 'frontend'), api = await f.ready();
  const frontend = await f.event('ready', 0, 'frontend');
  const page = await fetch('http://127.0.0.1:' + frontend.port); assert.equal(page.status, 200); await page.text();
  const health = await fetchAt(api, '/health'); assert.equal(health.status, 200); await health.json();
  assert.equal(await f.stop(), 0, f.output());
  assert.equal(await exists(path.join(f.root, '.api-owner.json')), false);
  assert.equal(alive(frontend.pid), false); assert.equal(alive(api.pid), false);
});

test('occupied frontend port fails the whole session and drains its starting API', { timeout: 60_000 }, async t => {
  const f = await fixture(t, 'occupied-frontend'); await f.event('blocked'); assert.equal(await f.stop(), 1);
  for (const pid of f.spawned) assert.equal(alive(pid), false);
  assert.equal(await exists(path.join(f.root, '.api-owner.json')), false);
  assert.equal(await exists(path.join(f.root, '.api-owner-recoveries')), false);
});

test('shutdown deadline preserves the actual API claim when an upload cannot drain', { timeout: 60_000 }, async t => {
  const f = await fixture(t, 'deadline'), api = await f.ready();
  const original = await readFile(path.join(f.root, '.api-owner.json'));
  const request = http.request(api.url + '/api/jobs', { method: 'POST', headers: { ...headers,
    'Content-Type': 'multipart/form-data; boundary=unfinished', 'Content-Length': 100_000 } });
  request.on('error', () => {}); t.after(() => request.destroy());
  request.write('--unfinished\r\nContent-Disposition: form-data; name="file"; filename="unfinished.csv"\r\n\r\nid,name\n001,Alice\n');
  await until(async () => (await readdir(path.join(f.root, 'uploads'))).length > 0, 'unfinished multipart writer');
  await f.touch('// deadline must block replacement'); await f.event('blocked');
  assert.equal(await f.stop(), 1); assert.equal(f.spawned.length, 1);
  assert.deepEqual(await readFile(path.join(f.root, '.api-owner.json')), original);
  assert.equal(await exists(path.join(f.root, '.api-owner-recoveries')), false);
});

for (const mode of ['existing-claim', 'missing-import']) test('startup failure remains stopped: ' + mode, { timeout: 60_000 }, async t => {
  const f = await fixture(t, mode); await f.event('blocked'); assert.equal(await f.stop(), 1);
  await f.touch('// do not auto-retry failed startup'); await delay(150); assert.equal(f.spawned.length, 1);
  assert.equal(await exists(path.join(f.root, '.api-owner-recoveries')), false);
  if (mode === 'existing-claim') assert.equal(await readFile(path.join(f.root, '.api-owner.json'), 'utf8'), '{"retained":"do not replace"}\n');
  else assert.equal(await exists(path.join(f.root, '.api-owner.json')), false);
});

test('actual API-only CLI watches source/core output and accepts portable r/q commands', { timeout: 90_000 }, async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'sodpub-supervisor-test-'));
  const environment = { ...process.env };
  for (const key of Object.keys(environment)) if (/^(SODPUB_|PIVEAU_|CKAN_|POSTGRES_|S3_|RDF_STORE_|NEO4J_|ZEEBE_|MINIO_|DOTENV_)/.test(key) || key === 'DATABASE_URL') delete environment[key];
  Object.assign(environment, { PORT: '0', SODPUB_DATA_DIR: root, SODPUB_MONITOR_INTERVAL_MS: '0', SODPUB_AUTH_TOKEN: 'supervisor-cli-fixture', DOTENV_CONFIG_PATH: path.join(root, 'absent.env') });
  const child = fork(fileURLToPath(new URL('./development.mjs', import.meta.url)), ['--api-only'], {
    cwd: workspace, env: environment, execArgv: [], windowsHide: true, stdio: ['pipe', 'pipe', 'pipe', 'ipc']
  });
  let output = '', code; const ownedPids = [];
  for (const stream of [child.stdout, child.stderr]) stream.on('data', bytes => { output = (output + bytes).slice(-16000); });
  child.once('exit', value => { code = value; });
  const owner = async () => { try { return JSON.parse(await readFile(path.join(root, '.api-owner.json'), 'utf8')); } catch (error) { if (error.code === 'ENOENT') return; throw error; } };
  t.after(async () => {
    if (code === undefined) child.stdin.end('q\n');
    try { await until(() => code !== undefined, 'CLI cleanup\n' + output, 15_000); }
    catch (error) { child.kill('SIGKILL'); throw error; }
    for (const pid of ownedPids) await until(() => !alive(pid), 'CLI API cleanup');
    assert.equal(path.dirname(await realpath(root)).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
    assert.ok(path.basename(root).startsWith('sodpub-supervisor-test-')); assert.equal((await lstat(root)).isSymbolicLink(), false);
    await rm(root, { recursive: true, force: true });
  });
  let current = await until(async () => { const value = await owner(); return value && /Ready\./.test(output) && value; }, 'CLI ready');
  ownedPids.push(current.pid);
  for (const input of ['services/api/src/index.ts', 'packages/core/dist/index.js', 'manual']) {
    const previous = current, before = (output.match(/SODPUB API listening/g) ?? []).length;
    if (input === 'manual') child.stdin.write('r\n');
    else { const time = new Date(); await utimes(path.join(workspace, input), time, time); }
    current = await until(async () => {
      const value = await owner(); return value?.pid !== previous.pid && (output.match(/SODPUB API listening/g) ?? []).length > before && value;
    }, 'CLI reload ' + input);
    ownedPids.push(current.pid); assert.equal(alive(previous.pid), false);
  }
  child.stdin.end('q\n'); await until(() => code !== undefined, 'CLI q stop\n' + output, 15_000);
  assert.equal(code, 0, output); assert.equal(await exists(path.join(root, '.api-owner.json')), false);
  assert.equal(await exists(path.join(root, '.api-owner-recoveries')), false);
});
