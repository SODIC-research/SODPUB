import { preservationHash, preservationText, type InstallationCapacity, type PreservationProof } from './installationPreservationProtocol.js';
import { nativeStartUuid } from './nativeStartProtocol.js';
import { isNativeReplacementRestoration, type NativeReplacementRestoration } from './nativeReplacementProtocol.js';

export const DEPLOYMENT_REPLACEMENT_LIMITS = { requestBytes: 65536, metadataBytes: 256 * 1024, dataBytes: 8 * 1024 * 1024,
  materializationBytes: 32 * 1024 * 1024, operationMs: 4 * 60 * 60 * 1000 } as const;
export const DEPLOYMENT_REPLACEMENT_SCOPE = {
  operation: 'explicit-same-version-new-project-start', origin: 'pinned-stopped-container-capture-and-current-content',
  data: 'exact-file-content-plus-one-verified-restoration-receipt', oldProject: 'read-only-observations-and-archive-requests',
  candidate: 'ordinary-strict-before-first-start', externalState: 'operator-reviewed-not-preserved-or-restored', routing: 'separate-operator-action',
  rollback: 'no-automatic-action', cleanup: 'none', signature: 'none', atomicCutover: false
} as const;
export const DEPLOYMENT_REPLACEMENT_ACKNOWLEDGEMENTS = { exclusiveProjectWriter: true, apiAndMaintenanceStopped: true, externalWritersStopped: true,
  localBindHost: true, externalStateReviewed: true, routingSwitchSeparate: true } as const;
export type DeploymentReplacementRequest = { schemaVersion: 'sodpub-deployment-replacement-request-1'; replacementId: string; actor: string; rationale: string;
  capture: { directory: string; attemptSha256: string; resultSha256: string };
  candidate: { startupRequestFile: string; startupRequestSha256: string }; acknowledgements: typeof DEPLOYMENT_REPLACEMENT_ACKNOWLEDGEMENTS };
export type DeploymentReplacementPaths = { capture: string; startupRequest: string; runtime: string; runtimeRequest: string; installation: string };
export type DeploymentReplacementAttempt = { schemaVersion: 'sodpub-deployment-replacement-attempt-1'; replacementId: string; at: string; version: string;
  actor: string; rationale: string; request: PreservationProof; requestBase: string; paths: DeploymentReplacementPaths;
  software: { file: 'controller-software.json'; proof: PreservationProof; identitySha256: string }; scope: typeof DEPLOYMENT_REPLACEMENT_SCOPE };
export type DeploymentReplacementOrigin = { captureId: string; operationId: string; projectName: string; dockerContext: string; expectedEngineId: string; apiContainerId: string;
  snapshotId: string; manifestSha256: string; dataRevision: string };
export type DeploymentReplacementAdmissionLegacy = { schemaVersion: 'sodpub-deployment-replacement-admission-1'; replacementId: string; at: string; attempt: PreservationProof;
  origin: DeploymentReplacementOrigin; candidate: { projectName: string; runtimeId: string; installationId: string; dataDirectory: string; dataRevision: string; restoration: NativeReplacementRestoration };
  proofs: { captureAttempt: PreservationProof; captureResult: PreservationProof; snapshot: PreservationProof; startupRequest: PreservationProof; runtimeRequest: PreservationProof;
    runtime: PreservationProof; materialization: PreservationProof; restoration: PreservationProof; data: PreservationProof; deployment: PreservationProof; initialCheck: PreservationProof };
  scope: typeof DEPLOYMENT_REPLACEMENT_SCOPE };
export type DeploymentReplacementCheckLegacy = { schemaVersion: 'sodpub-deployment-replacement-check-1'; replacementId: string; phase: 'initial' | 'final'; at: string;
  observations: Array<{ phase: 'before' | 'after'; proof: PreservationProof; setting: PreservationProof }>; pass: PreservationProof; sourceMatched: true; contentMatched: true };
export type DeploymentReplacementBoundary = { schemaVersion: 'sodpub-deployment-replacement-boundary-1'; replacementId: string; at: string;
  attempt: PreservationProof; admission: PreservationProof; finalCheck: PreservationProof; child: { directory: 'run'; operationId: string; attemptSha256: string }; effects: 'possible' };
export type DeploymentReplacementResult = { schemaVersion: 'sodpub-deployment-replacement-result-1'; replacementId: string; at: string;
  attempt: PreservationProof; admission: PreservationProof | null; boundary: PreservationProof | null;
  child: { directory: 'run'; operationId: string; attemptSha256: string; resultSha256: string | null } | null;
  state: 'candidate-started-observed' | 'incomplete'; effect: 'not-requested' | 'possible' | 'command-completed'; error: null | 'unconfirmed' | 'interrupted';
  scope: typeof DEPLOYMENT_REPLACEMENT_SCOPE };

