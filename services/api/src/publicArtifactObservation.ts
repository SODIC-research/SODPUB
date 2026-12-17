import { createHash } from 'node:crypto';
export type PublicArtifactObservation = { status: 'matched' | 'different' | 'unavailable'; observedAt: string; httpStatus: number | null; bytes: number | null; sha256: string | null };
/** Caller authorizes the URL/origin. One unauthenticated GET, no redirect/retry, complete bounded body/hash. */
export async function observePublicArtifact(url: string, expected: { bytes: number; sha256: string }, options: { timeoutMs: number; maxBytes: number; signal?: AbortSignal; accept?: 'text/csv, */*;q=0.1' | 'text/turtle, */*;q=0.1' }): Promise<PublicArtifactObservation> {
  let response: Response | undefined, httpStatus: number | null = null;
  const finish = (status: PublicArtifactObservation['status'], bytes: number | null = null, sha256: string | null = null): PublicArtifactObservation =>
    ({ status, observedAt: new Date().toISOString(), httpStatus, bytes, sha256 });
  try {
    if (!Number.isSafeInteger(expected.bytes) || expected.bytes < 0 || expected.bytes > options.maxBytes || !/^[a-f0-9]{64}$/.test(expected.sha256)) throw new Error('public-artifact-binding-invalid');
    const deadline = AbortSignal.timeout(options.timeoutMs), signal = options.signal ? AbortSignal.any([options.signal, deadline]) : deadline;
    signal.throwIfAborted();
    response = await fetch(url, { redirect: 'error', signal, cache: 'no-store', headers: { Accept: options.accept ?? 'text/csv, */*;q=0.1' } });
    httpStatus = response.status;
    if (response.status !== 200 || !response.body) throw new Error('public-artifact-unavailable');
    const hash = createHash('sha256'), reader = response.body.getReader(); let bytes = 0;
    try {
      for (;;) {
        signal.throwIfAborted(); const chunk = await reader.read(); if (chunk.done) break; bytes += chunk.value.byteLength;
        if (bytes > expected.bytes || bytes > options.maxBytes) return finish('different'); hash.update(chunk.value);
      }
    } finally { await reader.cancel().catch(() => undefined); reader.releaseLock(); }
    const sha256 = hash.digest('hex'); return finish(bytes === expected.bytes && sha256 === expected.sha256 ? 'matched' : 'different', bytes, sha256);
  } catch { return finish('unavailable'); }
  finally { await response?.body?.cancel().catch(() => undefined); }
}
