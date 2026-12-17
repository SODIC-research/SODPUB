import path from 'node:path';
import http from 'node:http';
import https from 'node:https';
import { mkdir } from 'node:fs/promises';
import { isGatewayChange, isGatewayHead, isDeploymentLifecycleRequest, isDeploymentReplacementRequest, isDeploymentStartupRequest, isInstallationRuntimeRequest,
  isBuildSummary, canonicalBuildIdentity, type GatewayChange, type BuildSummary } from '@sodpub/core';
import { inspectDeployment } from '../../../packages/core/dist/deploymentObservation.js';
import { runtimeJson, runtimeEncode as encode, runtimeDigest as hash, runtimeTopEntries } from './nodeRuntimeFiles.js';
import { readPreservationFile, copyPreservationFile, writePreservationFile } from './installationPreservationFiles.js';
import { gatewayConfiguration, appendGatewayChange, readGatewayState } from './frontendGatewayState.js';
import { observeGateway } from './frontendGateway.js';
import { changeDeploymentLifecycle } from './deploymentLifecycle.js';
import { captureContainerDataSnapshot } from './containerDataSnapshot.js';
import { startDeploymentReplacement } from './deploymentReplacement.js';
import { observeDeploymentStartup } from './deploymentStartup.js';
import { readReplacementOrigin, copyReplacementOrigin } from './deploymentReplacementData.js';
import { containerDataHistoryInventory, copyContainerDataHistory } from './containerDataHistory.js';
import { inspectDeploymentCutover } from './deploymentCutoverInspection.js';
import { createCutover, cutoverGateway, cutoverFail as fail, cutoverSame as same, cutoverProof as proof, cutoverObject as object, type CutoverContext } from './deploymentCutoverFiles.js';

