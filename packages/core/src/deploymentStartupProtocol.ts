import { deploymentImageContext } from './deploymentImageProtocol.js';
import { isDeploymentImage, type DeploymentImage } from './deploymentObservationProtocol.js';
import { preservationHash, preservationId, preservationText, isInstallationPreservationGaps, type PreservationProof, type InstallationPreservation } from './installationPreservationProtocol.js';
import type { RuntimeService } from './installationRuntimeProtocol.js';

export const DEPLOYMENT_STARTUP_LIMITS = { requestBytes: 256 * 1024, metadataBytes: 4 * 1024 * 1024, outputBytes: 65536, operationMs: 3600000 } as const;
export type DeploymentStartupRequest = { schemaVersion: 'sodpub-deployment-startup-request-1';
  runtime: { directory: string; manifestSha256: string }; runtimeRequest: { file: string; sha256: string };
  actor: string; rationale: string; waitSeconds: number };
export type StartupResources = { containers: string[]; networks: string[]; volumes: string[] };
export type DeploymentStartupPlan = { schemaVersion: 'sodpub-deployment-startup-attempt-1'; operationId: string; startedAt: string; version: string;
  collector: { node: string; platform: string; arch: string; executionMode: 'typescript-source' | 'compiled-js' };
  request: PreservationProof; runtime: { manifestSha256: string; requestSha256: string; runtimeId: string; installationId: string };
  preflight: PreservationProof; compose: PreservationProof; emptyEnvironment: PreservationProof; dockerContext: string; expectedEngineId: string; projectName: string;
  actor: string; rationale: string; waitSeconds: number; services: Array<{ name: string; role: RuntimeService['role']; image: DeploymentImage; expectation: 'running' | 'completed-zero' }>;
  originalGaps: InstallationPreservation['gaps']; scope: { newProject: true; exclusiveProjectWriter: true; localBindHost: true; stoppedBeforeStart: true;
    builds: false; pulls: false; automaticRetry: false; automaticCleanup: false; externalState: 'not-restored'; signature: 'none' } };
export type DeploymentStartupResult = { schemaVersion: 'sodpub-deployment-startup-result-1'; operationId: string; finishedAt: string; attempt: PreservationProof;
  outcome: 'not-attempted' | 'command-completed' | 'effect-unconfirmed'; state: 'started-observed' | 'incomplete'; writeBoundary: PreservationProof | null;
  cliCompleted: boolean; exitCode: number | null; after: PreservationProof | null; observedReady: boolean; error: 'unavailable' | 'interrupted' | null };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: readonly string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const integer = (v: unknown, min: number, max: number) => Number.isSafeInteger(v) && Number(v) >= min && Number(v) <= max;
