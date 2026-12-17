import { isLocalOperationStopRequest, type LocalOperationStopRequest } from '../../../../packages/core/src/localOperationStop.js';
import type { LocalOperationObservation } from '../../../../packages/core/src/localOperations.js';
import { isLocalOperationObservation, operationUuid } from './localOperationObservations.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';

export type PendingOperationStop = { schemaVersion: 'sodpub-pending-operation-stop-1'; jobBase: string; principalId: string | null; operationId: string; request: LocalOperationStopRequest };
export const operationStopKey = (jobBase: string, principalId?: string) => 'sodpub-operation-stop-1:' + JSON.stringify([jobBase, principalId ?? null]);
function valid(value: unknown, jobBase: string, principalId?: string): value is PendingOperationStop {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const input = value as PendingOperationStop;
  return Object.keys(input).every(key => ['schemaVersion', 'jobBase', 'principalId', 'operationId', 'request'].includes(key))
    && input.schemaVersion === 'sodpub-pending-operation-stop-1' && input.jobBase === jobBase && input.principalId === (principalId ?? null)
    && operationUuid(input.operationId) && isLocalOperationStopRequest(input.request);
}
function encode(value: PendingOperationStop) {
  const raw = JSON.stringify(value);
  if (new TextEncoder().encode(raw).length > 16 * 1024) throw new Error('operationStop.storage');
  return raw;
}
export function readPendingOperationStop(jobBase: string, principalId?: string): PendingOperationStop | null {
  const raw = sessionStorage.getItem(operationStopKey(jobBase, principalId));
  if (raw === null) return null;
  if (raw.length > 16 * 1024 || new TextEncoder().encode(raw).length > 16 * 1024) throw new Error('operationStop.storage');
  let value: unknown; try { value = JSON.parse(raw); } catch { throw new Error('operationStop.storage'); }
  if (!valid(value, jobBase, principalId)) throw new Error('operationStop.storage');
  return value;
}
export function prepareOperationStop(jobBase: string, principalId: string | undefined, observation: LocalOperationObservation, actor: string, rationale: string) {
  if (readPendingOperationStop(jobBase, principalId)) throw new Error('operationStop.pending');
  const pending: PendingOperationStop = { schemaVersion: 'sodpub-pending-operation-stop-1', jobBase, principalId: principalId ?? null, operationId: observation.record.operationId,
    request: { controlId: crypto.randomUUID(), requestSha256: observation.record.requestSha256, actor: actor.trim(), rationale: rationale.trim(), confirmed: true } };
  if (!valid(pending, jobBase, principalId)) throw new Error('operationStop.failed');
  const raw = encode(pending), key = operationStopKey(jobBase, principalId);
  sessionStorage.setItem(key, raw);
  if (sessionStorage.getItem(key) !== raw) throw new Error('operationStop.storage');
  return pending;
}
function clearExact(pending: PendingOperationStop) {
  const key = operationStopKey(pending.jobBase, pending.principalId ?? undefined), raw = sessionStorage.getItem(key);
  if (raw !== encode(pending)) throw new Error('operationStop.storage');
  sessionStorage.removeItem(key);
}
function sameRequest(observation: LocalOperationObservation, pending: PendingOperationStop) {
  const stop = observation.record.stop, request = pending.request;
  return observation.record.operationId === pending.operationId && observation.record.jobId === pending.jobBase.split('/').pop()
    && observation.record.requestSha256 === request.requestSha256 && stop?.controlId === request.controlId && stop.requestSha256 === request.requestSha256
    && stop.actor === request.actor && stop.rationale === request.rationale;
}
async function readObservation(response: Response, signal: AbortSignal) {
  if (!response.ok) { await response.body?.cancel(); throw new Error(response.status === 409 ? 'operationStop.conflict' : [401, 403].includes(response.status) ? 'operationStop.denied' : 'operationStop.failed'); }
  const bytes = await readWorkbenchDraftBytes(response, 256 * 1024, signal, true);
  const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!isLocalOperationObservation(value)) throw new Error('operationStop.failed');
  return value;
}
export async function sendOperationStop(jobBase: string, principalId: string | undefined, headers: Record<string, string>, pending: PendingOperationStop, signal: AbortSignal) {
  if (!valid(pending, jobBase, principalId)) throw new Error('operationStop.storage');
  // Require the exact retained copy before every explicit submission; never manufacture a retry ID.
  if (sessionStorage.getItem(operationStopKey(pending.jobBase, pending.principalId ?? undefined)) !== encode(pending)) throw new Error('operationStop.storage');
  const response = await fetch(`${pending.jobBase}/operations/${pending.operationId}/stop`, { method: 'POST', cache: 'no-store', redirect: 'error', signal,
    headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(pending.request) });
  const observation = await readObservation(response, signal);
  if (!sameRequest(observation, pending)) throw new Error('operationStop.conflict');
  clearExact(pending); return observation;
}
/** Read-only lookup. Absence never submits, cancels or repeats an operation. */
export async function lookupOperationStop(jobBase: string, principalId: string | undefined, headers: Record<string, string>, pending: PendingOperationStop, signal: AbortSignal) {
  if (!valid(pending, jobBase, principalId)) throw new Error('operationStop.storage');
  const response = await fetch(`${pending.jobBase}/operations/${pending.operationId}`, { cache: 'no-store', redirect: 'error', signal, headers });
  const observation = await readObservation(response, signal);
  if (observation.record.operationId !== pending.operationId || observation.record.jobId !== pending.jobBase.split('/').pop() || observation.record.requestSha256 !== pending.request.requestSha256) throw new Error('operationStop.conflict');
  if (observation.record.stop) {
    if (!sameRequest(observation, pending)) throw new Error('operationStop.conflict');
    clearExact(pending); return { found: true, observation };
  }
  return { found: false, observation };
}
