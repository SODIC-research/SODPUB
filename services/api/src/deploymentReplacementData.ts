import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { SODPUB_VERSION, API_DATA_SNAPSHOT_LIMITS, DEPLOYMENT_REPLACEMENT_LIMITS as limits, isContainerDataAttempt, isContainerDataResult, isContainerDataPass,
  DEPLOYMENT_REPLACEMENT_CAPACITIES,containerDataCapacity,containerDataLimits,apiDataSnapshotLimits,
  installationMaterializationCapacity,installationMaterializationLimits,deploymentReplacementLimits,
  isNativeReplacementData,nativeReplacementCapacity,apiDataSnapshotRevisionInput,apiDataRestorationCapacity,
  isDeploymentStartupRequest, isInstallationRuntimeRequest, isInstallationMaterialization, isApiDataRestorationReceipt, isDeploymentObservation,
  isApiDataInventory, hasNativeReplacementDataContinuity, workbenchDraftJson,
  type InstallationCapacity,type DeploymentReplacementOrigin, type DeploymentReplacementPaths, type DeploymentReplacementAdmission, type NativeReplacementRestoration } from '@sodpub/core';
import { runtimeJson, runtimeDirectory, runtimeContains, runtimeDigest as hash } from './nodeRuntimeFiles.js';
import { readPreservationFile, copyPreservationFile } from './installationPreservationFiles.js';
import { inspectContainerDataSnapshot } from './containerDataSnapshotInspection.js';
import { readContainerDataPhase } from './containerDataSnapshot.js';
import { containerDataHistoryInventory, copyContainerDataHistory } from './containerDataHistory.js';
import { inspectApiDataSnapshot, observeStableApiData } from './apiDataSnapshots.js';
import { verifyInstallationRuntime } from './installationRuntime.js';

export class DeploymentReplacementError extends Error { constructor() { super('deployment-replacement-unconfirmed-keep-all-projects-and-partial-output'); } }
export function replacementFail(): never { throw new DeploymentReplacementError(); }
export const replacementSame = (a: unknown, b: unknown) => workbenchDraftJson(a) === workbenchDraftJson(b);
export const replacementProof = (v: { bytes: number; sha256: string }) => ({ bytes: v.bytes, sha256: v.sha256 });
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
function fail(): never { return replacementFail(); }
const same = replacementSame;