const uuid = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v);
const date = (v: unknown) => preservationText(v, 40) && Number.isFinite(Date.parse(v));
const proof = (v: unknown): v is PreservationProof => object(v) && exact(v, ['bytes', 'sha256']) && integer(v.bytes, 0, DEPLOYMENT_STARTUP_LIMITS.metadataBytes) && preservationHash(v.sha256);
export function isDeploymentStartupRequest(v: unknown): v is DeploymentStartupRequest {
  return object(v) && exact(v, ['schemaVersion', 'runtime', 'runtimeRequest', 'actor', 'rationale', 'waitSeconds']) && v.schemaVersion === 'sodpub-deployment-startup-request-1'
    && object(v.runtime) && exact(v.runtime, ['directory', 'manifestSha256']) && preservationText(v.runtime.directory) && preservationHash(v.runtime.manifestSha256)
    && object(v.runtimeRequest) && exact(v.runtimeRequest, ['file', 'sha256']) && preservationText(v.runtimeRequest.file) && preservationHash(v.runtimeRequest.sha256)
    && preservationText(v.actor, 200) && v.actor.trim() === v.actor && preservationText(v.rationale, 2000) && v.rationale.trim() === v.rationale && integer(v.waitSeconds, 5, 300);
}
export function isStartupResources(v: unknown): v is StartupResources {
  return object(v) && exact(v, ['containers', 'networks', 'volumes']) && ['containers', 'networks', 'volumes'].every(key => {
    const values = v[key]; return Array.isArray(values) && values.length <= 4096 && new Set(values).size === values.length
      && values.every(id => typeof id === 'string' && (key === 'volumes' ? /^[A-Za-z0-9][A-Za-z0-9_.-]{0,255}$/.test(id) : /^[a-f0-9]{64}$/.test(id)))
      && JSON.stringify(values) === JSON.stringify([...values].sort());
  });
}
export function isDeploymentStartupPlan(v: unknown): v is DeploymentStartupPlan {
  return object(v) && exact(v, ['schemaVersion', 'operationId', 'startedAt', 'version', 'collector', 'request', 'runtime', 'preflight', 'compose', 'emptyEnvironment',
    'dockerContext', 'expectedEngineId', 'projectName', 'actor', 'rationale', 'waitSeconds', 'services', 'originalGaps', 'scope'])
    && v.schemaVersion === 'sodpub-deployment-startup-attempt-1' && uuid(v.operationId) && date(v.startedAt) && preservationText(v.version, 40)
    && object(v.collector) && exact(v.collector, ['node', 'platform', 'arch', 'executionMode']) && preservationText(v.collector.node, 40) && preservationText(v.collector.platform, 40) && preservationText(v.collector.arch, 40)
    && ['typescript-source', 'compiled-js'].includes(String(v.collector.executionMode)) && proof(v.request) && proof(v.preflight) && proof(v.compose) && proof(v.emptyEnvironment)
    && object(v.runtime) && exact(v.runtime, ['manifestSha256', 'requestSha256', 'runtimeId', 'installationId']) && preservationHash(v.runtime.manifestSha256) && preservationHash(v.runtime.requestSha256)
    && uuid(v.runtime.runtimeId) && preservationText(v.runtime.installationId, 80) && deploymentImageContext(v.dockerContext) && preservationText(v.expectedEngineId, 128) && preservationId(v.projectName)
    && preservationText(v.actor, 200) && preservationText(v.rationale, 2000) && integer(v.waitSeconds, 5, 300) && Array.isArray(v.services) && v.services.length >= 2 && v.services.length <= 16
    && v.services.every(s => object(s) && exact(s, ['name', 'role', 'image', 'expectation']) && preservationId(s.name) && ['api', 'frontend', 'worker', 'monitor', 'dependency'].includes(String(s.role))
      && isDeploymentImage(s.image) && s.image.os === 'linux' && (s.expectation === 'running' || s.role === 'dependency' && s.expectation === 'completed-zero')) && new Set(v.services.map(s => s.name)).size === v.services.length
    && v.services.filter(s => s.role === 'api' && s.name === 'api').length === 1 && v.services.filter(s => s.role === 'api').length === 1
    && v.services.filter(s => s.role === 'frontend' && s.name === 'frontend').length === 1 && v.services.filter(s => s.role === 'frontend').length === 1
    && isInstallationPreservationGaps(v.originalGaps) && object(v.scope) && exact(v.scope, ['newProject', 'exclusiveProjectWriter', 'localBindHost', 'stoppedBeforeStart', 'builds', 'pulls', 'automaticRetry', 'automaticCleanup', 'externalState', 'signature'])
    && v.scope.newProject === true && v.scope.exclusiveProjectWriter === true && v.scope.localBindHost === true && v.scope.stoppedBeforeStart === true && v.scope.builds === false && v.scope.pulls === false
    && v.scope.automaticRetry === false && v.scope.automaticCleanup === false && v.scope.externalState === 'not-restored' && v.scope.signature === 'none';
}
export function isDeploymentStartupResult(v: unknown, plan: DeploymentStartupPlan): v is DeploymentStartupResult {
  if (!object(v) || !exact(v, ['schemaVersion', 'operationId', 'finishedAt', 'attempt', 'outcome', 'state', 'writeBoundary', 'cliCompleted', 'exitCode', 'after', 'observedReady', 'error'])
    || v.schemaVersion !== 'sodpub-deployment-startup-result-1' || v.operationId !== plan.operationId || !date(v.finishedAt) || !proof(v.attempt)
    || !['not-attempted', 'command-completed', 'effect-unconfirmed'].includes(String(v.outcome)) || !['started-observed', 'incomplete'].includes(String(v.state))
    || !(v.writeBoundary === null || proof(v.writeBoundary)) || typeof v.cliCompleted !== 'boolean' || !(v.exitCode === null || integer(v.exitCode, -2147483648, 2147483647))
    || !(v.after === null || proof(v.after)) || typeof v.observedReady !== 'boolean' || !(v.error === null || v.error === 'unavailable' || v.error === 'interrupted')) return false;
  if (v.outcome === 'not-attempted' && (v.writeBoundary !== null || v.cliCompleted || v.exitCode !== null || v.after !== null || v.observedReady)) return false;
  if (v.outcome !== 'not-attempted' && v.writeBoundary === null || v.outcome === 'command-completed' && (!v.cliCompleted || v.exitCode !== 0)) return false;
  if (v.cliCompleted && v.outcome !== 'command-completed') return false;
  if (v.observedReady && v.after === null || v.state === 'started-observed' && (v.outcome !== 'command-completed' || !v.observedReady || v.error !== null)) return false;
  return true;
}
