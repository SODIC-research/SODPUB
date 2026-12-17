import { inspectComposedRdfBundle } from '../../../../packages/core/src/composedRdfBundle.js';
import { COMPOSED_RDF_BUNDLE_LIMITS, ComposedRdfBundleError, isComposedRdfBundlePins } from '../../../../packages/core/src/composedRdfBundleContract.js';
import { inspectPortableRdfCollection } from '../../../../packages/core/src/rdfCollection.js';
import { RDF_COLLECTION_LIMITS } from '../../../../packages/core/src/rdfCollectionContract.js';

const worker = self as unknown as { onmessage: ((event: MessageEvent) => void) | null; postMessage(value: unknown): void; close(): void };
worker.onmessage = async (event: MessageEvent) => {
  const input = event.data;
  if (!input || !['inspect', 'inspect-collection'].includes(input.type) || typeof input.requestId !== 'string' || !/^[a-f0-9-]{36}$/.test(input.requestId)) { worker.close(); return; }
  try {
    const collection = input.type === 'inspect-collection';
    if (!(input.bytes instanceof ArrayBuffer) || !input.bytes.byteLength || input.bytes.byteLength > (collection ? RDF_COLLECTION_LIMITS.bytes : COMPOSED_RDF_BUNDLE_LIMITS.bytes)) throw new ComposedRdfBundleError('bundle-limit');
    if (!isComposedRdfBundlePins(input.pins)) throw new ComposedRdfBundleError('bundle-pin');
    if (collection && Object.keys(input.pins).some(key => key !== 'bundleSha256')) throw new ComposedRdfBundleError('bundle-pin');
    const digest = async (bytes: Uint8Array) => {
      const hash = await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>);
      return [...new Uint8Array(hash)].map(value => value.toString(16).padStart(2, '0')).join('');
    };
    const result = collection ? await inspectPortableRdfCollection(new Uint8Array(input.bytes), digest, input.pins.bundleSha256)
      : await inspectComposedRdfBundle(new Uint8Array(input.bytes), digest, input.pins);
    worker.postMessage({ type: 'result', requestId: input.requestId, result });
  } catch (error) { worker.postMessage({ type: 'error', requestId: input.requestId, code: error instanceof ComposedRdfBundleError ? error.code : 'bundle-unavailable' }); }
  finally { worker.close(); }
};
