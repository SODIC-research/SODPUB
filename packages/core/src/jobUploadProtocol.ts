import {isEvidenceProfile,evidenceProfileBinding,type EvidenceProfileId} from './evidenceProfile.js';
import { nativeStartUuid } from './nativeStartProtocol.js';
import { preservationHash } from './installationPreservationProtocol.js';
import { isJobManifest } from './jobManifest.js';
import type { SodpubJobManifest } from './types.js';

export const JOB_UPLOAD_LIMITS = { requestBytes: 64 * 1024, sourceBytes: 64 * 1024 * 1024, metadataBytes: 128 * 1024, records: 10000, active: 2, operationMs: 180000 } as const;
export type JobUploadSource = { bytes: number; sha256: string };
export type JobUploadRequest = { schemaVersion: 'sodpub-job-upload-request-1'; requestId: string; originalFileName: string; title: string; description: string;
  delimiter: 'auto' | ',' | ';' | '\t' | '|'; evidenceProfile?:EvidenceProfileId; source: JobUploadSource };
export type JobUploadOwner = { scope: 'installation-shared'; id: null } | { scope: 'personal-account'; id: string };
export type JobUploadObservation = { schemaVersion: 'sodpub-job-upload-observation-1'; requestId: string; requestSha256: string; observedAt: string;
  state: 'absent' | 'reserved' | 'source-retained' | 'accepted' | 'unconfirmed'; binding: 'absent' | 'matched' | 'unconfirmed'; ownerMatches: boolean | null;
  source: JobUploadSource | null; job: SodpubJobManifest | null;
  execution: { phase: string; operation: 'prepare' | 'complete'; revision: string; implementation: string } | null;
  admission: 'not-observed' | 'controller-return-retained' | 'durable-execution-observed'; continuation: 'resend-same-request' | 'inspect-only' | 'none';
  reason: null | 'prefix-incomplete' | 'current-job-unavailable' | 'execution-unconfirmed' | 'policy-changed' | 'owner-mismatch' };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const oneOf = (v: unknown, values: readonly string[]) => typeof v === 'string' && values.includes(v);
const text = (v: unknown, max: number, empty = false): v is string => typeof v === 'string' && (empty || v.length > 0) && v.length <= max && !v.includes('\0');
export function isJobUploadSource(v: unknown): v is JobUploadSource {
  return object(v) && exact(v, ['bytes', 'sha256']) && Number.isSafeInteger(v.bytes) && Number(v.bytes) >= 0 && Number(v.bytes) <= JOB_UPLOAD_LIMITS.sourceBytes && preservationHash(v.sha256);
}
export function isJobUploadRequest(v: unknown): v is JobUploadRequest {
  return object(v) && exact(v, ['schemaVersion', 'requestId', 'originalFileName', 'title', 'description', 'delimiter', 'source',...(v.evidenceProfile===undefined?[]:['evidenceProfile'])])
    && v.schemaVersion === 'sodpub-job-upload-request-1' && nativeStartUuid(v.requestId) && text(v.originalFileName, 1024) && text(v.title, 4096, true) && text(v.description, 32768, true)
    && (v.evidenceProfile===undefined||isEvidenceProfile(v.evidenceProfile)) && oneOf(v.delimiter, ['auto', ',', ';', '\t', '|']) && isJobUploadSource(v.source);
}
/** Semantic request pin; original JSON bytes are retained separately by the API. Lexical source and metadata values are unchanged. */
export function jobUploadRequestContent(v: JobUploadRequest) {
  return JSON.stringify([v.schemaVersion, v.requestId, v.originalFileName, v.title, v.description, v.delimiter, [v.source.bytes, v.source.sha256],...evidenceProfileBinding(v.evidenceProfile)]);
}
export function isJobUploadOwner(v: unknown): v is JobUploadOwner {
  return object(v) && exact(v, ['scope', 'id']) && (v.scope === 'installation-shared' && v.id === null || v.scope === 'personal-account' && text(v.id, 200));
}
export function isJobUploadObservation(v: unknown): v is JobUploadObservation {
  if (!object(v) || !exact(v, ['schemaVersion', 'requestId', 'requestSha256', 'observedAt', 'state', 'binding', 'ownerMatches', 'source', 'job', 'execution', 'admission', 'continuation', 'reason'])
    || v.schemaVersion !== 'sodpub-job-upload-observation-1' || !nativeStartUuid(v.requestId) || !preservationHash(v.requestSha256) || !text(v.observedAt, 40) || !Number.isFinite(Date.parse(v.observedAt))
    || !oneOf(v.state, ['absent', 'reserved', 'source-retained', 'accepted', 'unconfirmed']) || !oneOf(v.binding, ['absent', 'matched', 'unconfirmed'])
    || !(v.ownerMatches === null || typeof v.ownerMatches === 'boolean') || !(v.source === null || isJobUploadSource(v.source))
    || !(v.job === null || isJobManifest(v.job) && v.job.jobId === v.requestId) || !oneOf(v.admission, ['not-observed', 'controller-return-retained', 'durable-execution-observed'])
    || !oneOf(v.continuation, ['resend-same-request', 'inspect-only', 'none'])
    || ![null, 'prefix-incomplete', 'current-job-unavailable', 'execution-unconfirmed', 'policy-changed', 'owner-mismatch'].includes(v.reason as string | null)) return false;
  if (v.execution !== null && (!object(v.execution) || !exact(v.execution, ['phase', 'operation', 'revision', 'implementation'])
    || !oneOf(v.execution.phase, ['queued', 'executing', 'awaiting_review', 'completed', 'failed', 'paused', 'cancelled'])
    || !oneOf(v.execution.operation, ['prepare', 'complete']) || !preservationHash(v.execution.revision) || !preservationHash(v.execution.implementation))) return false;
  if (v.state === 'absent') return v.binding === 'absent' && v.ownerMatches === null && v.source === null && v.job === null && v.execution === null && v.admission === 'not-observed' && v.continuation === 'resend-same-request' && v.reason === null;
  if (v.binding === 'absent' || v.state !== 'unconfirmed' && (v.binding !== 'matched' || v.ownerMatches === null)) return false;
  if (v.state === 'accepted') return v.source !== null && v.admission !== 'not-observed' && v.continuation === 'none';
  return v.admission === 'not-observed' && (v.continuation !== 'resend-same-request' || v.binding === 'matched' && v.ownerMatches === true);
}
