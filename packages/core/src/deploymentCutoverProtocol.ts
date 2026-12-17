import { preservationHash, preservationText, preservationId, type PreservationProof } from './installationPreservationProtocol.js';
import { nativeStartUuid } from './nativeStartProtocol.js';
import { isGatewayHead, type GatewayHead } from './frontendGatewayProtocol.js';
export const CUTOVER_LIMITS = { requestBytes: 65536, metadataBytes: 256 * 1024, operationMs: 4 * 60 * 60 * 1000 } as const;
export const CUTOVER_STAGES = { freeze: ['maintenance-intent', 'maintenance-committed', 'gateway-drained', 'stop-intent', 'stop-observed', 'capture-intent', 'capture-complete', 'gateway-held'],
  activate: ['freeze-bound', 'gateway-drained', 'replacement-intent', 'replacement-started', 'candidate-current', 'frontend-build', 'activation-intent', 'activation-committed', 'gateway-active'] } as const;
export const CUTOVER_SCOPE = { operation: 'two-phase-explicit-docker-cutover', version: 'same-declared-version-no-migration', gateway: 'single-selected-process-http-drain',
  background: 'existing-container-stop-before-capture', candidate: 'existing-strict-replacement', publicBuild: 'matching-declared-frontend-not-endpoint-instance-attestation',
  externalState: 'operator-reviewed-not-restored', rollback: 'none', automaticRetry: false, cleanup: 'none', signature: 'none' } as const;
type Common = { schemaVersion: 'sodpub-deployment-cutover-request-1'; cutoverId: string; actor: string; rationale: string; requestedAt: string;
  gateway: { directory: string; configSha256: string; expectedHead: GatewayHead }; waitSeconds: number;
  acknowledgements: { exclusiveRoutingControl: true; exclusiveProjectWriter: true; externalApiAndMaintenanceStopped: true; externalWritersStopped: true;
    localBindHost: true; externalStateReviewed: true; gatewayTargetsMatchSelectedInstallations: true } };
export type CutoverRequestV1 = Common & ({ operation: 'freeze'; predecessor: { stopRequestFile: string; sha256: string; targetId: string } }
  | { operation: 'activate'; freeze: { directory: string; attemptSha256: string; resultSha256: string }; candidate: { replacementRequestFile: string; sha256: string; targetId: string } });
export type FreezeContinuationRequest = Omit<Extract<CutoverRequestV1, { operation: 'freeze' }>, 'schemaVersion' | 'acknowledgements'> & {
  schemaVersion: 'sodpub-deployment-cutover-request-2';
  continuation: { directory: string; attemptSha256: string; prefixSha256: string; resultSha256: string | null; stopRequestFile: string };
  acknowledgements: Common['acknowledgements'] & { previousControllersStopped: true } };
export type CutoverRequest = CutoverRequestV1 | FreezeContinuationRequest;
export type CutoverAttempt = { schemaVersion: 'sodpub-deployment-cutover-attempt-1' | 'sodpub-deployment-cutover-attempt-2'; cutoverId: string; operation: 'freeze' | 'activate'; at: string; version: string;
  directory: string; request: PreservationProof; requestBase: string; paths: Record<string, string>;
  software: { file: 'controller-software.json'; proof: PreservationProof; identitySha256: string }; scope: typeof CUTOVER_SCOPE };
export type CutoverStage = { schemaVersion: 'sodpub-deployment-cutover-stage-1'; cutoverId: string; operation: 'freeze' | 'activate'; stage: string; at: string;
  previous: PreservationProof | null; details: unknown };
export type CutoverResult = { schemaVersion: 'sodpub-deployment-cutover-result-1'; cutoverId: string; operation: 'freeze' | 'activate'; at: string; attempt: PreservationProof;
  steps: Array<{ stage: string; proof: PreservationProof }>; state: 'frozen' | 'activated-observed' | 'incomplete'; effects: 'not-requested' | 'possible';
  error: null | 'unconfirmed' | 'interrupted'; scope: typeof CUTOVER_SCOPE };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const date = (v: unknown) => preservationText(v, 40) && Number.isFinite(Date.parse(v));
