import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { isInstallationRuntimeRequest, isDeploymentEngine, isStartupResources,deploymentReplacementCapacity, type ActivationAdoptionRequest, type DeploymentContainer } from '@sodpub/core';
import { inspectDeployment } from '../../../packages/core/dist/deploymentObservation.js';
import { readActivationControlPrefix } from './deploymentCutoverPrefix.js';
import { inspectDeploymentCutover } from './deploymentCutoverInspection.js';
import { readReplacementAdmissionPrefix } from './deploymentReplacementInspection.js';
import { REPLACEMENT_CANDIDATE_FILES,replacementCandidateFiles, copyReplacementOrigin } from './deploymentReplacementData.js';
import { copyFrozenCutover } from './deploymentCutover.js';
import { copyContainerDataHistory } from './containerDataHistory.js';
import { readPreservationFile, copyPreservationFile } from './installationPreservationFiles.js';
import { selectedState } from './deploymentStartup.js';
import { runtimeJson } from './nodeRuntimeFiles.js';
import type { readGatewayState } from './frontendGatewayState.js';
import { cutoverSame as same, cutoverFail as fail, cutoverObject as object, cutoverProof as proof } from './deploymentCutoverFiles.js';

/** Complete retained source admission; no embedded original paths, live data, daemon or old final-result interpretation. */
export async function readActivationHistory(options: { directory: string; attemptSha256: string; resultSha256?: string; signal: AbortSignal }) {
  const prefix = await readActivationControlPrefix(options), signal = options.signal, request = prefix.request;
  if (prefix.declaredState === 'activated-observed' || !prefix.manifest.completeStages.includes('replacement-intent')) fail();
  const raw = await runtimeJson(path.join(prefix.directory, 'replacement-request.json'), signal, 65536);
  const replacement = await readReplacementAdmissionPrefix({ directory: path.join(prefix.directory, 'replacement'), signal });
  if (raw.sha256 !== request.candidate.sha256 || !same(proof(raw), replacement.attempt.request) || !same(raw.value, replacement.request)
    || replacement.attempt.actor !== request.actor || replacement.attempt.rationale !== request.rationale
    || path.resolve(prefix.attempt.requestBase, request.candidate.replacementRequestFile) !== prefix.attempt.paths.replacementRequest
    || path.dirname(prefix.attempt.paths.replacementRequest) !== replacement.attempt.requestBase
    || path.resolve(replacement.attempt.requestBase, replacement.request.capture.directory) !== path.join(prefix.attempt.paths.freeze, 'capture')) fail();
  const frozen = await inspectDeploymentCutover({ directory: path.join(prefix.directory, 'freeze'), attemptSha256: request.freeze.attemptSha256, resultSha256: request.freeze.resultSha256, signal });
  if (frozen.state !== 'frozen' || !same(frozen.maintenanceHead, request.gateway.expectedHead) || frozen.configSha256 !== request.gateway.configSha256
    || replacement.request.capture.attemptSha256 !== frozen.captureAttemptSha256 || replacement.request.capture.resultSha256 !== frozen.captureResultSha256) fail();
  const freezeBound = (await runtimeJson(path.join(prefix.directory, 'steps/freeze-bound.json'), signal, 256 * 1024)).value;
  if (!object(freezeBound) || !same(freezeBound.details, { attemptSha256: request.freeze.attemptSha256, resultSha256: request.freeze.resultSha256 })) fail();
  const intent = (await runtimeJson(path.join(prefix.directory, 'steps/replacement-intent.json'), signal, 256 * 1024)).value;
  const target = prefix.config.targets.find(t => t.id === request.candidate.targetId), runtimeRequest = replacement.records.runtimeRequest.value;
  if (!target || !object(intent) || !object(intent.details) || !same(intent.details.request, proof(raw)) || intent.details.targetId !== target.id || intent.details.origin !== target.origin
    || !isInstallationRuntimeRequest(runtimeRequest) || runtimeRequest.services.find(s => s.role === 'api')?.environment.SODPUB_PUBLIC_BASE_URL !== prefix.config.publicOrigin) fail();
  return { prefix, replacement, frozen, target };
}
export type ActivationHistory = Awaited<ReturnType<typeof readActivationHistory>>;
export function admissionPins(history: ActivationHistory) {
  const { revision, selection } = history.replacement;
  return { revision, attemptSha256: selection.attemptSha256, admissionSha256: selection.admissionSha256, boundarySha256: selection.boundarySha256,
    startupAttemptSha256: selection.startupAttemptSha256, writeBoundarySha256: selection.writeBoundarySha256 };
}
export function matchActivationHistory(history: ActivationHistory, request: ActivationAdoptionRequest) {
  if (history.prefix.manifest.revision !== request.predecessor.prefixSha256 || history.prefix.manifest.resultSha256 !== request.predecessor.resultSha256
    || !same(admissionPins(history), request.admission) || history.prefix.request.cutoverId === request.adoptionId
    || history.prefix.request.gateway.configSha256 !== request.gateway.configSha256) fail();
}
/** An explicit original-intent completion may address only its next immutable sequence slot. */
export function checkAdoptionGatewaySelection(gateway: Awaited<ReturnType<typeof readGatewayState>>, history: ActivationHistory, request: ActivationAdoptionRequest) {
  if (!same(gateway.head, request.gateway.expectedHead) || gateway.records.some(r => r.record.changeId === request.adoptionId)) fail();
  if (request.mode === 'observe') {
    if (gateway.pending.length || gateway.record.selection.mode !== 'serving' || gateway.record.selection.targetId !== history.target.id) fail();
  } else {
    if (!same(gateway.head, history.prefix.request.gateway.expectedHead) || gateway.record.selection.mode !== 'maintenance') fail();
    const slot = String(gateway.head.sequence + 1).padStart(6, '0') + '.json';
    if (gateway.pending.some(p => request.mode !== 'finish-original' || !['requests/' + slot, 'records/' + slot, 'admissions/' + slot].includes(p))) fail();
  }
}
/** Retain a closed selection, including both historical full snapshots, without copying partial staging or current API data. */
export async function retainActivationHistory(history: ActivationHistory, target: string, signal: AbortSignal) {
  await mkdir(target, { mode: 0o700 }); await mkdir(path.join(target, 'steps'), { mode: 0o700 });
  for (const file of history.prefix.manifest.files) await copyPreservationFile(path.join(history.prefix.directory, ...file.path.split('/')), path.join(target, ...file.path.split('/')), file, signal, 8 * 1024 * 1024);
  await copyFrozenCutover(path.join(history.prefix.directory, 'freeze'), path.join(target, 'freeze'), signal);
  const source = history.replacement.directory, replacement = path.join(target, 'replacement'); await mkdir(replacement, { mode: 0o700 });
  for (const file of history.replacement.selection.files) await copyPreservationFile(path.join(source, file.path), path.join(replacement, file.path), file, signal, 1024 * 1024);
  await copyReplacementOrigin(path.join(source, 'origin'), path.join(replacement, 'origin'), history.replacement.origin, signal);
  await mkdir(path.join(replacement, 'candidate'), { mode: 0o700 });
  for (const [key, [file, maximum]] of Object.entries(replacementCandidateFiles(deploymentReplacementCapacity(history.replacement.admission)))) await copyPreservationFile(path.join(source, 'candidate', file), path.join(replacement, 'candidate', file), proof(history.replacement.records[key as keyof typeof REPLACEMENT_CANDIDATE_FILES]), signal, maximum);
  for (const dir of ['checks', 'run'] as const) await copyContainerDataHistory(path.join(source, dir), path.join(replacement, dir), history.replacement.selection[dir], signal,dir==='checks'?history.replacement.origin.capacity:'standard');
}
/** Reconstruct every selected container's identity/readiness/build; exact current IDs are operator pins, never guessed. */
export async function inspectAdoptionCurrent(directory: string, history: ActivationHistory, request: ActivationAdoptionRequest, expected: { bytes: number; sha256: string }, signal: AbortSignal) {
  const raw = await runtimeJson(path.join(directory, 'observation.json'), signal, 256 * 1024), v = raw.value, plan = history.replacement.startup.plan;
  if (!same(proof(raw), expected) || !object(v) || v.schemaVersion !== 'sodpub-deployment-startup-observation-1' || v.operationId !== plan.operationId || v.attemptSha256 !== request.admission.startupAttemptSha256
    || v.error !== null || v.selectedServicesConfirmed !== true || !isDeploymentEngine(v.engineBefore) || !isDeploymentEngine(v.engineAfter) || !same(v.engineBefore, v.engineAfter) || v.engineBefore.id !== plan.expectedEngineId
    || !isStartupResources(v.resourcesBefore) || !isStartupResources(v.resourcesAfter) || !object(v.capture) || typeof v.capture.sha256 !== 'string' || !same(v.originalGaps, plan.originalGaps)) fail();
  const checksum = await readPreservationFile(path.join(directory, 'observation.sha256'), 128, signal, true);
  if (checksum.bytes.toString('utf8') !== raw.sha256 + '  observation.json\n') fail();
  const capture = await inspectDeployment({ manifestFile: path.join(directory, 'capture/capture.json'), manifestSha256: v.capture.sha256, signal }), observed = capture.observation;
  const state = selectedState(plan, observed, v.resourcesBefore, v.resourcesAfter);
  if (!same(v.observed, state) || !state.allServicesReady || !state.buildEvidenceComplete || !observed.engine.stable || observed.engine.after?.id !== plan.expectedEngineId
    || !same(state.rows.map(r => ({ service: r.service, containerId: r.containerId })).sort((a, b) => a.service.localeCompare(b.service)), [...request.candidate.bindings].sort((a, b) => a.service.localeCompare(b.service)))) fail();
  const apiService = plan.services.find(s => s.role === 'api'), api = observed.containers.find(c => c.selection.id === apiService?.name), frontendService = plan.services.find(s => s.role === 'frontend');
  const frontend = observed.containers.find(c => c.selection.id === frontendService?.name)?.build.summary;
  if (!api?.before || !api.after || !frontend || frontend.component !== 'frontend' || frontend.mode !== 'docker') fail();
  for (const c of [api.before, api.after]) checkAdoptionMount(c, request);
  return { capture, apiBefore: api.before, apiAfter: api.after, frontend, observationSha256: raw.sha256 };
}
export function checkAdoptionMount(container: DeploymentContainer, request: ActivationAdoptionRequest) {
  const mounts = container.mounts.filter(m => m.destination === '/app/data');
  if (!container.readOnlyRootfs || container.privileged || mounts.length !== 1 || mounts[0].type !== 'bind' || !mounts[0].readWrite
    || mounts[0].sourceSha256 !== request.candidate.apiDataMountSourceSha256 || container.mounts.some(m => m.destination === '/app' || m.destination.startsWith('/app/data/'))) fail();
}
