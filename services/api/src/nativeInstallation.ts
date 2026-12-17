import path from 'node:path';
import { lstat } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { NATIVE_INSTALLATION_LIMITS as limits, NATIVE_INSTALLATION_SCOPE as scope, SODPUB_VERSION, isNativeInstallationRequest, isNativeInstallation,
  installationMaterializationCapacity, installationPreservationCapacity, installationPreservationLimits,
  isNativeInstallationBinding, nativeMaterializationRequest, isInstallationMaterializationRequest, isInstallationPreservation, isDeploymentObservation, isNodeRuntimePrepared, preservationHash,
  type NativeInstallation, type NativeInstallationRequest, type NativeInstallationBinding, type InstallationPreservation } from '@sodpub/core';
import { inspectInstallationPreservation } from './installationPreservation.js';
import { materializeInstallation, verifyInstallationMaterialization } from './installationMaterialization.js';
import { inspectNodeRuntimeCapsule, copyNodeRuntimeCapsule, prepareNodeRuntime, verifyPreparedNodeRuntime } from './nodeRuntime.js';
import { reservePreservationOutput } from './installationPreservationFiles.js';
import { runtimeDirectory, runtimeNoClaims, runtimeJson, runtimeWrite, runtimeFile, runtimeTopEntries, runtimeEncode as encode } from './nodeRuntimeFiles.js';
export class NativeInstallationError extends Error { constructor(code = 'native-installation-unavailable') { super(code); } }
const fail = (code: string): never => { throw new NativeInstallationError(code); };
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const proof = (v: { bytes: number; sha256: string }) => ({ bytes: v.bytes, sha256: v.sha256 });
const stamp = () => new Date().toISOString();
const operation = (confirmed: boolean, signal: AbortSignal) => { if (confirmed !== true) fail('native-installation-offline-confirmation-required'); return AbortSignal.any([signal, AbortSignal.timeout(limits.operationMs)]); };
type RuntimeInspection = Awaited<ReturnType<typeof inspectNodeRuntimeCapsule>>;
async function binding(directory: string, preserved: InstallationPreservation, runtime: RuntimeInspection, signal: AbortSignal): Promise<NativeInstallationBinding> {
  if (!runtime.builds.some(b => b.component === 'api') || runtime.context.version !== SODPUB_VERSION || preserved.version !== runtime.context.version
    || preserved.apiDataSnapshot && preserved.apiDataSnapshot.version !== runtime.context.version) fail('native-installation-software-version-or-api-build-mismatch');
  const raw = await runtimeJson(path.join(directory, 'deployment/capture.json'), signal, 8 * 1024 * 1024), capture = raw.value;
  if (raw.sha256 !== preserved.deployment.sha256 || !isDeploymentObservation(capture)) return fail('native-installation-deployment-binding-mismatch');
  const sourceSha256 = runtime.builds[0].sourceSha256, imageBuilds: NativeInstallationBinding['imageBuilds'] = [], withoutCapturedBuild: string[] = [];
  for (const row of capture.containers) {
    if (row.build.state !== 'captured' || !row.build.summary) { withoutCapturedBuild.push(row.selection.id); continue; }
    const summary = row.build.summary;
    if (summary.source.sha256 !== sourceSha256 || summary.version !== runtime.context.version) fail('native-installation-selected-build-source-mismatch');
    imageBuilds.push({ selectionId: row.selection.id, component: summary.component, identitySha256: summary.identitySha256, sourceSha256: summary.source.sha256 });
  }
  imageBuilds.sort((a, b) => a.selectionId < b.selectionId ? -1 : a.selectionId > b.selectionId ? 1 : 0); withoutCapturedBuild.sort();
  const apiSnapshot = preserved.apiDataSnapshot ? { snapshotId: preserved.apiDataSnapshot.snapshotId, manifestSha256: preserved.apiDataSnapshot.manifestSha256, version: preserved.apiDataSnapshot.version } : null;
  const value: NativeInstallationBinding = { sourceSha256, selectedComponents: runtime.builds.map(b => b.component), version: runtime.context.version,
    imageBuilds, withoutCapturedBuild, imageSourceComparison: imageBuilds.length ? 'matched-available-builds' : 'no-image-build-evidence', apiSnapshot };
  if (!isNativeInstallationBinding(value)) return fail('native-installation-binding-contract-mismatch'); return value;
}
const attemptValue = (value: Pick<NativeInstallation, 'assemblyId' | 'startedAt' | 'actor' | 'rationale' | 'request'>) => ({
  schemaVersion: 'sodpub-native-installation-attempt-1', assemblyId: value.assemblyId, startedAt: value.startedAt, actor: value.actor, rationale: value.rationale,
  request: value.request, targetProcessesStopped: true, scope });