export const DEPLOYMENT_REPLACEMENT_CAPACITIES = {standard:DEPLOYMENT_REPLACEMENT_LIMITS,
  research:{...DEPLOYMENT_REPLACEMENT_LIMITS,dataBytes:128*1024**2,materializationBytes:256*1024**2}} as const;
export type DeploymentReplacementAdmission=DeploymentReplacementAdmissionLegacy|(Omit<DeploymentReplacementAdmissionLegacy,'schemaVersion'>&{schemaVersion:'sodpub-deployment-replacement-admission-2';capacity:'research'});
export type DeploymentReplacementCheck=DeploymentReplacementCheckLegacy|(Omit<DeploymentReplacementCheckLegacy,'schemaVersion'>&{schemaVersion:'sodpub-deployment-replacement-check-2';capacity:'research'});
export const deploymentReplacementLimits=(capacity:InstallationCapacity)=>DEPLOYMENT_REPLACEMENT_CAPACITIES[capacity];
export const deploymentReplacementCapacity=(value:DeploymentReplacementAdmission|DeploymentReplacementCheck):InstallationCapacity=>'capacity' in value?value.capacity:'standard';
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const date = (v: unknown) => preservationText(v, 40) && Number.isFinite(Date.parse(v));
const text = (v: unknown) => preservationText(v);
const proof = (v: unknown, maximum: number = DEPLOYMENT_REPLACEMENT_LIMITS.metadataBytes): v is PreservationProof => object(v) && exact(v, ['bytes', 'sha256'])
  && Number.isSafeInteger(v.bytes) && Number(v.bytes) >= 0 && Number(v.bytes) <= maximum && preservationHash(v.sha256);