async function retainGateway(context: CutoverContext) {
  const inventory = await containerDataHistoryInventory(context.paths.gateway, context.signal);
  await copyContainerDataHistory(context.paths.gateway, path.join(context.directory, 'gateway'), inventory, context.signal);
  const checked = await readGatewayState(path.join(context.directory, 'gateway'), context.request.gateway.configSha256, context.signal);
  const stored = await writePreservationFile(path.join(context.directory, 'gateway-history.json'), encode(inventory), 8 * 1024 * 1024);
  return { head: checked.head, proof: stored };
}
async function gatewayChange(context: CutoverContext, action: 'maintenance' | 'activate', targetId: string | null) {
  const selected = await gatewayConfiguration(context.paths.gateway, context.request.gateway.configSha256, context.signal);
  const change: GatewayChange = { schemaVersion: 'sodpub-frontend-gateway-change-1', gatewayId: selected.config.gatewayId, configSha256: context.request.gateway.configSha256,
    changeId: context.request.cutoverId, expectedHead: context.request.gateway.expectedHead, requestedAt: context.request.requestedAt, actor: context.request.actor,
    rationale: context.request.rationale, action, targetId, acknowledgements: { exclusiveRoutingControl: true, externalDependenciesReviewed: true } };
  if (!isGatewayChange(change)) fail();
  const file = path.join(context.directory, 'gateway-change.json'), stored = await writePreservationFile(file, encode(change), 16384);
  return { file, stored, config: selected.config };
}
export async function copyFrozenCutover(source: string, target: string, signal: AbortSignal) {
  await mkdir(target, { mode: 0o700 });
  for (const entry of await runtimeTopEntries(source, 32)) {
    if (entry.isSymbolicLink()) fail();
    if (entry.name === 'capture' && entry.isDirectory()) {
      const a = await runtimeJson(path.join(source, 'capture/attempt.json'), signal, 256 * 1024), r = await runtimeJson(path.join(source, 'capture/result.json'), signal, 256 * 1024);
      await copyReplacementOrigin(path.join(source, 'capture'), path.join(target, 'capture'), await readReplacementOrigin(path.join(source, 'capture'), { attemptSha256: a.sha256, resultSha256: r.sha256 }, signal), signal);
    } else if (entry.isDirectory()) {
      if (!['steps', 'gateway', 'stop', 'continuation'].includes(entry.name)) fail();
      const inventory = await containerDataHistoryInventory(path.join(source, entry.name), signal);
      await copyContainerDataHistory(path.join(source, entry.name), path.join(target, entry.name), inventory, signal);
    } else if (entry.isFile()) {
      const raw = await readPreservationFile(path.join(source, entry.name), 8 * 1024 * 1024, signal);
      await copyPreservationFile(path.join(source, entry.name), path.join(target, entry.name), raw.proof, signal, 8 * 1024 * 1024);
    } else fail();
  }
}
/** Fixed public frontend build file, bounded bytes, no credentials/redirects/retries, actual client closure. */
export async function frontendBuild(origin: string, expected: BuildSummary, signal: AbortSignal) {
  const u = new URL('/sodpub-build.json', origin), scope = AbortSignal.any([signal, AbortSignal.timeout(8000)]); scope.throwIfAborted();
  return new Promise<{ bytes: Buffer; summary: BuildSummary; url: string; observedAt: string }>((resolve, reject) => {
    const request = (u.protocol === 'https:' ? https : http).request({ protocol: u.protocol, hostname: u.hostname.replace(/^\[|\]$/g, ''), port: u.port || undefined,
      method: 'GET', path: u.pathname, headers: { accept: 'application/json', 'cache-control': 'no-cache' }, maxHeaderSize: 16384, agent: false });
    let response: http.IncomingMessage | undefined, requestClosed = false, responseClosed = false, bad = false, bytes = 0; const chunks: Buffer[] = [];
    const settle = () => {
      if (!requestClosed || response && !responseClosed) return; scope.removeEventListener('abort', stop);
      try {
        if (bad || scope.aborted || !response?.complete || response.statusCode !== 200 || !String(response.headers['content-type']).startsWith('application/json')) fail();
        const body = Buffer.concat(chunks, bytes), value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body));
        if (!isBuildSummary(value) || hash(canonicalBuildIdentity(value)) !== value.identitySha256 || !same(value, expected)) fail();
        resolve({ bytes: body, summary: value, url: u.href, observedAt: new Date().toISOString() });
      } catch { reject(new Error('cutover-public-frontend-build-unconfirmed')); }
    };
    const stop = () => { bad = true; request.destroy(); response?.destroy(); };
    request.once('response', incoming => { response = incoming; incoming.once('error', stop); incoming.once('aborted', stop); incoming.once('close', () => { responseClosed = true; settle(); });
      incoming.on('data', (part: Buffer) => { bytes += part.length; if (bytes > 65536) stop(); else chunks.push(Buffer.from(part)); }); });
    const switched = (incoming: http.IncomingMessage, socket: import('node:stream').Duplex) => { bad = true; response = incoming; incoming.once('error', () => {}); socket.once('error', () => {});
      socket.once('close', () => { responseClosed = true; settle(); }); socket.destroy(); request.destroy(); };
    request.once('upgrade', switched); request.once('connect', switched); request.once('error', stop); request.once('close', () => { requestClosed = true; settle(); });
    scope.addEventListener('abort', stop, { once: true }); if (scope.aborted) stop(); else request.end();
  });
}
export async function freezeDeploymentCutover(options: { requestFile: string; requestSha256: string; output: string; signal: AbortSignal; continuation?: boolean }) {
  const c = await createCutover({ ...options, operation: 'freeze' });
  try {
    if (c.request.operation !== 'freeze') fail();
    const stopRaw = await runtimeJson(c.paths.stopRequest, c.signal, 256 * 1024), stop = stopRaw.value;
    if (!isDeploymentLifecycleRequest(stop) || stopRaw.sha256 !== c.request.predecessor.sha256) fail();
    const apiId = stop.bindings.find(b => b.service === 'api')?.containerId; if (!apiId) fail();
    const continuing = c.request.schemaVersion === 'sodpub-deployment-cutover-request-2';
    const initial = await cutoverGateway(c, c.request.gateway.expectedHead, continuing ? 'maintenance' : 'serving', 'gateway-initial.json');
    if (!continuing && initial.status.selection.targetId !== c.request.predecessor.targetId) fail();
    const change = await gatewayChange(c, 'maintenance', null);
    await c.step('maintenance-intent', { request: change.stored, predecessorTarget: c.request.predecessor.targetId, initial: initial.proof }); await c.checkpoint();
    const applied = await appendGatewayChange({ directory: c.paths.gateway, configSha256: c.request.gateway.configSha256, requestFile: change.file, requestSha256: change.stored.sha256, signal: c.signal });
    if (!same(applied.head, applied.selectedHead)) fail(); await c.step('maintenance-committed', { head: applied.head });
    const drained = await cutoverGateway(c, applied.head, 'maintenance', 'gateway-drained.json', true); await c.step('gateway-drained', { head: applied.head, observation: drained.proof });
    await writePreservationFile(path.join(c.directory, 'stop-request.json'), stopRaw.data!, 256 * 1024);
    await c.step('stop-intent', { request: proof(stopRaw), startup: stop.startup }); await c.checkpoint();
    const stopped = await changeDeploymentLifecycle({ requestFile: c.paths.stopRequest, requestSha256: stopRaw.sha256, output: path.join(c.directory, 'stop'), expectedAction: 'stop',
      exclusiveProjectWriter: true, externalApiProcessesStopped: true, signal: c.signal, onAttempt: async () => { await cutoverGateway(c, applied.head, 'maintenance', 'gateway-before-stop.json'); await c.checkpoint(); } });
    if (stopped.result.state !== 'stopped-observed') fail(); await c.step('stop-observed', { attemptSha256: stopped.attemptSha256, resultSha256: stopped.resultSha256 });
    await cutoverGateway(c, applied.head, 'maintenance', 'gateway-before-capture.json');
    const captureRequest = { schemaVersion: 'sodpub-container-data-request-1', captureId: c.request.cutoverId, actor: c.request.actor, rationale: c.request.rationale,
      lifecycle: { directory: path.join(c.directory, 'stop'), attemptSha256: stopped.attemptSha256, resultSha256: stopped.resultSha256 }, apiContainerId: apiId,
      acknowledgements: { exclusiveProjectWriter: true, apiAndMaintenanceStopped: true, externalWritersStopped: true } };
    const captureFile = path.join(c.directory, 'capture-request.json'), captureProof = await writePreservationFile(captureFile, encode(captureRequest), 65536);
    await c.step('capture-intent', { request: captureProof });
    const captured = await captureContainerDataSnapshot({ requestFile: captureFile, requestSha256: captureProof.sha256, output: path.join(c.directory, 'capture'), signal: c.signal });
    if (captured.result.state !== 'captured' || !captured.result.snapshot) fail();
    await c.step('capture-complete', { attemptSha256: captured.result.attempt.sha256, resultSha256: captured.resultSha256, snapshot: captured.result.snapshot });
    await c.checkpoint(); const held = await cutoverGateway(c, applied.head, 'maintenance', 'gateway-held.json'), history = await retainGateway(c);
    if (!same(history.head, applied.head)) fail(); await c.step('gateway-held', { head: applied.head, observation: held.proof, history: history.proof }); c.result.state = 'frozen';
  } catch { c.result.error = c.signal.aborted ? 'interrupted' : 'unconfirmed'; }
  return c.seal();
}
export async function activateDeploymentCutover(options: { requestFile: string; requestSha256: string; output: string; signal: AbortSignal }) {
  const c = await createCutover({ ...options, operation: 'activate' });
  try {
    if (c.request.operation !== 'activate') fail(); const request = c.request;
    const frozen = await inspectDeploymentCutover({ directory: c.paths.freeze, attemptSha256: request.freeze.attemptSha256, resultSha256: request.freeze.resultSha256, signal: c.signal });
    if (frozen.state !== 'frozen') fail();
    await copyFrozenCutover(c.paths.freeze, path.join(c.directory, 'freeze'), c.signal);
    const copied = await inspectDeploymentCutover({ directory: path.join(c.directory, 'freeze'), attemptSha256: request.freeze.attemptSha256, resultSha256: request.freeze.resultSha256, signal: c.signal });
    if (copied.state !== 'frozen' || !same(copied.maintenanceHead, request.gateway.expectedHead) || copied.configSha256 !== request.gateway.configSha256) fail();
    await c.step('freeze-bound', { attemptSha256: request.freeze.attemptSha256, resultSha256: request.freeze.resultSha256 });
    const drained = await cutoverGateway(c, request.gateway.expectedHead, 'maintenance', 'gateway-drained.json'); await c.step('gateway-drained', { observation: drained.proof, head: request.gateway.expectedHead });
    const raw = await runtimeJson(c.paths.replacementRequest, c.signal, 65536), replacement = raw.value;
    if (raw.sha256 !== request.candidate.sha256 || !isDeploymentReplacementRequest(replacement) || replacement.actor !== request.actor || replacement.rationale !== request.rationale
      || path.resolve(path.dirname(c.paths.replacementRequest), replacement.capture.directory) !== path.join(c.paths.freeze, 'capture')
      || replacement.capture.attemptSha256 !== copied.captureAttemptSha256 || replacement.capture.resultSha256 !== copied.captureResultSha256) fail();
    const startupFile = path.resolve(path.dirname(c.paths.replacementRequest), replacement.candidate.startupRequestFile), start = await runtimeJson(startupFile, c.signal, 65536);
    if (start.sha256 !== replacement.candidate.startupRequestSha256 || !isDeploymentStartupRequest(start.value)) fail();
    const runtimeFile = path.resolve(path.dirname(startupFile), start.value.runtimeRequest.file), runtime = await runtimeJson(runtimeFile, c.signal, 256 * 1024);
    if (!isInstallationRuntimeRequest(runtime.value) || runtime.sha256 !== start.value.runtimeRequest.sha256) fail();
    const gateway = await gatewayConfiguration(c.paths.gateway, request.gateway.configSha256, c.signal), target = gateway.config.targets.find(t => t.id === request.candidate.targetId);
    if (!target || runtime.value.services.find(s => s.role === 'api')?.environment.SODPUB_PUBLIC_BASE_URL !== gateway.config.publicOrigin) fail();
    await writePreservationFile(path.join(c.directory, 'replacement-request.json'), raw.data!, 65536); await c.step('replacement-intent', { request: proof(raw), targetId: target.id, origin: target.origin }); await c.checkpoint();
    const started = await startDeploymentReplacement({ requestFile: c.paths.replacementRequest, requestSha256: raw.sha256, output: path.join(c.directory, 'replacement'), signal: c.signal,
      beforeWrite: async () => { await cutoverGateway(c, request.gateway.expectedHead, 'maintenance', 'gateway-before-start.json'); await c.checkpoint(); } });
    if (started.result.state !== 'candidate-started-observed' || !started.result.child) fail();
    await c.step('replacement-started', { attemptSha256: started.attemptSha256, resultSha256: started.resultSha256 });
    const current = await observeDeploymentStartup({ directory: path.join(c.directory, 'replacement/run'), attemptSha256: started.result.child.attemptSha256,
      output: path.join(c.directory, 'candidate-current'), signal: c.signal });
    if (!current.observation.selectedServicesConfirmed || !current.observation.observed?.buildEvidenceComplete || !current.observation.capture) fail(); await c.step('candidate-current', { observation: current.proof });
    const capture = await inspectDeployment({ manifestFile: path.join(c.directory, 'candidate-current/capture/capture.json'), manifestSha256: current.observation.capture.sha256, signal: c.signal });
    const frontend = capture.observation.containers.find(r => r.selection.id === 'frontend')?.build.summary;
    if (!frontend || frontend.component !== 'frontend' || frontend.mode !== 'docker') fail();
    const publicBuild = await frontendBuild(target.origin, frontend, c.signal), bodyProof = await writePreservationFile(path.join(c.directory, 'frontend-body.json'), publicBuild.bytes, 65536);
    await c.step('frontend-build', { body: bodyProof, summary: publicBuild.summary, url: publicBuild.url, observedAt: publicBuild.observedAt });
    const change = await gatewayChange(c, 'activate', target.id); await c.step('activation-intent', { request: change.stored, targetId: target.id }); await c.checkpoint();
    const applied = await appendGatewayChange({ directory: c.paths.gateway, configSha256: request.gateway.configSha256, requestFile: change.file, requestSha256: change.stored.sha256, signal: c.signal,
      beforeActivation: async () => (await cutoverGateway(c, request.gateway.expectedHead, 'maintenance', 'gateway-before-activation.json')).status });
    if (!same(applied.head, applied.selectedHead)) fail(); await c.step('activation-committed', { head: applied.head });
    const active = await cutoverGateway(c, applied.head, 'serving', 'gateway-active.json', true), history = await retainGateway(c);
    if (active.status.selection.targetId !== target.id || !same(history.head, applied.head)) fail(); await c.checkpoint();
    await c.step('gateway-active', { head: applied.head, observation: active.proof, history: history.proof }); c.result.state = 'activated-observed';
  } catch { c.result.error = c.signal.aborted ? 'interrupted' : 'unconfirmed'; }
  return c.seal();
}
