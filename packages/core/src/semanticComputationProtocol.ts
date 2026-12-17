import type { createInstanceRdf, createSharedInstanceRdf } from './instanceRdf.js';
import type { validateDcatMetadata } from './shacl.js';
import type { DcatProfileSourcePayload, validateOfficialDcat } from './dcatProfile.js';
import type { composeInstanceRdf, ComposedRdfBuildError } from './composedRdf.js';
import type { HtmlReportInput, PublicationReportBytes } from './reportContract.js';
import type { OwnedComputationRuntime } from './ownedComputationProtocol.js';
import { OWNED_COMPUTATION_LIMITS } from './ownedComputationProtocol.js';
export const SEMANTIC_COMPUTATION_PROTOCOL = 'sodpub-semantic-computation-1' as const;
export type ComposedRdfCalculation = { schemaVersion: 'sodpub-composed-calculation-1'; inputSha256: string } & (
  { status: 'completed'; value: Awaited<ReturnType<typeof composeInstanceRdf>> }
  | { status: 'rejected'; code: ComposedRdfBuildError['code']; message: string }
);
export type PublicationReportCalculation = PublicationReportBytes & {
  schemaVersion: 'sodpub-publication-reports-1'; inputSha256: string; htmlSha256: string; pdfSha256: string;
};
export type SemanticComputationMethods = {
  'instance-rdf': { args: Parameters<typeof createInstanceRdf>; output: Awaited<ReturnType<typeof createInstanceRdf>> };
  'shared-instance-rdf': { args: Parameters<typeof createSharedInstanceRdf>; output: Awaited<ReturnType<typeof createSharedInstanceRdf>> };
  'dcat-validation': { args: Parameters<typeof validateDcatMetadata>; output: Awaited<ReturnType<typeof validateDcatMetadata>> };
  'official-dcat-validation': { args: [{ jobId: string; turtle: string; profile: DcatProfileSourcePayload }]; output: Awaited<ReturnType<typeof validateOfficialDcat>> };
  'composed-instance-rdf': { args: Parameters<typeof composeInstanceRdf>; output: ComposedRdfCalculation };
  'publication-reports': { args: [input: HtmlReportInput]; output: PublicationReportCalculation };
};
export type SemanticComputationMethod = keyof SemanticComputationMethods;
export const SEMANTIC_COMPUTATION_METHODS = ['instance-rdf', 'shared-instance-rdf', 'dcat-validation', 'official-dcat-validation', 'composed-instance-rdf', 'publication-reports'] as const;
export type SemanticComputationSelection = { [M in SemanticComputationMethod]: { method: M; args: SemanticComputationMethods[M]['args'] } }[SemanticComputationMethod];
export type SemanticComputationRequest = SemanticComputationSelection & {
  protocol: typeof SEMANTIC_COMPUTATION_PROTOCOL; requestId: string; type: 'run'; runtime: OwnedComputationRuntime;
};
export type SemanticComputationResult = { [M in SemanticComputationMethod]: { method: M; output: SemanticComputationMethods[M]['output'] } }[SemanticComputationMethod];

