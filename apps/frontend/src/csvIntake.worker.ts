import { inspectBrowserCsvIntake } from '../../../packages/core/src/csvIntakeBrowser.js';
import { CSV_INTAKE_LIMITS as limits, CSV_INTAKE_VERSION, CsvIntakeError, isCsvIntakeDelimiter, isCsvIntakeInspection, type CsvIntakeInspection } from '../../../packages/core/src/csvIntake.js';

const worker = self as unknown as { onmessage: ((event: MessageEvent) => void) | null; postMessage(value: unknown): void; close(): void };
worker.onmessage = async event => {
  const input = event.data;
  if (!input || input.type !== 'inspect' || typeof input.requestId !== 'string' || !/^[a-f0-9-]{36}$/.test(input.requestId)
    || !(input.file instanceof File) || input.file.size > limits.bytes || !isCsvIntakeDelimiter(input.delimiter)) { worker.close(); return; }
  worker.onmessage = null;
  try {
    const bytes = new Uint8Array(await input.file.arrayBuffer());
    if (bytes.length !== input.file.size || bytes.length > limits.bytes) throw new Error('CSV read changed.');
    const sha256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map(value => value.toString(16).padStart(2, '0')).join('');
    const common = { schemaVersion: CSV_INTAKE_VERSION, observedAt: new Date().toISOString(), requestedDelimiter: input.delimiter, source: { bytes: bytes.length, sha256 } };
    let result: CsvIntakeInspection;
    try { result = { ...common, status: 'valid', structure: inspectBrowserCsvIntake(bytes, input.delimiter) }; }
    catch (error) {
      if (!(error instanceof CsvIntakeError)) throw error;
      result = { ...common, status: ['record-limit', 'column-limit', 'row-limit', 'parser-contract'].includes(error.code) ? 'limited' : 'invalid', code: error.code, detail: error.message.slice(0, 2000) };
    }
    if (!isCsvIntakeInspection(result) || new TextEncoder().encode(JSON.stringify(result)).length > limits.responseBytes) throw new Error('Invalid CSV inspection response.');
    worker.postMessage({ type: 'result', requestId: input.requestId, result });
  } catch { worker.postMessage({ type: 'error', requestId: input.requestId, code: 'unavailable' }); }
  finally { worker.close(); }
};
