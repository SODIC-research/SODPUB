import path from 'node:path';
import { lstat, mkdir } from 'node:fs/promises';
import { SODPUB_VERSION, CUTOVER_STAGES, isCutoverRequest, isCutoverAttempt, isCutoverResult, isGatewayConfig, isSemanticSoftware, semanticSoftwareContent,
  isDeploymentLifecycleRequest, workbenchDraftJson, preservationHash, type FreezeContinuationRequest, type CutoverAttempt, type PreservationProof, type DeploymentLifecycleRequest } from '@sodpub/core';
import { runtimeDirectory, runtimeTopEntries, runtimeJson, runtimeDigest as hash, runtimeEncode as encode } from './nodeRuntimeFiles.js';
import { readPreservationFile, copyPreservationFile, writePreservationFile } from './installationPreservationFiles.js';
import type { readGatewayState } from './frontendGatewayState.js';

const maxBytes = 16 * 1024 * 1024;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const same = (a: unknown, b: unknown) => workbenchDraftJson(a) === workbenchDraftJson(b);
const proof = (v: { bytes: number; sha256: string }): PreservationProof => ({ bytes: v.bytes, sha256: v.sha256 });
function fail(): never { throw new Error('freeze-continuation-prefix-unconfirmed-retain-original'); }
const parse = (b: Uint8Array): unknown => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(b));
export type ControlPrefixManifest = { schemaVersion: 'sodpub-freeze-control-prefix-1' | 'sodpub-activation-control-prefix-1'; attemptSha256: string; resultSha256: string | null;
  resultState: 'absent' | 'incomplete' | 'frozen' | 'activated-observed' | 'unconfirmed-bytes'; directories: ['steps']; files: Array<{ path: string; bytes: number; sha256: string }>;
  completeStages: string[]; unconfirmedTail: string | null; bytes: number; revision: string;
  scope: 'selected-immediate-control-bytes-only-not-child-payload-success-controller-exit-or-current-state' };
