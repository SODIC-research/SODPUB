import { randomUUID } from "node:crypto";
import { SODPUB_ZEEBE_PROCESS_ID, SODPUB_ZEEBE_START_MESSAGE, SODPUB_ZEEBE_REVIEW_MESSAGE,
  SODPUB_ZEEBE_STAGED_PROCESS_ID, SODPUB_ZEEBE_STAGED_START_MESSAGE, SODPUB_ZEEBE_STAGED_REVIEW_MESSAGE, SODPUB_ZEEBE_STEPS, zeebeStepOperation, type ZeebePipelineStep } from "@sodpub/core";

/** Broker values are decimal strings: converting Zeebe keys to JS numbers loses precision. */
export const isZeebeKey = (value: unknown): value is string => typeof value === "string" && /^[1-9][0-9]{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n;
export const zeebeProcessId = SODPUB_ZEEBE_PROCESS_ID;
export const zeebeStartMessage = SODPUB_ZEEBE_START_MESSAGE;
export const zeebeReviewMessage = SODPUB_ZEEBE_REVIEW_MESSAGE;
export type ZeebeBinding = {
  protocol: "sodpub-zeebe-1" | 'sodpub-zeebe-2';
  correlationToken: string;
  processInstanceKey?: string;
  prepareJobKey?: string;
  completeJobKey?: string;
  prepareAcknowledgedAt?: string;
  completeAcknowledgedAt?: string;
  activeTask?: ZeebePipelineStep;
  tasks?: Partial<Record<ZeebePipelineStep, { jobKey: string; receiptSha256?: string; acknowledgedAt?: string }>>;
  cancellation?: { requestId: string; observedAt: string; outcome: "cancelled" | "not_found" };
};
export type ZeebeActivation = {
  operation: "prepare" | "complete";
  correlationToken: string;
  processInstanceKey: string;
  jobKey: string;
  bpmnProcessId: typeof zeebeProcessId | typeof SODPUB_ZEEBE_STAGED_PROCESS_ID;
  task?: ZeebePipelineStep;
};
const token = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
export const validZeebeBinding = (value: unknown): value is ZeebeBinding => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const binding = value as ZeebeBinding;
  const staged = binding.protocol === 'sodpub-zeebe-2';
  if (staged) {
    if (!binding.tasks || typeof binding.tasks !== 'object' || Array.isArray(binding.tasks) || Object.keys(binding.tasks).some(key => !(SODPUB_ZEEBE_STEPS as readonly string[]).includes(key))) return false;
    const bound = SODPUB_ZEEBE_STEPS.filter(step => binding.tasks![step]);
    if (bound.length !== Object.keys(binding.tasks).length || new Set(bound.map(step => binding.tasks![step]!.jobKey)).size !== bound.length
      || bound.some((step, index) => step !== SODPUB_ZEEBE_STEPS[index]) || binding.activeTask !== bound.at(-1)
      || binding.prepareJobKey !== binding.tasks.precheck?.jobKey || binding.completeJobKey !== binding.tasks.report?.jobKey) return false;
    for (const [index, step] of bound.entries()) {
      const task = binding.tasks[step]!;
      if (Object.keys(task).some(key => !['jobKey', 'receiptSha256', 'acknowledgedAt'].includes(key)) || !isZeebeKey(task.jobKey)
        || index > 0 && !binding.tasks[bound[index - 1]]!.receiptSha256
        || task.receiptSha256 !== undefined && (typeof task.receiptSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(task.receiptSha256))
        || task.acknowledgedAt !== undefined && (!task.receiptSha256 || typeof task.acknowledgedAt !== 'string' || !Number.isFinite(Date.parse(task.acknowledgedAt)))) return false;
    }
  } else if (binding.activeTask !== undefined || binding.tasks !== undefined) return false;
  return (binding.protocol === "sodpub-zeebe-1" || staged) && token(binding.correlationToken) &&
    [binding.processInstanceKey, binding.prepareJobKey, binding.completeJobKey].every(key => key === undefined || isZeebeKey(key)) &&
    (!(binding.prepareJobKey || binding.completeJobKey) || Boolean(binding.processInstanceKey)) &&
    (!binding.completeJobKey || Boolean(binding.prepareJobKey)) &&
    [binding.prepareAcknowledgedAt, binding.completeAcknowledgedAt].every(at => at === undefined || (typeof at === "string" && Number.isFinite(Date.parse(at)))) &&
    (!binding.prepareAcknowledgedAt || Boolean(binding.prepareJobKey)) && (!binding.completeAcknowledgedAt || Boolean(binding.completeJobKey)) &&
    (binding.cancellation === undefined || (Boolean(binding.processInstanceKey) && Boolean(binding.cancellation) && token(binding.cancellation.requestId) &&
      typeof binding.cancellation.observedAt === "string" && Number.isFinite(Date.parse(binding.cancellation.observedAt)) && ["cancelled", "not_found"].includes(binding.cancellation.outcome)));
};
export const parseZeebeActivation = (body: unknown): ZeebeActivation | undefined => {
  if (!body || typeof body !== "object" || Array.isArray(body)) return;
  const activation = body as ZeebeActivation;
  if (!["prepare", "complete"].includes(activation.operation) || !token(activation.correlationToken) ||
    !isZeebeKey(activation.processInstanceKey) || !isZeebeKey(activation.jobKey)) return;
  if (activation.bpmnProcessId === SODPUB_ZEEBE_STAGED_PROCESS_ID) {
    if (!activation.task || !SODPUB_ZEEBE_STEPS.includes(activation.task) || activation.operation !== zeebeStepOperation(activation.task)) return;
  } else if (activation.bpmnProcessId !== zeebeProcessId || activation.task !== undefined) return;
  return activation;
};
export const newZeebeBinding = (): ZeebeBinding => ({ protocol: 'sodpub-zeebe-2', correlationToken: randomUUID(), tasks: {} });
export const zeebeBindingProcess = (binding: ZeebeBinding) => binding.protocol === 'sodpub-zeebe-2' ? SODPUB_ZEEBE_STAGED_PROCESS_ID : zeebeProcessId;
export const zeebeBindingMessages = (binding: ZeebeBinding) => binding.protocol === 'sodpub-zeebe-2'
  ? { start: SODPUB_ZEEBE_STAGED_START_MESSAGE, review: SODPUB_ZEEBE_STAGED_REVIEW_MESSAGE }
  : { start: zeebeStartMessage, review: zeebeReviewMessage };
export const readExecutionEngine = () => {
  const engine = process.env.SODPUB_EXECUTION_ENGINE ?? "local";
  if (engine !== "local" && engine !== "zeebe") throw new Error("SODPUB_EXECUTION_ENGINE must be local or zeebe.");
  return engine;
};
