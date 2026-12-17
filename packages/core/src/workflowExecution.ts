/** Initial execution lifecycle and optional real Zeebe adapter wire contracts. */
export const EXECUTION_QUIESCENCE_PROTOCOL = 'sodpub-execution-quiescence-1' as const;
export type ExecutionQuiescence = {
  schemaVersion: typeof EXECUTION_QUIESCENCE_PROTOCOL; jobId: string; operation: 'prepare' | 'complete';
  implementation: string; sourceSha256: string; attempt: number; quiescedAttempts: number; stoppedAt: string; computationRequestId?: string;
};
export function isExecutionQuiescence(value: unknown): value is ExecutionQuiescence {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  const uuid = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
  const hash = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
  return item.schemaVersion === EXECUTION_QUIESCENCE_PROTOCOL && uuid(item.jobId)
    && (item.operation === 'prepare' || item.operation === 'complete') && hash(item.implementation) && hash(item.sourceSha256)
    && Number.isSafeInteger(item.attempt) && Number(item.attempt) >= 0
    && Number.isSafeInteger(item.quiescedAttempts) && Number(item.quiescedAttempts) >= 0 && Number(item.quiescedAttempts) <= Number(item.attempt)
    && typeof item.stoppedAt === 'string' && Number.isFinite(Date.parse(item.stoppedAt))
    && (item.computationRequestId === undefined || uuid(item.computationRequestId))
    && Object.keys(item).every(key => ['schemaVersion','jobId','operation','implementation','sourceSha256','attempt','quiescedAttempts','stoppedAt','computationRequestId'].includes(key));
}

export const SODPUB_ZEEBE_PROCESS_ID = "sodpub_reviewed_pipeline_v1";
export const SODPUB_ZEEBE_START_MESSAGE = "sodpub.pipeline.start.v1";
export const SODPUB_ZEEBE_REVIEW_MESSAGE = "sodpub.pipeline.reviewed.v1";
export const SODPUB_ZEEBE_TASK_TYPES = { prepare: "sodpub.pipeline.prepare.v1", complete: "sodpub.pipeline.complete.v1" } as const;
export const SODPUB_ZEEBE_STAGED_PROCESS_ID = 'sodpub_reviewed_pipeline_v2' as const;
export const SODPUB_ZEEBE_STAGED_START_MESSAGE = 'sodpub.pipeline.start.v2' as const;
export const SODPUB_ZEEBE_STAGED_REVIEW_MESSAGE = 'sodpub.pipeline.reviewed.v2' as const;
export const SODPUB_ZEEBE_STEPS = ['precheck', 'profile', 'validate', 'suggest', 'improve', 'metadata', 'provenance', 'report'] as const;
export type ZeebePipelineStep = typeof SODPUB_ZEEBE_STEPS[number];
export const SODPUB_ZEEBE_STAGED_TASK_TYPES = Object.fromEntries(SODPUB_ZEEBE_STEPS.map(step => [step, `sodpub.pipeline.${step}.v2`])) as Record<ZeebePipelineStep, string>;
export const zeebeStepOperation = (step: ZeebePipelineStep): 'prepare' | 'complete' => SODPUB_ZEEBE_STEPS.indexOf(step) < 4 ? 'prepare' : 'complete';
export type ZeebeTaskObservation = { task: ZeebePipelineStep; jobKey: string | null; receiptSha256: string | null; acknowledgedAt: string | null };
export function isZeebeTaskObservations(value: unknown): value is ZeebeTaskObservation[] {
  if (!Array.isArray(value) || value.length !== SODPUB_ZEEBE_STEPS.length) return false;
  let unbound = false; const keys = new Set<string>();
  for (const [index, item] of value.entries()) {
    if (!item || typeof item !== 'object' || item.task !== SODPUB_ZEEBE_STEPS[index]
      || !(item.jobKey === null || typeof item.jobKey === 'string' && /^[1-9][0-9]{0,18}$/.test(item.jobKey) && BigInt(item.jobKey) <= 9223372036854775807n)
      || !(item.receiptSha256 === null || typeof item.receiptSha256 === 'string' && /^[a-f0-9]{64}$/.test(item.receiptSha256))
      || !(item.acknowledgedAt === null || typeof item.acknowledgedAt === 'string' && Number.isFinite(Date.parse(item.acknowledgedAt)))
      || item.receiptSha256 && !item.jobKey || item.acknowledgedAt && !item.receiptSha256) return false;
    if (!item.jobKey) unbound = true;
    else {
      if (unbound || keys.has(item.jobKey) || index > 0 && !value[index - 1].receiptSha256) return false;
      keys.add(item.jobKey);
    }
  }
  return true;
}
export type ZeebeBridgeHeartbeat = { broker: "up" | "down"; control: "ready" | "error" };
export type ZeebeMessageCommand = {
  kind: "message";
  jobId: string; name: string; correlationKey: string; messageId: string;
  /** Milliseconds, converted explicitly into the SDK duration type. */
  timeToLive: number; variables: Record<string, string>;
};
export type ZeebeCancellationCommand = {
  kind: "cancel"; jobId: string; requestId: string; processInstanceKey: string; correlationToken: string;
};
export type ZeebeExecutionCommand = ZeebeMessageCommand | ZeebeCancellationCommand;
export type ZeebeCancellationObservation = {
  requestId: string; processInstanceKey: string; correlationToken: string; outcome: "cancelled" | "not_found";
};
export type ZeebeStageObservation = {
  jobId: string; operation: "prepare" | "complete"; status: "running" | "ready" | "failed" | "paused" | "cancelled";
  phase: string; sourceSha256: string; submissionSha256?: string; packageSha256?: string;
  task?: ZeebePipelineStep; receiptSha256?: string;
};
