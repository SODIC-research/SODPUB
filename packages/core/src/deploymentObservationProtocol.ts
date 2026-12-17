import { BUILD_COMPONENTS, isBuildSummary, type BuildComponent, type BuildSummary } from './buildIdentityProtocol.js';

/** Deployment evidence is a bounded observation, never a restore instruction or readiness verdict. */
export const DEPLOYMENT_REQUEST_SCHEMA = 'sodpub-deployment-request-1' as const;
export const DEPLOYMENT_OBSERVATION_SCHEMA = 'sodpub-deployment-observation-1' as const;
export const DEPLOYMENT_LIMITS = { containers: 16, configurationFiles: 32, configurationBytes: 4 * 1024 * 1024,
  configurationTotal: 16 * 1024 * 1024, requestBytes: 256 * 1024, manifestBytes: 4 * 1024 * 1024,
  dockerJsonBytes: 256 * 1024, tarBytes: 4 * 1024 * 1024 + 65536, commandMs: 20000, captureMs: 300000 } as const;
export type DeploymentComponent = BuildComponent | 'external';
export type DeploymentSelection = { id: string; container: string; component: DeploymentComponent; compose: { project: string; service: string } | null };
export type DeploymentRequest = { schemaVersion: typeof DEPLOYMENT_REQUEST_SCHEMA; installationId: string; dockerContext: string;
  expectedSourceSha256: string | null; declaredProfiles: string[]; containers: DeploymentSelection[]; configurationFiles: Array<{ id: string; path: string }> };
export type DeploymentFileProof = { bytes: number; sha256: string };
export type DeploymentEngine = { id: string; serverVersion: string; osType: string; architecture: string; kernelVersion: string; operatingSystem: string };
export type DeploymentContainer = {
  id: string; name: string; created: string; imageId: string; imageReference: string;
  compose: { project: string | null; service: string | null; configHash: string | null };
  state: { status: string; running: boolean; paused: boolean; restarting: boolean; oomKilled: boolean; dead: boolean; exitCode: number;
    startedAt: string; finishedAt: string; health: 'none' | 'starting' | 'healthy' | 'unhealthy' };
  restartCount: number; readOnlyRootfs: boolean; privileged: boolean;
  restartPolicy: { name: string; maximumRetryCount: number };
  ports: Array<{ containerPort: string; bindings: Array<{ hostIp: string; hostPort: string }> }>;
  mounts: Array<{ type: string; name: string | null; destination: string; readWrite: boolean; sourceSha256: string | null }>;
  networks: Array<{ name: string; id: string }>;
};
export type DeploymentImage = { id: string; repoDigests: string[]; os: string; architecture: string; variant: string | null;
  created: string; size: number; layers: string[] };
export const DEPLOYMENT_FINDINGS = ['not-observed', 'container-unavailable', 'container-changed', 'duplicate-container', 'image-unavailable', 'build-changed',
  'image-mismatch', 'build-unavailable', 'build-invalid', 'build-component-mismatch', 'build-source-mismatch', 'compose-mismatch'] as const;
export type DeploymentFinding = typeof DEPLOYMENT_FINDINGS[number];
export type DeploymentBuild = { state: 'captured' | 'unavailable' | 'invalid' | 'not-applicable'; file: string | null;
  proof: DeploymentFileProof | null; summary: BuildSummary | null };
export type DeploymentContainerObservation = { selection: DeploymentSelection; before: DeploymentContainer | null; after: DeploymentContainer | null;
  image: DeploymentImage | null; build: DeploymentBuild; findings: DeploymentFinding[] };
export type DeploymentConfiguration = { id: string; before: DeploymentFileProof | null; after: DeploymentFileProof | null;
  state: 'matched' | 'changed' | 'unavailable' };
export type DeploymentObserverFile = DeploymentFileProof & { path: string };
export type DeploymentObserver = { applicationVersion: string; node: string; platform: string; arch: string;
  executionMode: 'typescript-source' | 'compiled-js'; files: DeploymentObserverFile[] | null; filesSha256: string | null; dockerClientVersion: string | null };