const scope = (v: unknown) => object(v) && exact(v, Object.keys(DEPLOYMENT_REPLACEMENT_SCOPE)) && Object.entries(DEPLOYMENT_REPLACEMENT_SCOPE).every(([k, value]) => v[k] === value);
const child = (v: unknown) => object(v) && v.directory === 'run' && nativeStartUuid(v.operationId) && preservationHash(v.attemptSha256);
export function isDeploymentReplacementRequest(v: unknown): v is DeploymentReplacementRequest {
  return object(v) && exact(v, ['schemaVersion', 'replacementId', 'actor', 'rationale', 'capture', 'candidate', 'acknowledgements'])
    && v.schemaVersion === 'sodpub-deployment-replacement-request-1' && nativeStartUuid(v.replacementId)
    && preservationText(v.actor, 200) && v.actor.trim() === v.actor && preservationText(v.rationale, 2000) && v.rationale.trim() === v.rationale
    && object(v.capture) && exact(v.capture, ['directory', 'attemptSha256', 'resultSha256']) && text(v.capture.directory) && preservationHash(v.capture.attemptSha256) && preservationHash(v.capture.resultSha256)
    && object(v.candidate) && exact(v.candidate, ['startupRequestFile', 'startupRequestSha256']) && text(v.candidate.startupRequestFile) && preservationHash(v.candidate.startupRequestSha256)
    && object(v.acknowledgements) && exact(v.acknowledgements, Object.keys(DEPLOYMENT_REPLACEMENT_ACKNOWLEDGEMENTS)) && Object.values(v.acknowledgements).every(x => x === true);
}
export function isDeploymentReplacementAttempt(v: unknown): v is DeploymentReplacementAttempt {
  return object(v) && exact(v, ['schemaVersion', 'replacementId', 'at', 'version', 'actor', 'rationale', 'request', 'requestBase', 'paths', 'software', 'scope'])
    && v.schemaVersion === 'sodpub-deployment-replacement-attempt-1' && nativeStartUuid(v.replacementId) && date(v.at) && preservationText(v.version, 40)
    && preservationText(v.actor, 200) && preservationText(v.rationale, 2000) && proof(v.request, DEPLOYMENT_REPLACEMENT_LIMITS.requestBytes) && text(v.requestBase)
    && object(v.paths) && exact(v.paths, ['capture', 'startupRequest', 'runtime', 'runtimeRequest', 'installation']) && Object.values(v.paths).every(text)
    && object(v.software) && exact(v.software, ['file', 'proof', 'identitySha256']) && v.software.file === 'controller-software.json' && proof(v.software.proof, 1024 * 1024)
    && preservationHash(v.software.identitySha256) && scope(v.scope);
}
export function isDeploymentReplacementOrigin(v: unknown): v is DeploymentReplacementOrigin {
  return object(v) && exact(v, ['captureId', 'operationId', 'projectName', 'dockerContext', 'expectedEngineId', 'apiContainerId', 'snapshotId', 'manifestSha256', 'dataRevision'])
    && [v.captureId, v.operationId, v.snapshotId].every(nativeStartUuid) && [v.projectName, v.dockerContext, v.expectedEngineId].every(x => preservationText(x, 128))
    && [v.apiContainerId, v.manifestSha256, v.dataRevision].every(preservationHash);
}
export function isDeploymentReplacementAdmission(v: unknown): v is DeploymentReplacementAdmission {
  const research=object(v)&&v.schemaVersion==='sodpub-deployment-replacement-admission-2'&&v.capacity==='research',limits=deploymentReplacementLimits(research?'research':'standard');
  if (!object(v) || !exact(v, ['schemaVersion', 'replacementId', 'at', 'attempt', 'origin', 'candidate', 'proofs', 'scope',...(research?['capacity']:[])]) || (v.schemaVersion !== 'sodpub-deployment-replacement-admission-1'&&!research)
    || !nativeStartUuid(v.replacementId) || !date(v.at) || !proof(v.attempt) || !isDeploymentReplacementOrigin(v.origin) || !scope(v.scope)
    || !object(v.candidate) || !exact(v.candidate, ['projectName', 'runtimeId', 'installationId', 'dataDirectory', 'dataRevision', 'restoration'])
    || !preservationText(v.candidate.projectName, 128) || !nativeStartUuid(v.candidate.runtimeId) || !preservationText(v.candidate.installationId, 80) || !text(v.candidate.dataDirectory)
    || !preservationHash(v.candidate.dataRevision) || !isNativeReplacementRestoration(v.candidate.restoration) || !object(v.proofs)
    || !exact(v.proofs, ['captureAttempt', 'captureResult', 'snapshot', 'startupRequest', 'runtimeRequest', 'runtime', 'materialization', 'restoration', 'data', 'deployment', 'initialCheck'])) return false;
  const maxima: Record<string, number> = { snapshot: limits.dataBytes, data: limits.dataBytes,
    materialization: limits.materializationBytes, runtime: 4 * 1024 * 1024, deployment: 4 * 1024 * 1024, runtimeRequest: 1024 * 1024 };
  return Object.entries(v.proofs).every(([k, p]) => proof(p, maxima[k] ?? limits.metadataBytes));
}
export function isDeploymentReplacementCheck(v: unknown): v is DeploymentReplacementCheck {
  const research=object(v)&&v.schemaVersion==='sodpub-deployment-replacement-check-2'&&v.capacity==='research',limits=deploymentReplacementLimits(research?'research':'standard');
  return object(v) && exact(v, ['schemaVersion', 'replacementId', 'phase', 'at', 'observations', 'pass', 'sourceMatched', 'contentMatched',...(research?['capacity']:[])])
    && (v.schemaVersion === 'sodpub-deployment-replacement-check-1'||research) && nativeStartUuid(v.replacementId) && ['initial', 'final'].includes(String(v.phase)) && date(v.at)
    && Array.isArray(v.observations) && v.observations.length === 2 && v.observations.every((p, i) => object(p) && exact(p, ['phase', 'proof', 'setting'])
      && p.phase === ['before', 'after'][i] && proof(p.proof, 4 * 1024 * 1024) && proof(p.setting, 65536))
    && proof(v.pass, limits.dataBytes) && v.sourceMatched === true && v.contentMatched === true;
}
export function isDeploymentReplacementBoundary(v: unknown): v is DeploymentReplacementBoundary {
  return object(v) && exact(v, ['schemaVersion', 'replacementId', 'at', 'attempt', 'admission', 'finalCheck', 'child', 'effects'])
    && v.schemaVersion === 'sodpub-deployment-replacement-boundary-1' && nativeStartUuid(v.replacementId) && date(v.at) && [v.attempt, v.admission, v.finalCheck].every(p => proof(p))
    && object(v.child) && exact(v.child, ['directory', 'operationId', 'attemptSha256']) && child(v.child) && v.effects === 'possible';
}
export function isDeploymentReplacementResult(v: unknown): v is DeploymentReplacementResult {
  if (!object(v) || !exact(v, ['schemaVersion', 'replacementId', 'at', 'attempt', 'admission', 'boundary', 'child', 'state', 'effect', 'error', 'scope'])
    || v.schemaVersion !== 'sodpub-deployment-replacement-result-1' || !nativeStartUuid(v.replacementId) || !date(v.at) || !proof(v.attempt)
    || !(v.admission === null || proof(v.admission)) || !(v.boundary === null || proof(v.boundary)) || !scope(v.scope)
    || !['candidate-started-observed', 'incomplete'].includes(String(v.state)) || !['not-requested', 'possible', 'command-completed'].includes(String(v.effect))
    || ![null, 'unconfirmed', 'interrupted'].includes(v.error as string | null)
    || !(v.child === null || object(v.child) && exact(v.child, ['directory', 'operationId', 'attemptSha256', 'resultSha256']) && child(v.child) && (v.child.resultSha256 === null || preservationHash(v.child.resultSha256)))) return false;
  if ((v.effect === 'not-requested') !== (v.boundary === null) || v.boundary !== null && (v.admission === null || v.child === null)) return false;
  if (v.child !== null && v.admission === null) return false;
  return v.state !== 'candidate-started-observed' || v.error === null && v.effect === 'command-completed' && object(v.child) && preservationHash(v.child.resultSha256);
}
