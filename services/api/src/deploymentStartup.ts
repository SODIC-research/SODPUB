import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { lstat, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { SODPUB_VERSION, DEPLOYMENT_STARTUP_LIMITS as limits, isDeploymentStartupRequest, isDeploymentStartupPlan, isDeploymentStartupResult,
  isInstallationRuntimeRequest, isStartupResources, isDeploymentEngine, preservationHash, immutableImportedImageMatches,
  type DeploymentStartupPlan, type DeploymentStartupResult, type DeploymentObservation, type StartupResources, type DeploymentEngine, type PreservationProof } from '@sodpub/core';
import { observeDeploymentEngine, observeDeploymentProject, observeDeploymentContainer } from '../../../packages/core/dist/deploymentDocker.js';
import { captureDeployment, inspectDeployment } from '../../../packages/core/dist/deploymentObservation.js';
import { verifyInstallationRuntime, checkInstallationRuntime } from './installationRuntime.js';
import { InstallationPreservationError, readPreservationFile, writePreservationFile, reservePreservationOutput } from './installationPreservationFiles.js';
import { runtimeDirectory } from './nodeRuntimeFiles.js';

const json = (value: unknown) => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const parse = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
function fail(message = 'Startup journal or explicit deployment precondition differs'): never { throw new InstallationPreservationError(message); }
const errorKind = (signal: AbortSignal) => signal.aborted ? 'interrupted' as const : 'unavailable' as const;
const empty = (resources: StartupResources) => !resources.containers.length && !resources.networks.length && !resources.volumes.length;
async function engine(plan: Pick<DeploymentStartupPlan, 'dockerContext' | 'expectedEngineId'>, signal: AbortSignal) {
  const value = await observeDeploymentEngine(plan.dockerContext, signal); if (value.id !== plan.expectedEngineId) fail('Selected Docker context identifies another daemon'); return value;
}
async function recipeFiles(directory: string, plan: Pick<DeploymentStartupPlan, 'compose' | 'emptyEnvironment'>, signal: AbortSignal) {
  for (const [file, expected] of [['compose.json', plan.compose], ['empty.env', plan.emptyEnvironment]] as const)
    if (!equal((await readPreservationFile(path.join(directory, file), limits.metadataBytes, signal)).proof, expected)) fail('Pinned startup recipe bytes changed');
}
async function recordedFile(file: string, expected: unknown, signal: AbortSignal) {
  if (!object(expected) || Object.keys(expected).length !== 2 || !Number.isSafeInteger(expected.bytes) || Number(expected.bytes) < 0
    || Number(expected.bytes) > limits.metadataBytes || !preservationHash(expected.sha256)) fail('Recorded file proof is invalid');
  const raw = await readPreservationFile(file, limits.metadataBytes, signal, true); if (!equal(raw.proof, expected)) fail('Recorded dependency bytes differ'); return raw;
}
export function selectedState(plan: DeploymentStartupPlan, captured: DeploymentObservation, before: StartupResources | null, after: StartupResources | null) {
  const rows = plan.services.map(selected => {
    const row = captured.containers.find(row => row.selection.id === selected.name), container = row?.after;
    const identity = row && container && row.before && row.image && row.selection.compose?.project === plan.projectName && row.selection.compose.service === selected.name
      && container.compose.project === plan.projectName && container.compose.service === selected.name && row.before.imageId === selected.image.id && container.imageId === selected.image.id
      && immutableImportedImageMatches(row.image, selected.image) && !row.findings.some(f => ['container-changed', 'duplicate-container', 'container-unavailable', 'image-unavailable', 'image-mismatch', 'compose-mismatch'].includes(f));
    const state = container?.state;
    const ready = !!identity && !!state && !state.paused && !state.restarting && !state.oomKilled && !state.dead
      && (selected.expectation === 'completed-zero' ? !state.running && state.status === 'exited' && state.exitCode === 0
        : state.running && state.status === 'running' && (state.health === 'none' || state.health === 'healthy'));
    return { service: selected.name, expectation: selected.expectation, imageId: selected.image.id, containerId: container?.id ?? null,
      state: !container ? 'unavailable' : !identity ? 'conflict' : ready ? 'ready' : 'not-ready', build: row?.build.state ?? 'unavailable' };
  });
  const ids = rows.flatMap(row => row.containerId ? [row.containerId] : []).sort();
  const projectStable = before !== null && after !== null && equal(before, after) && equal(ids, after.containers) && new Set(ids).size === plan.services.length;
  return { rows, projectStable, allServicesReady: projectStable && rows.every(row => row.state === 'ready'),
    buildEvidenceComplete: captured.containers.length === plan.services.length && captured.containers.every(row => row.selection.component === 'external'
      || row.build.state === 'captured' && row.build.summary?.mode === 'docker' && !row.findings.some(f => f.startsWith('build-'))) };
}
/** One current selected-project observation; the existing collector retains image/build/state/mount evidence. */
async function observeProject(plan: DeploymentStartupPlan, attemptSha256: string, journal: string, directory: string, signal: AbortSignal) {
  let before: DeploymentEngine | null = null, after: DeploymentEngine | null = null, resourcesBefore: StartupResources | null = null, resourcesAfter: StartupResources | null = null;
  let capture: { sha256: string } | null = null, observed: ReturnType<typeof selectedState> | null = null, error: 'unavailable' | 'interrupted' | null = null;
  try {
    await recipeFiles(journal, plan, signal); before = await engine(plan, signal); resourcesBefore = await observeDeploymentProject(plan.dockerContext, plan.projectName, signal);
    if (resourcesBefore.containers.length > 16) fail('Selected project exceeds the bounded container scope');
    const discovered: Awaited<ReturnType<typeof observeDeploymentContainer>>[] = [];
    for (const id of resourcesBefore.containers) { signal.throwIfAborted(); try { discovered.push(await observeDeploymentContainer(plan.dockerContext, id, signal)); } catch { signal.throwIfAborted(); } }
    const request = { schemaVersion: 'sodpub-deployment-request-1', installationId: plan.runtime.installationId, dockerContext: plan.dockerContext, expectedSourceSha256: null, declaredProfiles: [],
      containers: plan.services.map(s => { const found = discovered.filter(c => c.compose.project === plan.projectName && c.compose.service === s.name);
        return { id: s.name, container: found.length === 1 ? found[0].id : plan.projectName + '-' + s.name + '-1', component: s.role === 'dependency' ? 'external' : s.role,
          compose: { project: plan.projectName, service: s.name } }; }),
      configurationFiles: [{ id: 'startup-compose', path: path.join(journal, 'compose.json') }, { id: 'startup-empty-environment', path: path.join(journal, 'empty.env') }] };
    const requestProof = await writePreservationFile(path.join(directory, 'deployment-request.json'), json(request));
    const collected = await captureDeployment({ requestFile: path.join(directory, 'deployment-request.json'), requestSha256: requestProof.sha256, output: path.join(directory, 'capture'), signal });
    capture = { sha256: collected.manifestSha256 };
    resourcesAfter = await observeDeploymentProject(plan.dockerContext, plan.projectName, signal); after = await engine(plan, signal);
    observed = selectedState(plan, collected.observation, resourcesBefore, resourcesAfter);
    if (!equal(before, after) || collected.observation.engine.stable !== true || collected.observation.engine.after?.id !== plan.expectedEngineId) fail('Selected daemon changed or became unavailable');
    await recipeFiles(journal, plan, signal);
  } catch { error = errorKind(signal); }
  const value = { schemaVersion: 'sodpub-deployment-startup-observation-1', observationId: randomUUID(), observedAt: new Date().toISOString(), operationId: plan.operationId, attemptSha256,
    engineBefore: before, engineAfter: after, resourcesBefore, resourcesAfter, capture, observed,
    selectedServicesConfirmed: error === null && before !== null && after !== null && equal(before, after) && observed?.allServicesReady === true,
    error, originalGaps: plan.originalGaps, scope: 'current-daemon-selected-services-only; build-evidence-separate; no-portal-or-external-content-confirmation; history-unchanged' };
  const stored = await writePreservationFile(path.join(directory, 'observation.json'), json(value));
  await writePreservationFile(path.join(directory, 'observation.sha256'), Buffer.from(stored.sha256 + '  observation.json\n'));
  return { proof: stored, observation: value };
}
/** Create/start exactly the pinned project once. No image builds/pulls, recreation, explicit cleanup or retry. */
async function invokeStartup(plan: DeploymentStartupPlan, journal: string, runtimeDirectory: string, signal: AbortSignal) {
  const scope = AbortSignal.any([signal, AbortSignal.timeout((plan.waitSeconds + 180) * 1000)]); scope.throwIfAborted();
  const environment = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith('COMPOSE_')));
  const child = spawn('docker', ['--context', plan.dockerContext, 'compose', '--project-name', plan.projectName, '--project-directory', runtimeDirectory,
    '--env-file', path.join(journal, 'empty.env'), '--file', path.join(journal, 'compose.json'), 'up', '--detach', '--no-build', '--pull', 'never', '--no-recreate', '--wait', '--wait-timeout', String(plan.waitSeconds)],
    { cwd: journal, env: environment, shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let bad = false, closed = false, stdout = 0, stderr = 0, timer: ReturnType<typeof setTimeout> | undefined;
  const completed = new Promise<number | null>(resolve => child.once('close', code => { closed = true; resolve(code); }));
  const stop = () => { bad = true; if (!closed) child.kill('SIGTERM'); child.stdout.destroy(); child.stderr.destroy();
    if (!closed && !timer) { timer = setTimeout(() => { if (!closed) child.kill('SIGKILL'); }, 1000); timer.unref(); } };
  child.on('error', stop); child.stdout.on('error', stop); child.stderr.on('error', stop);
  child.stdout.on('data', (part: Buffer) => { stdout += part.length; if (stdout > limits.outputBytes) stop(); });
  child.stderr.on('data', (part: Buffer) => { stderr += part.length; if (stderr > limits.outputBytes) stop(); });
  scope.addEventListener('abort', stop, { once: true }); if (scope.aborted) stop();
  try { const exitCode = await completed; return { cliCompleted: !bad && !scope.aborted && exitCode === 0, exitCode, error: scope.aborted ? 'interrupted' as const : bad || exitCode !== 0 ? 'unavailable' as const : null }; }
  finally { scope.removeEventListener('abort', stop); if (timer) clearTimeout(timer); }
}
export async function startDeployment(options: { requestFile: string; requestSha256: string; output: string; confirmedStopped: boolean; localBindHost: boolean;
  exclusiveProjectWriter: boolean; signal: AbortSignal; onAttempt?: (value: { directory: string; operationId: string; attemptSha256: string }) => void | Promise<void>;
  beforeWrite?: (value: { directory: string; plan: DeploymentStartupPlan; attemptSha256: string; signal: AbortSignal }) => Promise<void> }) {
  if (!options.confirmedStopped || !options.localBindHost || !options.exclusiveProjectWriter || !preservationHash(options.requestSha256)) fail('Exact request pin, stopped target, local bind host and exclusive project-writer declarations are required');
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]), requestFile = path.resolve(options.requestFile);
  const raw = await readPreservationFile(requestFile, limits.requestBytes, signal, true), request = parse(raw.bytes);
  if (raw.proof.sha256 !== options.requestSha256 || !isDeploymentStartupRequest(request)) return fail('Startup request bytes or schema disagree with the selected pin');
  const runtimeDirectory = path.resolve(path.dirname(requestFile), request.runtime.directory), runtimeRequestFile = path.resolve(path.dirname(requestFile), request.runtimeRequest.file);
  const runtimeOptions = { requestFile: runtimeRequestFile, requestSha256: request.runtimeRequest.sha256, directory: runtimeDirectory,
    manifestSha256: request.runtime.manifestSha256, confirmedStopped: true, localBindHost: true, signal };
  const verified = await verifyInstallationRuntime(runtimeOptions);
  const runtimeRaw = await readPreservationFile(runtimeRequestFile, limits.requestBytes, signal, true), runtimeRequest = parse(runtimeRaw.bytes);
  if (runtimeRaw.proof.sha256 !== request.runtimeRequest.sha256 || !isInstallationRuntimeRequest(runtimeRequest)) return fail();
  const directory = await reservePreservationOutput(options.output, [requestFile, runtimeRequestFile, runtimeDirectory, verified.runtime.installation.directory,
    ...verified.runtime.externalMounts.filter(m => m.kind !== 'external-volume').map(m => m.source)]);
  await writePreservationFile(path.join(directory, 'request.json'), raw.bytes);
  await writePreservationFile(path.join(directory, 'runtime-request.json'), runtimeRaw.bytes);
  const runtimeManifest = await readPreservationFile(path.join(runtimeDirectory, 'runtime.json'), limits.metadataBytes, signal, true);
  if (runtimeManifest.proof.sha256 !== request.runtime.manifestSha256) fail('Selected runtime manifest changed');
  await writePreservationFile(path.join(directory, 'runtime-manifest.json'), runtimeManifest.bytes);
  const preflight = await checkInstallationRuntime({ ...runtimeOptions, output: path.join(directory, 'preflight') });
  if (!preflight.check.selectedConfigurationConfirmed) fail('Native before-start configuration/image scope was not confirmed; no startup requested');
  for (const [file, expected] of [['compose.json', verified.runtime.compose], ['empty.env', verified.runtime.emptyEnvironment]] as const) {
    const source = await readPreservationFile(path.join(runtimeDirectory, file), limits.metadataBytes, signal, true); if (!equal(source.proof, expected)) fail();
    await writePreservationFile(path.join(directory, file), source.bytes);
  }
  const completedServices = new Set(runtimeRequest.services.flatMap(s => s.dependsOn).filter(d => d.condition === 'service_completed_successfully').map(d => d.service));
  const preflightProof = (await readPreservationFile(path.join(directory, 'preflight/check.json'), limits.metadataBytes, signal)).proof;
  if (preflightProof.sha256 !== preflight.sha256) fail('Preflight record changed before the attempt');
  const plan: DeploymentStartupPlan = { schemaVersion: 'sodpub-deployment-startup-attempt-1', operationId: randomUUID(), startedAt: new Date().toISOString(), version: SODPUB_VERSION,
    collector: { node: process.version, platform: process.platform, arch: process.arch, executionMode: path.extname(import.meta.filename) === '.ts' ? 'typescript-source' : 'compiled-js' },
    request: raw.proof, runtime: { manifestSha256: verified.manifestSha256, requestSha256: runtimeRaw.proof.sha256, runtimeId: verified.runtime.runtimeId, installationId: verified.runtime.installation.installationId },
    preflight: preflightProof,
    compose: verified.runtime.compose, emptyEnvironment: verified.runtime.emptyEnvironment, dockerContext: verified.runtime.dockerContext, expectedEngineId: verified.runtime.expectedEngineId,
    projectName: verified.runtime.projectName, actor: request.actor, rationale: request.rationale, waitSeconds: request.waitSeconds,
    services: verified.runtime.services.map(s => ({ name: s.name, role: s.role, image: s.image, expectation: completedServices.has(s.name) ? 'completed-zero' : 'running' })), originalGaps: verified.runtime.originalGaps,
    scope: { newProject: true, exclusiveProjectWriter: true, localBindHost: true, stoppedBeforeStart: true, builds: false, pulls: false, automaticRetry: false, automaticCleanup: false, externalState: 'not-restored', signature: 'none' } };
  if (!isDeploymentStartupPlan(plan)) fail();
  const attempt = await writePreservationFile(path.join(directory, 'attempt.json'), json(plan)); await writePreservationFile(path.join(directory, 'attempt.sha256'), Buffer.from(attempt.sha256 + '  attempt.json\n'));
  const result: DeploymentStartupResult = { schemaVersion: 'sodpub-deployment-startup-result-1', operationId: plan.operationId, finishedAt: plan.startedAt, attempt,
    outcome: 'not-attempted', state: 'incomplete', writeBoundary: null, cliCompleted: false, exitCode: null, after: null, observedReady: false, error: null };
  try {
    await options.onAttempt?.({ directory, operationId: plan.operationId, attemptSha256: attempt.sha256 });
    const before = await engine(plan, signal), resources = await observeDeploymentProject(plan.dockerContext, plan.projectName, signal);
    if (!empty(resources)) fail('Selected project already has observed resources; no startup requested');
    // Trusted replacement admission runs before all ordinary final first-start checks. It cannot bypass them.
    await options.beforeWrite?.({ directory, plan: structuredClone(plan), attemptSha256: attempt.sha256, signal });
    await verifyInstallationRuntime(runtimeOptions); await recipeFiles(directory, plan, signal);
    await pinnedPlan(directory, attempt.sha256, signal);
    if (!equal((await readPreservationFile(requestFile, limits.requestBytes, signal)).proof, raw.proof)) fail('Startup request changed');
    const last = await engine(plan, signal), lastResources = await observeDeploymentProject(plan.dockerContext, plan.projectName, signal);
    if (!equal(before, last) || !empty(lastResources)) fail('Selected project/daemon changed before startup');
    result.writeBoundary = await writePreservationFile(path.join(directory, 'write-start.json'), json({ schemaVersion: 'sodpub-deployment-startup-write-1', operationId: plan.operationId, attemptSha256: attempt.sha256,
      at: new Date().toISOString(), engine: last, project: lastResources, compose: plan.compose, emptyEnvironment: plan.emptyEnvironment }));
    result.outcome = 'effect-unconfirmed';
    const invoked = await invokeStartup(plan, directory, runtimeDirectory, signal); result.cliCompleted = invoked.cliCompleted; result.exitCode = invoked.exitCode; result.error = invoked.error;
    if (invoked.cliCompleted) result.outcome = 'command-completed';
    if (!signal.aborted) {
      await mkdir(path.join(directory, 'after'), { mode: 0o700 });
      const current = await observeProject(plan, attempt.sha256, directory, path.join(directory, 'after'), signal); result.after = current.proof; result.observedReady = current.observation.selectedServicesConfirmed;
      if (current.observation.error && result.error === null) result.error = current.observation.error;
    }
    result.state = result.cliCompleted && result.observedReady && result.error === null ? 'started-observed' : 'incomplete';
  } catch { result.error = errorKind(signal); }
  result.finishedAt = new Date().toISOString(); if (!isDeploymentStartupResult(result, plan)) fail('Startup result contract failed; retain partial private journal');
  const stored = await writePreservationFile(path.join(directory, 'result.json'), json(result)); await writePreservationFile(path.join(directory, 'result.sha256'), Buffer.from(stored.sha256 + '  result.json\n'));
  return { directory, attemptSha256: attempt.sha256, resultSha256: stored.sha256, plan, result };
}
async function pinnedPlan(directory: string, sha256: string, signal: AbortSignal) {
  if (!preservationHash(sha256)) fail('An exact startup attempt pin is required');
  const raw = await readPreservationFile(path.join(directory, 'attempt.json'), limits.metadataBytes, signal, true), plan = parse(raw.bytes);
  if (raw.proof.sha256 !== sha256 || !isDeploymentStartupPlan(plan)) return fail();
  const requestRaw = await readPreservationFile(path.join(directory, 'request.json'), limits.requestBytes, signal, true), request = parse(requestRaw.bytes);
  if (!equal(requestRaw.proof, plan.request) || !isDeploymentStartupRequest(request) || request.runtime.manifestSha256 !== plan.runtime.manifestSha256
    || request.runtimeRequest.sha256 !== plan.runtime.requestSha256 || request.actor !== plan.actor || request.rationale !== plan.rationale || request.waitSeconds !== plan.waitSeconds) fail();
  const runtimeRaw = await readPreservationFile(path.join(directory, 'runtime-request.json'), limits.requestBytes, signal, true), runtimeRequest = parse(runtimeRaw.bytes);
  if (runtimeRaw.proof.sha256 !== plan.runtime.requestSha256 || !isInstallationRuntimeRequest(runtimeRequest) || runtimeRequest.dockerContext !== plan.dockerContext
    || runtimeRequest.expectedEngineId !== plan.expectedEngineId || runtimeRequest.projectName !== plan.projectName) fail('Retained runtime request binding differs');
  const completed = new Set(runtimeRequest.services.flatMap(s => s.dependsOn).filter(d => d.condition === 'service_completed_successfully').map(d => d.service));
  if (!equal(plan.services.map(s => ({ name: s.name, role: s.role, imageId: s.image.id, expectation: s.expectation })),
    runtimeRequest.services.map(s => ({ name: s.name, role: s.role, imageId: s.imageId, expectation: completed.has(s.name) ? 'completed-zero' : 'running' })))) fail('Retained service expectations differ');
  const runtimeManifestRaw = await readPreservationFile(path.join(directory, 'runtime-manifest.json'), limits.metadataBytes, signal, true), runtime = parse(runtimeManifestRaw.bytes);
  if (runtimeManifestRaw.proof.sha256 !== plan.runtime.manifestSha256 || !object(runtime) || runtime.schemaVersion !== 'sodpub-installation-runtime-1' || runtime.runtimeId !== plan.runtime.runtimeId
    || !object(runtime.installation) || runtime.installation.installationId !== plan.runtime.installationId || !equal(runtime.request, runtimeRaw.proof)
    || runtime.dockerContext !== plan.dockerContext || runtime.expectedEngineId !== plan.expectedEngineId || runtime.projectName !== plan.projectName
    || !equal(runtime.compose, plan.compose) || !equal(runtime.emptyEnvironment, plan.emptyEnvironment) || !Array.isArray(runtime.services)
    || !equal(runtime.services.map(s => object(s) ? { name: s.name, role: s.role, image: s.image } : null), plan.services.map(s => ({ name: s.name, role: s.role, image: s.image })))
    || !equal(runtime.originalGaps, plan.originalGaps)) fail('Retained runtime manifest binding differs');
  const checksum = await readPreservationFile(path.join(directory, 'attempt.sha256'), 128, signal, true);
  if (checksum.bytes.toString('utf8') !== sha256 + '  attempt.json\n') fail();
  await recipeFiles(directory, plan, signal);
  const preflight = await readPreservationFile(path.join(directory, 'preflight/check.json'), limits.metadataBytes, signal, true), check = parse(preflight.bytes);
  if (!equal(preflight.proof, plan.preflight) || !object(check) || check.schemaVersion !== 'sodpub-installation-runtime-check-1' || check.runtimeId !== plan.runtime.runtimeId
    || check.runtimeManifestSha256 !== plan.runtime.manifestSha256 || check.selectedConfigurationConfirmed !== true || !isDeploymentEngine(check.engineBefore) || !isDeploymentEngine(check.engineAfter)
    || check.engineBefore.id !== plan.expectedEngineId || !equal(check.engineBefore, check.engineAfter) || check.nativeModelMatches !== true || check.error !== null
    || !object(check.request) || check.request.sha256 !== plan.runtime.requestSha256 || check.expectedServices !== plan.services.length
    || !equal(check.images, plan.services.map(s => ({ service: s.name, imageId: s.image.id, state: 'matched' })))) fail('Retained preflight binding differs');
  const preflightChecksum = await readPreservationFile(path.join(directory, 'preflight/check.sha256'), 128, signal, true);
  if (preflightChecksum.bytes.toString('utf8') !== plan.preflight.sha256 + '  check.json\n') fail();
  await recordedFile(path.join(directory, 'preflight/native-compose.json'), check.nativeConfiguration, signal);
  const version = parse((await recordedFile(path.join(directory, 'preflight/compose-version.json'), check.composeVersionProof, signal)).bytes);
  if (!object(version) || version.version !== check.composeVersion || typeof check.composeVersion !== 'string') fail('Retained native version binding differs');
  return { plan, proof: raw.proof };
}
/** Retained admission/recipe only; an absent or torn later result cannot prove or disprove startup. No live data access. */
export async function inspectDeploymentStartupPlan(options: { directory: string; attemptSha256: string; signal: AbortSignal }) {
  const directory = await runtimeDirectory(options.directory);
  return { directory, ...await pinnedPlan(directory, options.attemptSha256, options.signal) };
}
export async function inspectDeploymentStartup(options: { directory: string; attemptSha256: string; resultSha256?: string; signal: AbortSignal }) {
  const directory = path.resolve(options.directory), checked = await pinnedPlan(directory, options.attemptSha256, options.signal); let raw;
  try { raw = await readPreservationFile(path.join(directory, 'result.json'), limits.metadataBytes, options.signal, true); }
  catch (error) { options.signal.throwIfAborted(); try { await lstat(path.join(directory, 'result.json')); } catch (missing) { if ((missing as NodeJS.ErrnoException).code === 'ENOENT' && options.resultSha256 === undefined)
    return { plan: checked.plan, result: null, state: 'no-final-result', resultPin: 'not-provided', attemptSha256: checked.proof.sha256, resultSha256: null }; } throw error; }
  const result = parse(raw.bytes);
  if (!isDeploymentStartupResult(result, checked.plan) || !equal(result.attempt, checked.proof) || options.resultSha256 !== undefined && (!preservationHash(options.resultSha256) || raw.proof.sha256 !== options.resultSha256)) fail();
  const checksum = await readPreservationFile(path.join(directory, 'result.sha256'), 128, options.signal, true);
  if (checksum.bytes.toString('utf8') !== raw.proof.sha256 + '  result.json\n') fail();
  if (result.writeBoundary) {
    const start = await readPreservationFile(path.join(directory, 'write-start.json'), limits.metadataBytes, options.signal, true), value = parse(start.bytes);
    if (!equal(start.proof, result.writeBoundary) || !object(value) || value.schemaVersion !== 'sodpub-deployment-startup-write-1' || value.operationId !== checked.plan.operationId
      || value.attemptSha256 !== checked.proof.sha256 || !isDeploymentEngine(value.engine) || value.engine.id !== checked.plan.expectedEngineId || !isStartupResources(value.project) || !empty(value.project)
      || !equal(value.compose, checked.plan.compose) || !equal(value.emptyEnvironment, checked.plan.emptyEnvironment)) fail('Write-boundary evidence differs');
  }
  if (result.after) {
    const after = await readPreservationFile(path.join(directory, 'after/observation.json'), limits.metadataBytes, options.signal, true), value = parse(after.bytes);
    if (!equal(after.proof, result.after) || !object(value) || value.schemaVersion !== 'sodpub-deployment-startup-observation-1' || value.operationId !== checked.plan.operationId
      || value.attemptSha256 !== checked.proof.sha256 || value.selectedServicesConfirmed !== result.observedReady
      || !(value.resourcesBefore === null || isStartupResources(value.resourcesBefore)) || !(value.resourcesAfter === null || isStartupResources(value.resourcesAfter))
      || !(value.engineBefore === null || isDeploymentEngine(value.engineBefore)) || !(value.engineAfter === null || isDeploymentEngine(value.engineAfter))
      || ![null, 'unavailable', 'interrupted'].includes(value.error as null | string) || !equal(value.originalGaps, checked.plan.originalGaps)) fail();
    if (value.capture !== null) {
      if (!object(value.capture) || !preservationHash(value.capture.sha256)) fail();
      const captured = await inspectDeployment({ manifestFile: path.join(directory, 'after/capture/capture.json'), manifestSha256: value.capture.sha256, signal: options.signal });
      const observed = captured.observation;
      if (observed.installationId !== checked.plan.runtime.installationId || observed.request.dockerContext !== checked.plan.dockerContext || observed.containers.length !== checked.plan.services.length
        || observed.containers.some((row, index) => row.selection.id !== checked.plan.services[index].name || row.selection.component !== (checked.plan.services[index].role === 'dependency' ? 'external' : checked.plan.services[index].role)
          || row.selection.compose?.project !== checked.plan.projectName || row.selection.compose.service !== checked.plan.services[index].name)) fail('Capture selection binding differs');
      const retainedRequest = await readPreservationFile(path.join(directory, 'after/deployment-request.json'), limits.requestBytes, options.signal, true);
      if (!equal(retainedRequest.proof, observed.request.proof)) fail();
      const expected = selectedState(checked.plan, observed, value.resourcesBefore, value.resourcesAfter);
      if (value.observed !== null && !equal(value.observed, expected)) fail('Observation summary disagrees with retained capture');
      if (value.selectedServicesConfirmed === true && (value.error !== null || !expected.allServicesReady || value.observed === null || value.engineBefore === null || value.engineAfter === null
        || value.engineBefore.id !== checked.plan.expectedEngineId || !equal(value.engineBefore, value.engineAfter) || observed.engine.stable !== true || observed.engine.after?.id !== checked.plan.expectedEngineId)) fail();
    } else if (value.observed !== null || value.selectedServicesConfirmed === true) fail();
    const afterChecksum = await readPreservationFile(path.join(directory, 'after/observation.sha256'), 128, options.signal, true);
    if (afterChecksum.bytes.toString('utf8') !== result.after.sha256 + '  observation.json\n') fail();
  }
  if (!equal((await readPreservationFile(path.join(directory, 'attempt.json'), limits.metadataBytes, options.signal)).proof, checked.proof)
    || !equal((await readPreservationFile(path.join(directory, 'result.json'), limits.metadataBytes, options.signal)).proof, raw.proof)) fail('Startup journal changed during inspection');
  return { plan: checked.plan, result, state: 'recorded-result', resultPin: options.resultSha256 ? 'matched' : 'not-provided', attemptSha256: checked.proof.sha256, resultSha256: raw.proof.sha256 };
}
/** Current read-only observation works after data starts changing; it never invokes before-start restoration checks or up again. */
export async function observeDeploymentStartup(options: { directory: string; attemptSha256: string; output: string; signal: AbortSignal }) {
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]), directory = path.resolve(options.directory), checked = await pinnedPlan(directory, options.attemptSha256, signal);
  return collectStartupProjectObservation({ plan: checked.plan, attemptSha256: checked.proof.sha256, recipeDirectory: directory, output: options.output, signal });
}

