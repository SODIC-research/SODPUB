import { CSV_REVIEW_LIMITS as limits, csvReviewRequestContent, isCsvReviewPage, isCsvReviewWorkspaceObservation, isCsvReviewChangeRequest, isCsvReviewSubmitRequest,
  type CsvReviewCreateRequest, type CsvReviewChangeRequest, type CsvReviewSubmitRequest, type CsvReviewPage } from '../../../packages/core/src/csvReviewWorkspace.js';
import { nativeStartUuid } from '../../../packages/core/src/nativeStartProtocol.js';
import { preservationHash } from '../../../packages/core/src/installationPreservationProtocol.js';
import { ApiJsonReadError, fetchApiJson, readApiJsonBody } from './apiJsonRead.js';
import { CSV_REVIEW_RESUMPTION_LIMITS, isCsvReviewWorkspaceCatalog, isCsvReviewWorkspaceEntry, type CsvReviewWorkspaceEntry } from '../../../packages/core/src/csvReviewResumption.js';
export type CsvReviewLocalWorkspace = { schemaVersion: 'sodpub-local-csv-review-1'; workspaceId: string; sourceRevision: string };
export type CsvReviewPending = { schemaVersion: 'sodpub-local-csv-review-request-1'; kind: 'create' | 'changes' | 'submit'; workspaceId: string; requestId: string;
  requestSha256: string; body: CsvReviewCreateRequest | CsvReviewChangeRequest | CsvReviewSubmitRequest };
