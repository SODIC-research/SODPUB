// Private compiled entry. Importing the ordinary core index never starts this module or a process.
import { runInitialPipeline, completePipelineAfterReview } from './pipeline.js';
import { runPreparationStep, finishStagedPreparation, runStagedPreparation } from './stagedPreparation.js';
import { runCompletionStep } from './stagedCompletion.js';
import { isPreparationObservation, type PreparationStep } from './preparationProtocol.js';
import type { CompletionStep } from './completionProtocol.js';
import { ReviewValidationError } from './reviewDecisions.js';
import { unattendedReviewDecision } from './reviewPolicy.js';
import { CsvInputError } from './csvDialect.js';
import { initialComputationCodeSha256 } from './initialComputation.js';
import { SODPUB_ZEEBE_STEPS, zeebeStepOperation } from './workflowExecution.js';
import {
  INITIAL_COMPUTATION_PROTOCOL, INITIAL_COMPUTATION_LIMITS, initialComputationFrame,
  type InitialComputationRequest, type InitialComputationResult, type InitialComputationFailure,
  type InitialComputationCallback, type InitialComputationFrame
} from './initialComputationProtocol.js';
import type { RunLogEntry } from './types.js';

const requestId = process.argv[2];
if (!process.send || !process.connected || !/^[a-f0-9-]{36}$/.test(requestId ?? '')) {
  throw new Error('The private computation entry requires its owning API IPC channel.');
}

let requested = false, disconnected = false, sequence = 0;
const callbacks = new Map<number, { resolve: () => void; reject: (error: Error) => void }>();
const frame = (type: string, data: Record<string, unknown> = {}): InitialComputationFrame => ({ protocol: INITIAL_COMPUTATION_PROTOCOL, requestId, type, ...data });
const send = (value: InitialComputationFrame) => new Promise<void>((resolve, reject) => {
  if (!process.connected || !process.send) { reject(new Error('Owning API IPC channel is closed.')); return; }
  process.send(value, error => error ? reject(error) : resolve());
});

function parentLost() {
  disconnected = true;
  for (const callback of callbacks.values()) callback.reject(new Error('Owning API IPC channel was lost.'));
  callbacks.clear();
  // Do not force exit while the current core computation or filesystem work is unwinding.
  process.exitCode = 1;
}
process.on('disconnect', parentLost);

async function callback(kind: InitialComputationCallback['kind'], entry?: RunLogEntry) {
  if (disconnected) throw new Error('Owning API is unavailable.');
  if (callbacks.size >= INITIAL_COMPUTATION_LIMITS.callbacks) throw new Error('Too many pending computation callbacks.');
  const id = ++sequence;
  const value = frame('callback', { id, kind, ...(entry === undefined ? {} : { entry }) });
  if (Buffer.byteLength(JSON.stringify(value)) > INITIAL_COMPUTATION_LIMITS.progressBytes) throw new Error('Computation progress exceeds its byte bound.');
  const response = new Promise<void>((resolve, reject) => callbacks.set(id, { resolve, reject }));
  // Observe rejection immediately, including loss of the parent while send is pending.
  void response.catch(() => {});
  try { await send(value); await response; }
  finally { callbacks.delete(id); }
}

