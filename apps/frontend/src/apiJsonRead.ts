export type ApiJsonReadFailure = 'missing' | 'denied' | 'too-large' | 'busy' | 'timeout' | 'error';
export class ApiJsonReadError extends Error { constructor(readonly status: ApiJsonReadFailure) { super('api-json-read-' + status); } }
const defaultMaximum = 8 * 1024 * 1024;

/** Bounded JSON transport only. Consumers separately check their business response shape/identity. */
export async function readApiJsonBody<T = unknown>(response: Response, signal: AbortSignal, maximum = defaultMaximum, allowError = false): Promise<T> {
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    signal.throwIfAborted();
    if (!Number.isSafeInteger(maximum) || maximum < 1 || maximum > 64 * 1024 * 1024) throw new ApiJsonReadError('error');
    if (!response.ok && !allowError) throw new ApiJsonReadError(response.status === 404 ? 'missing' : [401, 403].includes(response.status) ? 'denied' : response.status === 429 ? 'busy' : 'error');
    if (response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json' || !response.body) throw new ApiJsonReadError('error');
    const declared = response.headers.get('content-length');
    if (declared && /^(0|[1-9][0-9]*)$/.test(declared) && Number(declared) > maximum) throw new ApiJsonReadError('too-large');
    reader = response.body.getReader(); const chunks: Uint8Array[] = []; let length = 0;
    for (;;) {
      signal.throwIfAborted(); const next = await reader.read(); if (next.done) break;
      length += next.value.byteLength; if (length > maximum) throw new ApiJsonReadError('too-large'); chunks.push(next.value);
    }
    signal.throwIfAborted(); const bytes = new Uint8Array(length); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); signal.throwIfAborted(); return value as T;
  } finally {
    if (reader) { try { await reader.cancel(); } catch { /* reader lock still belongs to this response */ } reader.releaseLock(); }
    else await response.body?.cancel().catch(() => undefined);
  }
}
export async function fetchApiJson<T = unknown>(url: string, headers: Record<string, string>, signal: AbortSignal, maximum = defaultMaximum): Promise<T> {
  signal.throwIfAborted();
  const response = await fetch(url, { headers: { ...headers, Accept: 'application/json' }, signal, cache: 'no-store', redirect: 'error' });
  return readApiJsonBody<T>(response, signal, maximum);
}
