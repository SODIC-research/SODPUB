import { isWorkbenchDraftDownload, WORKBENCH_DRAFT_LIMITS, type WorkbenchDraftKind } from '../../../../packages/core/src/workbenchDrafts.js';
import { isWorkbenchDraftInventory, type WorkbenchDraftInventoryItem } from '../../../../packages/core/src/workbenchDraftInventory.js';
import { digestArchivalBytes } from './archivalDownload.js';

export const WORKBENCH_DRAFT_CHANGED = 'sodpub-workbench-draft-changed';
export function announceWorkbenchDraftChange(jobBase: string, kind: WorkbenchDraftKind) {
  window.dispatchEvent(new CustomEvent(WORKBENCH_DRAFT_CHANGED, { detail: { jobBase, kind } }));
}

/** Bound bytes before decoding/parsing. No saved values are applied by these read-only helpers. */
export async function readWorkbenchDraftBytes(response: Response, maximum: number, signal: AbortSignal, allowError = false) {
  if ((!response.ok && !allowError) || !response.body) { await response.body?.cancel().catch(() => undefined); throw new Error('draftOverview.error'); }
  const reader = response.body.getReader(), chunks: Uint8Array[] = []; let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read(); if (done) break;
      length += value.length;
      if (length > maximum || signal.aborted) throw new Error('draftOverview.error');
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => undefined); reader.releaseLock(); }
  if (signal.aborted) throw new Error('draftOverview.error');
  const bytes = new Uint8Array(length); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return bytes;
}

export async function fetchWorkbenchDraftInventory(jobBase: string, headers: Record<string, string>, signal: AbortSignal, principalId?: string) {
  const response = await fetch(jobBase + '/drafts', { headers, signal, cache: 'no-store', redirect: 'error' });
  if (response.status === 401 || response.status === 403) {
    await response.body?.cancel().catch(() => undefined); throw new Error('draftOverview.denied');
  }
  const bytes = await readWorkbenchDraftBytes(response, 64 * 1024, signal);
  const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!isWorkbenchDraftInventory(data) || data.jobId !== jobBase.split('/').pop()
    || (principalId ? data.owner.scope !== 'personal-account' || data.owner.id !== principalId : data.owner.scope !== 'installation-shared')) throw new Error('draftOverview.error');
  return data;
}

export async function fetchSavedWorkbenchDraft(jobBase: string, item: WorkbenchDraftInventoryItem, headers: Record<string, string>, signal: AbortSignal) {
  if (item.state !== 'saved' || !item.version) throw new Error('draftOverview.error');
  const response = await fetch(`${jobBase}/drafts/${item.kind}/saved?version=${encodeURIComponent(item.version)}`, {
    headers, cache: 'no-store', redirect: 'error', signal
  });
  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    throw new Error(response.status === 409 || response.status === 404 ? 'draftOverview.conflict' : response.status === 401 || response.status === 403 ? 'draftOverview.denied' : 'draftOverview.error');
  }
  const digest = response.headers.get('X-SODPUB-SHA256'), size = response.headers.get('Content-Length');
  const length = size && /^(0|[1-9][0-9]*)$/.test(size) ? Number(size) : NaN;
  if (response.headers.get('X-SODPUB-Draft-Version') !== item.version || !digest || !/^[a-f0-9]{64}$/.test(digest)
    || !Number.isSafeInteger(length) || length < 1 || length > WORKBENCH_DRAFT_LIMITS.downloadBytes
    || response.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') {
    await response.body?.cancel().catch(() => undefined); throw new Error('draftOverview.error');
  }
  const bytes = await readWorkbenchDraftBytes(response, length, signal);
  if (bytes.length !== length || await digestArchivalBytes(bytes) !== digest || signal.aborted) throw new Error('draftOverview.error');
  const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!isWorkbenchDraftDownload(value) || value.jobId !== jobBase.split('/').pop() || value.kind !== item.kind
    || value.savedAt !== item.updatedAt || value.contextRevision !== item.contextRevision) throw new Error('draftOverview.error');
  return bytes;
}