export const SEMANTIC_ADMISSION_LIMITS = { active: 1, waiting: 8, waitingMs: 30000, heapMb: OWNED_COMPUTATION_LIMITS.heapMb } as const;
export type SemanticAdmissionCode = 'semantic-computation-queue-full' | 'semantic-computation-queue-timeout';
export class SemanticComputationAdmissionError extends Error {
  readonly status = 503;
  constructor(public readonly code: SemanticAdmissionCode) {
    super(code === 'semantic-computation-queue-full'
      ? 'Semantic calculation capacity is full. Reload the current job and operation history before submitting another action.'
      : 'The semantic calculation expired while waiting. Reload the current job and operation history before submitting another action.');
  }
}
export type SemanticComputationProcess = {
  requestId: string; pid: number; phase: 'spawned' | 'running' | 'exited'; startedAt: string; readyAt?: string;
  exitedAt?: string; exitCode?: number | null; signal?: string | null;
};
type SemanticAdmissionTask = { id: string; method: SemanticComputationMethod; enqueuedAt: string; startedAt: string; process: SemanticComputationProcess | null };
export type SemanticComputationQueueStatus = {
  schemaVersion: 'sodpub-semantic-admission-1'; observedAt: string; controllerId: string; coreSha256: string; parentPid: number;
  limits: typeof SEMANTIC_ADMISSION_LIMITS; queued: number; oldestQueuedAt: string | null; active: SemanticAdmissionTask | null;
  counters: { submitted: number; started: number; succeeded: number; failed: number; rejected: number };
  lastCompletion: { id: string; method: SemanticComputationMethod; finishedAt: string; outcome: 'succeeded' | 'failed'; process: SemanticComputationProcess | null } | null;
  lastRejection: { method: SemanticComputationMethod; at: string; code: SemanticAdmissionCode } | null;
};
const queueObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const queueUuid = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
const queueTime = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value));
const queueInteger = (value: unknown, minimum = 0) => Number.isSafeInteger(value) && Number(value) >= minimum;
const queueMethod = (value: unknown) => typeof value === 'string' && SEMANTIC_COMPUTATION_METHODS.includes(value as SemanticComputationMethod);
function queueProcess(value: unknown): boolean {
  if (value === null) return true;
  if (!queueObject(value) || !queueUuid(value.requestId) || !queueInteger(value.pid, 1) || !queueTime(value.startedAt)
    || (value.phase !== 'spawned' && value.phase !== 'running' && value.phase !== 'exited')
    || Object.keys(value).some(key => !['requestId','pid','phase','startedAt','readyAt','exitedAt','exitCode','signal'].includes(key))
    || value.readyAt !== undefined && !queueTime(value.readyAt)) return false;
  if (value.phase === 'running' && !queueTime(value.readyAt) || value.phase === 'spawned' && value.readyAt !== undefined) return false;
  return value.phase === 'exited'
    ? queueTime(value.exitedAt) && (value.exitCode === null || Number.isSafeInteger(value.exitCode))
      && (value.signal === null || typeof value.signal === 'string' && /^[A-Z0-9]{1,32}$/.test(value.signal))
    : value.exitedAt === undefined && value.exitCode === undefined && value.signal === undefined;
}
/** Public queue metadata only; actual process liveness and dataset success remain separate observations. */
export function isSemanticComputationQueueStatus(value: unknown): value is SemanticComputationQueueStatus {
  const limits = queueObject(value) && queueObject(value.limits) ? value.limits : null;
  if (!queueObject(value) || value.schemaVersion !== 'sodpub-semantic-admission-1' || !queueTime(value.observedAt)
    || !queueUuid(value.controllerId) || typeof value.coreSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(value.coreSha256) || !queueInteger(value.parentPid, 1)
    || !limits || Object.entries(SEMANTIC_ADMISSION_LIMITS).some(([key, expected]) => limits[key] !== expected)
    || !queueInteger(value.queued) || Number(value.queued) > SEMANTIC_ADMISSION_LIMITS.waiting
    || (value.queued === 0 ? value.oldestQueuedAt !== null : !queueTime(value.oldestQueuedAt)) || !queueObject(value.counters)) return false;
  const counters = value.counters;
  if (['submitted','started','succeeded','failed','rejected'].some(key => !queueInteger(counters[key]))) return false;
  if (value.active !== null && (!queueObject(value.active) || !queueUuid(value.active.id) || !queueMethod(value.active.method)
    || !queueTime(value.active.enqueuedAt) || !queueTime(value.active.startedAt) || !queueProcess(value.active.process))) return false;
  if (Number(counters.started) !== Number(counters.succeeded) + Number(counters.failed) + (value.active === null ? 0 : 1)
    || Number(counters.submitted) !== Number(counters.started) + Number(value.queued) + Number(counters.rejected)) return false;
  if (value.lastCompletion !== null && (!queueObject(value.lastCompletion) || !queueUuid(value.lastCompletion.id) || !queueMethod(value.lastCompletion.method)
    || !queueTime(value.lastCompletion.finishedAt) || (value.lastCompletion.outcome !== 'succeeded' && value.lastCompletion.outcome !== 'failed') || !queueProcess(value.lastCompletion.process))) return false;
  return value.lastRejection === null || queueObject(value.lastRejection) && queueMethod(value.lastRejection.method) && queueTime(value.lastRejection.at)
    && (value.lastRejection.code === 'semantic-computation-queue-full' || value.lastRejection.code === 'semantic-computation-queue-timeout');
}