/** Select complete old control metadata plus an opaque final stage/result if interrupted. Never interprets child payload or calls a process/daemon. */
type PrefixOptions = { directory: string; attemptSha256: string; resultSha256?: string; signal: AbortSignal };
async function readControlPrefix(options: PrefixOptions, operation: 'freeze' | 'activate') {
  if (!preservationHash(options.attemptSha256) || options.resultSha256 !== undefined && !preservationHash(options.resultSha256)) fail();
  const directory = await runtimeDirectory(options.directory), files: ControlPrefixManifest['files'] = []; let bytes = 0;
  const take = async (name: string, maximum: number, required = true) => {
    const target = path.join(directory, ...name.split('/'));
    try { await lstat(target); } catch (e) { if (!required && (e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; }
    const value = await readPreservationFile(target, Math.min(maximum, maxBytes - bytes), options.signal, true, 8 * 1024 * 1024);
    bytes += value.proof.bytes; files.push({ path: name, ...value.proof }); return value;
  };
  const a = await take('cutover-attempt.json', 256 * 1024), r = await take('cutover-request.json', 65536);
  if (!a || !r) fail(); const attempt = parse(a.bytes), request = parse(r.bytes);
  if (a.proof.sha256 !== options.attemptSha256 || !isCutoverAttempt(attempt) || !isCutoverRequest(request) || request.operation !== operation
    || attempt.operation !== operation || attempt.version !== SODPUB_VERSION || attempt.cutoverId !== request.cutoverId || !same(attempt.request, r.proof)
    || (request.schemaVersion === 'sodpub-deployment-cutover-request-2') !== (attempt.schemaVersion === 'sodpub-deployment-cutover-attempt-2')) fail();
  const softwareRaw = await take('controller-software.json', 1024 * 1024), configRaw = await take('gateway-config.json', 65536);
  if (!softwareRaw || !configRaw) fail(); const software = parse(softwareRaw.bytes), config = parse(configRaw.bytes);
  if (!same(softwareRaw.proof, attempt.software.proof) || !isSemanticSoftware(software) || software.identitySha256 !== attempt.software.identitySha256
    || hash(semanticSoftwareContent(software)) !== software.identitySha256 || configRaw.proof.sha256 !== request.gateway.configSha256 || !isGatewayConfig(config)) fail();
  const reportRaw = await take('cutover-result.json', 256 * 1024, false), checksum = await take('cutover-result.sha256', 128, false);
  if (options.resultSha256 !== undefined && reportRaw?.proof.sha256 !== options.resultSha256) fail();
  for (const name of (operation === 'freeze' ? ['gateway-change.json', 'stop-request.json', 'capture-request.json', 'continuation-prefix.json', 'continuation-stop.json', 'continuation-current-stop.json'] : ['gateway-change.json', 'replacement-request.json']))
    await take(name, name === 'continuation-prefix.json' ? 8 * 1024 * 1024 : 256 * 1024, false);
  await runtimeDirectory(path.join(directory, 'steps'));
  const order = CUTOVER_STAGES[operation], entries = await runtimeTopEntries(path.join(directory, 'steps'), order.length), names = new Set(entries.map(e => e.name));
  if (entries.some(e => !e.isFile() || e.isSymbolicLink()) || order.slice(0, entries.length).some(n => !names.has(n + '.json'))) fail();
  const complete: Array<{ stage: string; proof: PreservationProof }> = []; let previous: PreservationProof | null = null, tail: string | null = null;
  for (let i = 0; i < entries.length; i++) {
    const stage = order[i], value = await take('steps/' + stage + '.json', 256 * 1024); if (!value) fail();
    try { const v = parse(value.bytes);
      if (!object(v) || Object.keys(v).length !== 7 || v.schemaVersion !== 'sodpub-deployment-cutover-stage-1' || v.cutoverId !== request.cutoverId || v.operation !== operation
        || v.stage !== stage || typeof v.at !== 'string' || !Number.isFinite(Date.parse(v.at)) || !same(v.previous, previous)) fail();
      complete.push({ stage, proof: value.proof }); previous = value.proof;
    } catch { if (i !== entries.length - 1) fail(); tail = stage; }
  }
  let resultState: ControlPrefixManifest['resultState'] = reportRaw ? 'unconfirmed-bytes' : 'absent';
  let declaredState: 'incomplete' | 'frozen' | 'activated-observed' | null = null;
  if (reportRaw) {
    let v: unknown; try { v = parse(reportRaw.bytes); } catch { v = null; }
    if (isCutoverResult(v)) {
      if (v.cutoverId !== request.cutoverId || v.operation !== operation || !same(v.attempt, a.proof) || v.steps.length > complete.length
        || v.steps.some((s, i) => !same(s, complete[i]))) fail();
      declaredState = v.state;
      if (checksum?.bytes.toString('utf8') === reportRaw.proof.sha256 + '  cutover-result.json\n') resultState = declaredState;
    }
  }
  files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  const manifest: ControlPrefixManifest = { schemaVersion: operation === 'freeze' ? 'sodpub-freeze-control-prefix-1' : 'sodpub-activation-control-prefix-1', attemptSha256: a.proof.sha256, resultSha256: reportRaw?.proof.sha256 ?? null,
    resultState, directories: ['steps'], files, completeStages: complete.map(s => s.stage), unconfirmedTail: tail, bytes, revision: '',
    scope: 'selected-immediate-control-bytes-only-not-child-payload-success-controller-exit-or-current-state' };
  const { revision: _empty, ...content } = manifest; manifest.revision = hash(workbenchDraftJson(content));
  return { directory, attempt, request, manifest, declaredState, config };
}
export type FreezePrefixManifest = ControlPrefixManifest & { schemaVersion: 'sodpub-freeze-control-prefix-1' };
export async function readFreezeControlPrefix(options: PrefixOptions) {
  const selected = await readControlPrefix(options, 'freeze'); if (selected.request.operation !== 'freeze') fail();
  return { ...selected, request: selected.request };
}
export async function readActivationControlPrefix(options: PrefixOptions) {
  const selected = await readControlPrefix(options, 'activate'); if (selected.request.operation !== 'activate') fail();
  return { ...selected, request: selected.request };
}
/** Bind the old selected stop authority to a new operator's request without adopting any old command outcome. */
function stopBinding(previous: Awaited<ReturnType<typeof readFreezeControlPrefix>>, oldStop: unknown, currentStop: unknown, currentStopFile: string) {
  if (!isDeploymentLifecycleRequest(oldStop) || !isDeploymentLifecycleRequest(currentStop) || oldStop.action !== 'stop' || currentStop.action !== 'stop'
    || oldStop.leaveMonitorUnchanged || currentStop.leaveMonitorUnchanged || oldStop.startup.attemptSha256 !== currentStop.startup.attemptSha256) fail();
  const oldStartup = path.resolve(path.dirname(previous.attempt.paths.stopRequest), oldStop.startup.directory), currentStartup = path.resolve(path.dirname(currentStopFile), currentStop.startup.directory);
  const bindings = (v: DeploymentLifecycleRequest) => [...v.bindings].sort((a, b) => a.service < b.service ? -1 : a.service > b.service ? 1 : 0);
  if (oldStartup !== previous.attempt.paths.startup || currentStartup !== oldStartup || !same(bindings(oldStop), bindings(currentStop))) fail();
}
export function checkFreezeContinuationHead(previous: Awaited<ReturnType<typeof readFreezeControlPrefix>>, request: FreezeContinuationRequest, gateway: Awaited<ReturnType<typeof readGatewayState>>) {
  const selected = gateway.records.find(r => same(r.head, request.gateway.expectedHead)); if (!selected || selected.record.selection.mode !== 'maintenance') fail();
  const alreadyHeld = previous.request.schemaVersion === 'sodpub-deployment-cutover-request-2' && same(selected.head, previous.request.gateway.expectedHead);
  const requestedMaintenance = selected.record.changeId === previous.request.cutoverId && same(selected.record.previous, previous.request.gateway.expectedHead)
    && selected.record.actor === previous.request.actor && selected.record.rationale === previous.request.rationale && selected.record.requestedAt === previous.request.requestedAt;
  if (!alreadyHeld && !requestedMaintenance) fail();
}
export async function prepareFreezeContinuation(request: FreezeContinuationRequest, requestBase: string, paths: Record<string, string>, currentStop: unknown,
  gateway: Awaited<ReturnType<typeof readGatewayState>>, signal: AbortSignal) {
  const previous = await readFreezeControlPrefix({ directory: paths.continuation, attemptSha256: request.continuation.attemptSha256,
    resultSha256: request.continuation.resultSha256 ?? undefined, signal });
  if (previous.declaredState === 'frozen' || previous.manifest.revision !== request.continuation.prefixSha256 || previous.manifest.resultSha256 !== request.continuation.resultSha256
    || previous.request.cutoverId === request.cutoverId || previous.request.gateway.configSha256 !== request.gateway.configSha256 || previous.attempt.paths.gateway !== paths.gateway
    || previous.request.predecessor.targetId !== request.predecessor.targetId || gateway.record.selection.mode !== 'maintenance' || !same(gateway.head, request.gateway.expectedHead)) fail();
  checkFreezeContinuationHead(previous, request, gateway);
  const stopFile = path.resolve(requestBase, request.continuation.stopRequestFile), oldStop = await runtimeJson(stopFile, signal, 256 * 1024);
  if (oldStop.sha256 !== previous.request.predecessor.sha256) fail(); stopBinding(previous, oldStop.value, currentStop, paths.stopRequest);
  return { previous, stopFile, oldStop };
}
export async function retainFreezeContinuation(directory: string, prepared: Awaited<ReturnType<typeof prepareFreezeContinuation>>, currentStop: Buffer, signal: AbortSignal) {
  const target = path.join(directory, 'continuation'); await mkdir(target, { mode: 0o700 }); await mkdir(path.join(target, 'steps'), { mode: 0o700 });
  for (const file of prepared.previous.manifest.files) await copyPreservationFile(path.join(prepared.previous.directory, ...file.path.split('/')), path.join(target, ...file.path.split('/')), file, signal, 8 * 1024 * 1024);
  await writePreservationFile(path.join(directory, 'continuation-prefix.json'), encode(prepared.previous.manifest), 8 * 1024 * 1024);
  await writePreservationFile(path.join(directory, 'continuation-stop.json'), prepared.oldStop.data!, 256 * 1024);
  await writePreservationFile(path.join(directory, 'continuation-current-stop.json'), currentStop, 256 * 1024);
  const copied = await readFreezeControlPrefix({ directory: target, attemptSha256: prepared.previous.manifest.attemptSha256, signal });
  const original = await readFreezeControlPrefix({ directory: prepared.previous.directory, attemptSha256: prepared.previous.manifest.attemptSha256, signal });
  if (!same(copied.manifest, prepared.previous.manifest) || !same(original.manifest, copied.manifest)) fail();
}
/** Inspect the retained immediate predecessor only; old child data/outcomes are not promoted to current success. */
export async function inspectFreezeContinuation(directory: string, request: FreezeContinuationRequest, attempt: CutoverAttempt, signal: AbortSignal) {
  if (attempt.paths.continuation !== path.resolve(attempt.requestBase, request.continuation.directory)) fail();
  const selected = await readFreezeControlPrefix({ directory: path.join(directory, 'continuation'), attemptSha256: request.continuation.attemptSha256, signal });
  const manifest = await runtimeJson(path.join(directory, 'continuation-prefix.json'), signal, 8 * 1024 * 1024);
  const oldStop = await runtimeJson(path.join(directory, 'continuation-stop.json'), signal, 256 * 1024), currentStop = await runtimeJson(path.join(directory, 'continuation-current-stop.json'), signal, 256 * 1024);
  if (selected.declaredState === 'frozen' || !same(selected.manifest, manifest.value) || selected.manifest.revision !== request.continuation.prefixSha256
    || selected.manifest.resultSha256 !== request.continuation.resultSha256 || oldStop.sha256 !== selected.request.predecessor.sha256 || currentStop.sha256 !== request.predecessor.sha256
    || selected.request.gateway.configSha256 !== request.gateway.configSha256 || selected.attempt.paths.gateway !== attempt.paths.gateway || selected.request.predecessor.targetId !== request.predecessor.targetId
    || selected.request.cutoverId === request.cutoverId) fail();
  if (!isDeploymentLifecycleRequest(currentStop.value) || currentStop.value.actor !== request.actor || currentStop.value.rationale !== request.rationale) fail();
  stopBinding(selected, oldStop.value, currentStop.value, attempt.paths.stopRequest);
  return { prefixSha256: selected.manifest.revision, previousCutoverId: selected.request.cutoverId, previousResultState: selected.manifest.resultState,
    completeControlStages: selected.manifest.completeStages.length, unconfirmedTail: selected.manifest.unconfirmedTail,
    scope: selected.manifest.scope };
}
