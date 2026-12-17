import path from 'node:path';
import { SODPUB_VERSION, isGatewayConfig, isGatewayHead, isGatewayStatus, isGatewayChange, isDeploymentLifecycleRequest, isBuildSummary, canonicalBuildIdentity,
  isDeploymentReplacementRequest, isDeploymentEngine, isStartupResources, type GatewayHead } from '@sodpub/core';
import { inspectDeployment } from '../../../packages/core/dist/deploymentObservation.js';
import { inspectDeploymentLifecycle } from './deploymentLifecycle.js';
import { inspectDeploymentReplacement } from './deploymentReplacementInspection.js';
import { inspectDeploymentStartup, selectedState as selectedStartupState } from './deploymentStartup.js';
import { readReplacementOrigin } from './deploymentReplacementData.js';
import { readGatewayState } from './frontendGatewayState.js';
import { containerDataHistoryInventory } from './containerDataHistory.js';
import { runtimeJson, runtimeDigest as hash, runtimeTopEntries } from './nodeRuntimeFiles.js';
import { readCutoverJournal, cutoverObject as object, cutoverSame as same, cutoverProof as proof, cutoverFail as fail } from './deploymentCutoverFiles.js';
import { inspectFreezeContinuation, readFreezeControlPrefix, checkFreezeContinuationHead } from './deploymentCutoverPrefix.js';

export type CutoverInspection = { schemaVersion: string; operation: 'freeze' | 'activate'; state: 'frozen' | 'activated-observed' | 'incomplete' | 'no-final-result';
  configSha256: string; attemptSha256: string; resultSha256: string | null; resultPin: string; maintenanceHead?: GatewayHead; captureAttemptSha256?: string; captureResultSha256?: string;
  stagesVerified: number; scope: string; continuation?: Awaited<ReturnType<typeof inspectFreezeContinuation>> };
