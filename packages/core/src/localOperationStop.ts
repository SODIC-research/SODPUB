import { isVerifiedActor, principalActor, type VerifiedActor } from './identity.js';
import type { LocalOperation } from './localOperations.js';

export const LOCAL_OPERATION_STOP_VERSION = 'sodpub-operation-stop-1' as const;
/** After these boundaries the domain call must finish/verify rather than be interrupted. */
export const LOCAL_OPERATION_COMMIT_EVENTS = ['archive-committing', 'rdf-committing-export', 'composition-committing-snapshot', 'metadata-committing-approval', 'package-committing-archive', 'publishing-ckan', 'publishing-piveau', 'publishing-distribution'] as const;
export type LocalOperationStop = {
  schemaVersion: typeof LOCAL_OPERATION_STOP_VERSION; controlId: string; requestSha256: string;
  at: string; actor: string; rationale: string; verifiedActor?: VerifiedActor;
  status: 'requested' | 'stopped' | 'completed-before-stop' | 'failed' | 'interrupted';
  resolvedAt?: string; boundary?: string; effects?: 'none' | 'possible';
};
export type LocalOperationCommitFence = { at: string; event: typeof LOCAL_OPERATION_COMMIT_EVENTS[number] };
export type LocalOperationStopRequest = { controlId: string; requestSha256: string; actor: string; rationale: string; confirmed: true };
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const at = (value: unknown): value is string => typeof value === 'string' && value.length <= 40 && Number.isFinite(Date.parse(value));
const text = (value: unknown, maximum: number): value is string => typeof value === 'string' && !!value.trim() && value.length <= maximum;
const terminal = ['succeeded', 'failed', 'interrupted', 'cancelled'];
const uuid = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
const digest = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
export function isLocalOperationStopRequest(value: unknown): value is LocalOperationStopRequest {
  return object(value) && Object.keys(value).every(key => ['controlId', 'requestSha256', 'actor', 'rationale', 'confirmed'].includes(key))
    && uuid(value.controlId) && digest(value.requestSha256) && text(value.actor, 200) && text(value.rationale, 2000) && value.confirmed === true;
}
export const stoppedOperationNeedsInspection = (record: LocalOperation) => record.stop?.status === 'stopped' && record.error?.effects === 'possible' && !record.recoveryAcknowledgement;

/** Shared journal/browser structural invariant. No execution or recovery is authorized by it. */
export function isLocalOperationStopState(value: unknown) {
  if (!object(value)) return false;
  const fence = value.commitFence, stop = value.stop;
  if (fence !== undefined && (!object(fence) || Object.keys(fence).some(key => !['at', 'event'].includes(key)) || !at(fence.at)
    || !LOCAL_OPERATION_COMMIT_EVENTS.includes(fence.event as LocalOperationCommitFence['event']) || value.phase === 'queued')) return false;
  if (stop === undefined) return true;
  if (!object(stop) || Object.keys(stop).some(key => !['schemaVersion', 'controlId', 'requestSha256', 'at', 'actor', 'rationale', 'verifiedActor', 'status', 'resolvedAt', 'boundary', 'effects'].includes(key))
    || stop.schemaVersion !== LOCAL_OPERATION_STOP_VERSION || !uuid(stop.controlId)
    || !digest(stop.requestSha256) || stop.requestSha256 !== value.requestSha256 || !at(stop.at) || !text(stop.actor, 200) || !text(stop.rationale, 2000)
    || stop.verifiedActor !== undefined && (!isVerifiedActor(stop.verifiedActor) || stop.actor !== principalActor(stop.verifiedActor))) return false;
  if (stop.boundary !== undefined && !text(stop.boundary, 100)) return false;
  if (stop.status === 'requested') return ['queued', 'running'].includes(String(value.phase)) && stop.resolvedAt === undefined && stop.effects === undefined && stop.boundary === undefined;
  const expected = value.phase === 'succeeded' ? 'completed-before-stop' : value.phase === 'cancelled' ? 'stopped' : value.phase;
  if (!terminal.includes(String(value.phase)) || stop.status !== expected || !at(stop.resolvedAt) || stop.resolvedAt !== value.finishedAt || !['none', 'possible'].includes(String(stop.effects))) return false;
  if (stop.status === 'stopped' && (fence !== undefined || !object(value.error) || value.error.code !== 'operation-stop-applied' || stop.effects !== value.error.effects || !text(stop.boundary, 100))) return false;
  if (stop.status === 'completed-before-stop' && stop.effects !== 'possible') return false;
  if (['failed', 'interrupted'].includes(String(stop.status)) && (!object(value.error) || stop.effects !== value.error.effects)) return false;
  return true;
}

/** Called only after the domain invocation/cleanup has actually returned or thrown. */
export function settleOperationStop(record: LocalOperation): LocalOperation {
  if (!record.stop || record.stop.status !== 'requested' || !terminal.includes(record.phase)) return record;
  const status = record.phase === 'succeeded' ? 'completed-before-stop' : record.phase === 'cancelled' ? 'stopped' : record.phase === 'failed' ? 'failed' : 'interrupted';
  return { ...record, stop: { ...record.stop, status, resolvedAt: record.finishedAt,
    effects: record.phase === 'succeeded' ? 'possible' : record.error?.effects ?? 'possible' } };
}
