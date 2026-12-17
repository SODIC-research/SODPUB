import { runOwnedComputation } from './ownedComputation.js';
export { ownedComputationCodeSha256 as initialComputationCodeSha256 } from './ownedComputation.js';
import { SODPUB_ZEEBE_STEPS, zeebeStepOperation, type ZeebePipelineStep } from './workflowExecution.js';
import { INITIAL_COMPUTATION_PROTOCOL, type InitialComputationInput, type InitialComputationObservation, type InitialComputationResult, type InitialComputationRequest } from './initialComputationProtocol.js';

type Options = {
  operation: 'prepare' | 'complete'; task?: ZeebePipelineStep; autoApprove: boolean; controllerId: string; coreSha256: string;
  onLifecycle: (observation: InitialComputationObservation) => Promise<void>;
};
/** Initial job policy around the shared actual-close transport. */
export async function runInitialComputation(input: InitialComputationInput, options: Options): Promise<InitialComputationResult> {
  if (!['prepare', 'complete'].includes(options.operation) || input.executionContext?.operation !== options.operation
    || input.executionContext.jobId !== input.jobId) throw new Error('Exact computation job and operation context required.');
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(options.controllerId)) throw new Error('Exact computation controller identity required.');
  if (!/^[a-f0-9]{64}$/.test(options.coreSha256)) throw new Error('Expected compiled core fingerprint required.');
  if (options.task !== undefined && (!SODPUB_ZEEBE_STEPS.includes(options.task) || zeebeStepOperation(options.task) !== options.operation)) throw new Error('Matching computation task required.');
  await input.onCheckpoint?.();
  const { onProgress, onCheckpoint, ...data } = input;
  return runOwnedComputation({
    entry: 'initial', protocol: INITIAL_COMPUTATION_PROTOCOL, controllerId: options.controllerId, coreSha256: options.coreSha256,
    onLifecycle: observation => options.onLifecycle({ ...observation, protocol: INITIAL_COMPUTATION_PROTOCOL, jobId: input.jobId, operation: options.operation,
      ...(options.task === undefined ? {} : { task: options.task }) }),
    onCheckpoint: () => onCheckpoint?.(), onProgress: entry => onProgress?.(entry),
    request: runtime => {
      const request: InitialComputationRequest = { protocol: INITIAL_COMPUTATION_PROTOCOL, requestId: runtime.requestId, type: 'run', operation: options.operation,
        ...(options.task === undefined ? {} : { task: options.task }), autoApprove: options.autoApprove,
        input: { ...data, executionContext: { ...data.executionContext, computation: { ...runtime, protocol: INITIAL_COMPUTATION_PROTOCOL } } } };
      return request;
    },
    validateResult: result => { validateResult(result as InitialComputationResult, input, options); return result as InitialComputationResult; }
  });
}

function validateResult(result: InitialComputationResult, input: InitialComputationInput, options: Options) {
  if (options.operation === 'prepare') {
    if (options.task && options.task !== 'suggest') {
      if (result.kind !== 'preparation-step' || result.task !== options.task) throw new Error('Mismatched preparation task result.');
      return;
    }
    if (result.kind !== 'prepared' || ![';', ',', '\t', '|'].includes(result.delimiter) || !Number.isSafeInteger(result.suggestionCount) || result.suggestionCount < 0
      || (options.autoApprove ? !Array.isArray(result.automaticDecisions) || result.automaticDecisions.length !== result.suggestionCount : result.automaticDecisions !== undefined)) throw new Error('Mismatched preparation result.');
    return;
  }
  if (options.task && options.task !== 'report') {
    if (result.kind !== 'completion-step' || result.task !== options.task) throw new Error('Mismatched completion task result.');
    return;
  }
  if (result.kind !== 'completed' || result.packagePath !== input.packagePath || !Number.isFinite(result.qualityOverall)) throw new Error('Mismatched package result.');
}
