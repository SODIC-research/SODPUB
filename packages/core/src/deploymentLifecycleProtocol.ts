import { isDeploymentContainer, type DeploymentContainer } from './deploymentObservationProtocol.js';
import { preservationHash, preservationId, preservationText, type PreservationProof } from './installationPreservationProtocol.js';

export const DEPLOYMENT_LIFECYCLE_LIMITS = { requestBytes: 256 * 1024, metadataBytes: 4 * 1024 * 1024, services: 16, outputBytes: 65536, operationMs: 3600000 } as const;
export type DeploymentLifecycleRequest = { schemaVersion: 'sodpub-deployment-lifecycle-request-1';
  startup: { directory: string; attemptSha256: string }; action: 'stop' | 'resume'; actor: string; rationale: string;
  waitSeconds: number; leaveMonitorUnchanged: boolean; bindings: Array<{ service: string; containerId: string }> };
export type DeploymentLifecycleRow = { index: number; service: string; containerId: string;
  state: 'kept' | 'not-attempted' | 'already-desired' | 'command-confirmed' | 'effect-unconfirmed';
  before: DeploymentContainer | null; after: DeploymentContainer | null; writeBoundary: PreservationProof | null; end: PreservationProof | null;
  cliCompleted: boolean; exitCode: number | null; error: 'unavailable' | 'interrupted' | null };
export type DeploymentLifecycleResult = { schemaVersion: 'sodpub-deployment-lifecycle-result-1'; operationId: string; finishedAt: string; attempt: PreservationProof;
  state: 'stopped-observed' | 'resumed-observed' | 'incomplete'; rows: DeploymentLifecycleRow[]; after: PreservationProof | null;
  desiredStateObserved: boolean; error: 'unavailable' | 'interrupted' | null };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: readonly string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const integer = (v: unknown, min: number, max: number) => Number.isSafeInteger(v) && Number(v) >= min && Number(v) <= max;
const proof = (v: unknown): v is PreservationProof => object(v) && exact(v, ['bytes', 'sha256']) && integer(v.bytes, 0, DEPLOYMENT_LIFECYCLE_LIMITS.metadataBytes) && preservationHash(v.sha256);
export function isDeploymentLifecycleRequest(v: unknown): v is DeploymentLifecycleRequest {
  return object(v) && exact(v, ['schemaVersion', 'startup', 'action', 'actor', 'rationale', 'waitSeconds', 'leaveMonitorUnchanged', 'bindings'])
    && v.schemaVersion === 'sodpub-deployment-lifecycle-request-1' && object(v.startup) && exact(v.startup, ['directory', 'attemptSha256']) && preservationText(v.startup.directory) && preservationHash(v.startup.attemptSha256)
    && (v.action === 'stop' || v.action === 'resume') && preservationText(v.actor, 200) && v.actor.trim() === v.actor && preservationText(v.rationale, 2000) && v.rationale.trim() === v.rationale
    && integer(v.waitSeconds, 30, 900) && typeof v.leaveMonitorUnchanged === 'boolean' && Array.isArray(v.bindings) && v.bindings.length >= 2 && v.bindings.length <= DEPLOYMENT_LIFECYCLE_LIMITS.services
    && v.bindings.every(b => object(b) && exact(b, ['service', 'containerId']) && preservationId(b.service) && typeof b.containerId === 'string' && /^[a-f0-9]{64}$/.test(b.containerId))
    && new Set(v.bindings.map(b => b.service)).size === v.bindings.length && new Set(v.bindings.map(b => b.containerId)).size === v.bindings.length;
}
export function isDeploymentLifecycleRow(v: unknown): v is DeploymentLifecycleRow {
  if (!object(v) || !exact(v, ['index', 'service', 'containerId', 'state', 'before', 'after', 'writeBoundary', 'end', 'cliCompleted', 'exitCode', 'error'])
    || !integer(v.index, 0, DEPLOYMENT_LIFECYCLE_LIMITS.services - 1) || !preservationId(v.service) || typeof v.containerId !== 'string' || !/^[a-f0-9]{64}$/.test(v.containerId)
    || !['kept', 'not-attempted', 'already-desired', 'command-confirmed', 'effect-unconfirmed'].includes(String(v.state))
    || !(v.before === null || isDeploymentContainer(v.before) && v.before.id === v.containerId) || !(v.after === null || isDeploymentContainer(v.after) && v.after.id === v.containerId)
    || !(v.writeBoundary === null || proof(v.writeBoundary)) || !(v.end === null || proof(v.end)) || typeof v.cliCompleted !== 'boolean'
    || !(v.exitCode === null || integer(v.exitCode, -2147483648, 2147483647)) || ![null, 'unavailable', 'interrupted'].includes(v.error as string | null)) return false;
  if (['kept', 'not-attempted', 'already-desired'].includes(String(v.state)) && (v.writeBoundary !== null || v.cliCompleted || v.exitCode !== null)) return false;
  if (['command-confirmed', 'effect-unconfirmed'].includes(String(v.state)) && v.writeBoundary === null) return false;
  if (v.state === 'command-confirmed' && (!v.cliCompleted || v.exitCode !== 0 || v.after === null || v.error !== null)) return false;
  return true;
}
export function isDeploymentLifecycleResult(v: unknown, operationId: string, bindings: Array<{ service: string; containerId: string }>, action: 'stop' | 'resume'): v is DeploymentLifecycleResult {
  if (!object(v) || !exact(v, ['schemaVersion', 'operationId', 'finishedAt', 'attempt', 'state', 'rows', 'after', 'desiredStateObserved', 'error'])
    || v.schemaVersion !== 'sodpub-deployment-lifecycle-result-1' || v.operationId !== operationId || !preservationText(v.finishedAt, 40) || !Number.isFinite(Date.parse(v.finishedAt)) || !proof(v.attempt)
    || !['stopped-observed', 'resumed-observed', 'incomplete'].includes(String(v.state)) || !Array.isArray(v.rows) || v.rows.length !== bindings.length
    || !v.rows.every((row, index) => isDeploymentLifecycleRow(row) && row.index === index && row.service === bindings[index].service && row.containerId === bindings[index].containerId)
    || !(v.after === null || proof(v.after)) || typeof v.desiredStateObserved !== 'boolean' || ![null, 'unavailable', 'interrupted'].includes(v.error as string | null)) return false;
  return v.state === 'incomplete' || v.state === (action === 'stop' ? 'stopped-observed' : 'resumed-observed') && v.error === null && v.after !== null && v.desiredStateObserved === true
    && v.rows.every(row => row.error === null && row.end !== null && ['kept', 'already-desired', 'command-confirmed'].includes(row.state));
}