const proof = (v: unknown): v is PreservationProof => object(v) && exact(v, ['bytes', 'sha256']) && Number.isSafeInteger(v.bytes) && Number(v.bytes) >= 0 && Number(v.bytes) <= CUTOVER_LIMITS.metadataBytes && preservationHash(v.sha256);
const scope = (v: unknown) => object(v) && exact(v, Object.keys(CUTOVER_SCOPE)) && Object.entries(CUTOVER_SCOPE).every(([k, x]) => v[k] === x);
const operation = (v: unknown): v is 'freeze' | 'activate' => v === 'freeze' || v === 'activate';
export function isCutoverRequestV1(v: unknown): v is CutoverRequestV1 {
  if (!object(v) || !operation(v.operation) || !exact(v, ['schemaVersion', 'cutoverId', 'operation', 'actor', 'rationale', 'requestedAt', 'gateway', 'waitSeconds', 'acknowledgements',
    ...(v.operation === 'freeze' ? ['predecessor'] : ['freeze', 'candidate'])]) || v.schemaVersion !== 'sodpub-deployment-cutover-request-1' || !nativeStartUuid(v.cutoverId)
    || !preservationText(v.actor, 200) || v.actor.trim() !== v.actor || !preservationText(v.rationale, 2000) || v.rationale.trim() !== v.rationale || !date(v.requestedAt)
    || !Number.isSafeInteger(v.waitSeconds) || Number(v.waitSeconds) < 10 || Number(v.waitSeconds) > 300 || !object(v.gateway)
    || !exact(v.gateway, ['directory', 'configSha256', 'expectedHead']) || !preservationText(v.gateway.directory) || !preservationHash(v.gateway.configSha256) || !isGatewayHead(v.gateway.expectedHead)
    || !object(v.acknowledgements) || !exact(v.acknowledgements, ['exclusiveRoutingControl', 'exclusiveProjectWriter', 'externalApiAndMaintenanceStopped', 'externalWritersStopped', 'localBindHost', 'externalStateReviewed', 'gatewayTargetsMatchSelectedInstallations'])
    || !Object.values(v.acknowledgements).every(x => x === true)) return false;
  return v.operation === 'freeze' ? object(v.predecessor) && exact(v.predecessor, ['stopRequestFile', 'sha256', 'targetId']) && preservationText(v.predecessor.stopRequestFile) && preservationHash(v.predecessor.sha256) && preservationId(v.predecessor.targetId)
    : object(v.freeze) && exact(v.freeze, ['directory', 'attemptSha256', 'resultSha256']) && preservationText(v.freeze.directory) && preservationHash(v.freeze.attemptSha256) && preservationHash(v.freeze.resultSha256)
      && object(v.candidate) && exact(v.candidate, ['replacementRequestFile', 'sha256', 'targetId']) && preservationText(v.candidate.replacementRequestFile) && preservationHash(v.candidate.sha256) && preservationId(v.candidate.targetId);
}
/** A new explicit controller may finish a freeze while the previously selected maintenance route is held. Version 1 stays strict. */
export function isFreezeContinuationRequest(v: unknown): v is FreezeContinuationRequest {
  if (!object(v) || v.schemaVersion !== 'sodpub-deployment-cutover-request-2' || v.operation !== 'freeze' || !object(v.continuation)
    || !exact(v.continuation, ['directory', 'attemptSha256', 'prefixSha256', 'resultSha256', 'stopRequestFile']) || !preservationText(v.continuation.directory)
    || !preservationText(v.continuation.stopRequestFile) || ![v.continuation.attemptSha256, v.continuation.prefixSha256].every(preservationHash)
    || !(v.continuation.resultSha256 === null || preservationHash(v.continuation.resultSha256)) || !object(v.acknowledgements) || v.acknowledgements.previousControllersStopped !== true) return false;
  const { continuation: _reference, acknowledgements, ...rest } = v;
  const { previousControllersStopped: _stopped, ...originalAcknowledgements } = acknowledgements;
  return isCutoverRequestV1({ ...rest, schemaVersion: 'sodpub-deployment-cutover-request-1', acknowledgements: originalAcknowledgements });
}
export function isCutoverRequest(v: unknown): v is CutoverRequest { return isCutoverRequestV1(v) || isFreezeContinuationRequest(v); }
export function isCutoverAttempt(v: unknown): v is CutoverAttempt {
  return object(v) && exact(v, ['schemaVersion', 'cutoverId', 'operation', 'at', 'version', 'directory', 'request', 'requestBase', 'paths', 'software', 'scope'])
    && ['sodpub-deployment-cutover-attempt-1', 'sodpub-deployment-cutover-attempt-2'].includes(String(v.schemaVersion)) && nativeStartUuid(v.cutoverId) && operation(v.operation) && date(v.at) && preservationText(v.version, 40)
    && preservationText(v.directory) && proof(v.request) && preservationText(v.requestBase) && object(v.paths)
    && (v.schemaVersion !== 'sodpub-deployment-cutover-attempt-2' || v.operation === 'freeze')
    && exact(v.paths, v.operation === 'freeze' ? ['gateway', 'stopRequest', 'startup', ...(v.schemaVersion === 'sodpub-deployment-cutover-attempt-2' ? ['continuation'] : [])] : ['gateway', 'freeze', 'replacementRequest']) && Object.values(v.paths).every(x => preservationText(x))
    && object(v.software) && exact(v.software, ['file', 'proof', 'identitySha256']) && v.software.file === 'controller-software.json'
    && object(v.software.proof) && exact(v.software.proof, ['bytes', 'sha256']) && Number.isSafeInteger(v.software.proof.bytes) && Number(v.software.proof.bytes) >= 0
    && Number(v.software.proof.bytes) <= 1024 * 1024 && preservationHash(v.software.proof.sha256) && preservationHash(v.software.identitySha256) && scope(v.scope);
}
export function isCutoverResult(v: unknown): v is CutoverResult {
  if (!object(v) || !exact(v, ['schemaVersion', 'cutoverId', 'operation', 'at', 'attempt', 'steps', 'state', 'effects', 'error', 'scope'])
    || v.schemaVersion !== 'sodpub-deployment-cutover-result-1' || !nativeStartUuid(v.cutoverId) || !operation(v.operation) || !date(v.at) || !proof(v.attempt)
    || !Array.isArray(v.steps) || v.steps.length > CUTOVER_STAGES[v.operation].length || !scope(v.scope) || !['frozen', 'activated-observed', 'incomplete'].includes(String(v.state))
    || !['not-requested', 'possible'].includes(String(v.effects)) || ![null, 'unconfirmed', 'interrupted'].includes(v.error as string | null)) return false;
  const stages: readonly string[] = CUTOVER_STAGES[v.operation];
  if (!v.steps.every((s, i) => object(s) && exact(s, ['stage', 'proof']) && s.stage === stages[i] && proof(s.proof))) return false;
  if (v.effects === 'not-requested' && v.steps.some(s => ['maintenance-intent', 'replacement-intent'].includes(s.stage))) return false;
  return v.state === 'incomplete' || v.state === (v.operation === 'freeze' ? 'frozen' : 'activated-observed') && v.steps.length === stages.length && v.error === null && v.effects === 'possible';
}
