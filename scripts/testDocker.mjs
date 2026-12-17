import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { observeBuildInputs } from './buildIdentity.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { version } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const project = 'sodpub-smoke-' + randomUUID().replaceAll('-', '');
const apiImage = `sodpub-api:${version}-${project}`;
const frontendImage = `sodpub-frontend:${version}-${project}`;
const output = path.join(path.resolve(process.env.SODPUB_TEST_OUTPUT_DIR ?? path.join(root, 'data')), 'docker-verification', project);
await mkdir(output, { recursive: true });
const report = { project, version, startedAt: new Date().toISOString(), passed: false, checks: [], limitations: [
  'Local core workflow and optional PostgreSQL audit; no live Zeebe, CKAN, piveau, Neo4j or object storage.',
  'Pinned images and npm lock do not guarantee byte-identical artifacts across different platforms.',
  'The official profile is a locked SHACL assessment, not a GovData ingestion approval.'
] };
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const profileSnapshot = process.env.SODPUB_PROFILE_SOURCE_DIR;
const inheritedEnvironment = { ...process.env };
for (const key of Object.keys(inheritedEnvironment)) {
  if (/^(POSTGRES_|S3_|CKAN_|PIVEAU_|RDF_STORE_|NEO4J_|ZEEBE_|MINIO_|SODPUB_|COMPOSE_)/.test(key) || key === 'DATABASE_URL') delete inheritedEnvironment[key];
}
const environment = { ...inheritedEnvironment, ...(profileSnapshot ? { SODPUB_PROFILE_SOURCE_DIR: profileSnapshot } : {}), COMPOSE_PROFILES: '', SODPUB_API_PORT: '0', SODPUB_FRONTEND_PORT: '0', SODPUB_API_IMAGE: apiImage, SODPUB_FRONTEND_IMAGE: frontendImage, SODPUB_MONITOR_INTERVAL_MS: '15000' };
const composeArgs = ['compose', '--project-name', project, '--env-file', path.join(root, 'infra/docker/smoke.env'), '-f', path.join(root, 'docker-compose.yml')];
let commandIndex = 0;
const docker = async (args, timeout = 120_000, preserveOutput = false) => {
  const label = `${String(++commandIndex).padStart(2, '0')}-${args.includes('build') ? 'build' : 'docker'}`;
  console.log(`Docker ${label}: ${args.join(' ')}`);
  const child = spawn('docker', args, { cwd: root, env: environment, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '', stderr = '';
  child.stdout.setEncoding('utf8').on('data', (text) => { stdout += text; });
  child.stderr.setEncoding('utf8').on('data', (text) => { stderr += text; });
  const timer = setTimeout(() => child.kill(), timeout);
  const heartbeat = setInterval(() => console.log(`Still running: Docker ${label}`), 30_000);
  try {
    const code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', resolve); });
    await writeFile(path.join(output, label + '.log'), stdout + '\n' + stderr);
    if (code !== 0) throw new Error(`Docker ${label} exited ${code}: ${(stderr || stdout).slice(-5000)}`);
    return preserveOutput ? stdout : stdout.trim();
  } finally { clearTimeout(timer); clearInterval(heartbeat); }
};
const compose = (args, timeout, preserveOutput) => docker([...composeArgs, ...args], timeout, preserveOutput);
const builtImages = new Map();
let sourceInputs;
async function retainRuntimeSoftware(label) {
  const containers = [];
  for (const service of ['api', 'frontend']) {
    const containerId = await compose(['ps', '-q', service]);
    assert.match(containerId, /^[a-f0-9]{64}$/, 'Expected one current ' + service + ' container');
    const container = JSON.parse(await docker(['inspect', containerId]))[0];
    assert.equal(container.Id, containerId);
    assert.equal(container.Config.Labels?.['com.docker.compose.project'], project);
    assert.equal(container.Config.Labels?.['com.docker.compose.service'], service);
    assert.equal(container.Image, builtImages.get(service)?.id, service + ' must run the image built by this run');
    const args = service === 'api'
      ? ['exec', '-T', 'api', 'node', '-e', "process.stdout.write(require('node:fs').readFileSync('/app/.sodpub-build/api.json'))"]
      : ['exec', '-T', 'frontend', 'cat', '/usr/share/doc/sodpub/build-identity.json'];
    const raw = await compose(args, 120_000, true);
    const file = label + '-' + service + '-build.json';
    await writeFile(path.join(output, file), raw, { flag: 'wx' });
    const build = JSON.parse(raw);
    assert.equal(build.schemaVersion, 'sodpub-build-identity-1');
    assert.equal(build.component, service); assert.equal(build.version, version); assert.equal(build.mode, 'docker');
    assert.deepEqual(build.source, sourceInputs, service + ' build must match the complete selected host inputs');
    assert.match(build.identitySha256, /^[a-f0-9]{64}$/); assert.match(build.output?.sha256, /^[a-f0-9]{64}$/);
    containers.push({ service, containerId, imageId: container.Image, configuredImage: container.Config.Image,
      buildIdentitySha256: build.identitySha256, sourceSha256: build.source.sha256, outputSha256: build.output.sha256,
      buildRecord: { file, bytes: Buffer.byteLength(raw), sha256: hash(raw) } });
  }
  const runtime = JSON.parse(await compose(['exec', '-T', 'api', 'node', '-p',
    'JSON.stringify({node:process.version,abi:process.versions.modules,platform:process.platform,arch:process.arch,executable:process.execPath})']));
  const observation = { at: new Date().toISOString(), label, containers, commandRuntime: runtime,
    scope: 'current-container/image binding and retained build metadata; not image archives or installed-vs-lock verification' };
  await writeFile(path.join(output, label + '-software.json'), JSON.stringify(observation, null, 2) + '\n', { flag: 'wx' });
  report.software.observations.push(observation);
  return observation;
}
const check = async (name, action) => {
  console.log('Checking: ' + name);
  const started = Date.now();
  const evidence = await action();
  report.checks.push({ name, passed: true, milliseconds: Date.now() - started, ...(evidence === undefined ? {} : { evidence }) });
  await writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
};
const request = async (url, options = {}) => {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(120_000) });
  assert.equal(response.ok, true, `${response.status} ${url}: ${response.ok ? '' : await response.text()}`);
  return response;
};
const post = async (url, body = {}) => (await request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
const waitFor = async (probe) => {
  const deadline = Date.now() + 60_000;
  let lastError;
  while (Date.now() < deadline) {
    try { return await probe(); } catch (error) { lastError = error; }
    await new Promise((resolve) => setTimeout(resolve, 750));
  }
  throw lastError ?? new Error('Readiness timeout');
};
let browser;
let cleanupRequired = false;
try {
  sourceInputs = await observeBuildInputs();
  await writeFile(path.join(output, 'host-build-inputs.json'), JSON.stringify(sourceInputs, null, 2) + '\n', { flag: 'wx' });
  report.software = { sourceSha256: sourceInputs.sha256, images: [], observations: [], imageArchives: 'not-retained', installedVsLockAgreement: 'not-checked' };
  await check('Compose default contains only API and frontend', async () => {
    const services = (await compose(['config', '--services'])).split(/\r?\n/).sort();
    assert.deepEqual(services, ['api', 'frontend']);
    return services;
  });
  await check('Compose audit wiring and optional profiles have explicit boundaries', async () => {
    const defaults = JSON.parse(await compose(['config', '--format', 'json']));
    for (const service of ['api', 'frontend']) {
      assert.equal(defaults.services[service].read_only, true);
      assert.equal(defaults.services[service].ports[0].host_ip, '127.0.0.1');
    }
    const audit = JSON.parse(await compose(['-f', path.join(root, 'infra/docker/compose.audit.yml'), '--profile', 'audit', 'config', '--format', 'json']));
    assert.equal(audit.services.api.environment.POSTGRES_HOST, 'postgres');
    // Audit is retained locally while the optional database starts or is unavailable.
    assert.equal(audit.services.api.depends_on.postgres.condition, 'service_started');
    assert.equal(audit.services.postgres.ports, undefined);
    const all = JSON.parse(await compose(['--profile', '*', 'config', '--format', 'json']));
    for (const service of ['postgres', 'neo4j', 'zeebe']) assert.match(all.services[service].image, /@sha256:[a-f0-9]{64}$/);
    assert.equal(all.services.minio.pull_policy, 'build');
    assert.equal(path.resolve(all.services.minio.build.context), path.join(root, 'infra', 'docker', 'minio'));
    assert.equal(all.services.worker.environment.SODPUB_WORKER_MODE, 'contract');
    assert.equal(defaults.services.api.environment.CKAN_BASE_URL, undefined);
    assert.equal(defaults.services.api.environment.NEO4J_URI, undefined);
    return { apiStartupGatedByDatabaseHealth: false, databasePortPublished: false, optionalServices: 'explicit profiles; not live-integration verification' };
  });
  await check('Build Linux images from locked inputs', async () => {
    report.software.dockerVersion = JSON.parse(await docker(['version', '--format', '{{json .}}']));
    report.software.clientReportedContext = await docker(['context', 'show']);
    await compose(['build', 'api', 'frontend'], 20 * 60_000);
    for (const [service, tag] of [['api', apiImage], ['frontend', frontendImage]]) {
      const image = JSON.parse(await docker(['image', 'inspect', tag]))[0];
      assert.match(image.Id, /^sha256:[a-f0-9]{64}$/); assert.ok(image.RepoTags?.includes(tag));
      const retained = { service, id: image.Id, tags: image.RepoTags, repoDigests: image.RepoDigests ?? [], os: image.Os, architecture: image.Architecture };
      builtImages.set(service, retained); report.software.images.push(retained);
    }
    return report.software.images;
  });
  cleanupRequired = true;
  await compose(['up', '-d', '--no-build', '--wait', '--wait-timeout', '120', 'api', 'frontend']);
  await retainRuntimeSoftware('initial');
  const apiAddress = await compose(['port', 'api', '8080']);
  const frontendAddress = await compose(['port', 'frontend', '8080']);
  assert.match(apiAddress, /^127\.0\.0\.1:\d+$/);
  assert.match(frontendAddress, /^127\.0\.0\.1:\d+$/);
  const api = 'http://' + apiAddress;
  const frontend = 'http://' + frontendAddress;
  report.addresses = { api, frontend };
  await check('Non-root runtime, original lockfile and isolated volumes', async () => {
    const uid = await compose(['exec', '-T', 'api', 'node', '-p', 'process.getuid()']);
    assert.notEqual(uid, '0');
    const inspection = JSON.parse(await docker(['inspect', await compose(['ps', '-q', 'api'])]))[0];
    assert.equal(inspection.HostConfig.ReadonlyRootfs, true);
    assert.equal(inspection.Mounts.some((mount) => mount.Type === 'bind'), false);
    assert.equal(inspection.Mounts.find((mount) => mount.Destination === '/app/profiles').RW, false);
    const lockHash = await compose(['exec', '-T', 'api', 'node', '-e', "console.log(require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync('/app/package-lock.json')).digest('hex'))"]);
    assert.equal(lockHash, hash(await readFile(path.join(root, 'package-lock.json'))));
    const leaks = await compose(['exec', '-T', 'api', 'node', '-e', "console.log(JSON.stringify(['/app/.env','/app/.git','/app/.codex','/app/data/docker-baseline','/app/services/api/data','/app/services/worker/data','/app/apps/frontend/data','/app/packages/core/data'].filter(p=>require('node:fs').existsSync(p))))"]);
    assert.deepEqual(JSON.parse(leaks), []);
    return { uid, lockSha256: lockHash };
  });
  await check('Production frontend serves assets and proxies the API', async () => {
    const html = await (await request(frontend)).text();
    assert.doesNotMatch(html, /@vite\/client/);
    const asset = html.match(/src="(\/assets\/[^" ]+\.js)"/)[1];
    assert.match((await request(frontend + asset)).headers.get('content-type'), /javascript/);
    assert.deepEqual(await (await request(frontend + '/api/jobs')).json(), []);
    assert.equal((await (await request(api + '/health')).json()).version, version);
    assert.equal((await (await request(frontend + '/api/docs/openapi.json')).json()).info.version, version);
  });
  let jobId;
  let metadataRevision;
  let assessmentPath;
  const require = createRequire(new URL('../apps/frontend/package.json', import.meta.url));
  const { chromium } = require('@playwright/test');
  browser = await chromium.launch();
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.addInitScript(() => { localStorage.setItem('sodpub-language', 'de'); localStorage.setItem('sodpub-workbench-mode', 'steward'); });
  await check('Service dashboard reports actual core probes and unconfigured optional services', async () => {
    await page.goto(frontend);
    await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
    await page.getByRole('button', { name: 'Service-Status', exact: true }).click();
    await page.getByTestId('service-state-api').filter({ hasText: 'Erreichbar' }).waitFor();
    const snapshot = await waitFor(async () => {
      const current = await (await request(frontend + '/api/ops/services')).json();
      assert.equal(current.services.find((service) => service.id === 'frontend').status, 'up');
      return current;
    });
    const statuses = Object.fromEntries(snapshot.services.map((service) => [service.id, service.status]));
    assert.equal(statuses.api, 'up');
    assert.equal(statuses.frontend, 'up');
    assert.equal(statuses.data, 'up');
    assert.equal(statuses.profile, 'degraded');
    assert.equal(statuses.postgres, 'disabled');
    assert.equal(statuses.worker, 'unknown');
    await page.locator('#service-status').screenshot({ path: path.join(output, 'service-status.png') });
    await page.getByRole('button', { name: 'Service-Status', exact: true }).click();
    return statuses;
  });
  await check('Browser CSV upload and explicit individual review', async () => {
    await page.goto(frontend);
    await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
    await page.locator('#file-input').setInputFiles({ name: 'docker-fixture.csv', mimeType: 'text/csv', buffer: Buffer.from('Display Name,amount\n Alice ," 1,50 "\n') });
    const created = page.waitForResponse((response) => response.url() === frontend + '/api/jobs' && response.request().method() === 'POST');
    await page.getByRole('button', { name: /Upload.*starten|Start.*upload/i }).click();
    const response = await created;
    assert.equal(response.status(), 201);
    jobId = (await response.json()).jobId;
    await page.getByRole('form', { name: 'Änderungen einzeln prüfen' }).waitFor();
    await page.getByRole('button', { name: 'Alle auswählen: annehmen', exact: true }).click();
    const reviewed = page.waitForResponse((response) => response.url().endsWith('/review') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Entscheidungen speichern und Review abschließen', exact: true }).click();
    assert.equal((await reviewed).status(), 202);
    await waitFor(async () => assert.equal((await (await request(frontend + '/api/jobs/' + jobId)).json()).status, 'completed'));
    report.jobId = jobId;
    return { jobId };
  });
  const job = frontend + '/api/jobs/' + jobId;
  const artifact = (file) => request(job + '/artifacts/file?path=' + encodeURIComponent(file));
  await check('Missing official profile blocks metadata approval without blocking the CSV workflow', async () => {
    const metadata = await (await request(job + '/publication-metadata')).json();
    await post(job + '/publication-metadata/update', { actor: 'container-test', rationale: 'Synthetic fixture', license: 'http://dcat-ap.de/def/licenses/cc-by/4.0', reviewed: true, draftRevision: metadata.draftRevision });
    const result = await post(job + '/metadata-materialization/run');
    assert.equal(result.officialValidation.status, 'error');
    assert.equal(result.approvalState.readyForHarvesting, false);
    const csv = await (await artifact('improved/dataset_improved.csv')).text();
    assert.match(csv, /Alice/);
  });
  await check('Explicit profile setup verifies all locked assets', async () => {
    const snapshot = profileSnapshot;
    if (snapshot) assert.equal(path.isAbsolute(snapshot), true, 'Profile snapshot directory must be absolute');
    const overrides = snapshot ? ['-f', path.join(root, 'infra/docker/compose.profile-snapshot.yml')] : [];
    const result = await compose([...overrides, 'run', '--rm', '--no-deps', 'profile-init'], 10 * 60_000);
    assert.equal(JSON.parse(result).verifiedFiles, 26);
    assert.equal(JSON.parse(result).source, snapshot ? 'verified-local-snapshot' : 'bundled-eu-and-locked-upstream');
    assert.equal(JSON.parse(result).bundledFiles, snapshot ? 0 : 8);
    return { verifiedFiles: 26, source: JSON.parse(result).source, bundledFiles: JSON.parse(result).bundledFiles };
  });
  await check('Official DCAT succeeds through the production browser and proxy', async () => {
    await page.reload();
    await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
    const editor = page.getByRole('article', { name: 'Publikationsmetadaten und offizielle DCAT-Prüfung' });
    await editor.getByLabel('Bearbeitet von', { exact: true }).fill('container-test');
    const acceptedResponse = page.waitForResponse(response => response.url().endsWith('/operations') && response.request().method() === 'POST');
    await editor.getByRole('button', { name: 'Gespeicherte Metadaten prüfen', exact: true }).click();
    const accepted = await acceptedResponse;
    assert.equal(accepted.status(), 202);
    const operation = (await accepted.json()).record;
    assert.equal(operation.kind, 'metadata-validation');
    await waitFor(async () => {
      const outcome = (await (await request(accepted.url() + '/' + operation.operationId)).json()).record;
      assert.equal(outcome.phase, 'succeeded');
      assert.equal(outcome.result.metadataConforms, true);
    });
    await page.getByTestId('official-dcat-status').filter({ hasText: 'Offizielle DCAT-Prüfung bestanden für den gespeicherten Stand.' }).waitFor({ timeout: 60_000 });
    const metadata = await (await request(job + '/publication-metadata')).json();
    assert.equal(metadata.approvalState.readyForHarvesting, true);
    metadataRevision = metadata.draftRevision;
    assessmentPath = path.posix.dirname(metadata.officialValidation.assessmentPath);
    assert.deepEqual(pageErrors, []);
    await page.screenshot({ path: path.join(output, 'workbench.png'), fullPage: true });
    return { profile: metadata.officialValidation.assessment.profile, assessmentPath };
  });
  await check('Official evidence can be replayed inside the container', async () => {
    const result = await compose(['exec', '-T', 'api', 'node', 'packages/core/dist/validateDcatProfile.js', '--replay', `/app/data/${jobId}/sodpub-output/${assessmentPath}`]);
    assert.equal(JSON.parse(result).inputHashesVerified, true);
  });
  await check('Metadata edits require new role signoffs after successful revalidation', async () => {
    const ledger = await (await request(job + '/approval/signoffs')).json();
    const approve = async (revision) => {
      for (const role of ledger.requiredRoles) await post(job + '/approval/signoff', { role, actor: 'container-test', rationale: 'Synthetic version binding check', decision: 'approved', draftRevision: revision });
    };
    await approve(metadataRevision);
    assert.equal((await (await request(job + '/approval/signoffs')).json()).validation.valid, true);
    await post(job + '/metadata-materialization/run', { draftRevision: metadataRevision });
    assert.equal((await (await request(job + '/approval/signoffs')).json()).validation.valid, true);
    const updated = await post(job + '/publication-metadata/update', { actor: 'container-test', rationale: 'Changed version requires fresh approvals', draftRevision: metadataRevision, description: 'Revised synthetic container fixture', reviewed: true });
    metadataRevision = updated.draftRevision;
    assert.equal((await post(job + '/metadata-materialization/run', { draftRevision: metadataRevision })).approvalState.readyForHarvesting, true);
    const stale = await (await request(job + '/approval/signoffs')).json();
    assert.deepEqual(stale.validation.staleRoles, ledger.requiredRoles);
    assert.equal(stale.validation.valid, false);
    const blocked = await fetch(job + '/ckan/publish?dryRun=false', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(10_000) });
    assert.equal(blocked.status, 409);
    await blocked.json();
    await approve(metadataRevision);
    assert.equal((await (await request(job + '/approval/signoffs')).json()).validation.valid, true);
    return { unchangedRevalidationPreservesApproval: true, changedMetadataRequiresRenewal: true, externalPublication: false };
  });
  await check('Evidence ZIP can be refreshed and downloaded through the proxy', async () => {
    const refreshed = await post(job + '/package-refresh/run', { actor: 'container-test', rationale: 'Include official assessment' });
    assert.equal(refreshed.validation.valid, true);
    const bytes = Buffer.from(await (await request(job + '/download')).arrayBuffer());
    assert.equal(bytes.subarray(0, 2).toString(), 'PK');
    assert.ok(bytes.length > 10_000);
    await writeFile(path.join(output, 'evidence.zip'), bytes);
    return { bytes: bytes.length, sha256: hash(bytes) };
  });
  await check('Recreating the API retains jobs, metadata and profile assets', async () => {
    const beforeMonitoring = await (await request(frontend + '/api/ops/services')).json();
    await writeFile(path.join(output, 'monitoring-before-restart.json'), JSON.stringify(beforeMonitoring, null, 2));
    const oldId = await compose(['ps', '-q', 'api']);
    await compose(['up', '-d', '--no-deps', '--no-build', '--force-recreate', '--wait', '--wait-timeout', '120', 'api']);
    await retainRuntimeSoftware('recreated');
    assert.notEqual(await compose(['ps', '-q', 'api']), oldId);
    const metadata = await waitFor(async () => (await request(job + '/publication-metadata')).json());
    assert.equal(metadata.draftRevision, metadataRevision);
    assert.equal(metadata.approvalState.readyForHarvesting, true);
    const afterMonitoring = await (await request(frontend + '/api/ops/services')).json();
    await writeFile(path.join(output, 'monitoring-after-restart.json'), JSON.stringify(afterMonitoring, null, 2));
    assert.notEqual(afterMonitoring.instanceId, beforeMonitoring.instanceId);
    assert.ok(afterMonitoring.events.some((entry) => entry.id === beforeMonitoring.events[0].id));
    assert.equal(afterMonitoring.monitoring.persistence.status, 'ok');
    assert.equal(afterMonitoring.monitoring.persistence.recovered, false);
    const cached = await compose(['run', '--rm', '--no-deps', 'profile-init']);
    assert.equal(JSON.parse(cached).verifiedFiles, 26);
  });
  await check('Optional PostgreSQL audit requires explicit destination confirmation and delivers retained jobs', async () => {
    await compose(['-f', path.join(root, 'infra/docker/compose.audit.yml'), '--profile', 'audit', 'up', '-d', '--no-build', '--wait', '--wait-timeout', '120', 'api', 'frontend', 'postgres'], 300_000);
    await retainRuntimeSoftware('audit');
    await waitFor(async () => (await request(frontend + '/api/jobs')).json());
    const beforeConfirmation = await (await request(frontend + '/api/ops/audit')).json();
    assert.equal(beforeConfirmation.delivery.mode, 'confirmation_required');
    assert.ok(beforeConfirmation.local.pendingCount > 0);
    await page.reload();
    await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
    await page.getByRole('button', { name: 'Service-Status', exact: true }).click();
    const auditPanel = page.getByRole('region', { name: 'Gespeicherter Audit-Verlauf', exact: true });
    await auditPanel.getByText('Ziel und Umfang der Übertragung', { exact: true }).click();
    await auditPanel.getByRole('combobox', { name: /^Vorgang/ }).selectOption('all');
    await auditPanel.getByLabel('Bestätigende Person', { exact: true }).fill('container-test');
    await auditPanel.getByLabel('Begründung für Ziel und Umfang', { exact: true }).fill('Deliver this isolated synthetic test history to its own PostgreSQL container');
    page.once('dialog', async dialog => { assert.match(dialog.message(), /postgres/); await dialog.accept(); });
    const confirmed = page.waitForResponse(response => response.url().endsWith('/api/ops/audit/delivery') && response.request().method() === 'POST');
    await auditPanel.getByRole('button', { name: 'Ziel und Umfang bestätigen', exact: true }).click();
    assert.equal((await confirmed).status(), 202);
    await page.getByRole('button', { name: 'Service-Status', exact: true }).click();
    const upload = new FormData();
    upload.append('title', 'Docker audit fixture');
    upload.append('description', 'Synthetic local audit check');
    upload.append('file', new Blob(['name\nAda\n']), 'audit-fixture.csv');
    const created = await (await request(frontend + '/api/jobs', { method: 'POST', body: upload })).json();
    assert.match(created.jobId, /^[a-f0-9-]{36}$/);
    await post(frontend + '/api/jobs/' + created.jobId + '/review', { decisions: [] });
    await waitFor(async () => assert.equal((await (await request(frontend + '/api/ops/audit')).json()).local.pendingCount, 0));
    const completedJobs = Number(await compose(['--profile', 'audit', 'exec', '-T', 'postgres', 'psql', '-U', 'sodpub', '-d', 'sodpub', '-tAc', "SELECT count(*) FROM sodpub_jobs WHERE status = 'completed'"]));
    const auditEvents = Number(await compose(['--profile', 'audit', 'exec', '-T', 'postgres', 'psql', '-U', 'sodpub', '-d', 'sodpub', '-tAc', 'SELECT count(*) FROM sodpub_audit_events']));
    assert.ok(completedJobs > 0);
    assert.ok(auditEvents > 0);
    const fixtureJobs = Number(await compose(['--profile', 'audit', 'exec', '-T', 'postgres', 'psql', '-U', 'sodpub', '-d', 'sodpub', '-tAc', `SELECT count(*) FROM sodpub_jobs WHERE job_id='${created.jobId}' AND status='completed'`]));
    assert.equal(fixtureJobs, 1);
    return { completedJobs, auditEvents, fixtureJobs, explicitDestinationConfirmation: true };
  });
  await check('Dashboard detects a real PostgreSQL outage and recovery while the API remains available', async () => {
    const readStatus = async () => (await request(frontend + '/api/ops/services')).json();
    const expectDatabase = async (state) => waitFor(async () => {
      const snapshot = await readStatus();
      assert.equal(snapshot.services.find((entry) => entry.id === 'postgres').status, state);
      assert.equal(snapshot.services.find((entry) => entry.id === 'api').status, 'up');
      return snapshot;
    });
    const beforeOutage = await expectDatabase('up');
    const precedingEvents = new Set(beforeOutage.events.map(entry => entry.id));
    await compose(['--profile', 'audit', 'stop', 'postgres']);
    await expectDatabase('down');
    const outageForm = new FormData();
    outageForm.append('file', new Blob(['name\nGrace\n']), 'audit-outage.csv');
    const outageJob = await (await request(frontend + '/api/jobs', { method: 'POST', body: outageForm })).json();
    assert.match(outageJob.jobId, /^[a-f0-9-]{36}$/);
    assert.equal((await post(frontend + '/api/jobs/' + outageJob.jobId + '/review', { decisions: [] })).status, 'completed');
    assert.ok((await (await request(frontend + '/api/ops/audit')).json()).local.pendingCount > 0);
    await compose(['--profile', 'audit', 'start', '--wait', '--wait-timeout', '120', 'postgres']);
    const recovered = await expectDatabase('up');
    await waitFor(async () => assert.equal((await (await request(frontend + '/api/ops/audit')).json()).local.pendingCount, 0));
    const recoveredJob = Number(await compose(['--profile', 'audit', 'exec', '-T', 'postgres', 'psql', '-U', 'sodpub', '-d', 'sodpub', '-tAc', `SELECT count(*) FROM sodpub_jobs WHERE job_id='${outageJob.jobId}' AND status='completed'`]));
    assert.equal(recoveredJob, 1);
    assert.equal(recovered.services.find((entry) => entry.id === 'profile').status, 'up');
    const databaseEvents = recovered.events.filter((entry) => entry.serviceId === 'postgres' && entry.instanceId === recovered.instanceId && !precedingEvents.has(entry.id))
      .sort((left, right) => Date.parse(left.at) - Date.parse(right.at));
    assert.deepEqual(databaseEvents.map((entry) => entry.status), ['down', 'up']);
    await waitFor(async () => assert.equal((await readStatus()).activeAlerts.some(entry => entry.serviceId === 'postgres'), false));
    await page.goto(frontend);
    await page.getByRole('button', { name: 'Assistent schließen', exact: true }).click();
    await page.getByRole('button', { name: 'Service-Status', exact: true }).click();
    await page.getByTestId('service-state-postgres').filter({ hasText: 'Erreichbar' }).waitFor();
    await page.locator('#service-status').screenshot({ path: path.join(output, 'service-status-recovered.png') });
    await writeFile(path.join(output, 'service-status.json'), JSON.stringify(recovered, null, 2));
    return { database: 'up → down → up', api: 'up', events: databaseEvents.length, completedDuringOutage: true, deliveredAfterRecovery: true };
  });
  await check('Background monitoring persists confirmed outages without an open dashboard', async () => {
    await page.getByRole('button', { name: 'Service-Status', exact: true }).click();
    const telemetry = await post(frontend + '/api/user-statistics/events', { sessionId: 'monitoring-test', eventName: 'monitoring_fixture' });
    assert.equal(telemetry.stored, true);
    const history = async () => JSON.parse(await compose(['exec', '-T', 'api', 'node', '-e', "process.stdout.write(require('node:fs').readFileSync('/app/data/.monitoring/service-status.json','utf8'))"]));
    await compose(['--profile', 'audit', 'stop', 'postgres']);
    // Read only the stored journal: no status requests may trigger these checks.
    let recorded;
    const deadline = Date.now() + 55_000;
    while (Date.now() < deadline) {
      recorded = await history();
      if (recorded.alerts.some((alert) => alert.serviceId === 'postgres')) break;
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
    assert.ok(recorded.alerts.some((alert) => alert.serviceId === 'postgres'));
    await page.getByRole('button', { name: 'Service-Status', exact: true }).click();
    await page.getByTestId('service-alert-postgres').waitFor();
    await page.locator('#service-status').screenshot({ path: path.join(output, 'monitoring-incident.png') });
    await compose(['--profile', 'audit', 'start', '--wait', '--wait-timeout', '120', 'postgres']);
    await waitFor(async () => {
      const current = await (await request(frontend + '/api/ops/services')).json();
      assert.equal(current.services.find((entry) => entry.id === 'postgres').status, 'up');
      assert.equal(current.activeAlerts.some((alert) => alert.serviceId === 'postgres'), false);
      assert.equal(current.monitoring.backgroundEnabled, true);
    });
    return { history: 'persistent', sampledWithoutDashboard: true, confirmedIncident: true, recovered: true };
  });
  await retainRuntimeSoftware('final');
  assert.deepEqual(await observeBuildInputs(), sourceInputs, 'Selected host inputs changed during Docker verification');
  report.software.hostInputsUnchanged = true;
  report.passed = true;
} catch (error) {
  report.error = error instanceof Error ? error.stack : String(error);
  process.exitCode = 1;
  console.error(report.error);
  const failedPage = browser?.contexts().flatMap(context => context.pages())[0];
  if (failedPage && !failedPage.isClosed()) {
    try {
      await failedPage.screenshot({ path: path.join(output, 'failure.png'), fullPage: true });
      await writeFile(path.join(output, 'failure-page.txt'), (await failedPage.locator('body').innerText()).slice(0, 100_000));
    } catch (diagnosticError) { console.error('Could not retain browser failure diagnostics:', String(diagnosticError)); }
  }
} finally {
  await browser?.close();
  if (cleanupRequired) {
    const auditArgs = ['-f', path.join(root, 'infra/docker/compose.audit.yml'), '--profile', 'audit'];
    try { await compose([...auditArgs, 'logs', '--no-color']); } catch (error) { console.error(String(error)); }
    // The name is generated here, never accepted from CLI input or an existing project.
    if (!/^sodpub-smoke-[a-f0-9]{32}$/.test(project)) throw new Error('Unsafe test project name');
    try {
      await compose([...auditArgs, 'down', '--volumes', '--remove-orphans']);
      const label = 'label=com.docker.compose.project=' + project;
      assert.equal(await docker(['ps', '-aq', '--filter', label]), '', 'Test containers remain after cleanup');
      assert.equal(await docker(['volume', 'ls', '-q', '--filter', label]), '', 'Test volumes remain after cleanup');
      assert.equal(await docker(['network', 'ls', '-q', '--filter', label]), '', 'Test networks remain after cleanup');
      report.cleanupVerified = true;
    }
    catch (error) { report.cleanupError = String(error); report.passed = false; process.exitCode = 1; }
  }
  report.finishedAt = new Date().toISOString();
  await writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, report: path.join(output, 'report.json') }, null, 2));
}