/** Selected complete capture, including actual snapshot bytes. Does not observe a daemon. */
export async function readReplacementOrigin(directory: string, pins: { attemptSha256: string; resultSha256: string }, signal: AbortSignal) {
  const inspected = await inspectContainerDataSnapshot({ directory, ...pins, signal });
  if (inspected.state !== 'captured' || !inspected.snapshot) fail();
  const attemptRaw = await runtimeJson(path.join(directory, 'attempt.json'), signal, limits.metadataBytes), attempt = attemptRaw.value;
  const resultRaw = await runtimeJson(path.join(directory, 'result.json'), signal, limits.metadataBytes), result = resultRaw.value;
  if (!isContainerDataAttempt(attempt) || !isContainerDataResult(result) || attemptRaw.sha256!==pins.attemptSha256 || resultRaw.sha256!==pins.resultSha256) fail();
  const capacity=containerDataCapacity(attempt);
  const passRaw = await runtimeJson(path.join(directory, 'pass-1.json'), signal, containerDataLimits(capacity).inventoryBytes), pass = passRaw.value;
  if (!isContainerDataPass(pass) || containerDataCapacity(result)!==capacity || containerDataCapacity(pass)!==capacity
    || !same(replacementProof(passRaw),result.passes[0]?.proof) || attempt.version !== SODPUB_VERSION || !result.snapshot) fail();
  const snapshot = await inspectApiDataSnapshot(path.join(directory, 'snapshot'), result.snapshot.manifestSha256, signal);
  const manifestRaw = await runtimeJson(path.join(directory, 'snapshot/manifest.json'), signal, apiDataSnapshotLimits(capacity).manifestBytes);
  if(manifestRaw.sha256!==result.snapshot.manifestSha256)fail();
  const baseline = await readContainerDataPhase(path.join(directory, 'before'), attempt, result.observations[0].proof, result.observations[0].setting, signal);
  const origin: DeploymentReplacementOrigin = { captureId: attempt.captureId, operationId: attempt.source.operationId, projectName: attempt.source.projectName,
    dockerContext: attempt.source.dockerContext, expectedEngineId: attempt.source.expectedEngineId, apiContainerId: attempt.source.apiContainerId,
    snapshotId: snapshot.manifest.snapshotId, manifestSha256: snapshot.manifestSha256, dataRevision: pass.revision };
  return { attemptRaw, resultRaw, passRaw, manifestRaw, attempt, result, pass, snapshot, baseline, origin, capacity };
}
/** Retain capture history and one complete checked snapshot. Staging bytes are deliberately not duplicated. */
export async function copyReplacementOrigin(source: string, target: string, origin: Awaited<ReturnType<typeof readReplacementOrigin>>, signal: AbortSignal) {
  await mkdir(target, { mode: 0o700 });
  for (const file of ['request.json', 'attempt.json', 'result.json', 'result.sha256', 'history.json', 'controller-software.json', 'pass-1.json', 'pass-2.json']) {
    const maximum = file === 'controller-software.json' ? 1024 * 1024 : /^pass-[12]\.json$/.test(file) ? containerDataLimits(origin.capacity).inventoryBytes : limits.dataBytes;
    const raw = await readPreservationFile(path.join(source, file), maximum, signal);
    await copyPreservationFile(path.join(source, file), path.join(target, file), raw.proof, signal, maximum);
  }
  for (const file of ['source', 'before', 'between', 'after']) {
    const inventory = await containerDataHistoryInventory(path.join(source, file), signal);
    await copyContainerDataHistory(path.join(source, file), path.join(target, file), inventory, signal);
  }
  const snapshotDirectory = path.join(target, 'snapshot'); await mkdir(snapshotDirectory, { mode: 0o700 });
  await mkdir(path.join(snapshotDirectory, 'files'), { mode: 0o700 });
  for (const name of origin.snapshot.manifest.directories) await mkdir(path.join(snapshotDirectory, 'files', ...name.split('/')), { mode: 0o700 });
  for (const file of origin.snapshot.manifest.files) await copyPreservationFile(path.join(source, 'snapshot/files', ...file.path.split('/')),
    path.join(snapshotDirectory, 'files', ...file.path.split('/')), file, signal, API_DATA_SNAPSHOT_LIMITS.fileBytes);
  await copyPreservationFile(path.join(source, 'snapshot/manifest.json'), path.join(snapshotDirectory, 'manifest.json'), replacementProof(origin.manifestRaw), signal, apiDataSnapshotLimits(origin.capacity).manifestBytes);
  const copied = await readReplacementOrigin(target, { attemptSha256: origin.attemptRaw.sha256, resultSha256: origin.resultRaw.sha256 }, signal);
  if (!same(copied.origin, origin.origin) || !same(copied.baseline, origin.baseline)) fail();
}

