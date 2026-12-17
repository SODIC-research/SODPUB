import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { lstat, mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import path from 'node:path';
import { SODPUB_VERSION, DEPLOYMENT_LIFECYCLE_LIMITS as limits, isDeploymentLifecycleRequest, isDeploymentLifecycleResult, isDeploymentLifecycleRow,
  isDeploymentStartupPlan, isInstallationRuntimeRequest, isDeploymentEngine, isStartupResources, preservationHash, preservationText, immutableImportedImageMatches,
  type DeploymentLifecycleRequest, type DeploymentLifecycleResult, type DeploymentLifecycleRow, type DeploymentStartupPlan, type InstallationRuntimeRequest,
  type DeploymentContainer, type StartupResources, type PreservationProof } from '@sodpub/core';
import { observeDeploymentContainer, observeDeploymentEngine, observeDeploymentProject } from '../../../packages/core/dist/deploymentDocker.js';
import { inspectDeployment } from '../../../packages/core/dist/deploymentObservation.js';
import { inspectDeploymentStartup, collectStartupProjectObservation, assertStartupOutputDisjoint } from './deploymentStartup.js';
import { InstallationPreservationError, readPreservationFile, writePreservationFile, reservePreservationOutput } from './installationPreservationFiles.js';

const json = (v: unknown) => Buffer.from(JSON.stringify(v, null, 2) + '\n');
const parse = (v: Uint8Array): unknown => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(v));
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
function fail(message = 'Lifecycle input, container binding or retained evidence differs'): never { throw new InstallationPreservationError(message); }
const kind = (signal: AbortSignal) => signal.aborted ? 'interrupted' as const : 'unavailable' as const;
type Metadata = { operationId: string; startedAt: string; version: string; collector: { node: string; platform: string; arch: string; executionMode: 'compiled-js' | 'typescript-source' } };
function orderServices(runtime: InstallationRuntimeRequest, action: DeploymentLifecycleRequest['action']) {
  const remaining = new Map(runtime.services.map(s => [s.name, s])), names: string[] = [];
  const priority = { dependency: 0, api: 1, worker: 2, frontend: 3, monitor: 4 };
  while (remaining.size) {
    const ready = [...remaining.values()].filter(s => s.dependsOn.every(d => !remaining.has(d.service))).sort((a, b) => priority[a.role] - priority[b.role] || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    if (!ready.length) fail('Runtime dependency graph is cyclic');
    const next = ready[0]; names.push(next.name); remaining.delete(next.name);
  }
  return action === 'stop' ? names.reverse() : names;
}
function makePlan(request: DeploymentLifecycleRequest, requestProof: PreservationProof, parent: DeploymentStartupPlan, parentProof: PreservationProof,
  runtime: InstallationRuntimeRequest, runtimeProof: PreservationProof, before: PreservationProof, metadata: Metadata) {
  if (request.bindings.length !== parent.services.length || parent.services.some(s => !request.bindings.some(b => b.service === s.name))) fail('Explicit full container bindings are required');
  if (runtime.dockerContext !== parent.dockerContext || runtime.expectedEngineId !== parent.expectedEngineId || runtime.projectName !== parent.projectName
    || !equal(runtime.services.map(s => ({ name: s.name, role: s.role, imageId: s.imageId })), parent.services.map(s => ({ name: s.name, role: s.role, imageId: s.image.id })))) fail();
  const completed = new Set(runtime.services.flatMap(s => s.dependsOn).filter(d => d.condition === 'service_completed_successfully').map(d => d.service));
  if (parent.services.some(s => s.expectation !== (completed.has(s.name) ? 'completed-zero' : 'running'))) fail('Parent lifecycle expectations differ from the retained runtime');
  if (request.action === 'stop' && request.waitSeconds < runtime.services.find(s => s.role === 'api')!.stopGraceSeconds + 5) fail('The stop observation deadline must cover the API grace period plus five seconds');
  const order = orderServices(runtime, request.action);
  return { schemaVersion: 'sodpub-deployment-lifecycle-attempt-1' as const, ...metadata, request: requestProof, parent: parentProof, runtimeRequest: runtimeProof, before,
    action: request.action, actor: request.actor, rationale: request.rationale, waitSeconds: request.waitSeconds, leaveMonitorUnchanged: request.leaveMonitorUnchanged,
    bindings: order.map(service => request.bindings.find(b => b.service === service)!), dockerContext: parent.dockerContext, expectedEngineId: parent.expectedEngineId, projectName: parent.projectName,
    originalGaps: parent.originalGaps, scope: { containers: 'explicit-exact-ids', stop: 'native-stop-without-daemon-kill-timeout', resume: 'existing-long-running-containers-only',
      cleanup: false, recreation: false, automaticRetry: false, ownershipRecovery: false, externalState: 'not-restored', signature: 'none' } };
}
type Plan = ReturnType<typeof makePlan>;
const kept = (plan: Plan, parent: DeploymentStartupPlan, name: string) => {
  const s = parent.services.find(s => s.name === name)!; return s.expectation === 'completed-zero' || plan.leaveMonitorUnchanged && s.role === 'monitor';
};
function desired(plan: Plan, parent: DeploymentStartupPlan, name: string, container: DeploymentContainer) {
  const selected = parent.services.find(s => s.name === name)!, state = container.state;
  if (state.paused || state.restarting || state.dead || state.oomKilled) return false;
  if (selected.expectation === 'completed-zero') return !state.running && state.status === 'exited' && state.exitCode === 0;
  if (plan.action === 'stop') return !state.running && state.status === 'exited' && (selected.role !== 'api' || state.exitCode === 0);
  return state.running && state.status === 'running' && (state.health === 'none' || state.health === 'healthy');
}
function identity(parent: DeploymentStartupPlan, binding: { service: string; containerId: string }, container: DeploymentContainer) {
  const selected = parent.services.find(s => s.name === binding.service)!;
  if (container.id !== binding.containerId || container.imageId !== selected.image.id || container.compose.project !== parent.projectName || container.compose.service !== binding.service) fail('Live container identity differs');
}
async function checkedSnapshot(directory: string, expected: PreservationProof, parent: DeploymentStartupPlan, parentSha256: string,
  bindings: Plan['bindings'], signal: AbortSignal) {
  const raw = await readPreservationFile(path.join(directory, 'observation.json'), limits.metadataBytes, signal, true), value = parse(raw.bytes);
  if (!equal(raw.proof, expected) || !object(value) || value.schemaVersion !== 'sodpub-deployment-startup-observation-1' || value.operationId !== parent.operationId || value.attemptSha256 !== parentSha256
    || value.error !== null || !isDeploymentEngine(value.engineBefore) || !isDeploymentEngine(value.engineAfter) || value.engineBefore.id !== parent.expectedEngineId || !equal(value.engineBefore, value.engineAfter)
    || !isStartupResources(value.resourcesBefore) || !isStartupResources(value.resourcesAfter) || !equal(value.resourcesBefore, value.resourcesAfter)
    || !equal(value.resourcesAfter.containers, bindings.map(b => b.containerId).sort()) || !object(value.capture) || !preservationHash(value.capture.sha256)) return fail('Current selected-project snapshot is unconfirmed');
  const checksum = await readPreservationFile(path.join(directory, 'observation.sha256'), 128, signal, true);
  if (checksum.bytes.toString('utf8') !== expected.sha256 + '  observation.json\n') fail();
  const captured = (await inspectDeployment({ manifestFile: path.join(directory, 'capture/capture.json'), manifestSha256: value.capture.sha256, signal })).observation;
  if (captured.installationId !== parent.runtime.installationId || captured.request.dockerContext !== parent.dockerContext || captured.engine.stable !== true
    || captured.engine.after?.id !== parent.expectedEngineId || captured.containers.length !== bindings.length) fail();
  const retainedRequest = await readPreservationFile(path.join(directory, 'deployment-request.json'), limits.requestBytes, signal);
  if (!equal(retainedRequest.proof, captured.request.proof)) fail();
  const containers = new Map<string, DeploymentContainer>();
  for (const binding of bindings) {
    const selected = parent.services.find(s => s.name === binding.service)!, row = captured.containers.find(r => r.selection.id === binding.service);
    if (!row?.before || !row.after || !row.image || !equal(row.before, row.after) || !immutableImportedImageMatches(row.image, selected.image)) fail('Container image/state snapshot is unstable or unavailable');
    identity(parent, binding, row.before); identity(parent, binding, row.after); containers.set(binding.service, row.after);
    if (selected.expectation === 'completed-zero' && (row.after.state.running || row.after.state.status !== 'exited' || row.after.state.exitCode !== 0)) fail('A one-shot dependency is not confirmed complete; it will not be repeated');
  }
  return { resources: value.resourcesAfter, containers, engine: value.engineAfter, proof: raw.proof };
}
async function live(plan: Plan, parent: DeploymentStartupPlan, binding: Plan['bindings'][number], resources: StartupResources, signal: AbortSignal) {
  const engine = await observeDeploymentEngine(plan.dockerContext, signal); if (engine.id !== plan.expectedEngineId) fail('Selected daemon changed');
  const project = await observeDeploymentProject(plan.dockerContext, plan.projectName, signal); if (!equal(project, resources)) fail('Project resources changed');
  const container = await observeDeploymentContainer(plan.dockerContext, binding.containerId, signal); identity(parent, binding, container);
  return { container, engine, project };
}
async function waitDesired(plan: Plan, parent: DeploymentStartupPlan, binding: Plan['bindings'][number], resources: StartupResources, signal: AbortSignal) {
  const scope = AbortSignal.any([signal, AbortSignal.timeout(plan.waitSeconds * 1000)]);
  for (;;) {
    scope.throwIfAborted(); const found = await live(plan, parent, binding, resources, scope);
    if (desired(plan, parent, binding.service, found.container)) return found.container;
    if (plan.action === 'stop' && !found.container.state.running && found.container.state.status === 'exited') fail('Stopped API process did not establish the required zero exit; inspect ownership before any restart');
    if (plan.action === 'resume' && !found.container.state.running && found.container.state.status === 'exited') fail('Resumed container exited before availability was established');
    await delay(1000, undefined, { signal: scope });
  }
}
async function nativeAction(plan: Plan, id: string, signal: AbortSignal) {
  const scope = AbortSignal.any([signal, AbortSignal.timeout(plan.waitSeconds * 1000)]); scope.throwIfAborted();
  const command = plan.action === 'stop' ? ['container', 'stop', '--timeout', '-1', id] : ['container', 'start', id];
  const child = spawn('docker', ['--context', plan.dockerContext, ...command], { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let failed = false, closed = false, stdout = 0, stderr = 0, timer: ReturnType<typeof setTimeout> | undefined;
  const completed = new Promise<number | null>(resolve => child.once('close', code => { closed = true; resolve(code); }));
  const stop = () => { failed = true; if (!closed) child.kill('SIGTERM'); child.stdout.destroy(); child.stderr.destroy();
    if (!closed && !timer) { timer = setTimeout(() => { if (!closed) child.kill('SIGKILL'); }, 1000); timer.unref(); } };
  child.on('error', stop); child.stdout.on('error', stop); child.stderr.on('error', stop);
  child.stdout.on('data', (part: Buffer) => { stdout += part.length; if (stdout > limits.outputBytes) stop(); });
  child.stderr.on('data', (part: Buffer) => { stderr += part.length; if (stderr > limits.outputBytes) stop(); });
  scope.addEventListener('abort', stop, { once: true }); if (scope.aborted) stop();
  try { const exitCode = await completed; return { cliCompleted: !failed && !scope.aborted && exitCode === 0, exitCode }; }
  finally { scope.removeEventListener('abort', stop); if (timer) clearTimeout(timer); }
}
const stepFile = (directory: string, index: number, phase: 'start' | 'end') => path.join(directory, 'steps', String(index).padStart(2, '0') + '-' + phase + '.json');
async function endRow(directory: string, row: DeploymentLifecycleRow, attemptSha256: string) {
  row.end = await writePreservationFile(stepFile(directory, row.index, 'end'), json({ schemaVersion: 'sodpub-deployment-lifecycle-step-1', attemptSha256, row: { ...row, end: null } }));
}
export async function changeDeploymentLifecycle(options: { requestFile: string; requestSha256: string; output: string; expectedAction: 'stop' | 'resume'; exclusiveProjectWriter: boolean; externalApiProcessesStopped: boolean;
  signal: AbortSignal; onAttempt?: (v: { directory: string; operationId: string; attemptSha256: string }) => void | Promise<void> }) {
  if (!options.exclusiveProjectWriter || !options.externalApiProcessesStopped || !preservationHash(options.requestSha256)) fail('Exact request pin, exclusive project writer and stopped external API/maintenance processes are required');
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]), requestFile = path.resolve(options.requestFile);
  const raw = await readPreservationFile(requestFile, limits.requestBytes, signal, true), request = parse(raw.bytes);
  if (raw.proof.sha256 !== options.requestSha256 || !isDeploymentLifecycleRequest(request) || request.action !== options.expectedAction) return fail('Lifecycle request bytes, action or schema disagree with the explicit command/pin');
  const parentDirectory = path.resolve(path.dirname(requestFile), request.startup.directory), inspected = await inspectDeploymentStartup({ directory: parentDirectory, attemptSha256: request.startup.attemptSha256, signal });
  const parent = inspected.plan, parentRaw = await readPreservationFile(path.join(parentDirectory, 'attempt.json'), limits.metadataBytes, signal, true);
  const runtimeRaw = await readPreservationFile(path.join(parentDirectory, 'runtime-request.json'), limits.requestBytes, signal, true), runtime = parse(runtimeRaw.bytes);
  if (parentRaw.proof.sha256 !== request.startup.attemptSha256 || runtimeRaw.proof.sha256 !== parent.runtime.requestSha256 || !isInstallationRuntimeRequest(runtime)) return fail();
  await assertStartupOutputDisjoint(parentDirectory, parent, options.output, signal);
  const directory = await reservePreservationOutput(options.output, [requestFile, parentDirectory]); await mkdir(path.join(directory, 'parent'), { mode: 0o700 }); await mkdir(path.join(directory, 'steps'), { mode: 0o700 });
  await writePreservationFile(path.join(directory, 'request.json'), raw.bytes);
  await writePreservationFile(path.join(directory, 'parent/attempt.json'), parentRaw.bytes); await writePreservationFile(path.join(directory, 'parent/runtime-request.json'), runtimeRaw.bytes);
  for (const [file, proof] of [['compose.json', parent.compose], ['empty.env', parent.emptyEnvironment]] as const) {
    const bytes = await readPreservationFile(path.join(parentDirectory, file), limits.metadataBytes, signal, true); if (!equal(bytes.proof, proof)) fail(); await writePreservationFile(path.join(directory, 'parent', file), bytes.bytes);
  }
  const current = await collectStartupProjectObservation({ plan: parent, attemptSha256: parentRaw.proof.sha256, recipeDirectory: path.join(directory, 'parent'), output: path.join(directory, 'before'), signal });
  const metadata: Metadata = { operationId: randomUUID(), startedAt: new Date().toISOString(), version: SODPUB_VERSION, collector: { node: process.version, platform: process.platform, arch: process.arch, executionMode: path.extname(import.meta.filename) === '.ts' ? 'typescript-source' : 'compiled-js' } };
  const plan = makePlan(request, raw.proof, parent, parentRaw.proof, runtime, runtimeRaw.proof, current.proof, metadata);
  const before = await checkedSnapshot(path.join(directory, 'before'), current.proof, parent, parentRaw.proof.sha256, plan.bindings, signal);
  const attempt = await writePreservationFile(path.join(directory, 'attempt.json'), json(plan)); await writePreservationFile(path.join(directory, 'attempt.sha256'), Buffer.from(attempt.sha256 + '  attempt.json\n'));
  const result: DeploymentLifecycleResult = { schemaVersion: 'sodpub-deployment-lifecycle-result-1', operationId: plan.operationId, finishedAt: plan.startedAt, attempt, state: 'incomplete',
    rows: plan.bindings.map((b, index) => ({ index, ...b, state: 'not-attempted', before: null, after: null, writeBoundary: null, end: null, cliCompleted: false, exitCode: null, error: null })), after: null, desiredStateObserved: false, error: null };
  try {
    await options.onAttempt?.({ directory, operationId: plan.operationId, attemptSha256: attempt.sha256 });
    await pinnedPlan(directory, attempt.sha256, signal);
    for (const row of result.rows) {
      signal.throwIfAborted();
      try {
        const first = await live(plan, parent, row, before.resources, signal); row.before = first.container;
        if (kept(plan, parent, row.service)) { row.state = 'kept'; row.after = first.container; }
        else if (desired(plan, parent, row.service, first.container)) { row.state = 'already-desired'; row.after = first.container; }
        else {
          if (first.container.state.paused || first.container.state.restarting || first.container.state.dead || plan.action === 'resume' && first.container.state.running) fail('Current state requires separate operator inspection');
          if (plan.action === 'stop' && !first.container.state.running) fail('Existing stopped state does not establish the required API exit; inspect ownership separately');
          if (plan.action === 'resume') for (const dependency of runtime.services.find(s => s.name === row.service)!.dependsOn) {
            const target = plan.bindings.find(b => b.service === dependency.service)!, state = (await live(plan, parent, target, before.resources, signal)).container.state;
            const ready = dependency.condition === 'service_completed_successfully' ? !state.running && state.status === 'exited' && state.exitCode === 0
              : state.running && !state.paused && !state.restarting && !state.dead && (dependency.condition !== 'service_healthy' || state.health === 'healthy');
            if (!ready) fail('A declared resume dependency is not ready');
          }
          if (!equal((await readPreservationFile(requestFile, limits.requestBytes, signal)).proof, raw.proof)) fail('Lifecycle request changed');
          const last = await live(plan, parent, row, before.resources, signal); if (!equal(last.container, first.container)) fail('Container changed before the lifecycle action');
          row.writeBoundary = await writePreservationFile(stepFile(directory, row.index, 'start'), json({ schemaVersion: 'sodpub-deployment-lifecycle-write-1', operationId: plan.operationId, attemptSha256: attempt.sha256,
            index: row.index, service: row.service, containerId: row.containerId, action: plan.action, at: new Date().toISOString(), engine: last.engine, project: last.project, before: last.container }));
          row.state = 'effect-unconfirmed';
          const invoked = await nativeAction(plan, row.containerId, signal); row.cliCompleted = invoked.cliCompleted; row.exitCode = invoked.exitCode;
          if (!invoked.cliCompleted) fail('Native lifecycle command completion is unconfirmed');
          row.after = await waitDesired(plan, parent, row, before.resources, signal); row.state = 'command-confirmed';
        }
        await endRow(directory, row, attempt.sha256);
      } catch {
        row.error = kind(signal); row.state = row.writeBoundary ? 'effect-unconfirmed' : 'not-attempted'; result.error = row.error;
        try { await endRow(directory, row, attempt.sha256); } catch { /* retain partial phase evidence */ } break;
      }
    }
    if (!signal.aborted) {
      const after = await collectStartupProjectObservation({ plan: parent, attemptSha256: parentRaw.proof.sha256, recipeDirectory: path.join(directory, 'parent'), output: path.join(directory, 'after'), signal }); result.after = after.proof;
      const checked = await checkedSnapshot(path.join(directory, 'after'), after.proof, parent, parentRaw.proof.sha256, plan.bindings, signal);
      result.desiredStateObserved = equal(before.resources, checked.resources) && plan.bindings.every(b => kept(plan, parent, b.service) || desired(plan, parent, b.service, checked.containers.get(b.service)!));
    }
    if (result.error === null && result.desiredStateObserved && result.rows.every(r => ['kept', 'already-desired', 'command-confirmed'].includes(r.state))) result.state = plan.action === 'stop' ? 'stopped-observed' : 'resumed-observed';
  } catch { result.error = kind(signal); }
  result.finishedAt = new Date().toISOString(); if (!isDeploymentLifecycleResult(result, plan.operationId, plan.bindings, plan.action)) fail('Lifecycle result contract failed; retain the partial journal');
  const stored = await writePreservationFile(path.join(directory, 'result.json'), json(result)); await writePreservationFile(path.join(directory, 'result.sha256'), Buffer.from(stored.sha256 + '  result.json\n'));
  return { directory, attemptSha256: attempt.sha256, resultSha256: stored.sha256, plan, result };
}
async function pinnedPlan(directory: string, sha256: string, signal: AbortSignal) {
  if (!preservationHash(sha256)) fail('An exact lifecycle attempt pin is required');
  const raw = await readPreservationFile(path.join(directory, 'attempt.json'), limits.metadataBytes, signal, true), value = parse(raw.bytes);
  if (raw.proof.sha256 !== sha256 || !object(value) || typeof value.operationId !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value.operationId)
    || !preservationText(value.startedAt, 40) || !Number.isFinite(Date.parse(value.startedAt)) || !preservationText(value.version, 40) || !object(value.collector) || Object.keys(value.collector).length !== 4
    || !['node', 'platform', 'arch'].every(k => preservationText((value.collector as Record<string, unknown>)[k], 40)) || !['compiled-js', 'typescript-source'].includes(String(value.collector.executionMode))) return fail();
  const requestRaw = await readPreservationFile(path.join(directory, 'request.json'), limits.requestBytes, signal, true), request = parse(requestRaw.bytes);
  const parentRaw = await readPreservationFile(path.join(directory, 'parent/attempt.json'), limits.metadataBytes, signal, true), parent = parse(parentRaw.bytes);
  const runtimeRaw = await readPreservationFile(path.join(directory, 'parent/runtime-request.json'), limits.requestBytes, signal, true), runtime = parse(runtimeRaw.bytes);
  if (!isDeploymentLifecycleRequest(request) || !isDeploymentStartupPlan(parent) || !isInstallationRuntimeRequest(runtime) || request.startup.attemptSha256 !== parentRaw.proof.sha256 || runtimeRaw.proof.sha256 !== parent.runtime.requestSha256) return fail();
  const before = (await readPreservationFile(path.join(directory, 'before/observation.json'), limits.metadataBytes, signal)).proof;
  const expected = makePlan(request, requestRaw.proof, parent, parentRaw.proof, runtime, runtimeRaw.proof, before, value as unknown as Metadata);
  if (!equal(value, expected)) fail('Lifecycle attempt does not match retained inputs');
  const checksum = await readPreservationFile(path.join(directory, 'attempt.sha256'), 128, signal, true); if (checksum.bytes.toString('utf8') !== sha256 + '  attempt.json\n') fail();
  for (const [file, proof] of [['compose.json', parent.compose], ['empty.env', parent.emptyEnvironment]] as const) if (!equal((await readPreservationFile(path.join(directory, 'parent', file), limits.metadataBytes, signal)).proof, proof)) fail();
  const snapshot = await checkedSnapshot(path.join(directory, 'before'), before, parent, parentRaw.proof.sha256, expected.bindings, signal);
  return { plan: expected, parent, parentProof: parentRaw.proof, runtime, proof: raw.proof, snapshot };
}
export async function inspectDeploymentLifecycle(options: { directory: string; attemptSha256: string; resultSha256?: string; signal: AbortSignal }) {
  const directory = path.resolve(options.directory), checked = await pinnedPlan(directory, options.attemptSha256, options.signal); let raw;
  try { raw = await readPreservationFile(path.join(directory, 'result.json'), limits.metadataBytes, options.signal, true); }
  catch (error) { options.signal.throwIfAborted(); try { await lstat(path.join(directory, 'result.json')); } catch (missing) { if ((missing as NodeJS.ErrnoException).code === 'ENOENT' && options.resultSha256 === undefined)
    return { plan: checked.plan, result: null, state: 'no-final-result', resultPin: 'not-provided', resultSha256: null }; } throw error; }
  const result = parse(raw.bytes); if (!isDeploymentLifecycleResult(result, checked.plan.operationId, checked.plan.bindings, checked.plan.action) || !equal(result.attempt, checked.proof)
    || options.resultSha256 !== undefined && (!preservationHash(options.resultSha256) || raw.proof.sha256 !== options.resultSha256)) fail();
  const checksum = await readPreservationFile(path.join(directory, 'result.sha256'), 128, options.signal, true); if (checksum.bytes.toString('utf8') !== raw.proof.sha256 + '  result.json\n') fail();
  for (const row of result.rows) {
    if (row.before) identity(checked.parent, row, row.before); if (row.after) identity(checked.parent, row, row.after);
    if (row.writeBoundary) {
      const start = await readPreservationFile(stepFile(directory, row.index, 'start'), limits.metadataBytes, options.signal, true), v = parse(start.bytes);
      if (!equal(start.proof, row.writeBoundary) || !object(v) || v.schemaVersion !== 'sodpub-deployment-lifecycle-write-1' || v.operationId !== checked.plan.operationId || v.attemptSha256 !== checked.proof.sha256
        || v.index !== row.index || v.service !== row.service || v.containerId !== row.containerId || v.action !== checked.plan.action || !equal(v.before, row.before)
        || !isDeploymentEngine(v.engine) || v.engine.id !== checked.plan.expectedEngineId || !equal(v.project, checked.snapshot.resources)) fail();
    }
    if (row.end) {
      const end = await readPreservationFile(stepFile(directory, row.index, 'end'), limits.metadataBytes, options.signal, true), v = parse(end.bytes);
      if (!equal(end.proof, row.end) || !object(v) || v.schemaVersion !== 'sodpub-deployment-lifecycle-step-1' || v.attemptSha256 !== checked.proof.sha256 || !isDeploymentLifecycleRow(v.row) || !equal(v.row, { ...row, end: null })) fail();
    }
    if (result.state !== 'incomplete' && (row.end === null || row.after === null || !kept(checked.plan, checked.parent, row.service) && !desired(checked.plan, checked.parent, row.service, row.after))) fail('Completed lifecycle has incomplete step evidence');
  }
  if (result.after && (result.state !== 'incomplete' || result.desiredStateObserved)) {
    const after = await checkedSnapshot(path.join(directory, 'after'), result.after, checked.parent, checked.parentProof.sha256, checked.plan.bindings, options.signal);
    if (!equal(after.resources, checked.snapshot.resources) || !checked.plan.bindings.every(b => kept(checked.plan, checked.parent, b.service) || desired(checked.plan, checked.parent, b.service, after.containers.get(b.service)!))) fail();
  } else if (result.after) {
    const after = await readPreservationFile(path.join(directory, 'after/observation.json'), limits.metadataBytes, options.signal); if (!equal(after.proof, result.after)) fail();
  }
  if (!equal((await readPreservationFile(path.join(directory, 'attempt.json'), limits.metadataBytes, options.signal)).proof, checked.proof)
    || !equal((await readPreservationFile(path.join(directory, 'result.json'), limits.metadataBytes, options.signal)).proof, raw.proof)) fail('Lifecycle journal changed during inspection');
  return { plan: checked.plan, result, state: 'recorded-result', resultPin: options.resultSha256 ? 'matched' : 'not-provided', resultSha256: raw.proof.sha256 };
}
export async function observeDeploymentLifecycle(options: { directory: string; attemptSha256: string; output: string; signal: AbortSignal }) {
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]), directory = path.resolve(options.directory), checked = await pinnedPlan(directory, options.attemptSha256, signal);
  await assertStartupOutputDisjoint(path.join(directory, 'parent'), checked.parent, options.output, signal);
  const output = await reservePreservationOutput(options.output, [directory]);
  const current = await collectStartupProjectObservation({ plan: checked.parent, attemptSha256: checked.parentProof.sha256, recipeDirectory: path.join(directory, 'parent'), output: path.join(output, 'current'), signal });
  let desiredStateObserved = false, error: 'unavailable' | 'interrupted' | null = null;
  try { const view = await checkedSnapshot(path.join(output, 'current'), current.proof, checked.parent, checked.parentProof.sha256, checked.plan.bindings, signal);
    desiredStateObserved = equal(view.resources, checked.snapshot.resources) && checked.plan.bindings.every(b => kept(checked.plan, checked.parent, b.service) || desired(checked.plan, checked.parent, b.service, view.containers.get(b.service)!)); }
  catch { error = kind(signal); }
  const value = { schemaVersion: 'sodpub-deployment-lifecycle-observation-1', observationId: randomUUID(), observedAt: new Date().toISOString(), operationId: checked.plan.operationId, attempt: checked.proof,
    action: checked.plan.action, current: current.proof, desiredStateObserved, error, originalGaps: checked.plan.originalGaps, scope: 'current-selected-container-state-only; lifecycle-history-unchanged; no-stop-start-or-data-ownership-change' };
  const stored = await writePreservationFile(path.join(output, 'observation.json'), json(value)); await writePreservationFile(path.join(output, 'observation.sha256'), Buffer.from(stored.sha256 + '  observation.json\n'));
  return { directory: output, sha256: stored.sha256, observation: value };
}