/** Lexical exclusion only: saved mount sources are never opened. Protect active AND cleanly stopped data from journal pollution. */
export async function assertStartupOutputDisjoint(recipeDirectory: string, plan: DeploymentStartupPlan, output: string, signal: AbortSignal) {
  const raw = await readPreservationFile(path.join(recipeDirectory, 'compose.json'), limits.metadataBytes, signal, true);
  if (!equal(raw.proof, plan.compose)) fail('Pinned recipe differs');
  const value = parse(raw.bytes); if (!object(value) || !object(value.services)) fail('Pinned recipe structure differs');
  const destination = path.resolve(output);
  const contains = (parent: string, child: string) => { const relative = path.relative(parent, child); return relative === '' || relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative); };
  for (const service of Object.values(value.services)) {
    if (!object(service) || service.volumes !== undefined && !Array.isArray(service.volumes)) fail();
    for (const mount of service.volumes as unknown[] | undefined ?? []) {
      if (!object(mount) || mount.type !== 'bind') continue;
      if (typeof mount.source !== 'string') fail();
      const source = mount.source.replace(/\$\$/g, '$');
      if (path.isAbsolute(source) && (contains(path.resolve(source), destination) || contains(destination, path.resolve(source)))) fail('Observation/journal output overlaps a pinned runtime bind source');
    }
  }
}

/** Internal operator reuse with already pinned parent inputs; no data restore, first-start check or mutation. */
export async function collectStartupProjectObservation(options: { plan: DeploymentStartupPlan; attemptSha256: string; recipeDirectory: string; output: string; signal: AbortSignal }) {
  if (!isDeploymentStartupPlan(options.plan) || !preservationHash(options.attemptSha256)) fail('A checked startup plan and exact parent pin are required');
  const recipeDirectory = path.resolve(options.recipeDirectory); await assertStartupOutputDisjoint(recipeDirectory, options.plan, options.output, options.signal);
  const output = await reservePreservationOutput(options.output, [recipeDirectory]);
  const observed = await observeProject(options.plan, options.attemptSha256, recipeDirectory, output, options.signal);
  return { directory: output, sha256: observed.proof.sha256, proof: observed.proof, observation: observed.observation };
}
