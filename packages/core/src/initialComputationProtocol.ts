import type { CompletionPipelineInput, PipelineExecutionContext } from './pipeline.js';
import type { ReviewDecision, RunLogEntry } from './types.js';
import type { ZeebePipelineStep } from './workflowExecution.js';
import { OWNED_COMPUTATION_LIMITS } from './ownedComputationProtocol.js';

export const INITIAL_COMPUTATION_PROTOCOL = 'sodpub-initial-computation-1' as const;
export const INITIAL_COMPUTATION_LIMITS = OWNED_COMPUTATION_LIMITS;

export type InitialComputationRuntime = {
  protocol: typeof INITIAL_COMPUTATION_PROTOCOL; requestId: string;
  controllerId: string; coreSha256: string; pid: number; parentPid: number; heapMb: number;
};
export type InitialComputationObservation = InitialComputationRuntime & {
  jobId: string; operation: 'prepare' | 'complete'; task?: ZeebePipelineStep;
  phase: 'spawned' | 'running' | 'exited'; startedAt: string; readyAt?: string;
  exitedAt?: string; exitCode?: number | null; signal?: string | null;
  stderr?: { bytes: number; sha256: string; tailBase64: string; truncated: boolean };
};
export type InitialComputationStatus = Omit<InitialComputationObservation, 'stderr'> & {
  stderr?: Omit<NonNullable<InitialComputationObservation['stderr']>, 'tailBase64'>;
};
export type InitialComputationInput = CompletionPipelineInput & { executionContext: PipelineExecutionContext };
export type InitialComputationData = Omit<InitialComputationInput, 'onProgress' | 'onCheckpoint'>;
export type InitialComputationRequest = {
  protocol: typeof INITIAL_COMPUTATION_PROTOCOL; requestId: string; type: 'run';
  operation: 'prepare' | 'complete'; task?: ZeebePipelineStep; autoApprove: boolean;
  input: InitialComputationData;
};
export type InitialComputationResult =
  | { kind: 'preparation-step'; task: ZeebePipelineStep }
  | { kind: 'prepared'; delimiter: string; suggestionCount: number; automaticDecisions?: ReviewDecision[] }
  | { kind: 'completion-step'; task: ZeebePipelineStep }
  | { kind: 'completed'; packagePath: string; qualityOverall: number };
export type InitialComputationFailure = { kind: 'csv' | 'review' | 'other'; message: string };
export type InitialComputationFrame = {
  protocol: typeof INITIAL_COMPUTATION_PROTOCOL; requestId: string; type: string;
  [key: string]: unknown;
};
export type InitialComputationCallback = { id: number; kind: 'checkpoint' | 'progress'; entry?: RunLogEntry };

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const uuid = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
const integer = (value: unknown, minimum = 0): value is number => Number.isSafeInteger(value) && Number(value) >= minimum;
const time = (value: unknown): value is string => typeof value === 'string' && Number.isFinite(Date.parse(value));
const tasks = ['precheck', 'profile', 'validate', 'suggest', 'improve', 'metadata', 'provenance', 'report'];

export function initialComputationFrame(value: unknown, requestId: string): value is InitialComputationFrame {
  return object(value) && value.protocol === INITIAL_COMPUTATION_PROTOCOL && value.requestId === requestId && typeof value.type === 'string';
}

function validObservation(value: unknown, privateTail: boolean): boolean {
  if (!object(value) || value.protocol !== INITIAL_COMPUTATION_PROTOCOL || !uuid(value.requestId) || !uuid(value.controllerId) || !uuid(value.jobId)
    || typeof value.coreSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(value.coreSha256)
    || !['prepare', 'complete'].includes(String(value.operation)) || !integer(value.pid, 1) || !integer(value.parentPid, 1)
    || value.heapMb !== INITIAL_COMPUTATION_LIMITS.heapMb || !time(value.startedAt)
    || !['spawned', 'running', 'exited'].includes(String(value.phase))
    || (value.task !== undefined && !tasks.includes(String(value.task)))
    || (value.readyAt !== undefined && !time(value.readyAt))) return false;
  if (value.phase === 'running' && !time(value.readyAt)) return false;
  if (value.phase === 'spawned' && value.readyAt !== undefined) return false;
  if (value.task !== undefined && (tasks.indexOf(String(value.task)) < 4) !== (value.operation === 'prepare')) return false;
  if (value.phase !== 'exited') return value.exitedAt === undefined && value.exitCode === undefined && value.signal === undefined && value.stderr === undefined;
  if (!(time(value.exitedAt) && (value.exitCode === null || Number.isSafeInteger(value.exitCode))
    && (value.signal === null || typeof value.signal === 'string' && /^[A-Z0-9]{1,32}$/.test(value.signal))
    && object(value.stderr) && integer(value.stderr.bytes) && typeof value.stderr.sha256 === 'string' && /^[a-f0-9]{64}$/.test(value.stderr.sha256)
    && value.stderr.truncated === (Number(value.stderr.bytes) > INITIAL_COMPUTATION_LIMITS.stderrTailBytes))) return false;
  if (!privateTail) return value.stderr.tailBase64 === undefined;
  return typeof value.stderr.tailBase64 === 'string' && value.stderr.tailBase64.length <= 4 * Math.ceil(INITIAL_COMPUTATION_LIMITS.stderrTailBytes / 3)
    && /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value.stderr.tailBase64)
    && value.stderr.tailBase64.length === 4 * Math.ceil(Math.min(Number(value.stderr.bytes), INITIAL_COMPUTATION_LIMITS.stderrTailBytes) / 3);
}

export const isInitialComputationObservation = (value: unknown): value is InitialComputationObservation => validObservation(value, true);
export const isInitialComputationStatus = (value: unknown): value is InitialComputationStatus => validObservation(value, false);

/** Status/audit projection deliberately excludes captured private stderr bytes and unknown properties. */
export function initialComputationStatus(value: InitialComputationObservation): InitialComputationStatus {
  return { protocol: value.protocol, requestId: value.requestId, controllerId: value.controllerId, coreSha256: value.coreSha256, jobId: value.jobId,
    operation: value.operation, ...(value.task === undefined ? {} : { task: value.task }), pid: value.pid, parentPid: value.parentPid,
    heapMb: value.heapMb, phase: value.phase, startedAt: value.startedAt, ...(value.readyAt === undefined ? {} : { readyAt: value.readyAt }),
    ...(value.exitedAt === undefined ? {} : { exitedAt: value.exitedAt }), ...(value.exitCode === undefined ? {} : { exitCode: value.exitCode }),
    ...(value.signal === undefined ? {} : { signal: value.signal }), ...(value.stderr === undefined ? {} : { stderr: {
      bytes: value.stderr.bytes, sha256: value.stderr.sha256, truncated: value.stderr.truncated } }) };
}
