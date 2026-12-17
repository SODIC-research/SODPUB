import { CSV_INTAKE_LIMITS as limits, isCsvIntakeDelimiter, isCsvIntakeInspection, type CsvIntakeInspection } from '../../../packages/core/src/csvIntake.js';
export type CsvIntakeReadFailure = 'capability' | 'unavailable' | 'timeout' | 'cancelled' | 'size';
export class CsvIntakeReadError extends Error { constructor(readonly code: CsvIntakeReadFailure) { super('csv-intake-' + code); } }
/** File contents, decoding, hashing and parsing remain in a disposable local worker. No HTTP request. */
export function inspectCsvFile(file: File, delimiter: string, signal: AbortSignal): Promise<CsvIntakeInspection> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new CsvIntakeReadError('cancelled')); return; }
    if (typeof Worker === 'undefined' || !globalThis.crypto?.subtle || typeof crypto.randomUUID !== 'function') { reject(new CsvIntakeReadError('capability')); return; }
    if (!isCsvIntakeDelimiter(delimiter)) { reject(new CsvIntakeReadError('unavailable')); return; }
    if (file.size > limits.bytes) { reject(new CsvIntakeReadError('size')); return; }
    let worker: Worker | null = null, timer: ReturnType<typeof setTimeout> | undefined, settled = false;
    const requestId = crypto.randomUUID();
    const finish = (value?: CsvIntakeInspection, code: CsvIntakeReadFailure = 'unavailable') => {
      if (settled) return; settled = true; clearTimeout(timer); signal.removeEventListener('abort', abort); worker?.terminate();
      value ? resolve(value) : reject(new CsvIntakeReadError(code));
    };
    const abort = () => finish(undefined, 'cancelled'); signal.addEventListener('abort', abort, { once: true });
    timer = setTimeout(() => finish(undefined, 'timeout'), limits.deadlineMs);
    try {
      worker = new Worker(new URL('./csvIntake.worker.ts', import.meta.url), { type: 'module' });
      worker.onerror = () => finish(); worker.onmessageerror = () => finish();
      worker.onmessage = event => {
        const message = event.data;
        if (!message || message.requestId !== requestId) { finish(); return; }
        if (message.type !== 'result' || !isCsvIntakeInspection(message.result) || message.result.requestedDelimiter !== delimiter || message.result.source.bytes !== file.size
          || new TextEncoder().encode(JSON.stringify(message.result)).length > limits.responseBytes) { finish(); return; }
        signal.aborted ? abort() : finish(message.result);
      };
      if (signal.aborted) { abort(); return; }
      worker.postMessage({ type: 'inspect', requestId, file, delimiter });
    } catch { finish(); }
  });
}