export const REPLACEMENT_CANDIDATE_FILES = {
  startupRequest: ['startup-request.json', 65536], runtimeRequest: ['runtime-request.json', 256 * 1024], runtime: ['runtime.json', 4 * 1024 * 1024],
  materialization: ['installation.json', limits.materializationBytes], restoration: ['restoration.json', 16384],
  data: ['data.json', limits.dataBytes], deployment: ['deployment.json', 4 * 1024 * 1024]
} as const;
export function replacementCandidateFiles(capacity:InstallationCapacity='standard'){
  if(capacity==='standard')return REPLACEMENT_CANDIDATE_FILES;
  const selected=deploymentReplacementLimits(capacity);
  return {...REPLACEMENT_CANDIDATE_FILES,materialization:['installation.json',selected.materializationBytes] as const,data:['data.json',selected.dataBytes] as const};
}
export type ReplacementCandidateRecords = { -readonly [K in keyof typeof REPLACEMENT_CANDIDATE_FILES]: Awaited<ReturnType<typeof runtimeJson>> };
/** Shared binding check over original or retained files; never follows their embedded original paths. */
export function bindReplacementCandidate(records: ReplacementCandidateRecords, paths: DeploymentReplacementPaths, origin: DeploymentReplacementOrigin,
  originalInventory: Awaited<ReturnType<typeof readReplacementOrigin>>['pass']['inventory'],originCapacity:InstallationCapacity='standard',expectedCapacity?:InstallationCapacity) {
  const start = records.startupRequest.value, request = records.runtimeRequest.value, runtime = records.runtime.value, installation = records.materialization.value,
    restoration = records.restoration.value, data = records.data.value, deployment = records.deployment.value;
  if (!isDeploymentStartupRequest(start) || !isInstallationRuntimeRequest(request) || !object(runtime) || runtime.schemaVersion !== 'sodpub-installation-runtime-1'
    || runtime.version !== SODPUB_VERSION || !object(runtime.installation) || !isInstallationMaterialization(installation) || !installation.apiData
    || !isApiDataRestorationReceipt(restoration) || !isNativeReplacementData(data) || !isDeploymentObservation(deployment)) fail();
  const capacity=installationMaterializationCapacity(installation);
  if(originCapacity==='research'&&capacity!=='research'||expectedCapacity!==undefined&&expectedCapacity!==capacity
    ||!isApiDataInventory(originalInventory,originCapacity)||nativeReplacementCapacity(data)!==capacity||apiDataRestorationCapacity(restoration)!==originCapacity
    ||records.materialization.bytes>installationMaterializationLimits(capacity).metadataBytes||records.data.bytes>deploymentReplacementLimits(capacity).dataBytes
    ||data.revision!==hash(workbenchDraftJson(apiDataSnapshotRevisionInput(data.inventory,capacity))))fail();
  const restored = installation.apiData, dataDirectory = path.join(paths.installation, 'api-data');
  if (runtime.installation.directory !== paths.installation || runtime.installation.manifestSha256 !== records.materialization.sha256 || installation.version !== SODPUB_VERSION
    || installation.preservation.installationId !== runtime.installation.installationId || installation.materializationId !== runtime.installation.materializationId
    || request.installation.manifestSha256 !== records.materialization.sha256 || path.resolve(path.dirname(paths.runtimeRequest), request.installation.directory) !== paths.installation
    || start.runtime.manifestSha256 !== records.runtime.sha256 || path.resolve(path.dirname(paths.startupRequest), start.runtime.directory) !== paths.runtime
    || start.runtimeRequest.sha256 !== records.runtimeRequest.sha256 || path.resolve(path.dirname(paths.startupRequest), start.runtimeRequest.file) !== paths.runtimeRequest
    || !same(runtime.request, replacementProof(records.runtimeRequest)) || request.dockerContext !== origin.dockerContext || request.expectedEngineId !== origin.expectedEngineId
    || request.projectName === origin.projectName || runtime.projectName !== request.projectName || runtime.dockerContext !== request.dockerContext || runtime.expectedEngineId !== request.expectedEngineId
    || typeof runtime.runtimeId !== 'string' || typeof runtime.installation.installationId !== 'string' || data.directory !== dataDirectory
    || restored.directory !== 'api-data' || restored.snapshotId !== origin.snapshotId || restored.manifestSha256 !== origin.manifestSha256
    || records.restoration.sha256 !== restored.receiptSha256 || restoration.restorationId !== restored.restorationId || restoration.snapshotId !== restored.snapshotId
    || restoration.manifestSha256 !== restored.manifestSha256 || restoration.sourceVersion !== SODPUB_VERSION || restoration.destinationVersion !== SODPUB_VERSION) fail();
  const api = request.services.find(s => s.role === 'api');
  if (!api || api.mounts.filter(m => m.target === '/app/data' && m.source.kind === 'api-data' && !m.readOnly).length !== 1) fail();
  // The ordinary runtime verifier binds all request/image bytes. Require declared-version Docker build evidence for each selected SODPUB component as well.
  if (deployment.installationId !== installation.preservation.installationId || request.services.filter(s => s.role !== 'dependency').some(s => !deployment.containers.some(row =>
    row.selection.component === s.role && row.image?.id === s.imageId && row.build.state === 'captured' && row.build.summary?.component === s.role
    && row.build.summary.mode === 'docker' && row.build.summary.version === SODPUB_VERSION))) fail();
  const receipt: NativeReplacementRestoration = { restorationId: restored.restorationId, snapshotId: restored.snapshotId, manifestSha256: restored.manifestSha256, receiptSha256: restored.receiptSha256 };
  if (!hasNativeReplacementDataContinuity(originalInventory, data.inventory, receipt,capacity) || restored.files !== originalInventory.files.length || restored.bytes !== originalInventory.bytes
    || restoration.restoredFiles !== originalInventory.files.length || restoration.restoredBytes !== originalInventory.bytes) fail();
  return { projectName: request.projectName, runtimeId: runtime.runtimeId, installationId: runtime.installation.installationId,
    dataDirectory, dataRevision: data.revision, restoration: receipt } satisfies DeploymentReplacementAdmission['candidate'];
}
export async function readReplacementCandidate(paths: DeploymentReplacementPaths, origin: DeploymentReplacementOrigin,
  inventory: Awaited<ReturnType<typeof readReplacementOrigin>>['pass']['inventory'], signal: AbortSignal,originCapacity:InstallationCapacity='standard') {
  const start = await runtimeJson(paths.startupRequest, signal, 65536);
  if (!isDeploymentStartupRequest(start.value)) fail();
  const verified = await verifyInstallationRuntime({ requestFile: paths.runtimeRequest, requestSha256: start.value.runtimeRequest.sha256,
    directory: paths.runtime, manifestSha256: start.value.runtime.manifestSha256, confirmedStopped: true, localBindHost: true, signal });
  if (await runtimeDirectory(verified.runtime.installation.directory) !== paths.installation) fail();
  const materialization = await runtimeJson(path.join(paths.installation, 'installation.json'), signal, DEPLOYMENT_REPLACEMENT_CAPACITIES.research.materializationBytes);
  if (!isInstallationMaterialization(materialization.value) || !materialization.value.apiData) fail();
  const capacity=installationMaterializationCapacity(materialization.value);
  if(materialization.bytes>installationMaterializationLimits(capacity).metadataBytes||originCapacity==='research'&&capacity!=='research')fail();
  const observed = { directory: path.join(paths.installation, 'api-data'), ...await observeStableApiData(path.join(paths.installation, 'api-data'), true, signal,capacity,capacity==='research') };
  const dataBytes = Buffer.from(JSON.stringify(observed, null, 2) + '\n');
  const records: ReplacementCandidateRecords = { startupRequest: start, runtimeRequest: await runtimeJson(paths.runtimeRequest, signal, 256 * 1024),
    runtime: await runtimeJson(path.join(paths.runtime, 'runtime.json'), signal, 4 * 1024 * 1024), materialization,
    restoration: await runtimeJson(path.join(paths.installation, 'api-data/.api-data-restorations', materialization.value.apiData.restorationId + '.json'), signal, 16384),
    deployment: await runtimeJson(path.join(paths.installation, 'preserved/deployment/capture.json'), signal, 4 * 1024 * 1024),
    data: { bytes: dataBytes.length, sha256: hash(dataBytes), mode: 0o600, data: dataBytes, value: observed } };
  return { records, candidate: bindReplacementCandidate(records, paths, origin, inventory,originCapacity,capacity), runtime: verified.runtime, capacity };
}
export function replacementIndependent(oldRoots: string[], newRoots: string[]) {
  if (newRoots.some(n => oldRoots.some(o => runtimeContains(o, n) || runtimeContains(n, o)))
    || runtimeContains(newRoots[0], newRoots[1]) || runtimeContains(newRoots[1], newRoots[0])) fail();
}
