import { Worker } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import { INSTANCE_SHACL_LIMITS as limits, isInstanceShaclResult, type InstanceShaclWorkerOutput } from './instanceShaclProtocol.js';

let active = false;
/** Own computation worker only. Every completion/failure waits for actual worker exit; no API process or data owner is terminated. */
export async function runInstanceShacl(data: string, shapes: string, baseIRI: string, signal?: AbortSignal): Promise<InstanceShaclWorkerOutput> {
  signal?.throwIfAborted();
  if (active) throw new Error('instance-shacl-worker-busy');
  if (Buffer.byteLength(data) > limits.dataBytes || Buffer.byteLength(shapes) > limits.shapesBytes) throw new Error('instance-shacl-input-limit');
  active = true;
  const digest = (value: string) => createHash('sha256').update(value).digest('hex');
  let worker: Worker;
  try { worker = new Worker(new URL('./instanceShaclWorker.js', import.meta.url), { workerData: { data, shapes, baseIRI }, execArgv: [], env: {},
    resourceLimits: { maxOldGenerationSizeMb: limits.workerHeapMb, maxYoungGenerationSizeMb: 64, stackSizeMb: 8 } }); }
  catch (error) { active = false; throw error; }
  return await new Promise<InstanceShaclWorkerOutput>((resolve, reject) => {
    let result: InstanceShaclWorkerOutput | undefined, failure: string | undefined;
    const stop = (code: string) => { failure ??= code; void worker.terminate().catch(() => { failure = 'instance-shacl-worker-stop-unconfirmed'; }); };
    const timeout = setTimeout(() => stop('instance-shacl-timeout'), limits.workerMs);
    const abort = () => stop('instance-shacl-cancelled'); signal?.addEventListener('abort', abort, { once: true });
    worker.on('message', message => {
      if (result || failure) return;
      if (message?.ok !== true) { failure = 'instance-shacl-engine-failed:' + String(message?.code ?? 'unknown').slice(0, 200); return; }
      const value = message.value;
      if (!isInstanceShaclResult(value?.summary) || value.summary.dataSha256 !== digest(data) || value.summary.shapesSha256 !== digest(shapes)
        || typeof value.reportTurtle !== 'string' || Buffer.byteLength(value.reportTurtle) > limits.reportBytes || Buffer.byteLength(JSON.stringify(value.summary)) > limits.jsonBytes
        || typeof value.effectiveShapesTurtle !== 'string' || Buffer.byteLength(value.effectiveShapesTurtle) > limits.jsonBytes || digest(value.effectiveShapesTurtle) !== value.summary.effectiveShapesSha256) { stop('instance-shacl-result-invalid'); return; }
      result = value;
    });
    worker.once('error', () => { failure ??= 'instance-shacl-worker-failed'; });
    worker.once('exit', code => {
      clearTimeout(timeout); signal?.removeEventListener('abort', abort); active = false;
      if (failure || code !== 0 || !result) reject(new Error(failure ?? 'instance-shacl-exit-unconfirmed'));
      else resolve(result);
    });
    if (signal?.aborted) abort();
  });
}
