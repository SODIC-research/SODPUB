import { isJobInventoryPage, type JobInventoryQuery } from '../../../packages/core/src/jobInventoryProtocol.js';
import { JOB_INVENTORY_LIMITS } from '../../../packages/core/src/jobInventoryProtocol.js';
import { isJobManifest } from '../../../packages/core/src/jobManifest.js';
import { ApiJsonReadError, readApiJsonBody, fetchApiJson } from './apiJsonRead.js';
import { JOB_WORKSPACE_LIMITS, isWorkspaceJob } from './jobWorkspaceClient.js';
export class JobInventoryReadError extends Error { constructor(readonly reason: 'changed' | 'unsupported') { super('job-inventory-' + reason); } }
export async function readJobInventory(base: string, query: JobInventoryQuery, cursor: string | null, offset: number, revision: string | null,
  refresh: boolean, headers: Record<string, string>, signal: AbortSignal) {
  const params = new URLSearchParams({ q: query.text, status: query.status, limit: String(query.limit) });
  if (cursor) params.set('cursor', cursor); if (refresh) params.set('refresh', 'true');
  const response = await fetch(base + '/api/job-inventory?' + params, { headers: { ...headers, Accept: 'application/json' }, signal, cache: 'no-store', redirect: 'error' });
  if (response.status === 404) { await response.body?.cancel().catch(() => undefined); throw new JobInventoryReadError('unsupported'); }
  if (response.status === 409) {
    const value = await readApiJsonBody<{ error?: string }>(response, signal, 65536, true);
    if (value?.error === 'job-inventory-changed') throw new JobInventoryReadError('changed'); throw new ApiJsonReadError('error');
  }
  const page = await readApiJsonBody(response, signal, JOB_INVENTORY_LIMITS.responseBytes);
  if (!isJobInventoryPage(page) || page.query.text !== query.text || page.query.status !== query.status || page.query.limit !== query.limit || page.offset !== offset) throw new ApiJsonReadError('error');
  if (revision !== null && revision !== page.revision) throw new JobInventoryReadError('changed');
  return page;
}
export async function fetchWorkspaceJob(base: string, jobId: string, headers: Record<string, string>, signal: AbortSignal) {
  const value = await fetchApiJson(base + '/api/job-inventory/' + encodeURIComponent(jobId), headers, signal, JOB_WORKSPACE_LIMITS.manifestBytes);
  if (!isJobManifest(value) || !isWorkspaceJob(value) || value.jobId !== jobId) throw new ApiJsonReadError('error'); return value;
}
