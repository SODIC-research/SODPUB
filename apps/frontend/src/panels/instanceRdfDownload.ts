import { digestArchivalBytes, saveArchivalBytes } from './archivalDownload.js';

/** Current server validation plus bounded browser hashing before creating a downloadable file. */
export async function downloadCheckedInstanceRdf(jobBase: string, revision: string, headers: Record<string, string>, expected?: { sha256: string; bytes: number }, signal?: AbortSignal) {
  const limit = 16 * 1024 * 1024;
  if (!/^[a-f0-9]{64}$/.test(revision) || expected && (!/^[a-f0-9]{64}$/.test(expected.sha256) || !Number.isSafeInteger(expected.bytes) || expected.bytes < 0 || expected.bytes > limit)) throw new Error('instanceRdf.error');
  const response = await fetch(jobBase + '/instance-rdf/download?revision=' + revision, { headers, cache: 'no-store', redirect: 'error',
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(180_000)]) : AbortSignal.timeout(180_000) });
  if (response.status === 409) { await response.body?.cancel().catch(() => undefined); throw new Error('instanceRdf.conflict'); }
  const digest = response.headers.get('X-SODPUB-RDF-SHA256'), lengthText = response.headers.get('Content-Length');
  const length = lengthText && /^(0|[1-9][0-9]*)$/.test(lengthText) ? Number(lengthText) : NaN;
  if (!response.ok || response.headers.get('X-SODPUB-RDF-Revision') !== revision || !digest || !/^[a-f0-9]{64}$/.test(digest)
    || !Number.isSafeInteger(length) || length < 0 || length > limit || !response.body || expected && (expected.sha256 !== digest || expected.bytes !== length)) {
    await response.body?.cancel().catch(() => undefined); throw new Error('instanceRdf.error');
  }
  const reader = response.body.getReader(), chunks: Uint8Array[] = []; let received = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      received += value.length; if (received > length || received > limit) throw new Error('instanceRdf.error');
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => undefined); reader.releaseLock(); }
  if (received !== length || signal?.aborted) throw new Error('instanceRdf.error');
  const bytes = new Uint8Array(received); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  if (await digestArchivalBytes(bytes) !== digest || signal?.aborted) throw new Error('instanceRdf.error');
  saveArchivalBytes(bytes, `sodpub-instances-${revision.slice(0, 12)}.ttl`, 'text/turtle');
}