export const DEPLOYMENT_OBSERVER_MODULES = ['deploymentObservation', 'deploymentDocker', 'deploymentObservationProtocol', 'deploymentObservationCli', 'buildIdentityProtocol', 'version'] as const;
export function deploymentObserverPaths(mode: DeploymentObserver['executionMode']) {
  return ['package.json', 'package-lock.json', 'packages/core/package.json', ...DEPLOYMENT_OBSERVER_MODULES.map(name => 'packages/core/'
    + (mode === 'compiled-js' ? 'dist/' + name + '.js' : 'src/' + name + '.ts'))].sort();
}
export const canonicalDeploymentObserverFiles = (files: DeploymentObserverFile[]) => JSON.stringify(files.map(file => [file.path, file.bytes, file.sha256]));
export type DeploymentObservation = { schemaVersion: typeof DEPLOYMENT_OBSERVATION_SCHEMA; captureId: string; installationId: string;
  startedAt: string; completedAt: string; attempt: DeploymentFileProof; observer: DeploymentObserver;
  request: { proof: DeploymentFileProof; dockerContext: string; expectedSourceSha256: string | null; declaredProfiles: string[] };
  engine: { before: DeploymentEngine | null; after: DeploymentEngine | null; stable: boolean | null };
  configurationFiles: DeploymentConfiguration[]; containers: DeploymentContainerObservation[];
  sourceAgreement: 'matched' | 'different' | 'unknown' | 'not-applicable';
  state: 'complete' | 'partial' | 'interrupted' | 'failed'; failure: 'interrupted' | 'observation-failed' | null;
  scope: { selection: 'explicit-containers-only'; configuration: 'file-hashes-only'; mountSources: 'hashes-only';
    environment: 'not-collected'; imageBytes: 'not-preserved'; volumeContents: 'not-read'; loadedCode: 'not-verified'; atomicSnapshot: false; signature: 'none' } };