export class CsvReviewClientError extends Error { constructor(readonly reason: 'storage' | 'incompatible' | 'pending' | 'unconfirmed' | 'capability' | 'capacity') { super('csv-review-' + reason); } }
export class CsvReviewRefused extends Error {}
export const CSV_REVIEW_WORKSPACE_SELECTED = 'sodpub-csv-review-workspace-selected';
export const csvReviewStorageKey = (base: string, principal: string | null, jobId: string) => 'sodpub-csv-review-1:' + JSON.stringify([base, principal, jobId]);
export const csvReviewBase = (base: string, jobId: string) => base + '/api/jobs/' + encodeURIComponent(jobId);
const digest = async (text: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))).map(b => b.toString(16).padStart(2, '0')).join('');
export function readCsvReviewLocal(key: string) {
  try {
    const raw = localStorage.getItem(key); if (!raw) return null; if (raw.length > 4096) throw new Error(); const value: CsvReviewLocalWorkspace = JSON.parse(raw);
    if (!value || Object.keys(value).length !== 3 || value.schemaVersion !== 'sodpub-local-csv-review-1' || !nativeStartUuid(value.workspaceId) || !preservationHash(value.sourceRevision)) throw new Error(); return value;
  } catch { throw new CsvReviewClientError('storage'); }
}
export function retainCsvReviewLocal(key: string, sourceRevision: string) {
  if (!crypto?.subtle || typeof crypto.randomUUID !== 'function') throw new CsvReviewClientError('capability');
  const prior = readCsvReviewLocal(key); if (prior) { if (prior.sourceRevision !== sourceRevision) throw new CsvReviewClientError('incompatible'); return prior; }
  const value: CsvReviewLocalWorkspace = { schemaVersion: 'sodpub-local-csv-review-1', workspaceId: crypto.randomUUID(), sourceRevision };
  try { if (readCsvReviewLocals(key).length >= 20) throw new Error(); const raw = JSON.stringify(value); localStorage.setItem(key + ':workspace:' + value.workspaceId, raw); localStorage.setItem(key, raw);
    if (localStorage.getItem(key) !== raw || localStorage.getItem(key + ':workspace:' + value.workspaceId) !== raw) throw new Error(); } catch { throw new CsvReviewClientError('storage'); } return value;
}
export function readCsvReviewLocals(key: string): CsvReviewLocalWorkspace[] {
  try { if (localStorage.length > 4096) throw new Error(); const result: CsvReviewLocalWorkspace[] = [];
    for (let i = 0; i < localStorage.length; i++) { const name = localStorage.key(i); if (!name?.startsWith(key + ':workspace:')) continue;
      if (result.length >= 20) throw new Error(); const raw = localStorage.getItem(name); if (!raw || raw.length > 4096) throw new Error(); const value: CsvReviewLocalWorkspace = JSON.parse(raw);
      if (!value || Object.keys(value).length !== 3 || value.schemaVersion !== 'sodpub-local-csv-review-1' || !nativeStartUuid(value.workspaceId) || !preservationHash(value.sourceRevision) || name !== key + ':workspace:' + value.workspaceId) throw new Error(); result.push(value);
    } return result.sort((a, b) => a.workspaceId.localeCompare(b.workspaceId));
  } catch { throw new CsvReviewClientError('storage'); }
}
export function selectCsvReviewLocal(key: string, value: CsvReviewLocalWorkspace | null) {
  try { if (value && !readCsvReviewLocals(key).some(v => v.workspaceId === value.workspaceId && v.sourceRevision === value.sourceRevision)) throw new Error();
    if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key);
  } catch { throw new CsvReviewClientError('storage'); }
}
/** Deliberate discovery adoption stores only a pointer, never copies another context's choices or pending requests. */
export function adoptCsvReviewWorkspace(key: string, entry: CsvReviewWorkspaceEntry) {
  if (!isCsvReviewWorkspaceEntry(entry)) throw new CsvReviewClientError('incompatible');
  const choices = readCsvReviewLocals(key), current = readCsvReviewLocal(key);
  const old = choices.find(c => c.workspaceId === entry.workspaceId);
  if (old && old.sourceRevision !== entry.sourceRevision || current?.workspaceId === entry.workspaceId && current.sourceRevision !== entry.sourceRevision)
    throw new CsvReviewClientError('incompatible');
  if (!old && choices.length >= 20) throw new CsvReviewClientError('capacity');
  const value: CsvReviewLocalWorkspace = { schemaVersion: 'sodpub-local-csv-review-1', workspaceId: entry.workspaceId, sourceRevision: entry.sourceRevision }, raw = JSON.stringify(value);
  try { localStorage.setItem(key + ':workspace:' + value.workspaceId, raw); localStorage.setItem(key, raw);
    if (localStorage.getItem(key + ':workspace:' + value.workspaceId) !== raw || localStorage.getItem(key) !== raw) throw new Error(); }
  catch { throw new CsvReviewClientError('storage'); }
  window.dispatchEvent(new CustomEvent(CSV_REVIEW_WORKSPACE_SELECTED, { detail: { key } }));
}
export class CsvReviewCatalogChanged extends Error {}
export async function readCsvReviewWorkspaceCatalog(base: string, principalId: string | null, headers: Record<string, string>, signal: AbortSignal,
  jobId: string | null, offset = 0, revision?: string) {
  const query = new URLSearchParams({ offset: String(offset), limit: '20', ...(jobId === null ? {} : { jobId }), ...(revision ? { revision } : {}) });
  const response = await fetch(base + '/api/review-workspaces?' + query, { headers, signal, cache: 'no-store', redirect: 'error' });
  const value = await readApiJsonBody(response, signal, CSV_REVIEW_RESUMPTION_LIMITS.catalogBytes, true);
  if (response.status === 409 && (value as { error?: unknown })?.error === 'csv-review-catalog-changed') throw new CsvReviewCatalogChanged();
  if (!response.ok) throw new ApiJsonReadError([401, 403].includes(response.status) ? 'denied' : response.status === 404 ? 'missing' : response.status === 429 ? 'busy' : 'error');
  if (!isCsvReviewWorkspaceCatalog(value) || value.principalId !== principalId || value.jobId !== jobId || value.offset !== offset || value.limit !== 20
    || revision !== undefined && value.revision !== revision) throw new CsvReviewClientError('unconfirmed');
  return value;
}
export async function downloadCsvReviewWorkspace(base: string, entry: CsvReviewWorkspaceEntry, headers: Record<string, string>, signal: AbortSignal) {
  const root = csvReviewBase(base, entry.jobId) + '/review-workspaces/' + entry.workspaceId;
  const workspace = await fetchApiJson(root + '/observation', headers, signal, limits.responseBytes);
  if (!isCsvReviewWorkspaceObservation(workspace) || workspace.workspaceId !== entry.workspaceId || workspace.jobId !== entry.jobId || workspace.sourceRevision !== entry.sourceRevision)
    throw new CsvReviewClientError('unconfirmed');
  const query = new URLSearchParams({ sourceRevision: workspace.sourceRevision, revision: workspace.revision });
  const response = await fetch(root + '/snapshot?' + query, { headers, signal, cache: 'no-store', redirect: 'error' });
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    const length = response.headers.get('Content-Length'), sha256 = response.headers.get('X-SODPUB-Review-SHA256');
    if (!response.ok) throw new ApiJsonReadError(response.status === 413 ? 'too-large' : [401, 403].includes(response.status) ? 'denied' : response.status === 429 ? 'busy' : 'error');
    if (response.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json' || !response.body || !length || !/^[1-9][0-9]*$/.test(length)
      || !Number.isSafeInteger(Number(length)) || Number(length) > CSV_REVIEW_RESUMPTION_LIMITS.snapshotBytes || !preservationHash(sha256)
      || response.headers.get('X-SODPUB-Review-Snapshot') !== 'sodpub-csv-review-snapshot-1'
      || response.headers.get('X-SODPUB-Review-Workspace') !== entry.workspaceId || response.headers.get('X-SODPUB-Review-Job') !== entry.jobId
      || response.headers.get('X-SODPUB-Review-Source') !== entry.sourceRevision || response.headers.get('X-SODPUB-Review-Revision') !== workspace.revision)
      throw new CsvReviewClientError('unconfirmed');
    reader = response.body.getReader(); const chunks: Uint8Array[] = []; let received = 0;
    for (;;) { signal.throwIfAborted(); const chunk = await reader.read(); if (chunk.done) break;
      received += chunk.value.byteLength; if (received > Number(length)) throw new CsvReviewClientError('capacity'); chunks.push(chunk.value); }
    if (received !== Number(length)) throw new CsvReviewClientError('unconfirmed');
    const bytes = new Uint8Array(received); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map(b => b.toString(16).padStart(2, '0')).join('');
    signal.throwIfAborted(); if (actual !== sha256) throw new CsvReviewClientError('unconfirmed');
    return { bytes, filename: `sodpub-review-${entry.workspaceId}-${workspace.revision}.json`, sha256 };
  } finally { if (reader) { await reader.cancel().catch(() => undefined); reader.releaseLock(); } else await response.body?.cancel().catch(() => undefined); }
}
export async function readCsvReviewPending(key: string, workspaceId?: string): Promise<CsvReviewPending | null> {
  try {
    if (localStorage.length > 4096) throw new Error(); const names: string[] = [];
    for (let i = 0; i < localStorage.length; i++) { const name = localStorage.key(i); if (name?.startsWith(key + ':request:')) { if (names.length >= 40) throw new Error(); names.push(name); } }
    let selected: CsvReviewPending | null = null;
    for (const name of names.sort()) {
    const raw = localStorage.getItem(name); if (!raw) throw new Error();
    if (new TextEncoder().encode(raw).byteLength > limits.requestBytes + 4096) throw new Error(); const v: CsvReviewPending = JSON.parse(raw);
    if (!v || Object.keys(v).length !== 6 || v.schemaVersion !== 'sodpub-local-csv-review-request-1' || !nativeStartUuid(v.workspaceId) || !nativeStartUuid(v.requestId)
      || !preservationHash(v.requestSha256) || !v.body || typeof v.body !== 'object' || !preservationHash(v.body.sourceRevision)
      || (v.kind === 'create' ? Object.keys(v.body).length !== 1 || v.requestId !== v.workspaceId : v.kind === 'changes' ? !isCsvReviewChangeRequest(v.body) : v.kind === 'submit' ? !isCsvReviewSubmitRequest(v.body) : true)
      || name !== key + ':request:' + v.requestId || await digest(csvReviewRequestContent(v.requestId, v.body)) !== v.requestSha256) throw new Error();
    if (!selected && (!workspaceId || v.workspaceId === workspaceId)) selected = v;
    } return selected;
  } catch { throw new CsvReviewClientError('storage'); }
}
export async function retainCsvReviewRequest(key: string, local: CsvReviewLocalWorkspace, kind: CsvReviewPending['kind'], body: CsvReviewPending['body']) {
  if (!crypto?.subtle || typeof crypto.randomUUID !== 'function') throw new CsvReviewClientError('capability');
  if (await readCsvReviewPending(key, local.workspaceId)) throw new CsvReviewClientError('pending');
  const current = readCsvReviewLocal(key); if (!current || current.workspaceId !== local.workspaceId || current.sourceRevision !== body.sourceRevision) throw new CsvReviewClientError('incompatible');
  const requestId = kind === 'create' ? local.workspaceId : crypto.randomUUID(), value: CsvReviewPending = { schemaVersion: 'sodpub-local-csv-review-request-1', kind,
    workspaceId: local.workspaceId, requestId, requestSha256: await digest(csvReviewRequestContent(requestId, body)), body };
  try { const raw = JSON.stringify(value), name = key + ':request:' + requestId; if (new TextEncoder().encode(raw).byteLength > limits.requestBytes + 4096 || localStorage.getItem(name) !== null) throw new Error(); localStorage.setItem(name, raw); if (localStorage.getItem(name) !== raw) throw new Error(); }
  catch { throw new CsvReviewClientError('storage'); } return value;
}
export function forgetCsvReviewRequest(key: string, request: CsvReviewPending) {
  try { const name = key + ':request:' + request.requestId, raw = localStorage.getItem(name); if (!raw) return; const value = JSON.parse(raw); if (value.requestId !== request.requestId || value.requestSha256 !== request.requestSha256) throw new Error(); localStorage.removeItem(name); }
  catch { throw new CsvReviewClientError('storage'); }
}
export async function readCsvReviewPage(base: string, jobId: string, local: CsvReviewLocalWorkspace | null, offset: number, headers: Record<string, string>, signal: AbortSignal, request: CsvReviewPending | null = null, pageSize: number = limits.pageSize): Promise<CsvReviewPage> {
  const query = new URLSearchParams({ offset: String(offset), limit: String(pageSize) });
  if (local && request) { query.set('requestId', request.requestId); query.set('requestSha256', request.requestSha256); }
  const url = csvReviewBase(base, jobId) + (local ? '/review-workspaces/' + local.workspaceId : '/review-pages');
  const page = await fetchApiJson(url + '?' + query, headers, signal, limits.responseBytes);
  if (!isCsvReviewPage(page) || page.context.jobId !== jobId || page.offset !== offset || page.limit !== pageSize
    || local && (page.context.revision !== local.sourceRevision || page.workspace?.workspaceId !== local.workspaceId)) throw new CsvReviewClientError('unconfirmed'); return page;
}
export async function sendCsvReviewRequest(base: string, jobId: string, request: CsvReviewPending, headers: Record<string, string>, signal: AbortSignal) {
  const suffix = request.kind === 'create' ? '' : '/' + request.kind + '/' + request.requestId;
  const response = await fetch(csvReviewBase(base, jobId) + '/review-workspaces/' + request.workspaceId + suffix, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(request.body), redirect: 'error', signal });
  const value = await readApiJsonBody(response, signal, limits.responseBytes, true);
  if (isCsvReviewWorkspaceObservation(value) && value.jobId === jobId && value.workspaceId === request.workspaceId && value.sourceRevision === request.body.sourceRevision
    && value.acknowledgement?.requestId === request.requestId && value.acknowledgement.requestSha256 === request.requestSha256 && (response.ok || value.submission.state === 'unconfirmed')) return value;
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const error = value as Record<string, unknown>;
    if (error.error === 'csv-review-submit-refused' && error.submissionNotStarted === true && error.requestId === request.requestId && error.requestSha256 === request.requestSha256 && typeof error.detail === 'string') throw new CsvReviewRefused(error.detail.slice(0, 2000));
    if (error.error === 'csv-review-journal-capacity' || error.error === 'csv-review-store-capacity') throw new CsvReviewClientError('capacity');
  }
  throw new ApiJsonReadError([401, 403].includes(response.status) ? 'denied' : response.status === 404 ? 'missing' : response.status === 429 ? 'busy' : 'error');
}
