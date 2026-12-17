import { COMPOSED_RDF_LIMITS, isComposedRdfPreview } from '../../../../packages/core/src/composedRdfContract.js';
import { COMPOSED_RDF_RETENTION_LIMITS, isComposedRdfReceipt, isComposedRdfHistory, type ComposedRdfRetainedEntry } from '../../../../packages/core/src/composedRdfRetention.js';
import { digestArchivalBytes } from './archivalDownload.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { COMPOSED_RDF_BUNDLE_LIMITS, COMPOSED_RDF_BUNDLE_VERSION, isComposedRdfBundleHash } from '../../../../packages/core/src/composedRdfBundleContract.js';
import { workbenchDraftJson } from '../../../../packages/core/src/workbenchDrafts.js';
import { inspectComposedRdfBundleInWorker } from './composedRdfBundleClient.js';

export type RetainedCompositionFile = 'download' | 'observation' | 'receipt' | 'bundle';
export async function readRetainedCompositionHistory(jobBase: string, headers: Record<string, string>, signal: AbortSignal) {
  const response = await fetch(jobBase + '/composed-rdf/exports', { headers, cache: 'no-store', redirect: 'error', signal });
  if (response.status === 401 || response.status === 403) {
    await response.body?.cancel().catch(() => undefined); throw new Error('composed.historyDenied');
  }
  const bytes = await readWorkbenchDraftBytes(response, COMPOSED_RDF_RETENTION_LIMITS.historyBytes, signal);
  const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (!isComposedRdfHistory(value) || value.jobId !== jobBase.split('/').pop()) throw new Error('composed.retainedDownloadError');
  return value;
}
export const retainedCompositionFileFormat = (action: RetainedCompositionFile) => action === 'bundle' ? { extension: 'zip', mime: 'application/zip' }
  : action === 'download' ? { extension: 'nq', mime: 'application/n-quads' } : { extension: 'json', mime: 'application/json' };
/** Read and verify only. The caller checks its live account/job scope immediately before saving. */
export async function readRetainedCompositionFile(jobBase: string, headers: Record<string, string>, entry: ComposedRdfRetainedEntry, action: RetainedCompositionFile, signal: AbortSignal) {
  const sha256 = action === 'download' ? entry.nquadsSha256 : action === 'receipt' ? entry.receiptSha256 : entry.observationSha256;
  const length = action === 'download' ? entry.bytes : action === 'receipt' ? entry.receiptBytes : entry.observationBytes;
  const limit = action === 'download' ? COMPOSED_RDF_LIMITS.outputBytes : action === 'receipt' ? COMPOSED_RDF_RETENTION_LIMITS.receiptBytes : COMPOSED_RDF_LIMITS.previewBytes;
  const response = await fetch(jobBase + '/composed-rdf/exports/' + entry.revision + '/' + action + '?receiptSha256=' + entry.receiptSha256,
    { headers, cache: 'no-store', redirect: 'error', signal });
  if (action === 'bundle') {
    const bundleSha256 = response.headers.get('X-SODPUB-Composition-SHA256'), size = response.headers.get('Content-Length');
    if (!response.ok || !size || !/^[1-9][0-9]*$/.test(size) || Number(size) > COMPOSED_RDF_BUNDLE_LIMITS.bytes || !isComposedRdfBundleHash(bundleSha256)
      || response.headers.get('X-SODPUB-Composition-Revision') !== entry.revision || response.headers.get('X-SODPUB-Composition-Receipt-SHA256') !== entry.receiptSha256
      || response.headers.get('X-SODPUB-Composition-Source-Status') !== 'historical-not-revalidated' || response.headers.get('X-SODPUB-Composition-Bundle-Version') !== COMPOSED_RDF_BUNDLE_VERSION
      || response.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/zip') {
      await response.body?.cancel().catch(() => undefined); throw new Error('composed.retainedDownloadError');
    }
    const bytes = await readWorkbenchDraftBytes(response, Number(size), signal);
    if (bytes.length !== Number(size) || await digestArchivalBytes(bytes) !== bundleSha256 || signal.aborted) throw new Error('composed.retainedDownloadError');
    const report = await inspectComposedRdfBundleInWorker(Uint8Array.from(bytes).buffer, {
      jobId: jobBase.split('/').pop(), revision: entry.revision, receiptSha256: entry.receiptSha256, bundleSha256
    }, signal);
    if (signal.aborted || workbenchDraftJson(report.entry) !== workbenchDraftJson(entry)) throw new Error('composed.retainedDownloadError');
    return bytes;
  }
  if (!response.ok || response.headers.get('Content-Length') !== String(length) || response.headers.get('X-SODPUB-Composition-Revision') !== entry.revision
    || response.headers.get('X-SODPUB-Composition-SHA256') !== sha256 || response.headers.get('X-SODPUB-Composition-Receipt-SHA256') !== entry.receiptSha256
    || response.headers.get('X-SODPUB-Composition-Source-Status') !== 'historical-not-revalidated'
    || response.headers.get('Content-Type')?.split(';')[0].trim() !== (action === 'download' ? 'application/n-quads' : 'application/json')) {
    await response.body?.cancel().catch(() => undefined); throw new Error('composed.retainedDownloadError');
  }
  const bytes = await readWorkbenchDraftBytes(response, Math.min(length, limit), signal);
  if (bytes.length !== length || await digestArchivalBytes(bytes) !== sha256 || signal.aborted) throw new Error('composed.retainedDownloadError');
  if (action !== 'download') {
    const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    const preview = action === 'receipt' && isComposedRdfReceipt(value) ? value.preview : action === 'observation' && isComposedRdfPreview(value) ? value : null;
    if (!preview || preview.jobId !== jobBase.split('/').pop() || preview.revision !== entry.revision || preview.nquadsSha256 !== entry.nquadsSha256 || preview.bytes !== entry.bytes
      || JSON.stringify(preview.jobIds) !== JSON.stringify(entry.jobIds) || preview.report.statements !== entry.statements || preview.report.subjects !== entry.subjects
      || !!preview.policy.acyclic !== !!entry.policy.acyclic || !!preview.policy.connected !== !!entry.policy.connected
      || !!preview.policy.closedLocalTargets !== !!entry.policy.closedLocalTargets) throw new Error('composed.retainedDownloadError');
    if (action === 'receipt' && isComposedRdfReceipt(value) && (value.actor !== entry.actor || value.createdAt !== entry.createdAt
      || (value.verifiedActor ? 'authenticated' : 'asserted') !== entry.identity || value.files.observation.sha256 !== entry.observationSha256 || value.files.observation.bytes !== entry.observationBytes)) throw new Error('composed.retainedDownloadError');
  }
  return bytes;
}