async function compute(request: InitialComputationRequest): Promise<InitialComputationResult> {
  const runtime = request.input.executionContext?.computation;
  if (!runtime || runtime.protocol !== INITIAL_COMPUTATION_PROTOCOL || runtime.requestId !== requestId
    || !/^[a-f0-9-]{36}$/.test(runtime.controllerId)
    || !/^[a-f0-9]{64}$/.test(runtime.coreSha256)
    || runtime.pid !== process.pid || runtime.parentPid !== process.ppid || runtime.heapMb !== INITIAL_COMPUTATION_LIMITS.heapMb
    || request.input.executionContext.operation !== request.operation || typeof request.autoApprove !== 'boolean'
    || (request.task !== undefined && (!SODPUB_ZEEBE_STEPS.includes(request.task) || zeebeStepOperation(request.task) !== request.operation))) throw new Error('Exact API-owned computation context required.');
  let preparationAnchor = request.input.preparationAnchor;
  const input = { ...request.input,
    onCheckpoint: () => callback('checkpoint'),
    onProgress: async (entry: RunLogEntry) => {
      await callback('progress', entry);
      // The API has accepted this receipt before a following task uses it as its minimum anchor.
      if (isPreparationObservation(entry.details?.preparation)) preparationAnchor = entry.details.preparation;
    }
  };
  await input.onCheckpoint();
  if (await initialComputationCodeSha256() !== runtime.coreSha256) throw new Error('Compiled core differs from the owning API snapshot before computation. Restart the API with a stable build.');
  if (request.operation === 'prepare') {
    if (request.task) {
      await runPreparationStep(input, request.task as PreparationStep);
      if (request.task !== 'suggest') return { kind: 'preparation-step', task: request.task };
    }
    const initial = request.task ? await finishStagedPreparation({ ...input, preparationAnchor })
      : input.preparationProtocol ? await runStagedPreparation(input) : await runInitialPipeline(input);
    return { kind: 'prepared', delimiter: initial.preCheck.delimiter, suggestionCount: initial.suggestions.length,
      ...(request.autoApprove ? { automaticDecisions: initial.suggestions.map(suggestion => unattendedReviewDecision(suggestion, 'automatic')) } : {}) };
  }
  if (request.task && request.task !== 'report') {
    await runCompletionStep(input, request.task as CompletionStep);
    return { kind: 'completion-step', task: request.task };
  }
  const result = await completePipelineAfterReview(input);
  return { kind: 'completed', packagePath: result.packagePath, qualityOverall: result.qualityAfter.overall };
}

const failure = (error: unknown): InitialComputationFailure => ({
  kind: error instanceof CsvInputError ? 'csv' : error instanceof ReviewValidationError ? 'review' : 'other',
  message: (error instanceof Error ? error.message : 'Initial computation failed.').slice(0, 2000)
});

async function run(request: InitialComputationRequest) {
  try {
    const result = await compute(request);
    if (await initialComputationCodeSha256() !== request.input.executionContext.computation?.coreSha256) throw new Error('Compiled core changed during computation; this result cannot be admitted.');
    const value = frame('result', { ok: true, result });
    if (Buffer.byteLength(JSON.stringify(value)) > INITIAL_COMPUTATION_LIMITS.resultBytes) throw new Error('Computation result exceeds its byte bound.');
    await send(value);
  } catch (error) {
    process.exitCode = 1;
    if (process.connected) await send(frame('result', { ok: false, error: failure(error) })).catch(() => {});
  } finally {
    process.off('message', receive);
    process.off('disconnect', parentLost);
    if (process.connected) process.disconnect();
    // Natural exit keeps pending I/O under Node's ordinary lifecycle. Never call process.exit().
  }
}

function receive(value: unknown) {
  if (!initialComputationFrame(value, requestId)) { parentLost(); if (process.connected) process.disconnect(); return; }
  if (value.type === 'reply') {
    const pending = callbacks.get(Number(value.id));
    if (!pending || typeof value.ok !== 'boolean') { parentLost(); if (process.connected) process.disconnect(); return; }
    callbacks.delete(Number(value.id));
    if (value.ok) pending.resolve(); else pending.reject(new Error('Owning API stopped this computation callback.'));
    return;
  }
  if (value.type !== 'run' || requested || !['prepare', 'complete'].includes(String(value.operation)) || !value.input || typeof value.input !== 'object') {
    parentLost(); if (process.connected) process.disconnect(); return;
  }
  requested = true;
  void run(value as unknown as InitialComputationRequest);
}

process.on('message', receive);
await send(frame('ready', { pid: process.pid, nodeVersion: process.version, platform: process.platform, arch: process.arch, execArgv: process.execArgv }));
