import type {EvidenceProfileId} from '../../../packages/core/src/evidenceProfile.js';
import { JOB_UPLOAD_LIMITS, isJobUploadRequest, jobUploadRequestContent, isJobUploadObservation, type JobUploadRequest, type JobUploadObservation, type JobUploadSource } from '../../../packages/core/src/jobUploadProtocol.js';
import { fetchApiJson, readApiJsonBody } from './apiJsonRead.js';

export type PendingJobUpload = { schemaVersion: 'sodpub-local-job-upload-1'; request: JobUploadRequest; requestSha256: string; createdAt: string };
export class BoundUploadClientError extends Error { constructor(readonly code: 'storage' | 'damaged' | 'limit' | 'changed' | 'unsupported' | 'unconfirmed' | 'capability' | 'inspection-changed') { super('bound-upload-' + code); } }
export const boundUploadPrefix = (apiBase: string, principalId: string | null) => 'sodpub-bound-upload-1:' + encodeURIComponent(apiBase) + ':' + encodeURIComponent(principalId ?? 'installation') + ':';
const digest = async (bytes: Uint8Array<ArrayBuffer>) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map(b => b.toString(16).padStart(2, '0')).join('');
const pin = (request: JobUploadRequest) => digest(new TextEncoder().encode(jobUploadRequestContent(request)));
const serialized = (record: PendingJobUpload) => JSON.stringify(record);
export async function readPendingJobUploads(prefix: string): Promise<PendingJobUpload[]> {
  try {
    if (localStorage.length > 4096) throw new BoundUploadClientError('limit');
    const records: PendingJobUpload[] = [], keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (key?.startsWith(prefix)) { if (keys.length >= 20) throw new BoundUploadClientError('limit'); keys.push(key); } }
    for (const key of keys.sort()) {
      const raw = localStorage.getItem(key); if (!raw || new TextEncoder().encode(raw).byteLength > JOB_UPLOAD_LIMITS.requestBytes + 2048) throw new BoundUploadClientError('damaged');
      const record: PendingJobUpload = JSON.parse(raw);
      if (!record || Object.keys(record).length !== 4 || record.schemaVersion !== 'sodpub-local-job-upload-1' || !isJobUploadRequest(record.request)
        || key !== prefix + record.request.requestId || typeof record.createdAt !== 'string' || !Number.isFinite(Date.parse(record.createdAt)) || await pin(record.request) !== record.requestSha256) throw new BoundUploadClientError('damaged');
      records.push(record);
    }
    return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.request.requestId.localeCompare(b.request.requestId));
  } catch (e) { throw e instanceof BoundUploadClientError ? e : new BoundUploadClientError('storage'); }
}
export async function prepareJobUpload(prefix: string, selected: PendingJobUpload | null, file: File, metadata: { title: string; description: string; delimiter: string; evidenceProfile?:EvidenceProfileId }, expectedSource?: JobUploadSource) {
  if (!globalThis.crypto?.subtle || typeof globalThis.crypto.randomUUID !== 'function') throw new BoundUploadClientError('capability');
  if (file.size > JOB_UPLOAD_LIMITS.sourceBytes) throw new BoundUploadClientError('limit');
  const bytes = new Uint8Array(await file.arrayBuffer()); if (bytes.byteLength !== file.size) throw new BoundUploadClientError('changed');
  if(selected&&(selected.request.evidenceProfile??'full')!==(metadata.evidenceProfile??'full'))throw new BoundUploadClientError('changed');
  const evidenceProfile=selected?selected.request.evidenceProfile:metadata.evidenceProfile;
  const request: JobUploadRequest = { ...(evidenceProfile===undefined?{}:{evidenceProfile}), schemaVersion: 'sodpub-job-upload-request-1', requestId: selected?.request.requestId ?? crypto.randomUUID(),
    originalFileName: file.name, title: metadata.title, description: metadata.description, delimiter: metadata.delimiter as JobUploadRequest['delimiter'], source: { bytes: bytes.byteLength, sha256: await digest(bytes) } };
  if (expectedSource && (request.source.bytes !== expectedSource.bytes || request.source.sha256 !== expectedSource.sha256)) throw new BoundUploadClientError('inspection-changed');
  if (!isJobUploadRequest(request) || new TextEncoder().encode(JSON.stringify(request)).byteLength > JOB_UPLOAD_LIMITS.requestBytes) throw new BoundUploadClientError('limit');
  const records = await readPendingJobUploads(prefix), sha = await pin(request);
  if (selected) {
    if (sha !== selected.requestSha256 || !records.some(r => r.request.requestId === selected.request.requestId && r.requestSha256 === sha)) throw new BoundUploadClientError('changed');
    return selected;
  }
  if (records.length >= 20) throw new BoundUploadClientError('limit');
  const record: PendingJobUpload = { schemaVersion: 'sodpub-local-job-upload-1', request, requestSha256: sha, createdAt: new Date().toISOString() };
  try { const key = prefix + request.requestId, value = serialized(record); if (localStorage.getItem(key) !== null) throw new BoundUploadClientError('changed');
    localStorage.setItem(key, value); if (localStorage.getItem(key) !== value) throw new BoundUploadClientError('storage');
  } catch (e) { throw e instanceof BoundUploadClientError ? e : new BoundUploadClientError('storage'); }
  return record;
}
export function forgetPendingJobUpload(prefix: string, record: PendingJobUpload) {
  try { const key = prefix + record.request.requestId, raw = localStorage.getItem(key); if (raw === null) return;
    const current: PendingJobUpload = JSON.parse(raw); if (current.requestSha256 !== record.requestSha256 || current.request.requestId !== record.request.requestId) throw new BoundUploadClientError('changed'); localStorage.removeItem(key);
  } catch (e) { throw e instanceof BoundUploadClientError ? e : new BoundUploadClientError('storage'); }
}
export function checkedJobUpload(value: unknown, record: PendingJobUpload): JobUploadObservation {
  if (!isJobUploadObservation(value) || value.requestId !== record.request.requestId || value.requestSha256 !== record.requestSha256
    || value.source !== null && (value.source.sha256 !== record.request.source.sha256 || value.source.bytes !== record.request.source.bytes)) throw new BoundUploadClientError('unconfirmed');
  return value;
}
export async function inspectJobUpload(apiBase: string, record: PendingJobUpload, headers: Record<string, string>, signal: AbortSignal) {
  const value = await fetchApiJson(apiBase + '/api/job-uploads/' + record.request.requestId + '?requestSha256=' + record.requestSha256, headers, signal);
  return checkedJobUpload(value, record);
}
export async function readJobUploadResponse(response: Response, record: PendingJobUpload, signal: AbortSignal) {
  return checkedJobUpload(await readApiJsonBody(response, signal), record);
}
