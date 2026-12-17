import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { finished } from 'node:stream/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { observeBuildInputs, observeBuildOutput } from './buildIdentity.mjs';
import { observeSourceSnapshot, writeSourceSnapshot } from './sourceSnapshot.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const stamp = () => new Date().toISOString();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const missing = error => error?.code === 'ENOENT';
const json = (file, value) => writeFile(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
const usage = 'Usage: npm run research -- system:verify-release\nPreview only: node scripts/verifyRelease.mjs plan';

// Existing command entry points only. No release publication, study synthesis or live portal transfer.
export function verificationPlan(directory, profileSource = process.env.SODPUB_PROFILE_SOURCE_DIR) {
  const evidence = id => path.join(directory, 'steps', id, 'evidence');
  const npm = (id, script, requires = ['build']) => ({ id, kind: 'npm', script, requires });
  const node = (id, args, requires = ['build']) => ({ id, kind: 'node', args, requires });
  return [
    npm('build', 'build', []), npm('types', 'check'), npm('release-consistency', 'release:check'),
    node('profile', ['scripts/fetchDcatProfile.mjs', path.join(directory, 'profile-cache'),
      ...(profileSource ? ['--from', path.resolve(root, profileSource)] : [])]),
    npm('core-tests', 'test'),
    npm('official-profile', 'test:dcat-profile', ['build', 'profile']),
    npm('metadata-and-publication', 'test:metadata-publication', ['build', 'profile']),
    npm('service-status', 'test:services'),
    node('recovery', ['--test', 'scripts/testExecutionRecovery.mjs']),
    node('functional-api', ['services/api/dist/apiIntegrationHarness.js', evidence('functional-api')], ['build', 'profile']),
    node('connector-fixtures', ['services/api/dist/connectorSmokeHarness.js', evidence('connector-fixtures')], ['build', 'profile']),
    node('configured-connector-fixtures', ['services/api/dist/configuredConnectorHarness.js', evidence('configured-connector-fixtures')], ['build', 'profile']),
    node('neo4j-fixtures', ['services/api/dist/neo4jConfiguredHarness.js', evidence('neo4j-fixtures')], ['build', 'profile']),
    node('frontend-smoke', ['apps/frontend/scripts/frontendSmokeHarness.mjs', evidence('frontend-smoke')]),
    npm('browser', 'test:review', ['build', 'profile']), npm('docker', 'test:docker', ['build', 'profile'])
  ];
}

async function requireStopped() {
  const directories = new Set([path.join(root, 'services/api/data'), path.join(root, 'data')]);
  if (process.env.SODPUB_DATA_DIR) directories.add(path.resolve(root, process.env.SODPUB_DATA_DIR));
  try {
    const current = JSON.parse(await readFile(path.join(root, 'data/local-development/current.json'), 'utf8'));
    if (typeof current.DataDirectory !== 'string' || !path.isAbsolute(current.DataDirectory)) throw new Error('Invalid local development data-directory record.');
    directories.add(current.DataDirectory);
  } catch (error) { if (!missing(error)) throw error; }
  for (const directory of directories) for (const name of ['.api-owner.json', '.api-owner-maintenance.json', '.api-restore-in-progress.json']) {
    try { await lstat(path.join(directory, name)); }
    catch (error) { if (missing(error)) continue; throw error; }
    throw new Error('Stop the local API/development session before verification. Retained ownership/barriers require the existing offline procedure.');
  }
}

// Include verification code not covered by component build-input manifests. Never retain environment values.
async function verificationSources() {
  const rows = [];
  const visit = async relative => {
    const absolute = path.join(root, relative), info = await lstat(absolute);
    if (info.isSymbolicLink()) throw new Error('Verification sources must not be linked: ' + relative);
    if (info.isDirectory()) {
      for (const name of (await readdir(absolute)).sort()) await visit(path.join(relative, name));
    } else if (info.isFile()) {
      const bytes = await readFile(absolute); rows.push({ path: relative.split(path.sep).join('/'), bytes: bytes.length, sha256: hash(bytes) });
    } else throw new Error('Unsupported verification source: ' + relative);
  };
  for (const relative of ['scripts', 'apps/frontend/tests', '.github/workflows', 'package.json', 'package-lock.json',
    'docker-compose.yml', 'README.md', 'CHANGELOG.md', 'CITATION.cff', 'docs/api/openapi.json', 'docs/releases']) await visit(relative);
  return rows.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

async function captureBuilds(directory, source) {
  const records = [];
  await mkdir(path.join(directory, 'builds'), { mode: 0o700 });
  for (const component of ['api', 'worker', 'frontend', 'monitor']) {
    const bytes = await readFile(path.join(root, '.sodpub-build', component + '.json')), value = JSON.parse(bytes);
    if (value.schemaVersion !== 'sodpub-build-identity-1' || value.component !== component
      || value.source?.sha256 !== source.sha256 || JSON.stringify(value.source.entries) !== JSON.stringify(source.entries)) throw new Error('Build inputs differ from the verification intent: ' + component);
    const output = await observeBuildOutput(component);
    if (value.output?.sha256 !== output.sha256 || JSON.stringify(value.output.entries) !== JSON.stringify(output.entries)) throw new Error('Build output differs from its retained identity: ' + component);
    await writeFile(path.join(directory, 'builds', component + '.json'), bytes, { flag: 'wx', mode: 0o600 });
    records.push({ component, bytes: bytes.length, sha256: hash(bytes), sourceSha256: source.sha256,
      outputSha256: output.sha256, identitySha256: value.identitySha256 });
  }
  return records;
}

function changedSources(before, after) {
  const original = new Map(before.map(row => [row.path, JSON.stringify(row)]));
  const current = new Map(after.map(row => [row.path, JSON.stringify(row)]));
  return [...new Set([...original.keys(), ...current.keys()])].filter(file => original.get(file) !== current.get(file)).sort();
}

async function profileInputs(directory) {
  const lock = JSON.parse(await readFile(path.join(root, 'infra/shacl/dcat-ap-de-3.0.lock.json'))), rows = [];
  for (const entry of lock.files) {
    if (typeof entry.file !== 'string' || !entry.file || /[\\/:\u0000-\u001f]/.test(entry.file) || ['.', '..'].includes(entry.file)) throw new Error('Invalid profile asset path.');
    const file = path.join(directory, 'profile-cache', entry.file), info = await lstat(file);
    if (!info.isFile() || info.isSymbolicLink()) throw new Error('Profile asset must be a regular file.');
    const bytes = await readFile(file);
    if (hash(bytes) !== entry.sha256) throw new Error('Profile asset differs from the locked input: ' + entry.file);
    rows.push({ path: entry.file, bytes: bytes.length, sha256: entry.sha256 });
  }
  return rows;
}

async function command(step, directory, npmCli, environment) {
  const args = step.kind === 'npm' ? [npmCli, 'run', step.script] : step.args;
  await json(path.join(directory, 'started.json'), { at: stamp(), executable: process.execPath, args, cwd: root });
  const stdout = createWriteStream(path.join(directory, 'stdout.log'), { flags: 'wx', mode: 0o600 });
  const stderr = createWriteStream(path.join(directory, 'stderr.log'), { flags: 'wx', mode: 0o600 });
  const drained = Promise.allSettled([finished(stdout), finished(stderr)]);
  let child, spawnError = null; const streamErrors = [];
  const drainOnFailure = (source, destination) => destination.on('error', () => { source.unpipe(destination); source.resume(); });
  let code = null, signal = null;
  try {
    child = spawn(process.execPath, args, { cwd: root, env: environment, shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    for (const [source, destination] of [[child.stdout, stdout], [child.stderr, stderr]]) source.on('error', error => {
      streamErrors.push(error.message); if (!destination.writableEnded && !destination.destroyed) destination.end();
    });
    child.stdout.pipe(stdout); child.stderr.pipe(stderr);
    drainOnFailure(child.stdout, stdout); drainOnFailure(child.stderr, stderr);
    child.once('error', error => { spawnError = error.message; });
    await new Promise(resolve => child.once('close', (value, received) => { code = value; signal = received; resolve(); }));
  } catch (error) { spawnError = error.message; }
  finally { if (!stdout.writableEnded && !stdout.destroyed) stdout.end(); if (!stderr.writableEnded && !stderr.destroyed) stderr.end(); }
  const logs = await drained;
  return { at: stamp(), pid: child?.pid ?? null, exitCode: code, signal, spawnError, streamErrors, logErrors: logs.filter(row => row.status === 'rejected').map(row => row.reason?.message ?? String(row.reason)) };
}

async function run() {
  const npmCli = process.env.npm_execpath;
  if (!npmCli || !path.isAbsolute(npmCli) || path.basename(npmCli) !== 'npm-cli.js') throw new Error(usage);
  await requireStopped();
  const inputs = await verificationSources(), production = await observeBuildInputs();
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  const sourceManifest = await observeSourceSnapshot(root, pkg.version);
  const sourceManifestSha256 = hash(JSON.stringify(sourceManifest, null, 2) + '\n');
  const parent = path.join(root, 'data/release-verification'); await mkdir(parent, { recursive: true, mode: 0o700 });
  const directory = path.join(parent, stamp().replace(/[:.]/g, '-') + '-' + randomUUID()); await mkdir(directory, { mode: 0o700 });
  const plan = verificationPlan(directory), outcomes = [], byId = new Map(); let builds = null, profile = null, sourceArchive = null, interrupted = null;
  const stop = signal => { interrupted ??= signal; process.stderr.write('Verification will stop after active source preparation or command completion; command cancellation/cleanup remains in control.\n'); };
  const handlers = new Map(['SIGINT', 'SIGTERM', 'SIGHUP'].map(signal => [signal, () => stop(signal)]));
  await json(path.join(directory, 'intent.json'), { schemaVersion: 'sodpub-release-verification-1', at: stamp(), version: pkg.version,
    runtime: { node: process.version, platform: process.platform, arch: process.arch }, plan, verificationSources: inputs, productionSource: production,
    sourceSnapshot: { manifestSha256: sourceManifestSha256, files: sourceManifest.files.length, purpose: 'verification-input; version-label-is-not-release-approval' },
    scope: 'existing-tests-and-fixtures; command-outcomes-not-live-portal-or-study-acceptance', environment: 'not-recorded' });
  await mkdir(path.join(directory, 'steps'), { mode: 0o700 });
  for (const [signal, handler] of handlers) process.on(signal, handler);
  const inherited = { ...process.env };
  for (const key of Object.keys(inherited)) if (/^(SODPUB_|CKAN_|PIVEAU_|POSTGRES_|S3_|RDF_STORE_|NEO4J_|ZEEBE_|MINIO_|COMPOSE_|VITE_)/.test(key) || key === 'DATABASE_URL') delete inherited[key];
  process.stdout.write('Verification evidence: ' + directory + '\n');
  try {
    if (!interrupted) {
      const sourceDirectory = path.join(directory, 'source'); await mkdir(sourceDirectory, { mode: 0o700 });
      const retained = await writeSourceSnapshot(root, sourceDirectory, sourceManifest);
      if (retained.manifestSha256 !== sourceManifestSha256) throw new Error('Retained source differs from the verification intent.');
      sourceArchive = { version: pkg.version, purpose: 'verification-input', archive: 'source/' + retained.archiveName,
        sha256: retained.sha256, manifest: 'source/source-manifest.json', manifestSha256: retained.manifestSha256,
        checksum: 'source/' + retained.archiveName + '.sha256', files: retained.files };
      await json(path.join(directory, 'source-snapshot.json'), sourceArchive);
    }
    for (const step of plan) {
      const stepDirectory = path.join(directory, 'steps', step.id); await mkdir(stepDirectory, { mode: 0o700 });
      const blocked = step.requires.filter(id => byId.get(id)?.status !== 'succeeded');
      let outcome;
      if (interrupted || !sourceArchive || blocked.length) outcome = { id: step.id, status: 'not-run', at: stamp(),
        reason: interrupted ? 'interrupted' : !sourceArchive ? 'source-not-retained' : 'prerequisite-failed', blocked };
      else {
        process.stdout.write('Running ' + step.id + ' (stdout.log / stderr.log)\n');
        const evidence = path.join(stepDirectory, 'evidence');
        const environment = { ...inherited, SODPUB_DCAT_PROFILE_CACHE: path.join(directory, 'profile-cache'),
          SODPUB_PROFILE_SOURCE_DIR: path.join(directory, 'profile-cache'), SODPUB_TEST_OUTPUT_DIR: evidence,
          SODPUB_RECOVERY_TEST_OUTPUT_DIR: evidence, SODPUB_RELEASE_TEST_ARTIFACTS: evidence };
        const result = await command(step, stepDirectory, npmCli, environment);
        outcome = { id: step.id, status: result.exitCode === 0 && !result.signal && !result.spawnError && !result.streamErrors.length && !result.logErrors.length ? 'succeeded' : 'failed', ...result };
        if (step.id === 'build' && outcome.status === 'succeeded') {
          try { builds = await captureBuilds(directory, production); await json(path.join(directory, 'build-source-inputs.json'), production.entries); }
          catch (error) { outcome.status = 'failed'; outcome.evidenceError = error.message; }
        }
        if (step.id === 'profile' && outcome.status === 'succeeded') {
          try { profile = await profileInputs(directory); await json(path.join(directory, 'profile-inputs.json'), profile); }
          catch (error) { outcome.status = 'failed'; outcome.evidenceError = error.message; }
        }
      }
      await json(path.join(stepDirectory, 'outcome.json'), outcome); outcomes.push(outcome); byId.set(step.id, outcome);
    }
    const verificationChanged = JSON.stringify(await verificationSources()) !== JSON.stringify(inputs);
    const productionChanged = changedSources(production.entries, (await observeBuildInputs()).entries), outputChanged = [];
    for (const record of builds ?? []) if ((await observeBuildOutput(record.component)).sha256 !== record.outputSha256) outputChanged.push(record.component);
    const profileChanged = profile ? JSON.stringify(await profileInputs(directory)) !== JSON.stringify(profile) : null;
    const sourceSnapshotChanged = hash(JSON.stringify(await observeSourceSnapshot(root, pkg.version), null, 2) + '\n') !== sourceManifestSha256;
    const sourceArchiveChanged = sourceArchive ? hash(await readFile(path.join(directory, sourceArchive.archive))) !== sourceArchive.sha256
      || hash(await readFile(path.join(directory, sourceArchive.manifest))) !== sourceArchive.manifestSha256
      || await readFile(path.join(directory, sourceArchive.checksum), 'utf8') !== sourceArchive.sha256 + '  ' + path.basename(sourceArchive.archive) + '\n' : null;
    const succeeded = !interrupted && !verificationChanged && !productionChanged.length && !outputChanged.length
      && profileChanged === false && sourceArchiveChanged === false && !sourceSnapshotChanged && outcomes.every(row => row.status === 'succeeded');
    await json(path.join(directory, 'result.json'), { schemaVersion: 'sodpub-release-verification-result-1', at: stamp(),
      status: interrupted ? 'interrupted' : succeeded ? 'commands-succeeded' : 'failed', interrupted, outcomes,
      buildRecords: builds ?? [], verificationSourcesChanged: verificationChanged, productionSourcesChanged: productionChanged,
      buildOutputsChanged: outputChanged, profileInputsChanged: profileChanged,
      sourceArchive, sourceSnapshotChanged, sourceArchiveChanged,
      releaseAccepted: false, scope: 'command-exit-and-source-observations-only; inspect harness reports; live portal and scientific acceptance remain separate' });
    process.stdout.write((succeeded ? 'Commands succeeded. Inspect retained reports for acceptance.' : 'Verification incomplete or failed. Inspect retained outcomes.') + '\n');
    return succeeded ? 0 : 1;
  } catch (error) {
    await json(path.join(directory, 'runner-error.json'), { at: stamp(), error: error.message, scope: 'retain partial outputs; no automatic replay or cleanup' });
    throw error;
  } finally { for (const [signal, handler] of handlers) process.off(signal, handler); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    if (args.length === 1 && args[0] === 'plan') process.stdout.write(JSON.stringify(verificationPlan('<new-run-directory>'), null, 2) + '\n');
    else if (args.length === 1 && args[0] === 'run') process.exitCode = await run();
    else throw new Error(usage);
  } catch (error) { process.stderr.write(error.message + '\n'); process.exitCode = 1; }
}
