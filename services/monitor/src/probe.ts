import { createConnection } from 'node:net';
import { performance } from 'node:perf_hooks';
import { LIMITS, type Code, type Target, type Result } from './protocol.js';

class BodyLimit extends Error {}
async function body(response: Response, signal: AbortSignal) {
  if (Number(response.headers.get('content-length')) > LIMITS.bodyBytes) { await response.body?.cancel(); throw new BodyLimit(); }
  if (!response.body) return '';
  const reader = response.body.getReader(), chunks: Uint8Array[] = []; let length = 0;
  try {
    while (true) {
      signal.throwIfAborted(); const next = await reader.read(); if (next.done) break;
      length += next.value.length; if (length > LIMITS.bodyBytes) throw new BodyLimit(); chunks.push(next.value);
    }
    signal.throwIfAborted();
    const bytes = new Uint8Array(length); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}
function errorCode(error: unknown, signal: AbortSignal, stopped: AbortSignal): Code {
  if (stopped.aborted) return 'cancelled'; if (signal.aborted) return 'timeout';
  const cause = error && typeof error === 'object' && 'cause' in error ? error.cause : error;
  const code = cause && typeof cause === 'object' && 'code' in cause ? String(cause.code) : '';
  if (['ENOTFOUND', 'EAI_AGAIN'].includes(code)) return 'dns';
  if (['ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT'].includes(code)) return 'timeout';
  if (/CERT|TLS|SSL/.test(code)) return 'tls';
  return 'connection';
}
/** No response text, headers, credentials or error stacks enter observations. */
export async function probe(target: Target, timeoutMs: number, stopped: AbortSignal): Promise<Result> {
  const start = performance.now(), signal = AbortSignal.any([stopped, AbortSignal.timeout(timeoutMs)]);
  const result = (state: Result['state'], code: Code, httpStatus?: number): Result => ({ state, code, checkedAt: new Date().toISOString(), durationMs: Math.max(0, Math.round(performance.now() - start)), ...(httpStatus === undefined ? {} : { httpStatus }) });
  try {
    signal.throwIfAborted();
    if (target.type === 'tcp') {
      await new Promise<void>((resolve, reject) => {
        const socket = createConnection({ host: target.host, port: target.port }); let settled = false;
        const finish = (error?: unknown) => { if (settled) return; settled = true; signal.removeEventListener('abort', abort); socket.destroy(); if (error) reject(error); else resolve(); };
        const abort = () => finish(signal.reason ?? new Error('cancelled'));
        socket.once('connect', () => finish()); socket.once('error', error => finish(error)); signal.addEventListener('abort', abort, { once: true });
        if (signal.aborted) abort();
      });
      return result('up', 'connected');
    }
    const response = await fetch(target.url, { signal, redirect: 'manual', cache: 'no-store', headers: { Accept: 'application/json, text/plain, text/html', 'User-Agent': 'SODPUB-independent-status' } });
    if (response.status !== target.expectedStatus) { await response.body?.cancel(); return result(response.status >= 500 ? 'down' : 'degraded', 'http-status', response.status); }
    if (target.containsText === undefined && target.jsonEquals === undefined) { await response.body?.cancel(); return result('up', 'matched', response.status); }
    try {
      const text = await body(response, signal);
      if (target.containsText !== undefined) return result(text.includes(target.containsText) ? 'up' : 'degraded', text.includes(target.containsText) ? 'matched' : 'body-mismatch', response.status);
      const parsed: unknown = JSON.parse(text);
      const matched = !!parsed && typeof parsed === 'object' && !Array.isArray(parsed) && Object.entries(target.jsonEquals!).every(([key, expected]) => Object.hasOwn(parsed, key) && (parsed as Record<string, unknown>)[key] === expected);
      return result(matched ? 'up' : 'degraded', matched ? 'matched' : 'body-mismatch', response.status);
    } catch (error) {
      if (signal.aborted) throw error;
      return result('degraded', error instanceof BodyLimit ? 'body-limit' : 'body-mismatch', response.status);
    }
  } catch (error) { const code = errorCode(error, signal, stopped); return result(code === 'cancelled' ? 'unknown' : 'down', code); }
}
