import path from 'node:path';
import { lstat, mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { SODPUB_VERSION, CUTOVER_LIMITS as limits, CUTOVER_STAGES, CUTOVER_SCOPE as scope, SEMANTIC_REPLAY_LIMITS,
  isCutoverRequest, isCutoverAttempt, isCutoverResult, isDeploymentLifecycleRequest, isSemanticSoftware, semanticSoftwareContent, preservationHash, workbenchDraftJson,
  isDeploymentStartupPlan, isDeploymentReplacementRequest, isDeploymentStartupRequest, isInstallationRuntimeRequest, isContainerDataAttempt,
  type CutoverRequest, type CutoverAttempt, type CutoverResult, type CutoverStage, type GatewayHead } from '@sodpub/core';
import { runtimeJson, runtimeDirectory, runtimeTopEntries, runtimeEncode as encode, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { reservePreservationOutput, writePreservationFile, readPreservationFile } from './installationPreservationFiles.js';
import { captureSemanticReplaySoftware } from './semanticReplaySoftware.js';
import { gatewayConfiguration, readGatewayState } from './frontendGatewayState.js';
import { observeGateway } from './frontendGateway.js';
import { assertStartupOutputDisjoint } from './deploymentStartup.js';
import { prepareFreezeContinuation, retainFreezeContinuation, readFreezeControlPrefix } from './deploymentCutoverPrefix.js';
export class DeploymentCutoverError extends Error { constructor() { super('deployment-cutover-unconfirmed-inspect-routing-and-retain-all-journals'); } }
export function cutoverFail(): never { throw new DeploymentCutoverError(); }
export const cutoverSame = (a: unknown, b: unknown) => workbenchDraftJson(a) === workbenchDraftJson(b);
export const cutoverProof = (v: { bytes: number; sha256: string }) => ({ bytes: v.bytes, sha256: v.sha256 });
export const cutoverStamp = () => new Date().toISOString();
function fail(): never { return cutoverFail(); }
export const cutoverObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export async function createCutover(options: { requestFile: string; requestSha256: string; output: string; operation: 'freeze' | 'activate'; signal: AbortSignal; continuation?: boolean }) {
  if (!preservationHash(options.requestSha256)) fail();
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]), requestFile = path.resolve(options.requestFile), requestBase = await runtimeDirectory(path.dirname(requestFile));
  const raw = await runtimeJson(requestFile, signal, limits.requestBytes), request = raw.value;
  if (raw.sha256 !== options.requestSha256 || !isCutoverRequest(request) || request.operation !== options.operation) fail();
  if ((request.schemaVersion === 'sodpub-deployment-cutover-request-2') !== (options.continuation === true)) fail();
  const paths: Record<string, string> = { gateway: await runtimeDirectory(path.resolve(requestBase, request.gateway.directory)) };
  const exclusions: string[] = []; let parentDirectory: string, parentSha256: string;
  let currentStop: unknown, currentStopBytes: Buffer | undefined, continuation: Awaited<ReturnType<typeof prepareFreezeContinuation>> | undefined;
  if (request.operation === 'freeze') {
    paths.stopRequest = path.resolve(requestBase, request.predecessor.stopRequestFile);
    const stop = await runtimeJson(paths.stopRequest, signal, 256 * 1024);
    if (stop.sha256 !== request.predecessor.sha256 || !isDeploymentLifecycleRequest(stop.value) || stop.value.action !== 'stop' || stop.value.leaveMonitorUnchanged
      || stop.value.actor !== request.actor || stop.value.rationale !== request.rationale) fail();
    currentStop = stop.value; currentStopBytes = stop.data!;
    if (request.schemaVersion === 'sodpub-deployment-cutover-request-2') paths.continuation = await runtimeDirectory(path.resolve(requestBase, request.continuation.directory));
    paths.startup = await runtimeDirectory(path.resolve(path.dirname(paths.stopRequest), stop.value.startup.directory));
    parentDirectory = paths.startup;
    parentSha256 = stop.value.startup.attemptSha256;
  } else {
    paths.freeze = await runtimeDirectory(path.resolve(requestBase, request.freeze.directory)); paths.replacementRequest = path.resolve(requestBase, request.candidate.replacementRequestFile);
    parentDirectory = path.join(paths.freeze, 'capture/source/parent');
    const frozen = await readCutoverJournal({ directory: paths.freeze, attemptSha256: request.freeze.attemptSha256, resultSha256: request.freeze.resultSha256, signal });
    const binding = frozen.steps.get('capture-complete');
    if (frozen.request.operation !== 'freeze' || frozen.result?.state !== 'frozen' || !cutoverObject(binding)) fail();
    const captured = await runtimeJson(path.join(paths.freeze, 'capture/attempt.json'), signal, 256 * 1024);
    if (captured.sha256 !== binding.attemptSha256 || !isContainerDataAttempt(captured.value)) fail();
    const source = await runtimeJson(path.join(paths.freeze, 'capture/source/attempt.json'), signal, 4 * 1024 * 1024);
    if (source.sha256 !== captured.value.source.attemptSha256 || !cutoverObject(source.value) || !cutoverObject(source.value.parent) || !preservationHash(source.value.parent.sha256)) fail();
    parentSha256 = source.value.parent.sha256;
    const replacement = await runtimeJson(paths.replacementRequest, signal, 65536);
    if (replacement.sha256 !== request.candidate.sha256 || !isDeploymentReplacementRequest(replacement.value)) fail();
    const startupFile = path.resolve(path.dirname(paths.replacementRequest), replacement.value.candidate.startupRequestFile), start = await runtimeJson(startupFile, signal, 65536);
    if (start.sha256 !== replacement.value.candidate.startupRequestSha256 || !isDeploymentStartupRequest(start.value)) fail();
    const runtimeFile = path.resolve(path.dirname(startupFile), start.value.runtimeRequest.file), runtime = await runtimeJson(runtimeFile, signal, 256 * 1024);
    if (runtime.sha256 !== start.value.runtimeRequest.sha256 || !isInstallationRuntimeRequest(runtime.value)) fail();
    exclusions.push(path.resolve(path.dirname(startupFile), start.value.runtime.directory), path.resolve(path.dirname(runtimeFile), runtime.value.installation.directory));
  }
  const parent = await runtimeJson(path.join(parentDirectory, 'attempt.json'), signal, 4 * 1024 * 1024);
  if (!isDeploymentStartupPlan(parent.value) || parent.sha256 !== parentSha256) fail(); await assertStartupOutputDisjoint(parentDirectory, parent.value, options.output, signal);
  const currentGateway = await readGatewayState(paths.gateway, request.gateway.configSha256, signal);
  if (!cutoverSame(currentGateway.head, request.gateway.expectedHead) || currentGateway.pending.length
    || currentGateway.records.some(r => r.record.changeId === request.cutoverId)
    || currentGateway.record.selection.mode !== (request.operation === 'freeze' && request.schemaVersion !== 'sodpub-deployment-cutover-request-2' ? 'serving' : 'maintenance')) fail();
  if (request.schemaVersion === 'sodpub-deployment-cutover-request-2') {
    continuation = await prepareFreezeContinuation(request, requestBase, paths, currentStop, currentGateway, signal); exclusions.push(continuation.stopFile);
  }
  let ancestor = await runtimeDirectory(path.dirname(path.resolve(options.output)));
  for (;;) { for (const marker of ['cutover-attempt.json', 'attempt.json', 'runtime.json', 'installation.json', 'replacement-attempt.json']) {
    try { await lstat(path.join(ancestor, marker)); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') continue; throw e; } fail(); }
    const parent = path.dirname(ancestor); if (parent === ancestor) break; ancestor = parent;
  }
  const directory = await reservePreservationOutput(options.output, [requestFile, ...Object.values(paths), ...exclusions]);
  await mkdir(path.join(directory, 'steps'), { mode: 0o700 });
  const gateway = await gatewayConfiguration(paths.gateway, request.gateway.configSha256, signal);
  await writePreservationFile(path.join(directory, 'gateway-config.json'), gateway.raw.data!, 65536);
  if (continuation) { if (!currentStopBytes) fail(); await retainFreezeContinuation(directory, continuation, currentStopBytes, signal); }
  const software = await captureSemanticReplaySoftware(signal), softwareProof = await writePreservationFile(path.join(directory, 'controller-software.json'), encode(software), SEMANTIC_REPLAY_LIMITS.softwareJsonBytes);
  const attempt: CutoverAttempt = { schemaVersion: request.schemaVersion === 'sodpub-deployment-cutover-request-2' ? 'sodpub-deployment-cutover-attempt-2' : 'sodpub-deployment-cutover-attempt-1', cutoverId: request.cutoverId, operation: request.operation, at: cutoverStamp(), version: SODPUB_VERSION,
    directory, request: cutoverProof(raw), requestBase, paths, software: { file: 'controller-software.json', proof: softwareProof, identitySha256: software.identitySha256 }, scope };
  if (!isCutoverAttempt(attempt)) fail();
  await writePreservationFile(path.join(directory, 'cutover-request.json'), raw.data!, limits.requestBytes);
  const attemptProof = await writePreservationFile(path.join(directory, 'cutover-attempt.json'), encode(attempt), limits.metadataBytes);
  const result: CutoverResult = { schemaVersion: 'sodpub-deployment-cutover-result-1', cutoverId: request.cutoverId, operation: request.operation, at: cutoverStamp(), attempt: attemptProof,
    steps: [], state: 'incomplete', effects: 'not-requested', error: null, scope };
  const step = async (stage: string, details: unknown) => {
    const order: readonly string[] = CUTOVER_STAGES[request.operation]; if (order[result.steps.length] !== stage) fail();
    const record: CutoverStage = { schemaVersion: 'sodpub-deployment-cutover-stage-1', cutoverId: request.cutoverId, operation: request.operation, stage, at: cutoverStamp(), previous: result.steps.at(-1)?.proof ?? null, details };
    const proof = await writePreservationFile(path.join(directory, 'steps', stage + '.json'), encode(record), limits.metadataBytes); result.steps.push({ stage, proof });
    if (['maintenance-intent', 'replacement-intent'].includes(stage)) result.effects = 'possible'; return proof;
  };
  const checkpoint = async () => { if (!cutoverSame(cutoverProof(await runtimeJson(requestFile, signal, limits.requestBytes)), cutoverProof(raw))
    || (await captureSemanticReplaySoftware(signal)).identitySha256 !== software.identitySha256) fail();
    if (continuation) {
      const current = await readFreezeControlPrefix({ directory: continuation.previous.directory, attemptSha256: continuation.previous.manifest.attemptSha256, signal });
      if (!cutoverSame(current.manifest, continuation.previous.manifest)
        || (await runtimeJson(continuation.stopFile, signal, 256 * 1024)).sha256 !== continuation.oldStop.sha256) fail();
    }
  };
  const seal = async () => { result.at = cutoverStamp(); if (!isCutoverResult(result)) fail();
    const stored = await writePreservationFile(path.join(directory, 'cutover-result.json'), encode(result), limits.metadataBytes);
    await writePreservationFile(path.join(directory, 'cutover-result.sha256'), Buffer.from(stored.sha256 + '  cutover-result.json\n'), 128);
    return { directory, attemptSha256: attemptProof.sha256, resultSha256: stored.sha256, result }; };
  return { request, attempt, result, paths, directory, signal, step, seal, checkpoint };
}
export type CutoverContext = Awaited<ReturnType<typeof createCutover>>;
export async function cutoverGateway(context: CutoverContext, head: GatewayHead, mode: 'maintenance' | 'serving', file: string, wait = false) {
  const selected = await gatewayConfiguration(context.paths.gateway, context.request.gateway.configSha256, context.signal);
  const signal = wait ? AbortSignal.any([context.signal, AbortSignal.timeout(context.request.waitSeconds * 1000)]) : context.signal;
  for (;;) {
    const status = await observeGateway(selected.config, context.request.gateway.configSha256, signal);
    if (status.head.sequence > head.sequence || status.head.sequence === head.sequence && !cutoverSame(status.head, head)) fail();
    if (cutoverSame(status.head, head) && status.selection.mode === mode && !status.stopping && status.configuration === 'ok' && (mode !== 'maintenance' || status.drained)) {
      const proof = await writePreservationFile(path.join(context.directory, file), encode(status), 65536); return { status, proof };
    }
    if (!wait) fail(); await delay(1000, undefined, { signal });
  }
}
/** Selected local journal prefix only. Child payload/native bindings are checked separately by the full inspector. */
export async function readCutoverJournal(options: { directory: string; attemptSha256: string; resultSha256?: string; signal: AbortSignal }) {
  if (!preservationHash(options.attemptSha256) || options.resultSha256 !== undefined && !preservationHash(options.resultSha256)) fail();
  const directory = await runtimeDirectory(options.directory), read = (file: string, maximum: number = limits.metadataBytes) => runtimeJson(path.join(directory, ...file.split('/')), options.signal, maximum);
  const a = await read('cutover-attempt.json'), attempt = a.value, r = await read('cutover-request.json', limits.requestBytes), request = r.value;
  if (a.sha256 !== options.attemptSha256 || !isCutoverAttempt(attempt) || !isCutoverRequest(request) || attempt.operation !== request.operation || attempt.cutoverId !== request.cutoverId
    || !cutoverSame(attempt.request, cutoverProof(r))) fail();
  if ((request.schemaVersion === 'sodpub-deployment-cutover-request-2') !== (attempt.schemaVersion === 'sodpub-deployment-cutover-attempt-2')) fail();
  const softwareRaw = await read('controller-software.json', SEMANTIC_REPLAY_LIMITS.softwareJsonBytes), software = softwareRaw.value;
  if (!cutoverSame(cutoverProof(softwareRaw), attempt.software.proof) || !isSemanticSoftware(software) || software.identitySha256 !== attempt.software.identitySha256
    || hash(semanticSoftwareContent(software)) !== software.identitySha256) fail();
  try { await lstat(path.join(directory, 'cutover-result.json')); } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT' && options.resultSha256 === undefined) return { directory, attempt, request, attemptProof: cutoverProof(a), result: null, steps: new Map<string, unknown>() }; throw e;
  }
  const rr = await read('cutover-result.json'), result = rr.value;
  if (!isCutoverResult(result) || !cutoverSame(result.attempt, cutoverProof(a)) || result.cutoverId !== request.cutoverId || result.operation !== request.operation
    || options.resultSha256 !== undefined && rr.sha256 !== options.resultSha256) fail();
  const checksum = await readPreservationFile(path.join(directory, 'cutover-result.sha256'), 128, options.signal, true);
  if (checksum.bytes.toString('utf8') !== rr.sha256 + '  cutover-result.json\n') fail();
  const steps = new Map<string, unknown>(); let previous: unknown = null;
  for (const step of result.steps) {
    const raw = await read('steps/' + step.stage + '.json'), v = raw.value;
    if (!cutoverSame(cutoverProof(raw), step.proof) || !cutoverObject(v) || Object.keys(v).length !== 7 || v.schemaVersion !== 'sodpub-deployment-cutover-stage-1'
      || v.cutoverId !== request.cutoverId || v.operation !== request.operation || v.stage !== step.stage || typeof v.at !== 'string' || !Number.isFinite(Date.parse(v.at)) || !cutoverSame(v.previous, previous)) fail();
    steps.set(step.stage, v.details); previous = step.proof;
  }
  return { directory, attempt, request, attemptProof: cutoverProof(a), result, resultSha256: rr.sha256, steps };
}
