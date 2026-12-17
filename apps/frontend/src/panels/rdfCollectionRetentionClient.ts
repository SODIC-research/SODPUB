import { RDF_COLLECTION_LIMITS } from '../../../../packages/core/src/rdfCollectionContract.js';
import { isRetainedCollectionRequest, isRetainedCollectionDetail, isRetainedCollectionResult, retainedCollectionPreviewInput,
  type RetainedCollectionRequest, type RetainedCollectionDetail, type RetainedCollectionResult } from '../../../../packages/core/src/rdfCollectionRetention.js';
import { workbenchDraftJson } from '../../../../packages/core/src/workbenchDrafts.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { digestArchivalBytes } from './archivalDownload.js';
import { inspectPortableRdfCollectionInWorker } from './composedRdfBundleClient.js';

export const pendingCollectionKey = (api: string, principalId?: string) => 'sodpub-rdf-collection-intent-1:' + JSON.stringify([api, principalId ?? 'asserted']);
export function readPendingCollection(key: string) {
  const raw = sessionStorage.getItem(key); if (!raw) return null;
  if (raw.length > 10000) throw new Error('retainedCollection.storage');
  const value: unknown = JSON.parse(raw);
  if (!isRetainedCollectionRequest(value)) throw new Error('retainedCollection.storage');
  return value;
}
export async function collectionJson(response: Response, signal: AbortSignal, maximum = 256 * 1024): Promise<unknown> {
  if (response.status === 401 || response.status === 403) { await response.body?.cancel().catch(() => undefined); throw new Error('retainedCollection.denied'); }
  if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new Error(response.status === 409 ? 'retainedCollection.conflict' : 'retainedCollection.failed'); }
  if (response.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') { await response.body?.cancel().catch(() => undefined); throw new Error('retainedCollection.failed'); }
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, maximum, signal, true))); }
  catch { throw new Error('retainedCollection.failed'); }
}
export async function verifyCollectionReceipt(value: RetainedCollectionDetail | RetainedCollectionResult) {
  const { schemaVersion: _schema, revision, ...preview } = value.receipt.preview;
  if (await digestArchivalBytes(new TextEncoder().encode(workbenchDraftJson(value.receipt))) !== value.receiptSha256
    || await digestArchivalBytes(new TextEncoder().encode(workbenchDraftJson(preview))) !== revision) throw new Error('retainedCollection.failed');
}
export function matchesCollectionRequest(detail: RetainedCollectionDetail | RetainedCollectionResult, request: RetainedCollectionRequest) {
  const receipt = detail.receipt;
  return receipt.collectionId === request.collectionId && receipt.title === request.title && receipt.actor === request.actor && receipt.rationale === request.rationale
    && receipt.preview.revision === request.previewRevision && workbenchDraftJson(receipt.preview.entries) === workbenchDraftJson(request.entries);
}
export async function submitRetainedCollection(api: string, headers: Record<string, string>, request: RetainedCollectionRequest, key: string, signal: AbortSignal) {
  if (signal.aborted) throw new Error('retainedCollection.stopped');
  // Persist an account-scoped request before the mutation; a storage failure prevents sending.
  sessionStorage.setItem(key, JSON.stringify(request));
  const result = await collectionJson(await fetch(api + '/api/rdf-collections', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(request), signal, cache: 'no-store', redirect: 'error' }), signal);
  if (!isRetainedCollectionResult(result) || !matchesCollectionRequest(result, request) || signal.aborted) throw new Error('retainedCollection.failed');
  await verifyCollectionReceipt(result);
  return result;
}
export async function reconcileRetainedCollection(api: string, headers: Record<string, string>, request: RetainedCollectionRequest, signal: AbortSignal) {
  const result = await collectionJson(await fetch(api + '/api/rdf-collections/' + request.collectionId, { headers, signal, cache: 'no-store', redirect: 'error' }), signal);
  if (!isRetainedCollectionDetail(result) || !matchesCollectionRequest(result, request) || signal.aborted) throw new Error('retainedCollection.failed');
  await verifyCollectionReceipt(result);
  return result;
}
export async function downloadRetainedCollection(api: string, headers: Record<string, string>, detail: RetainedCollectionDetail, signal: AbortSignal) {
  const { receipt, receiptSha256 } = detail, preview = receipt.preview;
  const response = await fetch(api + '/api/rdf-collections/' + receipt.collectionId + '/download?receiptSha256=' + receiptSha256, { headers, signal, cache: 'no-store', redirect: 'error' });
  if (response.status === 401 || response.status === 403) { await response.body?.cancel().catch(() => undefined); throw new Error('retainedCollection.denied'); }
  if (!response.ok || response.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/zip'
    || response.headers.get('Content-Length') !== String(preview.bytes) || preview.bytes > RDF_COLLECTION_LIMITS.bytes
    || response.headers.get('X-SODPUB-Collection-SHA256') !== preview.collectionSha256 || response.headers.get('X-SODPUB-Collection-Manifest-SHA256') !== preview.manifestSha256
    || response.headers.get('X-SODPUB-Collection-Version') !== preview.format || response.headers.get('X-SODPUB-Collection-Id') !== receipt.collectionId
    || response.headers.get('X-SODPUB-Collection-Receipt-SHA256') !== receiptSha256 || response.headers.get('X-SODPUB-Composition-Source-Status') !== 'historical-not-revalidated') {
    await response.body?.cancel().catch(() => undefined); throw new Error('retainedCollection.failed');
  }
  const bytes = await readWorkbenchDraftBytes(response, preview.bytes, signal);
  if (bytes.length !== preview.bytes || await digestArchivalBytes(bytes) !== preview.collectionSha256) throw new Error('retainedCollection.failed');
  const inspection = await inspectPortableRdfCollectionInWorker(Uint8Array.from(bytes).buffer, preview.collectionSha256, signal);
  const content = retainedCollectionPreviewInput(inspection), { schemaVersion: _version, revision: _revision, ...expected } = preview;
  if (workbenchDraftJson(content) !== workbenchDraftJson(expected) || await digestArchivalBytes(new TextEncoder().encode(workbenchDraftJson(content))) !== preview.revision || signal.aborted) throw new Error('retainedCollection.failed');
  return bytes;
}
