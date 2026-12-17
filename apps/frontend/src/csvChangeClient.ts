import { CSV_CHANGE_LIMITS as limits, isCsvOriginalSource, csvOriginalSourceContent, isCsvChangeReport, csvChangeContent, type CsvOriginalSource, type CsvChangeKey, type CsvChangeReport } from '../../../packages/core/src/csvChangeProtocol.js';
import { fetchApiJson, ApiJsonReadError } from './apiJsonRead.js';
export type CsvChangeReadFailure = 'denied' | 'missing' | 'changed' | 'invalid' | 'limit' | 'contract' | 'capability' | 'timeout' | 'cancelled' | 'unavailable' | 'busy';
export class CsvChangeReadError extends Error { constructor(readonly code: CsvChangeReadFailure, readonly detail = '') { super('csv-change-' + code); } }
const digest = async (bytes: Uint8Array) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>))).map(v => v.toString(16).padStart(2, '0')).join('');
async function baselineBytes(base: string, source: CsvOriginalSource, headers: Record<string, string>, signal: AbortSignal) {
  const response = await fetch(`${base}/api/jobs/${source.jobId}/comparison-source/csv?revision=${source.revision}`, { headers, signal, cache: 'no-store', redirect: 'error' });
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    if (!response.ok) throw new CsvChangeReadError(response.status === 409 ? 'changed' : [401, 403].includes(response.status) ? 'denied' : response.status === 404 ? 'missing' : response.status === 429 ? 'busy' : 'unavailable');
    if (!response.body || response.headers.get('Content-Length') !== String(source.csv.bytes) || response.headers.get('X-SODPUB-CSV-Source') !== source.schemaVersion
      || response.headers.get('X-SODPUB-CSV-Job') !== source.jobId || response.headers.get('X-SODPUB-CSV-Revision') !== source.revision
      || response.headers.get('X-SODPUB-CSV-SHA256') !== source.csv.sha256 || response.headers.get('Content-Type')?.split(';')[0].trim() !== 'text/csv') throw new CsvChangeReadError('contract');
    reader = response.body.getReader(); let length = 0; const chunks: Uint8Array[] = [];
    for (;;) { signal.throwIfAborted(); const { value, done } = await reader.read(); if (done) break; length += value.length;
      if (length > source.csv.bytes || length > limits.sourceBytes) throw new CsvChangeReadError('limit'); chunks.push(value); }
    if (length !== source.csv.bytes) throw new CsvChangeReadError('changed');
    const bytes = new Uint8Array(length); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    if (await digest(bytes) !== source.csv.sha256) throw new CsvChangeReadError('changed'); signal.throwIfAborted(); return bytes;
  } finally { if (reader) { await reader.cancel().catch(() => undefined); reader.releaseLock(); } else await response.body?.cancel().catch(() => undefined); }
}
export async function compareSelectedCsv(base: string, jobId: string, candidate: File, delimiter: string, keys: CsvChangeKey[], headers: Record<string, string>, signal: AbortSignal) {
  if (!globalThis.crypto?.subtle || typeof crypto.randomUUID !== 'function' || typeof Worker === 'undefined') throw new CsvChangeReadError('capability');
  if (candidate.size > limits.sourceBytes) throw new CsvChangeReadError('limit');
  const source = await fetchApiJson(`${base}/api/jobs/${jobId}/comparison-source`, headers, signal, limits.sourceReportBytes);
  if (!isCsvOriginalSource(source) || source.jobId !== jobId || await digest(new TextEncoder().encode(csvOriginalSourceContent(source))) !== source.revision) throw new CsvChangeReadError('contract');
  const bytes = await baselineBytes(base, source, headers, signal); signal.throwIfAborted();
  return new Promise<CsvChangeReport>((resolve, reject) => {
    let settled = false, worker: Worker | null = null, timer: ReturnType<typeof setTimeout> | undefined;
    const requestId = crypto.randomUUID();
    const finish = (report?: CsvChangeReport, code: CsvChangeReadFailure = 'unavailable', detail = '') => {
      if (settled) return; settled = true; clearTimeout(timer); signal.removeEventListener('abort', abort); worker?.terminate();
      report ? resolve(report) : reject(new CsvChangeReadError(code, detail));
    };
    const abort = () => finish(undefined, 'cancelled'); signal.addEventListener('abort', abort, { once: true });
    timer = setTimeout(() => finish(undefined, 'timeout'), limits.workerMs);
    try {
      worker = new Worker(new URL('./csvChange.worker.ts', import.meta.url), { type: 'module' }); worker.onerror = () => finish(); worker.onmessageerror = () => finish();
      worker.onmessage = event => {
        const message = event.data; if (!message || message.requestId !== requestId) { finish(); return; }
        if (message.type === 'error') { finish(undefined, ['changed', 'invalid', 'limit', 'contract'].includes(message.code) ? message.code : 'unavailable', typeof message.detail === 'string' ? message.detail.slice(0, 2000) : ''); return; }
        const report = message.result;
        if (message.type !== 'result' || !isCsvChangeReport(report) || JSON.stringify(report.baseline) !== JSON.stringify(source) || report.candidate.source.bytes !== candidate.size
          || report.candidate.requestedDelimiter !== delimiter || JSON.stringify(report.rows.keys.selection) !== JSON.stringify(keys)
          || new TextEncoder().encode(JSON.stringify(report)).length > limits.reportBytes) { finish(); return; }
        // Exact current report content is checked after worker settlement, still under the request deadline.
        void digest(new TextEncoder().encode(csvChangeContent(report))).then(hash => { if (!settled) signal.aborted ? abort() : hash === report.revision ? finish(report) : finish(undefined, 'contract'); }).catch(() => finish());
      };
      if (signal.aborted) { abort(); return; }
      worker.postMessage({ type: 'compare', requestId, baseline: source, baselineBytes: bytes.buffer, candidate, delimiter, keys }, [bytes.buffer]);
    } catch { finish(); }
  });
}
export const csvChangeFailure = (error: unknown): CsvChangeReadFailure => error instanceof CsvChangeReadError ? error.code : error instanceof ApiJsonReadError
  ? error.status === 'denied' ? 'denied' : error.status === 'missing' ? 'missing' : error.status === 'busy' ? 'busy' : error.status === 'timeout' ? 'timeout' : 'unavailable' : 'unavailable';
