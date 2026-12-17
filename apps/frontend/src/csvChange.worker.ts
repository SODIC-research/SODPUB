import { compareBrowserCsvChange } from '../../../packages/core/src/csvChangeBrowser.js';
import { CsvChangeError } from '../../../packages/core/src/csvChange.js';
import { CSV_CHANGE_LIMITS as limits, isCsvOriginalSource, isCsvChangeKeys } from '../../../packages/core/src/csvChangeProtocol.js';
import { isCsvIntakeDelimiter } from '../../../packages/core/src/csvIntake.js';
const worker = self as unknown as { onmessage: ((event: MessageEvent) => void) | null; postMessage(value: unknown): void; close(): void };
worker.onmessage = async event => {
  const input = event.data;
  if (!input || input.type !== 'compare' || typeof input.requestId !== 'string' || !/^[a-f0-9-]{36}$/.test(input.requestId) || !(input.baselineBytes instanceof ArrayBuffer)
    || !(input.candidate instanceof File) || input.candidate.size > limits.sourceBytes || input.baselineBytes.byteLength > limits.sourceBytes
    || !isCsvOriginalSource(input.baseline) || !isCsvChangeKeys(input.keys) || !isCsvIntakeDelimiter(input.delimiter)) { worker.close(); return; }
  worker.onmessage = null;
  try {
    const candidateBytes = new Uint8Array(await input.candidate.arrayBuffer());
    if (candidateBytes.length !== input.candidate.size || candidateBytes.length > limits.sourceBytes) throw new CsvChangeError('changed', 'Candidate file read changed.');
    const digest = async (bytes: Uint8Array) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>))).map(value => value.toString(16).padStart(2, '0')).join('');
    const result = await compareBrowserCsvChange({ baseline: input.baseline, baselineBytes: new Uint8Array(input.baselineBytes), candidateBytes,
      candidateDelimiter: input.delimiter, keys: input.keys }, digest);
    worker.postMessage({ type: 'result', requestId: input.requestId, result });
  } catch (error) { worker.postMessage({ type: 'error', requestId: input.requestId, code: error instanceof CsvChangeError ? error.code : 'unavailable',
    detail: error instanceof CsvChangeError ? error.message.slice(0, 2000) : '' }); }
  finally { worker.close(); }
};
