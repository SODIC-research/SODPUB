import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { Zeebe } from "@camunda8/sdk";
import { SODPUB_ZEEBE_PROCESS_ID, SODPUB_ZEEBE_START_MESSAGE, SODPUB_ZEEBE_REVIEW_MESSAGE, SODPUB_ZEEBE_TASK_TYPES,
  SODPUB_ZEEBE_STAGED_PROCESS_ID, SODPUB_ZEEBE_STAGED_START_MESSAGE, SODPUB_ZEEBE_STAGED_REVIEW_MESSAGE, SODPUB_ZEEBE_STEPS, SODPUB_ZEEBE_STAGED_TASK_TYPES, zeebeStepOperation, type ZeebePipelineStep,
  type ZeebeExecutionCommand, type ZeebeStageObservation, type ZeebeBridgeHeartbeat, type ZeebeCancellationObservation } from "@sodpub/core";

type Variables = { sodpubJobId: string; sodpubCorrelationToken: string };
class BridgeError extends Error {
  constructor(public readonly status: number) { super(`Execution bridge returned HTTP ${status}.`); }
}
const uuid = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9-]{36}$/.test(value);
const hash = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);

/** Versioned real broker activation; computation and mutation ownership stay in the API. */
export const startZeebeExecution = async () => {
  const token = process.env.SODPUB_WORKER_TOKEN;
  if (!token || token.length < 32 || token.length > 512 || token.trim() !== token) throw new Error("Set SODPUB_WORKER_TOKEN (32..512 characters) for real Zeebe execution.");
  const base = new URL(process.env.SODPUB_WORKER_API_URL ?? "http://localhost:8080");
  if (!["http:", "https:"].includes(base.protocol) || base.username || base.password || base.search || base.hash) throw new Error("Invalid SODPUB_WORKER_API_URL.");
  const endpoint = base.toString().replace(/\/$/, "") + "/internal/sodpub/zeebe";
  const models = await Promise.all([
    { name: 'sodpub-execution.bpmn', processId: SODPUB_ZEEBE_PROCESS_ID },
    { name: 'sodpub-execution-stages.bpmn', processId: SODPUB_ZEEBE_STAGED_PROCESS_ID }
  ].map(async model => ({ ...model, bytes: await readFile(fileURLToPath(new URL(`../../../infra/bpmn/${model.name}`, import.meta.url))) })));
  const abort = new AbortController();
  const client = new Zeebe.ZeebeGrpcClient({ config: { zeebeGrpcSettings: { ZEEBE_GRPC_CLIENT_RETRY: false } } });
  let stopping = false;
  const request = async <T>(route: string, body?: unknown): Promise<T> => {
    const response = await fetch(endpoint + route, {
      method: body === undefined ? "GET" : "POST", redirect: "error", cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.any([abort.signal, AbortSignal.timeout(15000)])
    });
    if (!response.ok) { await response.body?.cancel(); throw new BridgeError(response.status); }
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  };
  const subscriptions: Array<{ operation: 'prepare' | 'complete'; processId: string; taskType: string; task?: ZeebePipelineStep }> = [
    ...(['prepare', 'complete'] as const).map(operation => ({ operation, processId: SODPUB_ZEEBE_PROCESS_ID, taskType: SODPUB_ZEEBE_TASK_TYPES[operation] })),
    ...SODPUB_ZEEBE_STEPS.map(task => ({ task, operation: zeebeStepOperation(task), processId: SODPUB_ZEEBE_STAGED_PROCESS_ID, taskType: SODPUB_ZEEBE_STAGED_TASK_TYPES[task] }))
  ];
  for (const { operation, processId, taskType, task } of subscriptions) {
    client.createWorker<Variables, Record<string, never>, Record<string, string>>({
      taskType, maxJobsToActivate: task ? 4 : 8,
      timeout: Zeebe.Duration.seconds.of(120), pollInterval: 1000,
      fetchVariable: ["sodpubJobId", "sodpubCorrelationToken"],
      taskHandler: async job => {
        if (job.bpmnProcessId !== processId || !uuid(job.variables.sodpubJobId) || !uuid(job.variables.sodpubCorrelationToken)) {
          return job.fail({ errorMessage: "Unsupported SODPUB process or missing correlation variables.", retries: 0 });
        }
        const activation = { operation, ...(task ? { task } : {}), bpmnProcessId: processId, correlationToken: job.variables.sodpubCorrelationToken,
          processInstanceKey: job.processInstanceKey, jobKey: job.key };
        let lastExtension = Date.now();
        try {
          while (!stopping) {
            const result = await request<ZeebeStageObservation>(`/jobs/${job.variables.sodpubJobId}/activate`, activation);
            if (result.jobId !== job.variables.sodpubJobId || result.operation !== operation || result.task !== task || !["running", "ready", "failed", "paused", "cancelled"].includes(result.status) || !hash(result.sourceSha256)) throw new Error("Invalid stage response.");
            if (result.status === "cancelled") return job.forward();
            if (result.status === "paused") return job.fail({ errorMessage: "SODPUB stage is paused. Explicitly resume in the workbench.", retries: 1, retryBackOff: 30000 });
            if (result.status === "ready") {
              if (task && !hash(result.receiptSha256)) throw new Error('Missing task receipt.');
              if (operation === 'complete' && !hash(result.submissionSha256)) throw new Error('Missing review receipt.');
              if ((task === 'report' || !task && operation === 'complete') && !hash(result.packageSha256)) throw new Error('Missing initial package receipt.');
              // Success is emitted only after the API persisted this stage's result.
              // Redelivery observes that receipt; it does not regenerate output.
              const variables: Record<string, string> = operation === 'prepare' ? { sodpubSourceSha256: result.sourceSha256 } : { sodpubSubmissionSha256: result.submissionSha256! };
              if (result.packageSha256) variables.sodpubInitialPackageSha256 = result.packageSha256;
              if (task) variables[`sodpub${task[0].toUpperCase()}${task.slice(1)}ReceiptSha256`] = result.receiptSha256!;
              const acknowledgement = await job.complete(variables);
              // A lost observation after broker success remains unknown locally.
              // Never fail an already acknowledged broker task because of it.
              await request(`/jobs/${job.variables.sodpubJobId}/acknowledge`, activation).catch(() => {
                if (!stopping) console.error(JSON.stringify({ service: "@sodpub/worker", event: "task-acknowledgement-observation-unavailable", jobId: job.variables.sodpubJobId, operation, task }));
              });
              return acknowledgement;
            }
            if (result.status === "failed") {
              // Broker retries merely re-observe the failed API state. They never
              // authorize a new computation; that requires SODPUB's checked retry.
              return job.fail({ errorMessage: "SODPUB stage is stopped. Inspect and explicitly retry in the workbench.", retries: 1, retryBackOff: 30000 });
            }
            if (Date.now() - lastExtension > 30000) {
              await client.updateJobTimeout({ jobKey: job.key, timeout: 120000 });
              lastExtension = Date.now();
            }
            await delay(2500, undefined, { signal: abort.signal });
          }
          return job.forward();
        } catch (error) {
          if (stopping) return job.forward();
          const permanent = error instanceof BridgeError && [400, 404, 409].includes(error.status);
          return job.fail({ errorMessage: permanent ? "Activation rejected by retained SODPUB binding. Inspect this broker task."
            : "SODPUB bridge unavailable or broker acknowledgement uncertain. Retained stage result will be checked again.",
            retries: permanent ? 0 : 1, retryBackOff: 15000 });
        }
      }
    });
  }
  let deployed = false;
  let cursor: string | null = null;
  const loop = (async () => {
    while (!stopping) {
      let broker: ZeebeBridgeHeartbeat["broker"] = "down";
      try {
        await client.topology();
        broker = "up";
        if (!deployed) {
          for (const model of models) await client.deployResource({ name: model.name, process: model.bytes });
          deployed = true;
          console.log(JSON.stringify({ service: "@sodpub/worker", mode: "zeebe", processIds: models.map(model => model.processId), event: "execution-models-deployed" }));
        }
        const page: { commands: ZeebeExecutionCommand[]; nextCursor: string | null } = await request("/commands" + (cursor ? `?after=${encodeURIComponent(cursor)}` : ""));
        if (!Array.isArray(page.commands) || page.commands.length > 100 || (page.nextCursor !== null && !uuid(page.nextCursor))) throw new Error("Invalid command page.");
        for (const command of page.commands) {
          if (command.kind === "cancel") {
            if (!uuid(command.jobId) || !uuid(command.requestId) || !uuid(command.correlationToken) || !/^[1-9][0-9]{0,18}$/.test(command.processInstanceKey)) throw new Error("Invalid cancellation command.");
            let outcome: ZeebeCancellationObservation["outcome"] = "cancelled";
            try { await client.cancelProcessInstance(command.processInstanceKey); }
            catch (error) {
              if ((error as { code?: unknown })?.code !== 5) throw error;
              // NOT_FOUND does not distinguish earlier cancellation/completion.
              outcome = "not_found";
            }
            await request(`/jobs/${command.jobId}/cancellation`, { requestId: command.requestId, processInstanceKey: command.processInstanceKey,
              correlationToken: command.correlationToken, outcome } satisfies ZeebeCancellationObservation);
            continue;
          }
          if (command.kind !== "message" || !uuid(command.jobId) || ![SODPUB_ZEEBE_START_MESSAGE, SODPUB_ZEEBE_REVIEW_MESSAGE, SODPUB_ZEEBE_STAGED_START_MESSAGE, SODPUB_ZEEBE_STAGED_REVIEW_MESSAGE].some(name => name === command.name) ||
            ![0, 300000].includes(command.timeToLive) || typeof command.correlationKey !== "string" || typeof command.messageId !== "string") throw new Error("Invalid broker command.");
          try {
            await client.publishMessage({ name: command.name, correlationKey: command.correlationKey, messageId: command.messageId,
              timeToLive: Zeebe.Duration.milliseconds.of(command.timeToLive), variables: command.variables });
          } catch (error) {
            // ALREADY_EXISTS is expected when the same retained review message
            // is still buffered. It is not a broker outage or correlation proof.
            if ((error as { code?: unknown })?.code !== 6) throw error;
          }
        }
        cursor = page.nextCursor;
        await request("/heartbeat", { broker, control: "ready" } satisfies ZeebeBridgeHeartbeat);
      } catch (error) {
        if (!stopping) {
          deployed = false;
          console.error(JSON.stringify({ service: "@sodpub/worker", mode: "zeebe", event: "bridge-cycle-unavailable",
            httpStatus: error instanceof BridgeError ? error.status : undefined }));
          await request("/heartbeat", { broker, control: "error" } satisfies ZeebeBridgeHeartbeat).catch(() => undefined);
        }
      }
      try { await delay(cursor ? 250 : 5000, undefined, { signal: abort.signal }); } catch { break; }
    }
  })();
  const close = async () => {
    if (stopping) return;
    stopping = true; abort.abort();
    await client.close(10000); await loop;
  };
  process.once("SIGTERM", () => { void close(); });
  process.once("SIGINT", () => { void close(); });
  return { close };
};