/** Read selected complete child/payload/history bindings only; never queries a daemon, gateway, original path, process or ownership API. */
export async function inspectDeploymentCutover(options: { directory: string; attemptSha256: string; resultSha256?: string; signal: AbortSignal }): Promise<CutoverInspection> {
  const journal = await readCutoverJournal(options), { attempt, request, result, directory, steps } = journal;
  const files = ['cutover-request.json', 'cutover-attempt.json', 'cutover-result.json', 'cutover-result.sha256', 'controller-software.json', 'gateway-config.json',
    'gateway-change.json', 'gateway-history.json', 'stop-request.json', 'capture-request.json', 'replacement-request.json', 'frontend-body.json',
    'continuation-prefix.json', 'continuation-stop.json', 'continuation-current-stop.json'];
  const dirs = ['steps', 'gateway', 'stop', 'capture', 'freeze', 'replacement', 'candidate-current', 'continuation'];
  for (const e of await runtimeTopEntries(directory, 32)) if (e.isSymbolicLink() || (dirs.includes(e.name) ? !e.isDirectory()
    : !e.isFile() || !files.includes(e.name) && !/^gateway-[a-z-]+\.json$/.test(e.name))) fail();
  if (attempt.version !== SODPUB_VERSION || path.resolve(attempt.requestBase, request.gateway.directory) !== attempt.paths.gateway) fail();
  const read = (file: string, maximum = 256 * 1024) => runtimeJson(path.join(directory, ...file.split('/')), options.signal, maximum);
  const configRaw = await read('gateway-config.json', 65536), config = configRaw.value;
  if (configRaw.sha256 !== request.gateway.configSha256 || !isGatewayConfig(config)) fail();
  const output: CutoverInspection = { schemaVersion: 'sodpub-deployment-cutover-inspection-1', operation: request.operation, state: result?.state ?? 'no-final-result',
    configSha256: request.gateway.configSha256, attemptSha256: options.attemptSha256, resultSha256: journal.resultSha256 ?? null,
    resultPin: options.resultSha256 ? 'matched' : 'not-provided', stagesVerified: steps.size,
    scope: 'local-selected-steps-complete-referenced-children-and-payloads; unreferenced-partial-files-not-verified; no-current-runtime-or-remote-action' };
  if (request.schemaVersion === 'sodpub-deployment-cutover-request-2') output.continuation = await inspectFreezeContinuation(directory, request, attempt, options.signal);
  if (!result) { output.scope = request.schemaVersion === 'sodpub-deployment-cutover-request-2'
    ? 'request-attempt-controller-config-and-selected-continuation-metadata-only; partial-children-not-verified; no-action'
    : 'request-attempt-controller-config-only; partial-children-not-verified; no-action'; return output; }
  const detail = (stage: string) => { const value = steps.get(stage); if (!object(value)) fail(); return value; };
  const status = async (file: string, expected: unknown, head: GatewayHead, mode: 'maintenance' | 'serving', target?: string) => {
    const raw = await read(file, 65536), v = raw.value;
    if (!same(proof(raw), expected) || !isGatewayStatus(v) || v.gatewayId !== config.gatewayId || v.configSha256 !== request.gateway.configSha256
      || !same(v.head, head) || v.selection.mode !== mode || v.configuration !== 'ok' || v.stopping || mode === 'maintenance' && !v.drained
      || target !== undefined && v.selection.targetId !== target) fail(); return v;
  };
  const checkGatewayHistory = async (d: Record<string, unknown>, head: GatewayHead) => {
    const raw = await read('gateway-history.json', 8 * 1024 * 1024);
    if (!same(proof(raw), d.history) || !same(raw.value, await containerDataHistoryInventory(path.join(directory, 'gateway'), options.signal))) fail();
    const state = await readGatewayState(path.join(directory, 'gateway'), request.gateway.configSha256, options.signal);
    if (!same(state.head, head)) fail();
    const changeRaw = await read('gateway-change.json', 16384), change = changeRaw.value, selected = state.records.at(-1)!.record;
    if (!isGatewayChange(change) || change.changeId !== request.cutoverId || !same(change.expectedHead, request.gateway.expectedHead)
      || change.actor !== request.actor || change.rationale !== request.rationale || change.requestedAt !== request.requestedAt || !same(selected.request, proof(changeRaw))) fail();
  };
  if (request.operation === 'freeze') {
    if (path.resolve(attempt.requestBase, request.predecessor.stopRequestFile) !== attempt.paths.stopRequest) fail();
    const maintained = steps.has('maintenance-committed') ? detail('maintenance-committed').head : undefined;
    if (maintained !== undefined && !isGatewayHead(maintained)) fail();
    if (steps.has('maintenance-intent')) {
      const d = detail('maintenance-intent'), raw = await read('gateway-change.json', 16384), change = raw.value;
      if (!isGatewayChange(change) || !same(proof(raw), d.request) || change.action !== 'maintenance' || change.targetId !== null || change.changeId !== request.cutoverId
        || change.gatewayId !== config.gatewayId || change.configSha256 !== request.gateway.configSha256 || !same(change.expectedHead, request.gateway.expectedHead)) fail();
      const continuing = request.schemaVersion === 'sodpub-deployment-cutover-request-2';
      await status('gateway-initial.json', d.initial, request.gateway.expectedHead, continuing ? 'maintenance' : 'serving', continuing ? undefined : request.predecessor.targetId);
    }
    if (steps.has('gateway-drained')) { if (!isGatewayHead(maintained)) fail(); const d = detail('gateway-drained');
      if (!same(d.head, maintained)) fail(); await status('gateway-drained.json', d.observation, maintained, 'maintenance'); }
    let stopRequest: Awaited<ReturnType<typeof read>> | undefined;
    if (steps.has('stop-intent')) {
      stopRequest = await read('stop-request.json', 256 * 1024); const value = stopRequest.value;
      if (!isDeploymentLifecycleRequest(value) || stopRequest.sha256 !== request.predecessor.sha256 || !same(proof(stopRequest), detail('stop-intent').request)
        || value.action !== 'stop' || value.leaveMonitorUnchanged || value.actor !== request.actor || value.rationale !== request.rationale
        || path.resolve(path.dirname(attempt.paths.stopRequest), value.startup.directory) !== attempt.paths.startup) fail();
    }
    if (steps.has('stop-observed')) { const d = detail('stop-observed'); if (typeof d.attemptSha256 !== 'string' || typeof d.resultSha256 !== 'string') fail();
      const child = await inspectDeploymentLifecycle({ directory: path.join(directory, 'stop'), attemptSha256: d.attemptSha256, resultSha256: d.resultSha256, signal: options.signal });
      if (child.result?.state !== 'stopped-observed' || !stopRequest || !same(child.plan.request, proof(stopRequest))) fail(); }
    if (steps.has('capture-intent')) { const raw = await read('capture-request.json', 65536); if (!same(proof(raw), detail('capture-intent').request)) fail(); }
    if (steps.has('capture-complete')) { const d = detail('capture-complete'), s = detail('stop-observed');
      if (typeof d.attemptSha256 !== 'string' || typeof d.resultSha256 !== 'string') fail();
      const origin = await readReplacementOrigin(path.join(directory, 'capture'), { attemptSha256: d.attemptSha256, resultSha256: d.resultSha256 }, options.signal);
      if (origin.attempt.source.attemptSha256 !== s.attemptSha256 || origin.attempt.source.resultSha256 !== s.resultSha256 || origin.attempt.source.directory !== path.join(attempt.directory, 'stop')
        || origin.attempt.captureId !== request.cutoverId || origin.attempt.actor !== request.actor || origin.attempt.rationale !== request.rationale || !same(origin.result.snapshot, d.snapshot)) fail();
      output.captureAttemptSha256 = d.attemptSha256; output.captureResultSha256 = d.resultSha256;
    }
    if (steps.has('gateway-held')) { if (!isGatewayHead(maintained)) fail(); const d = detail('gateway-held');
      if (!same(d.head, maintained)) fail(); await status('gateway-held.json', d.observation, maintained, 'maintenance'); await checkGatewayHistory(d, maintained);
      if (request.schemaVersion === 'sodpub-deployment-cutover-request-2') {
        const previous = await readFreezeControlPrefix({ directory: path.join(directory, 'continuation'), attemptSha256: request.continuation.attemptSha256, signal: options.signal });
        checkFreezeContinuationHead(previous, request, await readGatewayState(path.join(directory, 'gateway'), request.gateway.configSha256, options.signal));
      }
    }
    if (isGatewayHead(maintained)) output.maintenanceHead = maintained;
  } else {
    if (path.resolve(attempt.requestBase, request.freeze.directory) !== attempt.paths.freeze || path.resolve(attempt.requestBase, request.candidate.replacementRequestFile) !== attempt.paths.replacementRequest) fail();
    let frozen: CutoverInspection | undefined;
    if (steps.has('freeze-bound')) {
      const binding = detail('freeze-bound'); if (binding.attemptSha256 !== request.freeze.attemptSha256 || binding.resultSha256 !== request.freeze.resultSha256) fail();
      const child = await readCutoverJournal({ directory: path.join(directory, 'freeze'), attemptSha256: request.freeze.attemptSha256, resultSha256: request.freeze.resultSha256, signal: options.signal });
      if (child.request.operation !== 'freeze') fail();
      frozen = await inspectDeploymentCutover({ directory: path.join(directory, 'freeze'), attemptSha256: request.freeze.attemptSha256, resultSha256: request.freeze.resultSha256, signal: options.signal });
      if (frozen.state !== 'frozen' || !same(frozen.maintenanceHead, request.gateway.expectedHead) || frozen.configSha256 !== request.gateway.configSha256) fail();
    }
    if (steps.has('gateway-drained')) await status('gateway-drained.json', detail('gateway-drained').observation, request.gateway.expectedHead, 'maintenance');
    if (steps.has('replacement-intent')) { const raw = await read('replacement-request.json', 65536), v = raw.value;
      if (!isDeploymentReplacementRequest(v) || raw.sha256 !== request.candidate.sha256 || v.actor !== request.actor || v.rationale !== request.rationale || !same(proof(raw), detail('replacement-intent').request)
        || !frozen || v.capture.attemptSha256 !== frozen.captureAttemptSha256 || v.capture.resultSha256 !== frozen.captureResultSha256
        || path.resolve(path.dirname(attempt.paths.replacementRequest), v.capture.directory) !== path.join(attempt.paths.freeze, 'capture')) fail(); }
    if (steps.has('replacement-started')) { const d = detail('replacement-started'); if (typeof d.attemptSha256 !== 'string' || typeof d.resultSha256 !== 'string') fail();
      const child = await inspectDeploymentReplacement({ directory: path.join(directory, 'replacement'), attemptSha256: d.attemptSha256, resultSha256: d.resultSha256, signal: options.signal });
      if (child.state !== 'candidate-started-observed') fail(); }
    let expected: unknown;
    if (steps.has('candidate-current')) { const raw = await read('candidate-current/observation.json', 4 * 1024 * 1024), v = raw.value;
      if (!same(proof(raw), detail('candidate-current').observation) || !object(v) || v.error !== null || v.selectedServicesConfirmed !== true || !object(v.capture) || typeof v.capture.sha256 !== 'string') fail();
      const childReference = (await read('replacement/child.json')).value;
      if (!object(childReference) || typeof childReference.attemptSha256 !== 'string') fail();
      const startup = await inspectDeploymentStartup({ directory: path.join(directory, 'replacement/run'), attemptSha256: childReference.attemptSha256, signal: options.signal });
      if (v.operationId !== startup.plan.operationId || v.attemptSha256 !== childReference.attemptSha256 || !isDeploymentEngine(v.engineBefore) || !isDeploymentEngine(v.engineAfter)
        || !same(v.engineBefore, v.engineAfter) || v.engineAfter.id !== startup.plan.expectedEngineId || !isStartupResources(v.resourcesBefore) || !isStartupResources(v.resourcesAfter)) fail();
      const current = await inspectDeployment({ manifestFile: path.join(directory, 'candidate-current/capture/capture.json'), manifestSha256: v.capture.sha256, signal: options.signal });
      const reconstructed = selectedStartupState(startup.plan, current.observation, v.resourcesBefore, v.resourcesAfter);
      if (!same(reconstructed, v.observed) || !reconstructed.allServicesReady || !reconstructed.buildEvidenceComplete || current.observation.engine.stable !== true || current.observation.engine.after?.id !== startup.plan.expectedEngineId) fail();
      expected = current.observation.containers.find(r => r.selection.id === 'frontend')?.build.summary; if (!isBuildSummary(expected)) fail(); }
    if (steps.has('frontend-build')) { const d = detail('frontend-build'), raw = await read('frontend-body.json', 65536), value = raw.value;
      const target = config.targets.find(t => t.id === request.candidate.targetId);
      if (!same(proof(raw), d.body) || !isBuildSummary(value) || hash(canonicalBuildIdentity(value)) !== value.identitySha256 || !same(value, expected) || !same(value, d.summary)
        || !target || d.url !== new URL('/sodpub-build.json', target.origin).href) fail(); }
    if (steps.has('activation-intent')) { const raw = await read('gateway-change.json', 16384), v = raw.value;
      if (!same(proof(raw), detail('activation-intent').request) || !isGatewayChange(v) || v.action !== 'activate' || v.targetId !== request.candidate.targetId
        || v.changeId !== request.cutoverId || !same(v.expectedHead, request.gateway.expectedHead)) fail(); }
    if (steps.has('gateway-active')) { const d = detail('gateway-active'), committed = detail('activation-committed'); if (!isGatewayHead(committed.head) || !same(d.head, committed.head)) fail();
      await status('gateway-active.json', d.observation, committed.head, 'serving', request.candidate.targetId); await checkGatewayHistory(d, committed.head); }
    output.maintenanceHead = request.gateway.expectedHead; output.captureAttemptSha256 = frozen?.captureAttemptSha256; output.captureResultSha256 = frozen?.captureResultSha256;
  }
  return output;
}
