// Private compiled entry: immutable calculation inputs only; no job locks or dataset writes move here.
import { createInstanceRdf, createSharedInstanceRdf } from './instanceRdf.js';
import { createHash } from 'node:crypto';
import { composeInstanceRdf, ComposedRdfBuildError } from './composedRdf.js';
import { REPORT_RENDER_LIMITS } from './reportContract.js';
import { validateDcatMetadata } from './shacl.js';
import { loadDcatProfileSourcePayload, validateOfficialDcat } from './dcatProfile.js';
import { CsvInputError } from './csvDialect.js';
import { ReviewValidationError } from './reviewDecisions.js';
import { ownedComputationCodeSha256 } from './ownedComputation.js';
import { OWNED_COMPUTATION_LIMITS, ownedComputationFrame, type OwnedComputationFrame, type OwnedComputationFailure } from './ownedComputationProtocol.js';
import { SEMANTIC_COMPUTATION_PROTOCOL, SEMANTIC_COMPUTATION_METHODS, type SemanticComputationRequest, type SemanticComputationResult } from './semanticComputationProtocol.js';

const requestId = process.argv[2];
if (!process.send || !process.connected || !/^[a-f0-9-]{36}$/.test(requestId ?? '')) throw new Error('Private semantic computation requires its owning IPC channel.');
let requested = false, disconnected = false;
const frame = (type: string, extra: Record<string, unknown> = {}): OwnedComputationFrame => ({ protocol: SEMANTIC_COMPUTATION_PROTOCOL, requestId, type, ...extra });
const send = (value: OwnedComputationFrame) => new Promise<void>((resolve, reject) => {
  if (!process.connected || !process.send) { reject(new Error('Owning API channel is closed.')); return; }
  process.send(value, error => error ? reject(error) : resolve());
});
const parentLost = () => { disconnected = true; process.exitCode = 1; };
process.on('disconnect', parentLost);

async function compute(request: SemanticComputationRequest): Promise<SemanticComputationResult> {
  const runtime = request.runtime;
  if (!runtime || runtime.protocol !== SEMANTIC_COMPUTATION_PROTOCOL || runtime.requestId !== requestId
    || !/^[a-f0-9-]{36}$/.test(runtime.controllerId) || !/^[a-f0-9]{64}$/.test(runtime.coreSha256)
    || runtime.pid !== process.pid || runtime.parentPid !== process.ppid || runtime.heapMb !== OWNED_COMPUTATION_LIMITS.heapMb
    || !Array.isArray(request.args)) throw new Error('Exact owned semantic runtime and arguments required.');
  if (await ownedComputationCodeSha256() !== runtime.coreSha256) throw new Error('Compiled core differs from the owning API snapshot before semantic computation.');
  switch (request.method) {
    case 'instance-rdf': return { method: request.method, output: await createInstanceRdf(...request.args) };
    case 'shared-instance-rdf': return { method: request.method, output: await createSharedInstanceRdf(...request.args) };
    case 'dcat-validation': {
      if (typeof request.args[0]?.shapesTurtle !== 'string') throw new Error('Explicit SHACL source bytes required for semantic computation.');
      return { method: request.method, output: await validateDcatMetadata(...request.args) };
    }
    case 'official-dcat-validation': {
      const input = request.args[0];
      const profile = await loadDcatProfileSourcePayload(input.profile);
      return { method: request.method, output: await validateOfficialDcat({ jobId: input.jobId, turtle: input.turtle, profile }) };
    }
    case 'composed-instance-rdf': {
      const binding = { schemaVersion: 'sodpub-composed-calculation-1' as const,
        inputSha256: createHash('sha256').update(JSON.stringify(request.args), 'utf8').digest('hex') };
      try {
        return { method: request.method, output: { ...binding, status: 'completed', value: await composeInstanceRdf(...request.args) } };
      } catch (error) {
        if (!(error instanceof ComposedRdfBuildError)) throw error;
        return { method: request.method, output: { ...binding, status: 'rejected', code: error.code, message: error.message.slice(0, 2000) } };
      }
    }
    case 'publication-reports': {
      // Keep PDFKit out of the other semantic methods' eager import graph.
      const { renderHtmlReport, renderPdfReport } = await import('./report.js');
      const html = renderHtmlReport(request.args[0]);
      if (Buffer.byteLength(html, 'utf8') > REPORT_RENDER_LIMITS.htmlBytes) throw new Error('HTML report exceeds the complete output byte budget.');
      const pdf = await renderPdfReport(request.args[0]);
      return { method: request.method, output: { schemaVersion: 'sodpub-publication-reports-1',
        inputSha256: createHash('sha256').update(JSON.stringify(request.args), 'utf8').digest('hex'), html, pdf,
        htmlSha256: createHash('sha256').update(html, 'utf8').digest('hex'), pdfSha256: createHash('sha256').update(pdf).digest('hex') } };
    }
  }
}
const failure = (error: unknown): OwnedComputationFailure => ({
  kind: error instanceof CsvInputError ? 'csv' : error instanceof ReviewValidationError ? 'review' : 'other',
  message: (error instanceof Error ? error.message : 'Semantic computation failed.').slice(0, 2000)
});
async function run(request: SemanticComputationRequest) {
  try {
    const result = await compute(request);
    if (disconnected) throw new Error('Owning API channel was lost.');
    if (await ownedComputationCodeSha256() !== request.runtime.coreSha256) throw new Error('Compiled core changed during semantic computation; the result cannot be admitted.');
    const value = frame('result', { ok: true, result });
    if (Buffer.byteLength(JSON.stringify(value)) > OWNED_COMPUTATION_LIMITS.resultBytes) throw new Error('Semantic computation result exceeds its byte bound.');
    await send(value);
  } catch (error) {
    process.exitCode = 1;
    if (process.connected) await send(frame('result', { ok: false, error: failure(error) })).catch(() => {});
  } finally {
    process.off('message', receive); process.off('disconnect', parentLost);
    if (process.connected) process.disconnect();
  }
}
function receive(value: unknown) {
  if (!ownedComputationFrame(value, SEMANTIC_COMPUTATION_PROTOCOL, requestId) || value.type !== 'run' || requested
    || !SEMANTIC_COMPUTATION_METHODS.includes(value.method as typeof SEMANTIC_COMPUTATION_METHODS[number])) {
    parentLost(); if (process.connected) process.disconnect(); return;
  }
  requested = true; void run(value as unknown as SemanticComputationRequest);
}
process.on('message', receive);
await send(frame('ready', { pid: process.pid, nodeVersion: process.version, platform: process.platform, arch: process.arch, execArgv: process.execArgv }));
