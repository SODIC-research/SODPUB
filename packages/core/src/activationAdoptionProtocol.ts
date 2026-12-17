import { preservationHash, preservationText, type PreservationProof } from './installationPreservationProtocol.js';
import { nativeStartUuid } from './nativeStartProtocol.js';
import { isGatewayHead, type GatewayHead } from './frontendGatewayProtocol.js';

export const ACTIVATION_ADOPTION_STAGES = ['history-bound', 'gateway-selected', 'candidate-current', 'frontend-build', 'routing-intent', 'routing-selected', 'gateway-active'] as const;
export const ACTIVATION_ADOPTION_SCOPE = {
  operation: 'explicit-existing-candidate-adoption', data: 'historical-restoration-not-current-content',
  current: 'selected-daemon-container-build-mount-and-public-build-observations',
  endpoint: 'operator-bound-not-instance-attestation', processes: 'operator-confirms-previous-controllers-stopped',
  startup: 'never-repeated', rollback: 'none', automaticRetry: false, signature: 'none'
} as const;
export type ActivationAdoptionRequest = {
  schemaVersion: 'sodpub-activation-adoption-request-1'; adoptionId: string; actor: string; rationale: string; requestedAt: string;
  mode: 'activate' | 'finish-original' | 'observe'; waitSeconds: number;
  predecessor: { directory: string; attemptSha256: string; prefixSha256: string; resultSha256: string | null };
  admission: { revision: string; attemptSha256: string; admissionSha256: string; boundarySha256: string; startupAttemptSha256: string; writeBoundarySha256: string };
  gateway: { directory: string; configSha256: string; expectedHead: GatewayHead };
  candidate: { bindings: Array<{ service: string; containerId: string }>; apiDataMountSourceSha256: string };
  acknowledgements: { previousControllersStopped: true; exclusiveRoutingControl: true; exclusiveProjectWriter: true;
    unselectedApiAndMaintenanceStopped: true; externalWritersStopped: true; localBindHost: true; externalStateReviewed: true;
    candidateDataMountReviewed: true; gatewayTargetMatchesSelectedInstallation: true };
};
export type ActivationAdoptionAttempt = {
  schemaVersion: 'sodpub-activation-adoption-attempt-1'; adoptionId: string; at: string; version: string;
  request: PreservationProof; requestBase: string; paths: { predecessor: string; gateway: string };
  software: { proof: PreservationProof; identitySha256: string }; scope: typeof ACTIVATION_ADOPTION_SCOPE;
};
export type ActivationAdoptionResult = {
  schemaVersion: 'sodpub-activation-adoption-result-1'; adoptionId: string; at: string; attempt: PreservationProof;
  steps: Array<{ stage: typeof ACTIVATION_ADOPTION_STAGES[number]; proof: PreservationProof }>;
  state: 'incomplete' | 'activated-observed' | 'selected-active-observed'; effects: 'not-requested' | 'possible';
  error: null | 'unconfirmed' | 'interrupted'; scope: typeof ACTIVATION_ADOPTION_SCOPE;
};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const date = (v: unknown) => preservationText(v, 40) && Number.isFinite(Date.parse(v));
const text = (v: unknown, max = 4096): v is string => preservationText(v, max) && v.trim() === v;
const proof = (v: unknown): v is PreservationProof => object(v) && exact(v, ['bytes', 'sha256']) && Number.isSafeInteger(v.bytes) && Number(v.bytes) >= 0 && Number(v.bytes) <= 1024 * 1024 && preservationHash(v.sha256);
const scope = (v: unknown) => object(v) && exact(v, Object.keys(ACTIVATION_ADOPTION_SCOPE)) && Object.entries(ACTIVATION_ADOPTION_SCOPE).every(([k, x]) => v[k] === x);
export function isActivationAdoptionRequest(v: unknown): v is ActivationAdoptionRequest {
  if (!object(v) || !exact(v, ['schemaVersion', 'adoptionId', 'actor', 'rationale', 'requestedAt', 'mode', 'waitSeconds', 'predecessor', 'admission', 'gateway', 'candidate', 'acknowledgements'])
    || v.schemaVersion !== 'sodpub-activation-adoption-request-1' || !nativeStartUuid(v.adoptionId) || !text(v.actor, 200) || !text(v.rationale, 2000) || !date(v.requestedAt)
    || !['activate', 'finish-original', 'observe'].includes(String(v.mode)) || !Number.isSafeInteger(v.waitSeconds) || Number(v.waitSeconds) < 10 || Number(v.waitSeconds) > 300
    || !object(v.predecessor) || !exact(v.predecessor, ['directory', 'attemptSha256', 'prefixSha256', 'resultSha256']) || !text(v.predecessor.directory)
    || !preservationHash(v.predecessor.attemptSha256) || !preservationHash(v.predecessor.prefixSha256) || !(v.predecessor.resultSha256 === null || preservationHash(v.predecessor.resultSha256))
    || !object(v.admission) || !exact(v.admission, ['revision', 'attemptSha256', 'admissionSha256', 'boundarySha256', 'startupAttemptSha256', 'writeBoundarySha256']) || !Object.values(v.admission).every(preservationHash)
    || !object(v.gateway) || !exact(v.gateway, ['directory', 'configSha256', 'expectedHead']) || !text(v.gateway.directory) || !preservationHash(v.gateway.configSha256) || !isGatewayHead(v.gateway.expectedHead)
    || !object(v.candidate) || !exact(v.candidate, ['bindings', 'apiDataMountSourceSha256']) || !preservationHash(v.candidate.apiDataMountSourceSha256)
    || !Array.isArray(v.candidate.bindings) || v.candidate.bindings.length < 2 || v.candidate.bindings.length > 16
    || !object(v.acknowledgements) || !exact(v.acknowledgements, ['previousControllersStopped', 'exclusiveRoutingControl', 'exclusiveProjectWriter', 'unselectedApiAndMaintenanceStopped', 'externalWritersStopped', 'localBindHost', 'externalStateReviewed', 'candidateDataMountReviewed', 'gatewayTargetMatchesSelectedInstallation'])
    || !Object.values(v.acknowledgements).every(x => x === true)) return false;
  const names = new Set<string>(), ids = new Set<string>();
  for (const b of v.candidate.bindings) {
    if (!object(b) || !exact(b, ['service', 'containerId']) || !text(b.service, 100) || !/^[a-z0-9][a-z0-9_-]*$/.test(b.service) || !preservationHash(b.containerId) || names.has(b.service) || ids.has(b.containerId)) return false;
    names.add(b.service); ids.add(b.containerId);
  }
  return true;
}
export function isActivationAdoptionAttempt(v: unknown): v is ActivationAdoptionAttempt {
  return object(v) && exact(v, ['schemaVersion', 'adoptionId', 'at', 'version', 'request', 'requestBase', 'paths', 'software', 'scope'])
    && v.schemaVersion === 'sodpub-activation-adoption-attempt-1' && nativeStartUuid(v.adoptionId) && date(v.at) && text(v.version, 40) && proof(v.request) && text(v.requestBase)
    && object(v.paths) && exact(v.paths, ['predecessor', 'gateway']) && Object.values(v.paths).every(x => text(x))
    && object(v.software) && exact(v.software, ['proof', 'identitySha256']) && proof(v.software.proof) && preservationHash(v.software.identitySha256) && scope(v.scope);
}
export function isActivationAdoptionResult(v: unknown): v is ActivationAdoptionResult {
  if (!object(v) || !exact(v, ['schemaVersion', 'adoptionId', 'at', 'attempt', 'steps', 'state', 'effects', 'error', 'scope'])
    || v.schemaVersion !== 'sodpub-activation-adoption-result-1' || !nativeStartUuid(v.adoptionId) || !date(v.at) || !proof(v.attempt) || !scope(v.scope)
    || !Array.isArray(v.steps) || v.steps.length > ACTIVATION_ADOPTION_STAGES.length || !v.steps.every((s, i) => object(s) && exact(s, ['stage', 'proof']) && s.stage === ACTIVATION_ADOPTION_STAGES[i] && proof(s.proof))
    || !['incomplete', 'activated-observed', 'selected-active-observed'].includes(String(v.state)) || !['not-requested', 'possible'].includes(String(v.effects)) || ![null, 'unconfirmed', 'interrupted'].includes(v.error as string | null)) return false;
  return v.state === 'incomplete' || v.steps.length === ACTIVATION_ADOPTION_STAGES.length && v.error === null
    && v.effects === (v.state === 'activated-observed' ? 'possible' : 'not-requested');
}
