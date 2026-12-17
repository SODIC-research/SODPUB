import { COMPOSED_RDF_BUNDLE_LIMITS, isComposedRdfBundleInspection, isComposedRdfBundlePins, type ComposedRdfBundleInspection, type ComposedRdfBundlePins } from '../../../../packages/core/src/composedRdfBundleContract.js';
import { RDF_COLLECTION_LIMITS, isRdfCollectionInspection, isRdfMultiAnchorCollectionInspection,
  type RdfCollectionInspection, type PortableRdfCollectionInspection } from '../../../../packages/core/src/rdfCollectionContract.js';

/** Takes ownership of the buffer. No uploads, source requests or archive extraction. */
export function inspectComposedRdfBundleInWorker(bytes: ArrayBuffer, pins: ComposedRdfBundlePins, signal: AbortSignal): Promise<ComposedRdfBundleInspection> {
  return inspectRdfInWorker(bytes, pins, signal, false, (report): report is ComposedRdfBundleInspection => isComposedRdfBundleInspection(report)
    && (pins.jobId === undefined || pins.jobId === report.jobId) && (pins.revision === undefined || pins.revision === report.entry.revision)
    && (pins.receiptSha256 === undefined || pins.receiptSha256 === report.entry.receiptSha256)
    && (pins.bundleSha256 === undefined || pins.bundleSha256 === report.bundleSha256)
    && report.verification.expectedReceipt === (pins.receiptSha256 ? 'matched' : 'not-provided')
    && report.verification.expectedBundle === (pins.bundleSha256 ? 'matched' : 'not-provided'));
}
export function inspectRdfCollectionInWorker(bytes: ArrayBuffer, expectedSha256: string | undefined, signal: AbortSignal): Promise<RdfCollectionInspection> {
  return inspectRdfInWorker(bytes, { ...(expectedSha256 !== undefined ? { bundleSha256: expectedSha256 } : {}) }, signal, true,
    (report): report is RdfCollectionInspection => isRdfCollectionInspection(report) && (expectedSha256 === undefined || report.collectionSha256 === expectedSha256)
      && report.verification.expectedCollection === (expectedSha256 === undefined ? 'not-provided' : 'matched'));
}
export function inspectPortableRdfCollectionInWorker(bytes: ArrayBuffer, expectedSha256: string | undefined, signal: AbortSignal): Promise<PortableRdfCollectionInspection> {
  return inspectRdfInWorker(bytes, { ...(expectedSha256 !== undefined ? { bundleSha256: expectedSha256 } : {}) }, signal, true,
    (report): report is PortableRdfCollectionInspection => (isRdfCollectionInspection(report) || isRdfMultiAnchorCollectionInspection(report))
      && (expectedSha256 === undefined || report.collectionSha256 === expectedSha256)
      && report.verification.expectedCollection === (expectedSha256 === undefined ? 'not-provided' : 'matched'));
}
function inspectRdfInWorker<T>(bytes: ArrayBuffer, pins: ComposedRdfBundlePins, signal: AbortSignal, collection: boolean, valid: (value: unknown) => value is T): Promise<T> {
  if (signal.aborted) return Promise.reject(new Error('bundle-cancelled'));
  if (!bytes.byteLength || bytes.byteLength > (collection ? RDF_COLLECTION_LIMITS.bytes : COMPOSED_RDF_BUNDLE_LIMITS.bytes)) return Promise.reject(new Error('bundle-limit'));
  if (!isComposedRdfBundlePins(pins)) return Promise.reject(new Error('bundle-pin'));
  return new Promise((resolve, reject) => {
    const requestId = crypto.randomUUID();
    const worker = new Worker(new URL('./composedRdfBundle.worker.ts', import.meta.url), { type: 'module' });
    let settled = false;
    const finish = (result?: T, error = 'bundle-unavailable') => {
      if (settled) return; settled = true; clearTimeout(timer); signal.removeEventListener('abort', abort); worker.terminate();
      result ? resolve(result) : reject(new Error(error));
    };
    const abort = () => finish(undefined, 'bundle-cancelled');
    const timer = setTimeout(() => finish(undefined, 'bundle-unavailable'), 120_000);
    signal.addEventListener('abort', abort, { once: true });
    worker.onerror = () => finish(); worker.onmessageerror = () => finish();
    worker.onmessage = event => {
      const message = event.data;
      if (!message || message.requestId !== requestId) { finish(); return; }
      if (message.type === 'error') {
        finish(undefined, ['bundle-limit', 'bundle-format', 'bundle-integrity', 'bundle-pin', 'bundle-contract'].includes(message.code) ? message.code : 'bundle-unavailable'); return;
      }
      const report = message.result;
      if (message.type !== 'result' || !valid(report)) { finish(); return; }
      signal.aborted ? abort() : finish(report);
    };
    try { worker.postMessage({ type: collection ? 'inspect-collection' : 'inspect', requestId, bytes, pins }, [bytes]); }
    catch { finish(); }
  });
}