function mappings(request: NativeInstallationRequest, preserved: InstallationPreservation) {
  if (request.configurationTargets.length !== preserved.configurationFiles.length || request.configurationTargets.some(t => !preserved.configurationFiles.some(f => f.id === t.id))
    || request.profileTargets.length !== preserved.profiles.length || request.profileTargets.some(t => !preserved.profiles.some(p => p.id === t.id))) fail('native-installation-map-all-original-configuration-and-profiles');
}
async function requireNewAssemblyParent(output: string, signal: AbortSignal) {
  let ancestor = await runtimeDirectory(path.dirname(path.resolve(output)));
  for (;;) {
    signal.throwIfAborted();
    for (const marker of ['native-attempt.json', 'native-installation.json']) {
      try { await lstat(path.join(ancestor, marker)); }
      catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue; throw error; }
      fail('native-installation-output-inside-existing-assembly');
    }
    const next = path.dirname(ancestor); if (next === ancestor) return; ancestor = next;
  }
}
async function topLayout(directory: string, sealed = true) {
  const dirs = ['installation', 'node-capsule', 'node'], files = ['native-request.json', 'native-attempt.json', 'materialization-request.json', ...(sealed ? ['native-installation.json'] : [])];
  const top = await runtimeTopEntries(directory, dirs.length + files.length);
  if (top.length !== dirs.length + files.length || top.some(e => e.isSymbolicLink() || (dirs.includes(e.name) ? !e.isDirectory() : !files.includes(e.name) || !e.isFile()))) fail('native-installation-root-layout-mismatch');
}
/** Child inspectors retain their existing full-byte, ownership and original-gap semantics. */
async function verifyChildren(directory: string, value: NativeInstallation, request: NativeInstallationRequest, signal: AbortSignal) {
  if (value.nodeCapsule.manifestSha256 !== request.nodeRuntime.manifestSha256) fail('native-installation-node-capsule-pin-mismatch');
  const capsule = path.join(directory, 'node-capsule'), node = path.join(directory, 'node'), installation = path.join(directory, 'installation');
  const runtime = await inspectNodeRuntimeCapsule(capsule, value.nodeCapsule.manifestSha256, signal);
  const prepared = await verifyPreparedNodeRuntime({ capsule, manifestSha256: value.nodeCapsule.manifestSha256, directory: node, receiptSha256: value.node.receiptSha256 }, signal);
  if (runtime.capsuleId !== value.nodeCapsule.capsuleId || prepared.preparationId !== value.node.preparationId || prepared.treeSha256 !== value.node.treeSha256) fail('native-installation-node-child-mismatch');
  const nodeReceipt = await runtimeJson(path.join(node, 'materialized.json'), signal, limits.metadataBytes);
  if (nodeReceipt.sha256 !== value.node.receiptSha256 || !isNodeRuntimePrepared(nodeReceipt.value) || nodeReceipt.value.actor !== request.actor || nodeReceipt.value.rationale !== request.rationale) fail('native-installation-node-operator-binding-mismatch');
  const checked = await verifyInstallationMaterialization({ directory: installation, manifestSha256: value.installation.manifestSha256, confirmedStopped: true, signal });
  const original = checked.materialization;
  if (original.materializationId !== value.installation.materializationId || original.preservation.manifestSha256 !== request.preservation.manifestSha256
    || !equal(original.request, value.derivedRequest)) fail('native-installation-data-child-mismatch');
  const capacity = installationMaterializationCapacity(original);
  const raw = await runtimeJson(path.join(installation, 'preserved/preservation.json'), signal, installationPreservationLimits(capacity).metadataBytes), preserved = raw.value;
  if (raw.sha256 !== request.preservation.manifestSha256 || !isInstallationPreservation(preserved)) return fail('native-installation-original-preservation-pin-mismatch');
  if (installationPreservationCapacity(preserved) !== capacity) fail('native-installation-capacity-mismatch');
  mappings(request, preserved);
  const actual = await binding(path.join(installation, 'preserved'), preserved, runtime, signal);
  if (!equal(actual, value.binding)) fail('native-installation-source-or-data-binding-changed');
  return { gaps: original.gaps, apiDataRestoration: original.apiData, selectedComponents: runtime.builds.map(b => b.component) };
}
export async function prepareNativeInstallation(options: { requestFile: string; requestSha256: string; output: string; confirmedStopped: boolean; signal: AbortSignal }) {
  const signal = operation(options.confirmedStopped, options.signal);
  if (!preservationHash(options.requestSha256)) return fail('native-installation-request-pin-required');
  const requestFile = path.resolve(options.requestFile), raw = await runtimeJson(requestFile, signal, limits.requestBytes), request = raw.value;
  if (raw.sha256 !== options.requestSha256 || !isNativeInstallationRequest(request)) return fail('native-installation-request-invalid');
  const preservation = await runtimeDirectory(path.resolve(path.dirname(requestFile), request.preservation.directory)); await runtimeNoClaims(preservation);
  const capsule = await runtimeDirectory(path.resolve(path.dirname(requestFile), request.nodeRuntime.directory)); await runtimeNoClaims(capsule);
  const original = await inspectInstallationPreservation({ directory: preservation, manifestSha256: request.preservation.manifestSha256, signal });
  const runtime = await inspectNodeRuntimeCapsule(capsule, request.nodeRuntime.manifestSha256, signal);
  if (runtime.context.platform !== process.platform || runtime.context.arch !== process.arch) fail('native-installation-platform-architecture-mismatch');
  mappings(request, original.preservation); const sourceBinding = await binding(preservation, original.preservation, runtime, signal);
  const derived = nativeMaterializationRequest(request, preservation), derivedBytes = encode(derived);
  if (derivedBytes.length > limits.requestBytes) fail('native-installation-derived-request-limit');
  await requireNewAssemblyParent(options.output, signal);
  const directory = await reservePreservationOutput(options.output, [requestFile, preservation, capsule]), assemblyId = randomUUID(), startedAt = stamp();
  const requestProof = await runtimeWrite(path.join(directory, 'native-request.json'), raw.data!, limits.requestBytes);
  const attempt = await runtimeWrite(path.join(directory, 'native-attempt.json'), encode(attemptValue({ assemblyId, startedAt, actor: request.actor, rationale: request.rationale, request: requestProof })), limits.metadataBytes);
  const derivedRequestFile = path.join(directory, 'materialization-request.json'), derivedProof = await runtimeWrite(derivedRequestFile, derivedBytes, limits.requestBytes);
  const retained = await copyNodeRuntimeCapsule({ capsule, manifestSha256: request.nodeRuntime.manifestSha256, output: path.join(directory, 'node-capsule') }, signal);
  const node = await prepareNodeRuntime({ capsule: path.join(directory, 'node-capsule'), manifestSha256: request.nodeRuntime.manifestSha256,
    output: path.join(directory, 'node'), actor: request.actor, rationale: request.rationale }, signal);
  const installation = await materializeInstallation({ requestFile: derivedRequestFile, requestSha256: derivedProof.sha256,
    output: path.join(directory, 'installation'), confirmedStopped: true, signal });
  const value: NativeInstallation = { schemaVersion: 'sodpub-native-installation-1', assemblyId, startedAt, finishedAt: stamp(), actor: request.actor, rationale: request.rationale,
    request: requestProof, attempt, derivedRequest: derivedProof,
    installation: { directory: 'installation', manifestSha256: installation.manifestSha256, materializationId: installation.materialization.materializationId },
    nodeCapsule: { directory: 'node-capsule', manifestSha256: retained.manifestSha256, capsuleId: retained.capsuleId },
    node: { directory: 'node', receiptSha256: node.receiptSha256, preparationId: node.preparationId, treeSha256: node.treeSha256 }, binding: sourceBinding, scope, state: 'prepared-not-started' };
  if (!isNativeInstallation(value)) return fail('native-installation-final-contract-mismatch');
  await inspectInstallationPreservation({ directory: preservation, manifestSha256: request.preservation.manifestSha256, signal });
  await inspectNodeRuntimeCapsule(capsule, request.nodeRuntime.manifestSha256, signal);
  if ((await runtimeFile(requestFile, signal, { maximum: limits.requestBytes })).sha256 !== options.requestSha256) fail('native-installation-original-request-changed');
  const children = await verifyChildren(directory, value, request, signal);
  // Check root metadata again; child verifiers cover their complete namespaces separately.
  for (const [file, expected] of [['native-request.json', value.request], ['native-attempt.json', value.attempt], ['materialization-request.json', value.derivedRequest]] as const)
    if (!equal(proof(await runtimeFile(path.join(directory, file), signal, { maximum: limits.metadataBytes })), expected)) fail('native-installation-root-metadata-changed');
  await topLayout(directory, false); value.finishedAt = stamp(); signal.throwIfAborted();
  const final = await runtimeWrite(path.join(directory, 'native-installation.json'), encode(value), limits.metadataBytes);
  await topLayout(directory);
  return { schemaVersion: 'sodpub-native-installation-preparation-1', directory, manifestSha256: final.sha256, assemblyId, binding: value.binding, ...children,
    state: 'prepared-not-started', modulesInstalled: false, retainedCodeExecuted: false, servicesStarted: false, imagesLoaded: false };
}
export async function verifyNativeInstallation(options: { directory: string; manifestSha256: string; confirmedStopped: boolean; signal: AbortSignal }) {
  const signal = operation(options.confirmedStopped, options.signal);
  if (!preservationHash(options.manifestSha256)) return fail('native-installation-manifest-pin-required');
  const directory = await runtimeDirectory(options.directory); await runtimeNoClaims(directory); await topLayout(directory);
  const raw = await runtimeJson(path.join(directory, 'native-installation.json'), signal, limits.metadataBytes), value = raw.value;
  if (raw.sha256 !== options.manifestSha256 || !isNativeInstallation(value)) return fail('native-installation-manifest-invalid');
  const requestRaw = await runtimeJson(path.join(directory, 'native-request.json'), signal, limits.requestBytes), request = requestRaw.value;
  const attempt = await runtimeJson(path.join(directory, 'native-attempt.json'), signal, limits.metadataBytes);
  const derivedRaw = await runtimeJson(path.join(directory, 'materialization-request.json'), signal, limits.requestBytes), derived = derivedRaw.value;
  if (!equal(proof(requestRaw), value.request) || !isNativeInstallationRequest(request) || request.actor !== value.actor || request.rationale !== value.rationale
    || !equal(proof(attempt), value.attempt) || !equal(attempt.value, attemptValue(value)) || !equal(proof(derivedRaw), value.derivedRequest)
    || !isInstallationMaterializationRequest(derived) || !equal(derived, nativeMaterializationRequest(request, derived.preservation.directory))) return fail('native-installation-root-input-binding-mismatch');
  const children = await verifyChildren(directory, value, request, signal);
  for (const [file, expected] of [['native-installation.json', proof(raw)], ['native-request.json', value.request], ['native-attempt.json', value.attempt], ['materialization-request.json', value.derivedRequest]] as const)
    if (!equal(proof(await runtimeFile(path.join(directory, file), signal, { maximum: limits.metadataBytes })), expected)) fail('native-installation-root-metadata-changed');
  await topLayout(directory);
  return { schemaVersion: 'sodpub-native-installation-verification-1', manifestSha256: options.manifestSha256, assemblyId: value.assemblyId, binding: value.binding, ...children,
    state: 'verified-before-first-start', servicesState: 'not-observed', compatibility: 'not-executed' };
}