export const DEPLOYMENT_SCOPE: DeploymentObservation['scope'] = { selection: 'explicit-containers-only', configuration: 'file-hashes-only',
  mountSources: 'hashes-only', environment: 'not-collected', imageBytes: 'not-preserved', volumeContents: 'not-read', loadedCode: 'not-verified', atomicSnapshot: false, signature: 'none' };

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: readonly string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(key => keys.includes(key));
export const deploymentHash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const imageId = (v: unknown): v is string => typeof v === 'string' && /^sha256:[a-f0-9]{64}$/.test(v);
const containerId = (v: unknown): v is string => deploymentHash(v);
export const deploymentText = (v: unknown, max: number, empty = false): v is string => typeof v === 'string' && (empty || v.length > 0) && v.length <= max && !/[\x00-\x1f\x7f]/.test(v);
const integer = (v: unknown, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= max;
const id = (v: unknown): v is string => typeof v === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(v);
const name = (v: unknown, max = 128): v is string => typeof v === 'string' && v.length <= max && /^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(v);
const date = (v: unknown) => deploymentText(v, 64) && Number.isFinite(Date.parse(v));
const nullableText = (v: unknown, max: number) => v === null || deploymentText(v, max);
const component = (v: unknown): v is DeploymentComponent => v === 'external' || BUILD_COMPONENTS.includes(v as BuildComponent);
const profiles = (v: unknown): v is string[] => Array.isArray(v) && v.length <= 32 && v.every(p => name(p, 64)) && new Set(v).size === v.length;
const proof = (v: unknown, maximum: number): v is DeploymentFileProof => object(v) && exact(v, ['bytes', 'sha256']) && integer(v.bytes, maximum) && deploymentHash(v.sha256);
export function isDeploymentSelection(v: unknown): v is DeploymentSelection {
  return object(v) && exact(v, ['id', 'container', 'component', 'compose']) && id(v.id) && name(v.container) && component(v.component)
    && (v.compose === null || object(v.compose) && exact(v.compose, ['project', 'service']) && name(v.compose.project) && name(v.compose.service));
}
export function isDeploymentRequest(v: unknown): v is DeploymentRequest {
  return object(v) && exact(v, ['schemaVersion', 'installationId', 'dockerContext', 'expectedSourceSha256', 'declaredProfiles', 'containers', 'configurationFiles'])
    && v.schemaVersion === DEPLOYMENT_REQUEST_SCHEMA && name(v.installationId, 80) && name(v.dockerContext) && (v.expectedSourceSha256 === null || deploymentHash(v.expectedSourceSha256))
    && profiles(v.declaredProfiles) && Array.isArray(v.containers) && v.containers.length > 0 && v.containers.length <= DEPLOYMENT_LIMITS.containers && v.containers.every(isDeploymentSelection)
    && new Set(v.containers.map(c => c.id)).size === v.containers.length && new Set(v.containers.map(c => c.container)).size === v.containers.length
    && Array.isArray(v.configurationFiles) && v.configurationFiles.length <= DEPLOYMENT_LIMITS.configurationFiles
    && v.configurationFiles.every(c => object(c) && exact(c, ['id', 'path']) && id(c.id) && deploymentText(c.path, 4096))
    && new Set(v.configurationFiles.map(c => (c as { id: string }).id)).size === v.configurationFiles.length;
}
export function isDeploymentEngine(v: unknown): v is DeploymentEngine {
  return object(v) && exact(v, ['id', 'serverVersion', 'osType', 'architecture', 'kernelVersion', 'operatingSystem'])
    && deploymentText(v.id, 128) && deploymentText(v.serverVersion, 80) && deploymentText(v.osType, 40) && deploymentText(v.architecture, 40)
    && deploymentText(v.kernelVersion, 256, true) && deploymentText(v.operatingSystem, 256, true);
}
export function isDeploymentContainer(v: unknown): v is DeploymentContainer {
  if (!object(v) || !exact(v, ['id', 'name', 'created', 'imageId', 'imageReference', 'compose', 'state', 'restartCount', 'readOnlyRootfs', 'privileged', 'restartPolicy', 'ports', 'mounts', 'networks'])
    || !containerId(v.id) || !deploymentText(v.name, 256) || !date(v.created) || !imageId(v.imageId) || !deploymentText(v.imageReference, 512)
    || !object(v.compose) || !exact(v.compose, ['project', 'service', 'configHash']) || !nullableText(v.compose.project, 128) || !nullableText(v.compose.service, 128) || !nullableText(v.compose.configHash, 256)
    || !object(v.state) || !exact(v.state, ['status', 'running', 'paused', 'restarting', 'oomKilled', 'dead', 'exitCode', 'startedAt', 'finishedAt', 'health'])
    || typeof v.state.status !== 'string' || !['created', 'restarting', 'running', 'removing', 'paused', 'exited', 'dead'].includes(v.state.status)
    || !['running', 'paused', 'restarting', 'oomKilled', 'dead'].every(key => typeof (v.state as Record<string, unknown>)[key] === 'boolean')
    || !Number.isSafeInteger(v.state.exitCode) || Number(v.state.exitCode) < -1 || Number(v.state.exitCode) > 2147483647 || !date(v.state.startedAt) || !date(v.state.finishedAt)
    || typeof v.state.health !== 'string' || !['none', 'starting', 'healthy', 'unhealthy'].includes(v.state.health) || !integer(v.restartCount, 1000000000)
    || typeof v.readOnlyRootfs !== 'boolean' || typeof v.privileged !== 'boolean' || !object(v.restartPolicy) || !exact(v.restartPolicy, ['name', 'maximumRetryCount'])
    || !deploymentText(v.restartPolicy.name, 80, true) || !integer(v.restartPolicy.maximumRetryCount, 1000000000)) return false;
  return Array.isArray(v.ports) && v.ports.length <= 128 && v.ports.every(p => object(p) && exact(p, ['containerPort', 'bindings'])
    && typeof p.containerPort === 'string' && /^(?:[1-9][0-9]{0,4})\/(?:tcp|udp|sctp)$/.test(p.containerPort) && Number(p.containerPort.split('/')[0]) <= 65535
    && Array.isArray(p.bindings) && p.bindings.length <= 16 && p.bindings.every(b => object(b) && exact(b, ['hostIp', 'hostPort']) && deploymentText(b.hostIp, 128, true)
      && typeof b.hostPort === 'string' && /^(?:0|[1-9][0-9]{0,4})$/.test(b.hostPort) && Number(b.hostPort) <= 65535))
    && new Set(v.ports.map(p => (p as { containerPort: string }).containerPort)).size === v.ports.length
    && Array.isArray(v.mounts) && v.mounts.length <= 128 && v.mounts.every(m => object(m) && exact(m, ['type', 'name', 'destination', 'readWrite', 'sourceSha256'])
      && deploymentText(m.type, 32) && nullableText(m.name, 256) && deploymentText(m.destination, 4096) && typeof m.readWrite === 'boolean' && (m.sourceSha256 === null || deploymentHash(m.sourceSha256)))
    && new Set(v.mounts.map(m => (m as { destination: string }).destination)).size === v.mounts.length
    && Array.isArray(v.networks) && v.networks.length <= 64 && v.networks.every(n => object(n) && exact(n, ['name', 'id']) && deploymentText(n.name, 256) && deploymentText(n.id, 128, true))
    && new Set(v.networks.map(n => (n as { name: string }).name)).size === v.networks.length;
}
export function isDeploymentImage(v: unknown): v is DeploymentImage {
  return object(v) && exact(v, ['id', 'repoDigests', 'os', 'architecture', 'variant', 'created', 'size', 'layers']) && imageId(v.id)
    && Array.isArray(v.repoDigests) && v.repoDigests.length <= 64 && v.repoDigests.every(d => typeof d === 'string' && d.length <= 512 && /^[A-Za-z0-9][A-Za-z0-9:._/\[\]-]*@sha256:[a-f0-9]{64}$/.test(d))
    && new Set(v.repoDigests).size === v.repoDigests.length && deploymentText(v.os, 40) && deploymentText(v.architecture, 40) && nullableText(v.variant, 80)
    && date(v.created) && integer(v.size) && Array.isArray(v.layers) && v.layers.length <= 512 && v.layers.every(imageId);
}
function configuration(v: unknown): v is DeploymentConfiguration {
  return object(v) && exact(v, ['id', 'before', 'after', 'state']) && id(v.id) && (v.before === null || proof(v.before, DEPLOYMENT_LIMITS.configurationBytes))
    && (v.after === null || proof(v.after, DEPLOYMENT_LIMITS.configurationBytes)) && (v.state === 'unavailable' || v.before !== null && v.after !== null
      && (v.state === 'matched' ? JSON.stringify(v.before) === JSON.stringify(v.after) : v.state === 'changed' && JSON.stringify(v.before) !== JSON.stringify(v.after)));
}
function build(v: unknown, selection: DeploymentSelection): v is DeploymentBuild {
  if (!object(v) || !exact(v, ['state', 'file', 'proof', 'summary'])) return false;
  if (v.state === 'not-applicable') return selection.component === 'external' && v.file === null && v.proof === null && v.summary === null;
  if (selection.component === 'external') return false;
  if (v.state === 'unavailable' || v.state === 'invalid') return v.file === null && v.proof === null && v.summary === null;
  return v.state === 'captured' && v.file === 'builds/' + selection.id + '.json' && proof(v.proof, DEPLOYMENT_LIMITS.manifestBytes) && isBuildSummary(v.summary);
}
function containerObservation(v: unknown): v is DeploymentContainerObservation {
  if (!object(v) || !exact(v, ['selection', 'before', 'after', 'image', 'build', 'findings']) || !isDeploymentSelection(v.selection)
    || !(v.before === null || isDeploymentContainer(v.before)) || !(v.after === null || isDeploymentContainer(v.after)) || !(v.image === null || isDeploymentImage(v.image))
    || !build(v.build, v.selection) || !Array.isArray(v.findings) || v.findings.length > DEPLOYMENT_FINDINGS.length
    || v.findings.some(f => !DEPLOYMENT_FINDINGS.includes(f as DeploymentFinding)) || new Set(v.findings).size !== v.findings.length) return false;
  if (!v.findings.length) return v.before !== null && v.after !== null && v.image !== null && JSON.stringify(v.before) === JSON.stringify(v.after)
    && v.before.imageId === v.image.id && (v.selection.compose === null || v.selection.compose.project === v.before.compose.project && v.selection.compose.service === v.before.compose.service)
    && (v.selection.component === 'external' || v.build.state === 'captured' && v.build.summary?.component === v.selection.component && v.build.summary.mode === 'docker');
  return true;
}
function observer(v: unknown): v is DeploymentObserver {
  if (!object(v) || !exact(v, ['applicationVersion', 'node', 'platform', 'arch', 'executionMode', 'files', 'filesSha256', 'dockerClientVersion'])
    || !deploymentText(v.applicationVersion, 40) || !deploymentText(v.node, 40) || !deploymentText(v.platform, 40) || !deploymentText(v.arch, 40)
    || (v.executionMode !== 'typescript-source' && v.executionMode !== 'compiled-js') || !nullableText(v.dockerClientVersion, 80)) return false;
  if (v.files === null) return v.filesSha256 === null;
  const paths = deploymentObserverPaths(v.executionMode);
  return deploymentHash(v.filesSha256) && Array.isArray(v.files) && v.files.length === paths.length && v.files.every((file, index) => object(file)
    && exact(file, ['path', 'bytes', 'sha256']) && file.path === paths[index] && integer(file.bytes, DEPLOYMENT_LIMITS.configurationBytes) && deploymentHash(file.sha256));
}
export function deploymentSourceAgreement(containers: readonly DeploymentContainerObservation[], expected: string | null): DeploymentObservation['sourceAgreement'] {
  const own = containers.filter(c => c.selection.component !== 'external'); if (!own.length) return 'not-applicable';
  const captured = own.flatMap(c => c.build.state === 'captured' && c.build.summary ? [c.build.summary] : []);
  const hashes = new Set(captured.map(record => record.source.sha256));
  if (hashes.size > 1 || expected !== null && captured.some(record => record.source.sha256 !== expected)) return 'different';
  return captured.length === own.length ? 'matched' : 'unknown';
}
export function isDeploymentObservation(v: unknown): v is DeploymentObservation {
  if (!object(v) || !exact(v, ['schemaVersion', 'captureId', 'installationId', 'startedAt', 'completedAt', 'attempt', 'observer', 'request', 'engine', 'configurationFiles', 'containers', 'sourceAgreement', 'state', 'failure', 'scope'])
    || v.schemaVersion !== DEPLOYMENT_OBSERVATION_SCHEMA || typeof v.captureId !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v.captureId)
    || !name(v.installationId, 80) || !date(v.startedAt) || !date(v.completedAt) || !proof(v.attempt, DEPLOYMENT_LIMITS.manifestBytes) || !observer(v.observer)
    || !object(v.request) || !exact(v.request, ['proof', 'dockerContext', 'expectedSourceSha256', 'declaredProfiles']) || !proof(v.request.proof, DEPLOYMENT_LIMITS.requestBytes)
    || !name(v.request.dockerContext) || !(v.request.expectedSourceSha256 === null || deploymentHash(v.request.expectedSourceSha256)) || !profiles(v.request.declaredProfiles)
    || !object(v.engine) || !exact(v.engine, ['before', 'after', 'stable']) || !(v.engine.before === null || isDeploymentEngine(v.engine.before)) || !(v.engine.after === null || isDeploymentEngine(v.engine.after))
    || (v.engine.before !== null && v.engine.after !== null ? v.engine.stable !== (JSON.stringify(v.engine.before) === JSON.stringify(v.engine.after)) : v.engine.stable !== null)
    || !Array.isArray(v.configurationFiles) || v.configurationFiles.length > DEPLOYMENT_LIMITS.configurationFiles || !v.configurationFiles.every(configuration)
    || new Set(v.configurationFiles.map(c => c.id)).size !== v.configurationFiles.length
    || ['before', 'after'].some(group => (v.configurationFiles as DeploymentConfiguration[]).reduce((total, file) => total + (file[group as 'before' | 'after']?.bytes ?? 0), 0) > DEPLOYMENT_LIMITS.configurationTotal)
    || !Array.isArray(v.containers) || !v.containers.length || v.containers.length > DEPLOYMENT_LIMITS.containers || !v.containers.every(containerObservation)
    || new Set(v.containers.map(c => c.selection.id)).size !== v.containers.length || new Set(v.containers.map(c => c.selection.container)).size !== v.containers.length
    || v.sourceAgreement !== deploymentSourceAgreement(v.containers, v.request.expectedSourceSha256)
    || !object(v.scope) || !exact(v.scope, Object.keys(DEPLOYMENT_SCOPE)) || Object.entries(DEPLOYMENT_SCOPE).some(([key, expected]) => (v.scope as Record<string, unknown>)[key] !== expected)) return false;
  const fullyObserved = v.observer.files !== null && v.observer.dockerClientVersion !== null && v.engine.stable === true && v.configurationFiles.every(c => c.state === 'matched') && v.containers.every(c => !c.findings.length)
    && new Set(v.containers.map(c => c.before?.id)).size === v.containers.length && v.sourceAgreement !== 'different';
  if (v.state === 'complete') return v.failure === null && fullyObserved;
  if (v.state === 'partial') return v.failure === null && !fullyObserved;
  return v.state === 'interrupted' ? v.failure === 'interrupted' : v.state === 'failed' && v.failure === 'observation-failed';
}
