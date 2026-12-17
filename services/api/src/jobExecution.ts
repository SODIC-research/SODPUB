import { INITIAL_COMPUTATION_PROTOCOL, runInitialComputation, isInitialComputationObservation, initialComputationStatus, type InitialComputationObservation, type InitialComputationInput } from '@sodpub/core';
import { EXECUTION_QUIESCENCE_PROTOCOL, isExecutionQuiescence, type ExecutionQuiescence } from '@sodpub/core';
import {isEvidenceProfile,effectiveEvidenceProfile,type EvidenceProfileId} from '@sodpub/core';
import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, readFile, readdir, realpath, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  applyReviewDecisions, completePipelineAfterReview, createPipelinePaths, CsvInputError,
  listManifests, loadManifest, parseCsvFile, prepareImprovement, readJson,
  ReviewValidationError, runInitialPipeline, SODPUB_VERSION, unattendedReviewDecision,
  validateReviewDecisions, type ChangeSuggestion, type ReviewDecision,
  type RunLogEntry, type SodpubJobManifest, type PipelineExecutionContext, type ZeebeExecutionCommand, type ZeebeStageObservation, type ZeebeBridgeHeartbeat
} from "@sodpub/core";
import { PREPARATION_PROTOCOL, runStagedPreparation, inspectPreparationSteps, isPreparationObservation, type PreparationObservation } from '@sodpub/core';
import { COMPLETION_PROTOCOL, inspectCompletionSteps, isCompletionObservation, type CompletionObservation } from '@sodpub/core';
import { FINALIZATION_PROTOCOL, inspectPipelineFinalization, verifiedInitialArchive, isFinalizationObservation, type FinalizationObservation } from '@sodpub/core';
import { WRITER_CHECKPOINT_PROTOCOL, inspectWriterCheckpoints, isWriterCheckpointObservation, type WriterCheckpointObservation } from '@sodpub/core';
import { runPreparationStep, finishStagedPreparation, runCompletionStep, SODPUB_ZEEBE_STEPS, zeebeStepOperation, type ZeebePipelineStep, type PreparationStep, type CompletionStep } from '@sodpub/core';
import { newZeebeBinding, parseZeebeActivation, isZeebeKey, validZeebeBinding, zeebeProcessId, zeebeBindingProcess, zeebeBindingMessages, type ZeebeBinding, type ZeebeActivation } from "./zeebeExecution.js";
import { writeDurableJson } from "./durableJson.js";
import { createInitialExecutionMonitor } from './initialExecutionMonitor.js';
import { withMetadataLock } from "./metadataMutation.js";
import { CSV_REVIEW_LIMITS, nativeStartUuid, preservationHash, type PreservationProof } from '@sodpub/core';
import { runtimeJson } from './nodeRuntimeFiles.js';
import { appendExecutionControl, controlDigest, ExecutionInterrupted, newControlEpoch, parseExecutionControlInput, readExecutionControls, type ControlSnapshot, type ExecutionControlAction } from "./executionControl.js";

export type ExecutionAudit = {
  upsertJob(manifest: SodpubJobManifest): Promise<unknown>;
  recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown>;
  recordReviewDecisions(jobId: string, decisions: ReviewDecision[], origin?: "automatic" | "submitted" | "unspecified"): Promise<unknown>;
};

export type JobReviewWorkspaceBinding = { workspaceId: string; requestId: string; requestSha256: string; sourceRevision: string; journalRevision: string; decisionsSha256: string };
export type BoundReviewSubmission = { suggestions: PreservationProof; workspace: JobReviewWorkspaceBinding; beforeSeal: () => Promise<void> };
type Phase = "queued" | "executing" | "awaiting_review" | "completed" | "failed" | "paused" | "cancelled";
type ExecutionState = {
  schemaVersion: "sodpub-local-execution-1";
  jobId: string;
  operation: "prepare" | "complete";
  phase: Phase;
  implementation: string;
  sourceSha256: string;
  preparedFiles?: Record<string, string>;
  submissionSha256?: string;
  decisionCount?: number;
  title: string;
  description: string;
  delimiter?: string;
  autoApprove: boolean;
  evidenceProfile?:EvidenceProfileId;
  computationProtocol?: typeof INITIAL_COMPUTATION_PROTOCOL;
  computationObservation?: InitialComputationObservation;
  quiescence?: ExecutionQuiescence;
  legacyPreparation?: boolean;
  preparationProtocol?: typeof PREPARATION_PROTOCOL;
  preparationObservation?: PreparationObservation;
  completionProtocol?: typeof COMPLETION_PROTOCOL;
  completionObservation?: CompletionObservation;
  finalizationProtocol?: typeof FINALIZATION_PROTOCOL;
  finalizationObservation?: FinalizationObservation;
  writerProtocol?: typeof WRITER_CHECKPOINT_PROTOCOL;
  writerObservation?: WriterCheckpointObservation;
  zeebe?: ZeebeBinding;
  controlEpoch?: string;
  appliedControlId?: string;
  resumePhase?: "queued" | "awaiting_review";
  attempt: number;
  quiescedAttempts?: number;
  createdAt: string;
  updatedAt: string;
  progress?: RunLogEntry;
  history: Array<{ timestamp: string; event: string; attempt: number }>;
  error?: string;
  errorStatus?: number;
  packageSha256?: string;
};
export class JobExecutionError extends Error {
  constructor(message: string, public readonly status = 409) { super(message); }
}
/** Internal cooperative shutdown, distinct from a requested pause/cancellation or computational failure. */
class ExecutionQuiesced extends Error {
  constructor() { super('API shutdown requested at a computation checkpoint.'); }
}
// Preserve the actual attempt number; only confirmed orderly stops earn a recovery-budget credit.
const recoveryLimitReached = (state: ExecutionState) => state.attempt - (state.quiescedAttempts ?? 0) >= 3;
const digest = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");
const sha256File = async (file: string) => {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
};
const isMissing = (error: unknown) => (error as NodeJS.ErrnoException).code === "ENOENT";
const validHash = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const validTime = (value: unknown): value is string => typeof value === "string" && Number.isFinite(Date.parse(value));
const maxJournalBytes = 4 * 1024 * 1024;
const maxSubmissionBytes = CSV_REVIEW_LIMITS.submissionBytes;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
// Only immutable preparation inputs/receipts. quality-before.json is regenerated
// during completion and can be truncated by an interrupted write; it is not an input.
const preparedNames = ["provenance/suggestions.json", "provenance/csv-dialect.json", "provenance/bpmn-run-log-initial.json"];

export const writeExecutionJson = writeDurableJson;

/** A single API process owns this queue and its data directory. This is not a distributed lease. */
export const createJobExecutor = (deps: { dataDir: string; audit: ExecutionAudit; engine?: "local" | "zeebe"; workerEnabled?: boolean }) => {
  const queue: string[] = [];
  const computationControllerId = randomUUID();
  const zeebeJobs = new Set<string>();
  const pendingZeebeJobs = new Set<string>();
  const pausedJobs = new Set<string>();
  const cancelledJobs = new Set<string>();
  const controlTasks = new Set<Promise<void>>();
  let workerHeartbeat: ({ at: string } & ZeebeBridgeHeartbeat) | undefined;
  const tickets = new Map<string, { done: Promise<void>; resolve: () => void }>();
  const storageErrors = new Map<string, Error>();
  let draining: Promise<void> | undefined;
  let shutdownFailure: Error | undefined;
  let closing = false;
  let activeJobId: string | undefined;
  let implementation = "", coreImplementation = "";
  let root = "";
  const paths = (jobId: string) => {
    if (!uuid.test(jobId)) throw new JobExecutionError("Invalid job identifier.", 400);
    return createPipelinePaths(deps.dataDir, jobId);
  };
  // Refuse links/junctions in existing job trees before pipeline writes, including
  // descendants that an interrupted attempt may already have created.
  const checkTree = async (directory: string): Promise<void> => {
    const info = await lstat(directory);
    if (info.isSymbolicLink()) throw new JobExecutionError("Linked job files are not supported.");
    if (info.isDirectory()) for (const entry of await readdir(directory)) await checkTree(path.join(directory, entry));
  };
  const jobRoot = async (jobId: string) => {
    paths(jobId);
    const directory = path.join(deps.dataDir, jobId);
    const actual = await realpath(directory);
    if (path.relative(root, actual) !== jobId || (await lstat(directory)).isSymbolicLink()) {
      throw new JobExecutionError("Job directory is outside the data directory.");
    }
    return directory;
  };
  const executionMonitor = createInitialExecutionMonitor({ dataDir: deps.dataDir, safeJobRoot: jobRoot,
    implementation: () => implementation, storageIssue: jobId => storageErrors.has(jobId),
    runtime: () => ({ accepting: !closing, activeJobId, queue: [...queue], tickets: new Set(tickets.keys()) }) });
  const removeInterruptedTemps = async (jobId: string) => {
    const directory = await jobRoot(jobId);
    const output = paths(jobId);
    const names: Array<[string, string]> = [
      [directory, "manifest.json"], [directory, "execution.json"], [directory, "review-submission.json"], [directory, "sodpub-output.zip"],
      [output.provenanceDir, "review-submission.json"], [path.join(output.jobDir, "release"), "public-release.zip"]
    ];
    for (const [parent, name] of names) {
      let entries;
      try { entries = await readdir(parent, { withFileTypes: true }); } catch (error) { if (isMissing(error)) continue; throw error; }
      for (const entry of entries) {
        if (entry.isFile() && entry.name.startsWith(`${name}.`) && entry.name.endsWith(".tmp") && uuid.test(entry.name.slice(name.length + 1, -4))) {
          await unlink(path.join(parent, entry.name));
        }
      }
    }
  };
  const statePath = async (jobId: string) => path.join(await jobRoot(jobId), "execution.json");
  const readStateFile = async (jobId: string) => {
    const file = await statePath(jobId);
    const info = await lstat(file).catch(async error => {
      if (isMissing(error)) {
        const finalization = await lstat(path.join(await jobRoot(jobId), 'finalization')).catch(failure => { if (isMissing(failure)) return null; throw failure; });
        if (finalization) throw new JobExecutionError('Managed finalization exists without its execution intent; legacy adoption is refused.');
        for (const name of ['preparation-stages', 'completion-stages']) {
          const evidence = await lstat(path.join(paths(jobId).provenanceDir, name)).catch(failure => { if (isMissing(failure)) return null; throw failure; });
          if (evidence) throw new JobExecutionError('Managed stage evidence exists without its execution journal. Restore the exact intent or create a new job; legacy adoption is refused.');
        }
      }
      throw error;
    });
    if (!info.isFile() || info.size > maxJournalBytes) throw new JobExecutionError("Invalid execution journal.");
    const raw = await readFile(file, "utf8");
    const state = JSON.parse(raw) as ExecutionState;
    if (!state || state.schemaVersion !== "sodpub-local-execution-1" || state.jobId !== jobId ||
      !["prepare", "complete"].includes(state.operation) ||
      !["queued", "executing", "awaiting_review", "completed", "failed", "paused", "cancelled"].includes(state.phase) ||
      (state.zeebe !== undefined && !validZeebeBinding(state.zeebe)) ||
      (state.preparationProtocol !== undefined && state.preparationProtocol !== PREPARATION_PROTOCOL) ||
      (state.completionProtocol !== undefined && (state.completionProtocol !== COMPLETION_PROTOCOL || state.preparationProtocol !== PREPARATION_PROTOCOL)) ||
      (state.finalizationProtocol !== undefined && (state.finalizationProtocol !== FINALIZATION_PROTOCOL || state.completionProtocol !== COMPLETION_PROTOCOL)) ||
      (state.writerProtocol !== undefined && (state.writerProtocol !== WRITER_CHECKPOINT_PROTOCOL || state.finalizationProtocol !== FINALIZATION_PROTOCOL)) ||
      (state.writerObservation !== undefined && (!state.writerProtocol || state.operation !== 'complete' || !isWriterCheckpointObservation(state.writerObservation)
        || state.writerObservation.jobId !== jobId || state.writerObservation.sourceSha256 !== state.sourceSha256 || state.writerObservation.implementation !== state.implementation
        || state.writerObservation.submissionSha256 !== state.submissionSha256 || state.writerObservation.completionHeadSha256 !== state.completionObservation?.headSha256)) ||
      (state.writerProtocol !== undefined && state.finalizationObservation?.generationSha256 && !state.writerObservation?.complete) ||
      (state.finalizationObservation !== undefined && (!state.finalizationProtocol || state.operation !== 'complete' || !isFinalizationObservation(state.finalizationObservation)
        || state.finalizationObservation.jobId !== jobId || state.finalizationObservation.sourceSha256 !== state.sourceSha256
        || state.finalizationObservation.implementation !== state.implementation || state.finalizationObservation.submissionSha256 !== state.submissionSha256
        || state.finalizationObservation.phase !== 'pending' && state.finalizationObservation.completionHeadSha256 !== state.completionObservation?.headSha256)) ||
      (state.phase === 'completed' && state.finalizationProtocol !== undefined && (state.finalizationObservation?.phase !== 'packaged' || state.finalizationObservation.initialArchiveSha256 !== state.packageSha256)) ||
      (state.completionObservation !== undefined && (!state.completionProtocol || state.operation !== 'complete' || !isCompletionObservation(state.completionObservation)
        || state.completionObservation.jobId !== jobId || state.completionObservation.sourceSha256 !== state.sourceSha256
        || state.completionObservation.implementation !== state.implementation || state.completionObservation.submissionSha256 !== state.submissionSha256
        || state.completionObservation.preparationHeadSha256 !== state.preparationObservation?.headSha256)) ||
      (state.preparationObservation !== undefined && (!state.preparationProtocol || !isPreparationObservation(state.preparationObservation)
        || state.preparationObservation.jobId !== jobId || state.preparationObservation.sourceSha256 !== state.sourceSha256 || state.preparationObservation.implementation !== state.implementation)) ||
      (state.controlEpoch !== undefined && !validHash(state.controlEpoch)) ||
      (state.appliedControlId !== undefined && !uuid.test(state.appliedControlId)) ||
      (state.resumePhase !== undefined && (state.phase !== "paused" || !["queued", "awaiting_review"].includes(state.resumePhase))) ||
      (state.phase === "paused" && (!state.resumePhase || !state.appliedControlId)) ||
      (state.phase === "cancelled" && !state.appliedControlId) ||
      (state.zeebe?.cancellation !== undefined && (state.phase !== "cancelled" || state.zeebe.cancellation.requestId !== state.appliedControlId)) ||
      !validHash(state.implementation) || !validHash(state.sourceSha256) ||
      typeof state.title !== "string" || typeof state.description !== "string" || typeof state.autoApprove !== "boolean" ||
      (state.evidenceProfile!==undefined&&!isEvidenceProfile(state.evidenceProfile)) ||
      (state.computationProtocol !== undefined && state.computationProtocol !== INITIAL_COMPUTATION_PROTOCOL) ||
      (state.computationProtocol !== undefined && state.legacyPreparation === true) ||
      (state.computationProtocol !== undefined && (state.preparationProtocol !== PREPARATION_PROTOCOL || state.completionProtocol !== COMPLETION_PROTOCOL || state.finalizationProtocol !== FINALIZATION_PROTOCOL || state.writerProtocol !== WRITER_CHECKPOINT_PROTOCOL)) ||
      (state.computationObservation !== undefined && (!state.computationProtocol || !isInitialComputationObservation(state.computationObservation) || state.computationObservation.jobId !== jobId)) ||
      (state.quiescence !== undefined && (!isExecutionQuiescence(state.quiescence) || state.phase !== 'queued'
        || state.quiescence.jobId !== jobId || state.quiescence.operation !== state.operation || state.quiescence.attempt !== state.attempt
        || state.quiescence.quiescedAttempts !== (state.quiescedAttempts ?? 0)
        || state.quiescence.implementation !== state.implementation || state.quiescence.sourceSha256 !== state.sourceSha256
        || state.quiescence.computationRequestId !== undefined && (state.computationObservation?.requestId !== state.quiescence.computationRequestId || state.computationObservation.phase !== 'exited'))) ||
      (state.quiescedAttempts !== undefined && (!Number.isSafeInteger(state.quiescedAttempts) || state.quiescedAttempts < 0 || state.quiescedAttempts > state.attempt)) ||
      (state.computationProtocol !== undefined && ['completed', 'awaiting_review'].includes(state.phase) && (!state.computationObservation || state.computationObservation.phase !== 'exited' || state.computationObservation.exitCode !== 0 || state.computationObservation.signal !== null
        || state.computationObservation.operation !== (state.phase === 'completed' ? 'complete' : 'prepare'))) ||
      (state.delimiter !== undefined && ![";", ",", "\t", "|"].includes(state.delimiter)) ||
      !validTime(state.createdAt) || !validTime(state.updatedAt) ||
      !Number.isSafeInteger(state.attempt) || state.attempt < 0 || !Array.isArray(state.history) || state.history.length > 100 ||
      state.history.some(entry => !entry || !validTime(entry.timestamp) || typeof entry.event !== "string" || !Number.isSafeInteger(entry.attempt) || entry.attempt < 0) ||
      (state.progress !== undefined && (!state.progress || typeof state.progress.step !== "string" || !validTime(state.progress.timestamp) || !["started", "completed", "failed"].includes(state.progress.status))) ||
      (state.preparedFiles !== undefined && (!state.preparedFiles || typeof state.preparedFiles !== "object" || preparedNames.some(name => !validHash(state.preparedFiles![name])))) ||
      (state.submissionSha256 !== undefined && !validHash(state.submissionSha256)) ||
      (state.zeebe !== undefined && state.phase === "completed" && !state.zeebe.completeJobKey) ||
      (state.decisionCount !== undefined && (!Number.isSafeInteger(state.decisionCount) || state.decisionCount < 0)) ||
      (state.phase === "completed" && (state.operation !== "complete" || !validHash(state.packageSha256) || !validHash(state.submissionSha256)))) {
      throw new JobExecutionError("Unsupported or damaged execution journal.");
    }
    for (const [name, protocol] of [['preparation-stages', state.preparationProtocol], ['completion-stages', state.completionProtocol]] as const) {
      if (!protocol) {
        const evidence = await lstat(path.join(paths(jobId).provenanceDir, name)).catch(error => { if (isMissing(error)) return null; throw error; });
        if (evidence) throw new JobExecutionError('Managed stage evidence cannot be treated as a legacy execution. Restore the exact intent or create a new job.');
      }
    }
    if (!state.finalizationProtocol && await lstat(path.join(await jobRoot(jobId), 'finalization')).then(() => true).catch(error => { if (isMissing(error)) return false; throw error; })) throw new JobExecutionError('Managed finalization cannot be treated as legacy execution.');
    if (!state.writerProtocol && await lstat(path.join(await jobRoot(jobId), 'writer-stages')).then(() => true).catch(error => { if (isMissing(error)) return false; throw error; })) throw new JobExecutionError('Managed writer checkpoints cannot be treated as legacy execution.');
    if (state.zeebe?.protocol === 'sodpub-zeebe-2') {
      if (!state.preparationProtocol || !state.completionProtocol || !state.finalizationProtocol) throw new JobExecutionError('Eight-task execution requires all managed handoff protocols.');
      const boundCount = Object.keys(state.zeebe.tasks!).length;
      if ((state.preparationObservation?.completedSteps.length ?? 0) > Math.min(4, boundCount)
        || (state.completionObservation?.completedSteps.length ?? 0) > Math.max(0, Math.min(3, boundCount - 4))) throw new JobExecutionError('Core observations exceed individually bound broker tasks.');
      for (const [index, task] of SODPUB_ZEEBE_STEPS.entries()) {
        const ready = state.zeebe.tasks?.[task]?.receiptSha256;
        const expected = index < 4 ? state.preparationObservation?.receiptSha256s[index] : index < 7 ? state.completionObservation?.receiptSha256s[index - 4] : state.finalizationObservation?.packageReceiptSha256;
        if (ready && ready !== expected) throw new JobExecutionError('Broker task receipt differs from retained core handoff.');
      }
      if (state.phase === 'completed' && !state.zeebe.tasks?.report?.receiptSha256) throw new JobExecutionError('Completed staged execution lacks its report-task receipt.');
    }
    return { state, revision: digest(raw) };
  };
  const readState = async (jobId: string) => {
    try {
      const snapshot = await readStateFile(jobId); executionMonitor.recordExecution(snapshot.state); return snapshot;
    } catch (error) { executionMonitor.recordJournalFailure(jobId, isMissing(error)); throw error; }
  };
  const persist = async (state: ExecutionState, event?: string) => {
    state.updatedAt = new Date().toISOString();
    if (event) state.history.push({ timestamp: state.updatedAt, event, attempt: state.attempt });
    state.history = state.history.slice(-100);
    await writeExecutionJson(await statePath(state.jobId), state);
    executionMonitor.recordExecution(state);
  };
  // The audit logger retains records locally and mirrors them asynchronously.
  // Audit storage errors must not relabel a completed package or discard an
  // acknowledged decision; the execution journal remains authoritative here.
  const audit = async (action: () => Promise<unknown>) => {
    try { await action(); } catch (error) { console.error("Execution audit delivery failed:", error); }
  };
  const updateManifest = async (jobId: string, patch: Partial<SodpubJobManifest>) => {
    const manifest = { ...await loadManifest(deps.dataDir, jobId), ...patch, updatedAt: new Date().toISOString() };
    await writeExecutionJson(path.join(await jobRoot(jobId), "manifest.json"), manifest);
    executionMonitor.recordManifest(manifest);
    await audit(() => deps.audit.upsertJob(manifest));
    await audit(() => deps.audit.recordEvent({ jobId, eventType: `job.status.${manifest.status}`, payload: { status: manifest.status, packagePath: manifest.packagePath ?? null } }));
    return manifest;
  };
  const controlLock = <T>(jobId: string, action: () => Promise<T>) => withMetadataLock(path.join(paths(jobId).jobDir, ".execution-control-lock"), action);
  const controls = async (jobId: string) => readExecutionControls(await jobRoot(jobId), jobId);
  const epochFor = (state: ExecutionState) => state.controlEpoch ?? controlDigest(JSON.stringify([state.jobId, state.createdAt, state.sourceSha256, state.implementation]));
  const pendingControl = (state: ExecutionState, snapshot: ControlSnapshot) => {
    const request = snapshot.latest;
    return request && request.epoch === epochFor(state) && request.id !== state.appliedControlId && !["completed", "cancelled"].includes(state.phase) &&
      !(state.phase === "failed" && request.action === "pause") ? request : undefined;
  };
  const removeQueued = (jobId: string) => {
    const index = queue.indexOf(jobId);
    if (index >= 0) queue.splice(index, 1);
    if (activeJobId !== jobId) { tickets.get(jobId)?.resolve(); tickets.delete(jobId); }
  };
  // Caller owns the job lock. Control writers take only the short control lock,
  // so a stop request does not wait for an entire computational stage.
  const applyControlHeld = async (state: ExecutionState, snapshot: ControlSnapshot) => {
    const request = pendingControl(state, snapshot);
    if (!request) return false;
    state.controlEpoch = epochFor(state);
    if (request.action === "pause") {
      if (state.phase === "failed") return false;
      state.resumePhase = state.phase === "awaiting_review" ? "awaiting_review" : "queued";
      state.phase = "paused";
    } else {
      state.phase = "cancelled"; delete state.resumePhase;
    }
    delete state.quiescence;
    state.appliedControlId = request.id;
    await persist(state, "control." + request.action + ".applied");
    if (state.phase === "paused") pausedJobs.add(state.jobId);
    else {
      pausedJobs.delete(state.jobId); cancelledJobs.add(state.jobId);
      if (!state.zeebe?.processInstanceKey) pendingZeebeJobs.delete(state.jobId);
    }
    try { await updateManifest(state.jobId, { status: state.phase, error: undefined }); }
    catch (error) { storageErrors.set(state.jobId, error instanceof Error ? error : new Error("Stopped manifest publication failed.")); }
    removeQueued(state.jobId);
    await audit(() => deps.audit.recordEvent({ jobId: state.jobId, eventType: "execution.control.applied", payload: {
      requestId: request.id, action: request.action, actor: request.actor, rationale: request.rationale, operation: state.operation } }));
    return true;
  };
  const applyPendingControl = (state: ExecutionState) => controlLock(state.jobId, async () => applyControlHeld(state, await controls(state.jobId)));
  const checkpoint = async (state: ExecutionState, allowQuiescence = true) => {
    if (await applyPendingControl(state)) throw new ExecutionInterrupted();
    if (closing && allowQuiescence && ['queued', 'executing'].includes(state.phase)) throw new ExecutionQuiesced();
  };
  const reconcileControl = (jobId: string) => {
    const task = withMetadataLock(paths(jobId).jobDir, async () => {
      const state = (await readState(jobId)).state;
      if (await applyPendingControl(state)) return;
      if (["paused", "cancelled", "awaiting_review"].includes(state.phase)) {
        const manifest = await loadManifest(deps.dataDir, jobId);
        if (manifest.status !== "completed" && manifest.status !== state.phase) {
          await updateManifest(jobId, { status: state.phase as "paused" | "cancelled" | "awaiting_review", csvDelimiter: state.delimiter, error: undefined });
          storageErrors.delete(jobId);
        }
      }
    })
      .catch(error => { storageErrors.set(jobId, error instanceof Error ? error : new Error("Control reconciliation failed.")); });
    controlTasks.add(task); void task.finally(() => controlTasks.delete(task));
  };
  const controlView = (state: ExecutionState, snapshot: ControlSnapshot) => {
    const request = snapshot.latest;
    const pending = pendingControl(state, snapshot);
    const status = !request ? "none" : state.appliedControlId === request.id ? "applied" : pending ? "requested"
      : ["completed", "failed"].includes(state.phase) ? "not_applied" : "superseded";
    return { epoch: epochFor(state), revision: snapshot.revision, pending: Boolean(pending), latest: request ? { ...request, status } : null,
      history: snapshot.document.requests.slice(-10),
      canPause: !pending && ["queued", "executing", "awaiting_review"].includes(state.phase),
      canCancel: !["completed", "cancelled"].includes(state.phase) && pending?.action !== "cancel",
      canResume: state.phase === "paused" && !pending && state.implementation === implementation,
      resumeBlockedReason: state.phase === "paused" && state.implementation !== implementation ? "Pipeline implementation changed. Create a new job." : undefined };
  };
  const requestControl = async (jobId: string, action: ExecutionControlAction, body: unknown) => {
    ensureOpen();
    const input = parseExecutionControlInput(body);
    if (!input) throw new JobExecutionError("Confirm with current epoch, controlRevision, actor (1..256 characters) and rationale (1..2000).", 400);
    await controlLock(jobId, async () => {
      const { state } = await readState(jobId);
      const snapshot = await controls(jobId);
      if (input.epoch !== epochFor(state) || input.controlRevision !== snapshot.revision) throw new JobExecutionError("Execution intent or control history changed. Reload before confirming.");
      const view = controlView(state, snapshot);
      if (action === "pause" ? !view.canPause : !view.canCancel) throw new JobExecutionError("This control is not available in the current state.");
      const request = await appendExecutionControl(await jobRoot(jobId), snapshot, { epoch: input.epoch, actor: input.actor, rationale: input.rationale, action });
      await audit(() => deps.audit.recordEvent({ jobId, eventType: "execution.control.requested", payload: {
        requestId: request.id, action, actor: input.actor, rationale: input.rationale, epoch: input.epoch } }));
    });
    reconcileControl(jobId);
  };
  const hashes = async (jobId: string) => {
    const result: Record<string, string> = {};
    for (const name of preparedNames) result[name] = await sha256File(path.join(paths(jobId).jobDir, name));
    return result;
  };
  const verifyPreparedFiles = async (state: ExecutionState, manifest: SodpubJobManifest) => {
    const current = await hashes(state.jobId);
    if (!state.preparedFiles || preparedNames.some(name => current[name] !== state.preparedFiles![name])) throw new JobExecutionError('Preparation evidence changed. Saved decisions cannot be applied.');
    if(state.evidenceProfile!==manifest.evidenceProfile)throw new JobExecutionError('Evidence package profile changed.');
    if (state.delimiter !== manifest.csvDelimiter) throw new JobExecutionError('Reviewed CSV delimiter changed.');
  };
  const verifyInputs = async (state: ExecutionState) => {
    const manifest = await loadManifest(deps.dataDir, state.jobId);
    if (manifest.status === "completed") throw new JobExecutionError("A completed job cannot be replayed.");
    if (state.implementation !== implementation) throw new JobExecutionError("Pipeline implementation changed. Create a new job; existing decisions will not be replayed with different code.");
    if (!state.legacyPreparation && !state.computationProtocol) throw new JobExecutionError('Current managed execution requires its retained computation protocol.');
    if (state.title !== manifest.title || state.description !== manifest.description ||
      state.sourceSha256 !== await sha256File(paths(state.jobId).originalCsvPath)) {
      throw new JobExecutionError("Original dataset or job inputs changed. Create a new job.");
    }
    if (state.preparationProtocol) {
      const observation = await inspectPreparationSteps(preparationInput(state));
      if (state.preparationObservation && (observation.completedSteps.length < state.preparationObservation.completedSteps.length
        || state.preparationObservation.completedSteps.length > 0 && observation.receiptSha256s[state.preparationObservation.completedSteps.length - 1] !== state.preparationObservation.headSha256)) throw new JobExecutionError('Previously observed preparation receipts are missing or changed.');
      if (state.operation === 'complete' && !observation.complete) throw new JobExecutionError('A complete sealed preparation is required before review completion.');
    }
    if (state.operation === "complete") {
      await verifyPreparedFiles(state, manifest);
      if (state.finalizationProtocol) await inspectPipelineFinalization(completionInput(state, (await submission(state)).decisions), { verifyWorkingFiles: true });
      else if (state.completionProtocol) await inspectCompletionSteps(completionInput(state, (await submission(state)).decisions), { verifyWorkingFiles: true });
    }
  };
  const submission = async (state: ExecutionState) => {
    const file = path.join(await jobRoot(state.jobId), "review-submission.json");
    const info = await lstat(file);
    if (!info.isFile() || info.size > maxSubmissionBytes) throw new JobExecutionError("Invalid saved review submission.");
    const raw = await readFile(file);
    if (digest(raw) !== state.submissionSha256) throw new JobExecutionError("Saved review submission changed.");
    const saved = JSON.parse(raw.toString("utf8")) as { schemaVersion: string; jobId: string; decisions: ReviewDecision[] };
    if (saved.schemaVersion !== "sodpub-review-submission-1" || saved.jobId !== state.jobId || !Array.isArray(saved.decisions)) throw new JobExecutionError("Invalid review submission.");
    const suggestions = await readJson<ChangeSuggestion[]>(path.join(paths(state.jobId).provenanceDir, "suggestions.json"));
    return { raw, decisions: validateReviewDecisions(suggestions, saved.decisions) };
  };
  const sealDecisions = async (state: ExecutionState, decisions: ReviewDecision[], binding?: JobReviewWorkspaceBinding, beforeSeal?: () => Promise<void>) => {
    const file = path.join(await jobRoot(state.jobId), "review-submission.json");
    const receipt = { schemaVersion: "sodpub-review-submission-1", jobId: state.jobId,
      submittedAt: new Date().toISOString(), mode: state.autoApprove ? "automatic" : "individual-or-bulk",
      sourceSha256: state.sourceSha256, preparedFiles: state.preparedFiles, implementation, decisions,
      ...(binding ? { reviewWorkspace: binding } : {}) };
    // Pretty-printed persistence can exceed the HTTP body's byte count. Refuse
    // before committing, rather than acknowledging an unreadable submission.
    if (Buffer.byteLength(JSON.stringify(receipt, null, 2), "utf8") > maxSubmissionBytes) throw new JobExecutionError("Review submission is too large to retain. Reduce the submitted decision set.", 413);
    await beforeSeal?.();
    await writeExecutionJson(file, receipt);
    state.submissionSha256 = await sha256File(file);
    state.decisionCount = decisions.length;
    state.operation = "complete";
    state.phase = "queued";
    if (state.zeebe?.protocol === 'sodpub-zeebe-2') retainTaskReady(state, 'suggest', state.preparationObservation?.receiptSha256s[3]);
    state.attempt = 0;
    delete state.error; delete state.errorStatus; delete state.progress; delete state.quiescence; delete state.quiescedAttempts;
    // The submission becomes authoritative only when this intent is published.
    await persist(state, "review.accepted");
    await audit(() => deps.audit.recordReviewDecisions(state.jobId, decisions, state.autoApprove ? "automatic" : "submitted"));
    await audit(() => deps.audit.recordEvent({ jobId: state.jobId, eventType: "review.submitted", payload: { decisions: decisions.length, accepted: decisions.filter(item => item.accepted).length, submissionSha256: state.submissionSha256, mode: state.autoApprove ? "automatic" : "human-review" } }));
    // The committed intent survives even if publishing the convenience manifest
    // fails. The queue will retry that write before it starts output generation.
    try { await updateManifest(state.jobId, { status: "running", error: undefined }); }
    catch (error) { console.error("Committed review manifest update deferred:", error); }
  };
  const executionContext = (state: ExecutionState): PipelineExecutionContext => ({
    schemaVersion: "sodpub-pipeline-execution-context-1", jobId: state.jobId, capturedAt: new Date().toISOString(),
    operation: state.operation, coordinator: state.zeebe ? "zeebe" : "local", computationOwner: "single-api-process",
    implementation: state.implementation, sourceSha256: state.sourceSha256, submissionSha256: state.submissionSha256,
    attempt: state.attempt, intentEpoch: epochFor(state),
    ...(state.quiescedAttempts === undefined ? {} : { quiescedAttempts: state.quiescedAttempts }),
    controlEvents: state.history.filter(entry => entry.event.startsWith("control.") || ["attempt.started", "retry.confirmed", "restart.recovery", "restart.quiescence", "shutdown.checkpoint", "recovery.limit"].includes(entry.event)).slice(-25),
    ...(state.zeebe ? { broker: { processId: zeebeBindingProcess(state.zeebe), processInstanceKey: state.zeebe.processInstanceKey!,
      prepareJobKey: state.zeebe.prepareJobKey!, completeJobKey: state.zeebe.completeJobKey,
      ...(state.zeebe.protocol === 'sodpub-zeebe-2' ? { protocol: state.zeebe.protocol, activeTask: state.zeebe.activeTask,
        tasks: SODPUB_ZEEBE_STEPS.filter(task => state.zeebe!.tasks?.[task]).map(task => ({ task, ...state.zeebe!.tasks![task]! })) } : {}),
      prepareAcknowledgedAt: state.zeebe.prepareAcknowledgedAt, completeAcknowledgedAt: state.zeebe.completeAcknowledgedAt } } : {}),
    scope: state.computationProtocol ? "The API owns the job and its journals. Marked computation runs in a private Node child; its runtime descriptor records the selected process and requested heap setting. Process observations, core receipts, broker traces and later publication approvals have separate scopes."
      : "API execution context captured before the stage finished. The core step log describes API-local computation. This is not an independent broker trace or proof of process termination. Later metadata/privacy/publication gates are separate."
  });
  const preparationInput = (state: ExecutionState) => ({ ...paths(state.jobId), jobId: state.jobId, title: state.title, description: state.description, ...(state.evidenceProfile===undefined?{}:{evidenceProfile:state.evidenceProfile}), delimiter: state.delimiter,
    preparationProtocol: state.preparationProtocol, preparationAnchor: state.preparationObservation, executionContext: { ...executionContext(state), operation: 'prepare' as const } });
  const completionInput = (state: ExecutionState, decisions: ReviewDecision[]) => ({ ...preparationInput(state), decisions,
    reviewMode: state.autoApprove ? 'automatic' as const : 'human-review' as const, completionProtocol: state.completionProtocol, completionAnchor: state.completionObservation,
    finalizationProtocol: state.finalizationProtocol, finalizationAnchor: state.finalizationObservation,
    writerProtocol: state.writerProtocol, writerAnchor: state.writerObservation,
    executionContext: { ...executionContext(state), operation: 'complete' as const } });
  const retainTaskReady = (state: ExecutionState, task: ZeebePipelineStep, receiptSha256: string | undefined) => {
    const bound = state.zeebe?.tasks?.[task];
    if (!bound || state.zeebe?.activeTask !== task || !validHash(receiptSha256) || bound.receiptSha256 && bound.receiptSha256 !== receiptSha256) throw new JobExecutionError('Exact active broker task and core receipt required.');
    bound.receiptSha256 = receiptSha256;
  };
  const run = async (jobId: string) => withMetadataLock(paths(jobId).jobDir, async () => {
    const { state } = await readState(jobId);
    if (state.phase !== "queued" && state.phase !== "executing") return;
    let computationRequestId: string | undefined;
    let startedAttempt = false;
    let failedProgress = false;
    try {
      await checkpoint(state);
      await checkTree(await jobRoot(jobId));
      await removeInterruptedTemps(jobId);
      await verifyInputs(state);
      if (state.computationProtocol && state.computationObservation?.controllerId === computationControllerId && state.computationObservation.phase !== 'exited') throw new JobExecutionError('This controller has no confirmed close for the earlier computation.');
      state.phase = "executing"; state.attempt += 1; delete state.quiescence;
      await persist(state, "attempt.started");
      startedAttempt = true;
      const onProgress = async (entry: RunLogEntry) => {
        // A start is observable only after its stop check. A completed step
        // happened before its callback, so retain that observation before stop.
        if (entry.status === "started") await checkpoint(state, true);
        state.progress = entry;
        failedProgress = entry.status === 'failed';
        if ((entry.step === 'preparation-commit' || entry.step === 'preparation-reuse') && isPreparationObservation(entry.details?.preparation)) {
          const next = entry.details.preparation, previous = state.preparationObservation;
          if (previous && (next.bindingSha256 !== previous.bindingSha256 || next.completedSteps.length < previous.completedSteps.length
            || previous.completedSteps.length > 0 && next.receiptSha256s[previous.completedSteps.length - 1] !== previous.headSha256)) throw new JobExecutionError('Preparation observation cannot weaken an existing execution anchor.');
          state.preparationObservation = next;
        }
        if ((entry.step === 'completion-commit' || entry.step === 'completion-reuse') && isCompletionObservation(entry.details?.completion)) {
          const next = entry.details.completion, previous = state.completionObservation;
          if (next.jobId !== state.jobId || next.sourceSha256 !== state.sourceSha256 || next.implementation !== state.implementation
            || next.submissionSha256 !== state.submissionSha256 || next.preparationHeadSha256 !== state.preparationObservation?.headSha256
            || previous && (next.bindingSha256 !== previous.bindingSha256 || next.completedSteps.length < previous.completedSteps.length
              || previous.completedSteps.length > 0 && next.receiptSha256s[previous.completedSteps.length - 1] !== previous.headSha256)) throw new JobExecutionError('Completion observation cannot weaken an existing execution anchor.');
          state.completionObservation = next;
        }
        const finalization = entry.step.startsWith('finalization-') && isFinalizationObservation(entry.details?.finalization) ? entry.details.finalization : undefined;
        const writers = ['writer-commit', 'writer-reuse'].includes(entry.step) && isWriterCheckpointObservation(entry.details?.writers) ? entry.details.writers : undefined;
        if (writers) {
          const previous = state.writerObservation;
          if (!state.writerProtocol || writers.jobId !== state.jobId || writers.sourceSha256 !== state.sourceSha256 || writers.implementation !== state.implementation
            || writers.submissionSha256 !== state.submissionSha256 || writers.completionHeadSha256 !== state.completionObservation?.headSha256
            || previous && (previous.bindingSha256 !== writers.bindingSha256 || writers.completedSteps.length < previous.completedSteps.length
              || previous.completedSteps.length > 0 && writers.receiptSha256s[previous.completedSteps.length - 1] !== previous.headSha256)) throw new JobExecutionError('Writer observation cannot weaken an existing execution anchor.');
          state.writerObservation = writers;
        }
        if (finalization) {
          const previous = state.finalizationObservation;
          if (finalization.jobId !== state.jobId || finalization.sourceSha256 !== state.sourceSha256 || finalization.implementation !== state.implementation
            || finalization.submissionSha256 !== state.submissionSha256 || finalization.completionHeadSha256 !== state.completionObservation?.headSha256
            || previous && (previous.bindingSha256 !== finalization.bindingSha256 || previous.generationSha256 && previous.generationSha256 !== finalization.generationSha256
              || previous.packageReceiptSha256 && previous.packageReceiptSha256 !== finalization.packageReceiptSha256)) throw new JobExecutionError('Finalization observation cannot weaken an existing execution anchor.');
          state.finalizationObservation = finalization;
        }
        await persist(state);
        await audit(() => deps.audit.recordEvent({ jobId, eventType: `execution.step.${entry.step}.${entry.status}`, payload: {
          operation: state.operation, attempt: state.attempt, intentEpoch: epochFor(state), stepTimestamp: entry.timestamp,
          coordinator: state.zeebe ? "zeebe" : "local", computationOwner: "single-api-process",
          ...(state.computationProtocol && state.computationObservation ? { computation: { protocol: state.computationProtocol, requestId: state.computationObservation.requestId, pid: state.computationObservation.pid } } : {}) } }));
        // A ZIP already closed successfully wins over a late stop request.
        if (entry.status !== "started" && !(entry.step === "packaging" && entry.status === "completed") && finalization?.phase !== 'packaged') await checkpoint(state, entry.status !== 'failed');
      };
      const input = { ...paths(jobId), jobId, title: state.title, description: state.description, ...(state.evidenceProfile===undefined?{}:{evidenceProfile:state.evidenceProfile}), delimiter: state.delimiter,
        onProgress, onCheckpoint: () => checkpoint(state, !failedProgress), artifactProgress: true, preparationProtocol: state.preparationProtocol,
        preparationAnchor: state.preparationObservation, executionContext: executionContext(state) };
      const task = state.zeebe?.protocol === 'sodpub-zeebe-2' ? state.zeebe.activeTask : undefined;
      if (state.zeebe?.protocol === 'sodpub-zeebe-2' && (!task || zeebeStepOperation(task) !== state.operation)) throw new JobExecutionError('A matching task activation is required for staged computation.');
      const compute = (operation: 'prepare' | 'complete', value: InitialComputationInput) => runInitialComputation(value, {
        operation, task, autoApprove: state.autoApprove, controllerId: computationControllerId, coreSha256: coreImplementation,
        onLifecycle: async observation => {
          if (!isInitialComputationObservation(observation) || observation.jobId !== state.jobId || observation.operation !== operation
            || observation.controllerId !== computationControllerId || observation.coreSha256 !== coreImplementation || observation.parentPid !== process.pid) throw new JobExecutionError('Invalid owned computation observation.');
          const previous = state.computationObservation;
          if (observation.phase !== 'spawned' && (!previous || previous.requestId !== observation.requestId || previous.pid !== observation.pid)) throw new JobExecutionError('Computation observation changed its process binding.');
          state.computationObservation = observation;
          computationRequestId = observation.requestId;
          await persist(state, 'computation.' + observation.phase);
          await audit(() => deps.audit.recordEvent({ jobId: state.jobId, eventType: 'execution.computation.' + observation.phase,
            payload: { operation, attempt: state.attempt, intentEpoch: epochFor(state), observation: initialComputationStatus(observation) } }));
        }
      });
      if (state.operation === "prepare") {
        await updateManifest(jobId, { status: "preparing", error: undefined });
        let prepared: { delimiter: string; automaticDecisions?: ReviewDecision[] };
        if (state.computationProtocol) {
          const result = await compute('prepare', { ...input, decisions: null });
          if (result.kind === 'preparation-step') {
            if (!task || task === 'suggest') throw new JobExecutionError('Unexpected preparation step result.');
            retainTaskReady(state, task, state.preparationObservation?.receiptSha256s[SODPUB_ZEEBE_STEPS.indexOf(task)]);
            state.phase = 'queued'; await persist(state, 'zeebe.task.' + task + '.ready'); return;
          }
          if (result.kind !== 'prepared') throw new JobExecutionError('Missing prepared computation result.');
          prepared = result;
        } else {
          if (task) {
            await runPreparationStep(input, task as PreparationStep);
            if (task !== 'suggest') {
              retainTaskReady(state, task, state.preparationObservation?.receiptSha256s[SODPUB_ZEEBE_STEPS.indexOf(task)]);
              state.phase = 'queued'; await persist(state, `zeebe.task.${task}.ready`); return;
            }
          }
          const initial = task ? await finishStagedPreparation({ ...input, preparationAnchor: state.preparationObservation })
            : state.preparationProtocol ? await runStagedPreparation(input) : await runInitialPipeline(input);
          prepared = { delimiter: initial.preCheck.delimiter, ...(state.autoApprove ? { automaticDecisions: initial.suggestions.map(item => unattendedReviewDecision(item, "automatic")) } : {}) };
        }
        state.delimiter = prepared.delimiter;
        state.preparedFiles = await hashes(jobId);
        state.phase = "awaiting_review";
        await persist(state, "preparation.completed");
        await updateManifest(jobId, { status: "awaiting_review", csvDelimiter: state.delimiter, error: undefined });
        await audit(() => deps.audit.recordEvent({ jobId, eventType: "initial_pipeline.completed", payload: { status: "awaiting_review", csvDelimiter: state.delimiter } }));
        await checkpoint(state);
        if (!state.autoApprove) {
          if (task) { retainTaskReady(state, task, state.preparationObservation?.receiptSha256s[3]); await persist(state, `zeebe.task.${task}.ready`); }
          return;
        }
        // Store the explicit automatic policy result, including loss-prevention
        // rejections, rather than silently passing null on each retry.
        if (!prepared.automaticDecisions) throw new JobExecutionError('Automatic policy decisions are missing.');
        await sealDecisions(state, prepared.automaticDecisions);
        // Even automatic review continuation crosses the BPMN message boundary.
        if (state.zeebe) return;
        state.phase = "executing"; state.attempt += 1;
        await persist(state, "attempt.started");
      }
      await verifyInputs(state);
      const saved = await submission(state);
      await updateManifest(jobId, { status: "running", error: undefined });
      await writeExecutionJson(path.join(paths(jobId).provenanceDir, "review-submission.json"), JSON.parse(saved.raw.toString("utf8")));
      await audit(() => deps.audit.recordEvent({ jobId, eventType: "pipeline.completion.started", payload: { decisionsProvided: true } }));
      if (task && task !== 'report') {
        if (state.computationProtocol) {
          const result = await compute('complete', { ...input, ...completionInput(state, saved.decisions) });
          if (result.kind !== 'completion-step') throw new JobExecutionError('Missing completion task result.');
        } else await runCompletionStep({ ...input, ...completionInput(state, saved.decisions) }, task as CompletionStep);
        retainTaskReady(state, task, state.completionObservation?.receiptSha256s[SODPUB_ZEEBE_STEPS.indexOf(task) - 4]);
        state.phase = 'queued'; await persist(state, `zeebe.task.${task}.ready`); return;
      }
      if (task === 'report' && !state.completionObservation?.complete) throw new JobExecutionError('Report activation requires all three committed completion tasks.');
      const completed = state.computationProtocol ? await compute('complete', { ...input, ...completionInput(state, saved.decisions) }) : null;
      if (completed && completed.kind !== 'completed') throw new JobExecutionError('Missing package computation result.');
      const result = completed?.kind === 'completed' ? { packagePath: completed.packagePath, qualityAfter: { overall: completed.qualityOverall } }
        : await completePipelineAfterReview({ ...input, ...completionInput(state, saved.decisions) });
      state.packageSha256 = await sha256File(result.packagePath);
      if (task === 'report') retainTaskReady(state, task, state.finalizationObservation?.packageReceiptSha256 ?? undefined);
      state.phase = "completed";
      await persist(state, "package.completed");
      pendingZeebeJobs.delete(jobId);
      // Terminal journal first: a crash here reconciles the manifest, never reruns
      // output generation on a job already available to metadata editors.
      await updateManifest(jobId, { status: "completed", packagePath: result.packagePath, error: undefined });
      await audit(() => deps.audit.recordEvent({ jobId, eventType: "package.completed", payload: { packagePath: result.packagePath, qualityAfter: result.qualityAfter.overall } }));
    } catch (error) {
      if (error instanceof ExecutionInterrupted) return;
      if (error instanceof ExecutionQuiesced) {
        if (!closing || !['queued', 'executing'].includes(state.phase)
          || computationRequestId && (state.computationObservation?.requestId !== computationRequestId || state.computationObservation.phase !== 'exited')) throw new JobExecutionError('Computation quiescence has no confirmed completion boundary.');
        state.phase = 'queued'; delete state.error; delete state.errorStatus;
        if (startedAttempt) state.quiescedAttempts = (state.quiescedAttempts ?? 0) + 1;
        state.quiescence = { schemaVersion: EXECUTION_QUIESCENCE_PROTOCOL, jobId, operation: state.operation,
          implementation: state.implementation, sourceSha256: state.sourceSha256, attempt: state.attempt, quiescedAttempts: state.quiescedAttempts ?? 0, stoppedAt: new Date().toISOString(),
          ...(computationRequestId === undefined ? {} : { computationRequestId }) };
        await persist(state, 'shutdown.checkpoint');
        await audit(() => deps.audit.recordEvent({ jobId, eventType: 'execution.shutdown.checkpoint', payload: { ...state.quiescence } }));
        return;
      }
      if (["completed", "paused", "cancelled"].includes(state.phase)) throw error; // preserve the terminal/stopped receipt
      delete state.quiescence;
      state.phase = "failed";
      state.error = (error instanceof Error ? error.message : "Pipeline execution failed.").slice(0, 2000);
      state.errorStatus = error instanceof CsvInputError ? 422 : error instanceof ReviewValidationError ? 400 : error instanceof JobExecutionError ? error.status : 500;
      await persist(state, "attempt.failed");
      const manifest = await loadManifest(deps.dataDir, jobId);
      if (manifest.status !== "completed") await updateManifest(jobId, { status: "failed", error: state.error });
      await audit(() => deps.audit.recordEvent({ jobId, eventType: "execution.failed", payload: { operation: state.operation, attempt: state.attempt, error: state.error } }));
    }
  });
  const kick = () => {
    if (draining || closing) return;
    draining = (async () => {
      while (queue.length && !closing) {
        const jobId = queue.shift()!;
        activeJobId = jobId;
        try { await run(jobId); }
        catch (error) {
          const failure = error instanceof Error ? error : new Error("Execution storage failed.");
          storageErrors.set(jobId, failure); if (closing) shutdownFailure = failure;
          console.error("Job execution stopped:", error);
        }
        finally { activeJobId = undefined; tickets.get(jobId)?.resolve(); tickets.delete(jobId); }
      }
    })().finally(() => { draining = undefined; if (queue.length && !closing) kick(); });
  };
  const schedule = (jobId: string) => {
    if (tickets.has(jobId)) return;
    storageErrors.delete(jobId);
    let resolve!: () => void;
    const done = new Promise<void>(finish => { resolve = finish; });
    tickets.set(jobId, { done, resolve }); queue.push(jobId); kick();
  };
  const ensureOpen = () => { if (closing) throw new JobExecutionError("API is shutting down. Retry after restart.", 503); };
  const init = async () => {
    root = await realpath(deps.dataDir);
    // Core runs from its JS build; the API runs from TS in development and JS after build.
    // Read actual sibling files rather than import specifiers resolved only by the TS loader.
    // This is a local replay guard, not a reproducible-build attestation.
    const runtimeRoot = path.dirname(fileURLToPath(import.meta.resolve("@sodpub/core")));
    const fingerprint = createHash("sha256").update(`${SODPUB_VERSION}\n${process.version}\n`);
    const coreRows: [string, number, string][] = [];
    const visit = async (directory: string): Promise<void> => {
      for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
        const file = path.join(directory, entry.name);
        if (entry.isSymbolicLink() || !entry.isDirectory() && !entry.isFile()) throw new JobExecutionError('Compiled core requires a regular directory tree.');
        if (entry.isDirectory()) await visit(file);
        else if (entry.name.endsWith(".js") && !entry.name.endsWith(".test.js")) {
          const name = path.relative(runtimeRoot, file).split(path.sep).join("/"), bytes = await readFile(file);
          fingerprint.update(name).update(bytes);
          coreRows.push([name, bytes.length, createHash('sha256').update(bytes).digest('hex')]);
        }
      }
    };
    await visit(runtimeRoot);
    coreImplementation = createHash('sha256').update(JSON.stringify(coreRows)).digest('hex');
    fingerprint.update(await readFile(fileURLToPath(import.meta.url)));
    const apiExtension = path.extname(fileURLToPath(import.meta.url));
    for (const name of ["durableJson", "executionControl", "zeebeExecution"]) {
      fingerprint.update(await readFile(new URL(`./${name}${apiExtension}`, import.meta.url)));
    }
    fingerprint.update(await readFile(path.resolve(runtimeRoot, "../../../infra/bpmn/sodpub-execution.bpmn")));
    fingerprint.update(await readFile(path.resolve(runtimeRoot, "../../../infra/bpmn/sodpub-execution-stages.bpmn")));
    fingerprint.update(await readFile(path.resolve(runtimeRoot, "../../../package-lock.json")));
    implementation = fingerprint.digest("hex");
    await executionMonitor.discover();
    for (const manifest of (await listManifests(deps.dataDir)).reverse()) {
      if (!uuid.test(manifest.jobId)) continue;
      let journalLoaded = false;
      try {
        const { state } = await readState(manifest.jobId);
        journalLoaded = true;
        if (state.zeebe) {
          zeebeJobs.add(state.jobId);
          if (state.phase !== "completed" && (state.phase !== "cancelled" || (state.zeebe.processInstanceKey && !state.zeebe.cancellation))) pendingZeebeJobs.add(state.jobId);
        }
        if (await applyPendingControl(state)) continue;
        if (state.phase === "paused" || state.phase === "cancelled") {
          if (state.phase === "paused") pausedJobs.add(state.jobId); else cancelledJobs.add(state.jobId);
          if (manifest.status !== state.phase) await updateManifest(state.jobId, { status: state.phase, error: undefined });
          continue;
        }
        if (state.phase === "completed" && manifest.status !== "completed") {
          await checkTree(await jobRoot(state.jobId));
          if (state.packageSha256 !== await sha256File(paths(state.jobId).packagePath)) throw new JobExecutionError("Completed execution package changed before manifest recovery.");
          await updateManifest(state.jobId, { status: "completed", packagePath: paths(state.jobId).packagePath, error: undefined });
        } else if (state.phase === "awaiting_review") {
          if (manifest.status !== "awaiting_review" && manifest.status !== "completed") await updateManifest(state.jobId, { status: "awaiting_review", csvDelimiter: state.delimiter });
          if (state.autoApprove) {
            await checkTree(await jobRoot(state.jobId));
            await verifyInputs(state);
            await verifyPreparedFiles(state, manifest);
            const suggestions = await readJson<ChangeSuggestion[]>(path.join(paths(state.jobId).provenanceDir, "suggestions.json"));
            await sealDecisions(state, suggestions.map(item => unattendedReviewDecision(item, "automatic")));
            if (!state.zeebe) schedule(state.jobId);
          }
        } else if (state.phase === "queued" || state.phase === "executing") {
          if (state.zeebe?.protocol === 'sodpub-zeebe-2' && state.zeebe.activeTask && state.zeebe.tasks?.[state.zeebe.activeTask]?.receiptSha256) continue;
          if (recoveryLimitReached(state)) {
            state.phase = "failed"; state.error = "Automatic recovery limit reached. Inspect the job and explicitly retry."; state.errorStatus = 409;
            delete state.quiescence;
            await persist(state, "recovery.limit");
            if (manifest.status !== "completed") await updateManifest(state.jobId, { status: "failed", error: state.error });
          } else {
            state.phase = "queued";
            await persist(state, state.quiescence ? 'restart.quiescence' : 'restart.recovery');
            if (!state.zeebe) schedule(state.jobId);
          }
        } else if (state.phase === "failed" && manifest.status !== "completed" && manifest.status !== "failed") {
          await updateManifest(state.jobId, { status: "failed", error: state.error });
        }
      } catch (error) {
        // Only a missing journal denotes a legacy job. Missing inputs/packages
        // after a managed journal was loaded are real recovery issues.
        if (journalLoaded || !isMissing(error)) { storageErrors.set(manifest.jobId, error instanceof Error ? error : new Error("Recovery failed.")); console.error(`Execution recovery unavailable for ${manifest.jobId}:`, error); }
      }
    }
  };
  const enqueueInitial = async (manifest: SodpubJobManifest, delimiter: string | undefined, autoApprove: boolean) => {
    effectiveEvidenceProfile(manifest.evidenceProfile); ensureOpen();
    executionMonitor.recordManifest(manifest);
    const now = new Date().toISOString();
    const state: ExecutionState = { schemaVersion: "sodpub-local-execution-1", jobId: manifest.jobId, operation: "prepare", phase: "queued", implementation,
      sourceSha256: await sha256File(paths(manifest.jobId).originalCsvPath), title: manifest.title, description: manifest.description, ...(manifest.evidenceProfile===undefined?{}:{evidenceProfile:manifest.evidenceProfile}),
      delimiter, autoApprove, attempt: 0, createdAt: now, updatedAt: now, history: [], controlEpoch: newControlEpoch(),
      preparationProtocol: PREPARATION_PROTOCOL, completionProtocol: COMPLETION_PROTOCOL, finalizationProtocol: FINALIZATION_PROTOCOL,
      writerProtocol: WRITER_CHECKPOINT_PROTOCOL, computationProtocol: INITIAL_COMPUTATION_PROTOCOL,
      ...(deps.engine === "zeebe" ? { zeebe: newZeebeBinding() } : {}) };
    await persist(state, "preparation.queued");
    if (state.zeebe) { zeebeJobs.add(state.jobId); pendingZeebeJobs.add(state.jobId); }
    await audit(() => deps.audit.upsertJob(manifest));
    await audit(() => deps.audit.recordEvent({ jobId: manifest.jobId, eventType: "job.created", payload: { title: manifest.title, originalFileName: manifest.originalFileName, ...(manifest.evidenceProfile===undefined?{}:{evidenceProfile:manifest.evidenceProfile}) } }));
    if (!state.zeebe) schedule(manifest.jobId);
  };
  const submitReview = async (jobId: string, body: unknown, expected?: BoundReviewSubmission) => {
    ensureOpen();
    await withMetadataLock(paths(jobId).jobDir, async () => {
      const manifest = await loadManifest(deps.dataDir, jobId);
      if (manifest.status !== "awaiting_review") throw new JobExecutionError("Only a job awaiting review can accept decisions.");
      await checkTree(await jobRoot(jobId));
      let state: ExecutionState;
      try { state = (await readState(jobId)).state; }
      catch (error) {
        if (!isMissing(error)) throw error;
        const now = new Date().toISOString();
        state = { schemaVersion: "sodpub-local-execution-1", jobId, operation: "prepare", phase: "awaiting_review", implementation,
          sourceSha256: await sha256File(paths(jobId).originalCsvPath), preparedFiles: await hashes(jobId), title: manifest.title, description: manifest.description, ...(manifest.evidenceProfile===undefined?{}:{evidenceProfile:manifest.evidenceProfile}),
          delimiter: manifest.csvDelimiter, autoApprove: false, legacyPreparation: true, attempt: 0, createdAt: now, updatedAt: now, history: [] };
      }
      if (await applyPendingControl(state)) throw new JobExecutionError("A pending execution control was applied. Reload the job.");
      if (state.phase !== "awaiting_review") throw new JobExecutionError("Review was already committed. Reload execution status.");
      await verifyInputs(state);
      await verifyPreparedFiles(state, manifest);
      let suggestions: ChangeSuggestion[];
      if (expected) {
        const b = expected.workspace;
        if (!nativeStartUuid(b.workspaceId) || !nativeStartUuid(b.requestId) || ![b.requestSha256, b.sourceRevision, b.journalRevision, b.decisionsSha256, expected.suggestions.sha256].every(preservationHash)) throw new ReviewValidationError('Invalid bound review workspace.');
        const original = await runtimeJson(path.join(paths(jobId).provenanceDir, 'suggestions.json'), AbortSignal.timeout(CSV_REVIEW_LIMITS.readMs), CSV_REVIEW_LIMITS.sourceBytes);
        if (original.bytes !== expected.suggestions.bytes || original.sha256 !== expected.suggestions.sha256 || !Array.isArray(original.value)) throw new JobExecutionError('Original review suggestions changed.');
        suggestions = original.value as ChangeSuggestion[];
      } else suggestions = await readJson<ChangeSuggestion[]>(path.join(paths(jobId).provenanceDir, 'suggestions.json'));
      if (!body || typeof body !== "object" || Array.isArray(body)) throw new ReviewValidationError("Provide acceptAll=true or decisions[].");
      const request = body as { acceptAll?: unknown; decisions?: unknown };
      if (request.acceptAll === true && request.decisions !== undefined) throw new ReviewValidationError("Provide either acceptAll=true or decisions[], not both.");
      const decisions = request.acceptAll === true ? suggestions.map(item => unattendedReviewDecision(item, "bulk")) : validateReviewDecisions(suggestions, request.decisions as ReviewDecision[]);
      if (expected && (decisions.length !== suggestions.length || digest(JSON.stringify(decisions)) !== expected.workspace.decisionsSha256)) throw new ReviewValidationError('The bound workspace must contain one exact decision per original suggestion.');
      prepareImprovement(await parseCsvFile(paths(jobId).originalCsvPath, { delimiter: state.delimiter }), applyReviewDecisions(suggestions, decisions));
      state.autoApprove = false;
      await sealDecisions(state, decisions, expected?.workspace, expected?.beforeSeal);
      await applyPendingControl(state);
    });
    const phase = (await readState(jobId)).state.phase;
    if (!zeebeJobs.has(jobId) && phase === "queued") schedule(jobId);
  };
  const wait = async (jobId: string) => {
    await tickets.get(jobId)?.done;
    if (storageErrors.has(jobId)) throw storageErrors.get(jobId);
    const { state } = await readState(jobId);
    if (state.phase === "failed") throw new JobExecutionError(state.error ?? "Execution failed.", state.errorStatus ?? 500);
    if (state.phase === "queued" || state.phase === "executing") throw new JobExecutionError("Execution is persisted for recovery after restart.", 503);
    return loadManifest(deps.dataDir, jobId);
  };
  const inspect = async (jobId: string) => {
    const manifest = await loadManifest(deps.dataDir, jobId);
    let snapshot: Awaited<ReturnType<typeof readState>>;
    try { snapshot = await readState(jobId); }
    catch (error) { if (!isMissing(error)) throw error; return { schemaVersion: "sodpub-local-execution-1", jobId, managed: false, phase: manifest.status, retryable: false, note: "Legacy job has no durable execution intent. Existing review can be submitted; interrupted decisions cannot be reconstructed." }; }
    const { state, revision } = snapshot;
    // Polling must not hash a large CSV repeatedly. Eligibility is provisional;
    // retry verifies the complete source, preparation and submission under lock.
    const retryBlockedReason = state.phase !== "completed" && state.implementation !== implementation ? "Pipeline implementation changed. Create a new job; retained decisions are not valid for replay with different code." : undefined;
    const retryable = state.phase === "failed" && manifest.status !== "completed" && !retryBlockedReason;
    const control = controlView(state, await controls(jobId));
    const { zeebe, computationObservation, ...publicState } = state;
    return { ...publicState, ...(computationObservation ? { computationObservation: initialComputationStatus(computationObservation) } : {}), engine: zeebe ? "zeebe" : "local",
      orchestration: zeebe ? { protocol: zeebe.protocol, processId: zeebeBindingProcess(zeebe), processInstanceKey: zeebe.processInstanceKey ?? null,
        ...(zeebe.protocol === 'sodpub-zeebe-2' ? { activeTask: zeebe.activeTask ?? null,
          tasks: SODPUB_ZEEBE_STEPS.map(task => ({ task, jobKey: zeebe.tasks?.[task]?.jobKey ?? null, receiptSha256: zeebe.tasks?.[task]?.receiptSha256 ?? null,
            acknowledgedAt: zeebe.tasks?.[task]?.acknowledgedAt ?? null })) } : {}),
        prepareJobKey: zeebe.prepareJobKey ?? null, completeJobKey: zeebe.completeJobKey ?? null,
        prepareAcknowledgedAt: zeebe.prepareAcknowledgedAt ?? null, completeAcknowledgedAt: zeebe.completeAcknowledgedAt ?? null,
        cancellation: zeebe.cancellation ?? null, cancellationPending: state.phase === "cancelled" && Boolean(zeebe.processInstanceKey) && !zeebe.cancellation,
        waitingForBroker: state.phase === "queued" && !tickets.has(jobId), worker: workerStatus() } : undefined,
      control, managed: true, revision, retryable: retryable && !control.pending, retryBlockedReason, queuePosition: queue.indexOf(jobId) + 1,
      storageError: storageErrors.get(jobId)?.message, scope: "Initial CSV analysis and package generation; computation remains API-owned; later metadata/publication operations are separate." };
  };
  const retry = async (jobId: string, revision: unknown, confirmed: unknown) => {
    ensureOpen();
    await withMetadataLock(paths(jobId).jobDir, async () => {
      const snapshot = await readState(jobId);
      if (confirmed !== true || revision !== snapshot.revision) throw new JobExecutionError("Confirm retry with the current execution revision.");
      const state = snapshot.state;
      if (state.phase !== "failed") throw new JobExecutionError("Only a failed execution can be retried.");
      await checkTree(await jobRoot(jobId)); await verifyInputs(state);
      if (state.operation === "complete") await submission(state);
      const preparedBarrier = state.operation === 'prepare' && state.zeebe?.protocol === 'sodpub-zeebe-2' && Boolean(state.zeebe.tasks?.suggest?.receiptSha256);
      if (preparedBarrier) await verifyPreparedFiles(state, await loadManifest(deps.dataDir, jobId));
      await controlLock(jobId, async () => {
        if (await applyControlHeld(state, await controls(jobId))) throw new JobExecutionError("A pending execution control was applied. Reload the job.");
        state.phase = preparedBarrier ? 'awaiting_review' : 'queued'; delete state.error; delete state.errorStatus;
        state.attempt = 0; state.controlEpoch = newControlEpoch();
        delete state.quiescence; delete state.quiescedAttempts;
        await persist(state, "retry.confirmed");
      });
      storageErrors.delete(jobId);
      if (preparedBarrier && state.autoApprove) {
        const suggestions = await readJson<ChangeSuggestion[]>(path.join(paths(jobId).provenanceDir, 'suggestions.json'));
        await sealDecisions(state, suggestions.map(item => unattendedReviewDecision(item, 'automatic')));
      }
      try { await updateManifest(jobId, { status: (state as ExecutionState).phase === 'awaiting_review' ? 'awaiting_review' : state.operation === "prepare" ? "preparing" : "running", error: undefined }); }
      catch (error) { console.error("Committed retry manifest update deferred:", error); }
    });
    if (!zeebeJobs.has(jobId)) schedule(jobId);
  };
  const resume = async (jobId: string, body: unknown) => {
    ensureOpen();
    const input = parseExecutionControlInput(body);
    if (!input) throw new JobExecutionError("Confirm resume with epoch, controlRevision, execution revision, actor and rationale.", 400);
    await withMetadataLock(paths(jobId).jobDir, async () => {
      const snapshot = await readState(jobId);
      const state = snapshot.state;
      if (state.phase !== "paused" || (body as { revision?: unknown }).revision !== snapshot.revision || input.epoch !== epochFor(state)) throw new JobExecutionError("Paused execution changed. Reload before resuming.");
      await checkTree(await jobRoot(jobId)); await verifyInputs(state);
      if (state.operation === "complete") await submission(state);
      if (state.resumePhase === "awaiting_review") {
        const current = await hashes(jobId);
        if (!state.preparedFiles || preparedNames.some(name => current[name] !== state.preparedFiles![name])) throw new JobExecutionError("Prepared evidence changed. Create a new job.");
      }
      await controlLock(jobId, async () => {
        const control = await controls(jobId);
        if (control.revision !== input.controlRevision || pendingControl(state, control)) throw new JobExecutionError("Control history changed or a stop is pending. Reload before resuming.");
        state.phase = state.resumePhase!; delete state.resumePhase;
        state.attempt = 0; state.controlEpoch = newControlEpoch(); delete state.error; delete state.errorStatus;
        delete state.quiescence; delete state.quiescedAttempts;
        await persist(state, "control.resume.confirmed");
        pausedJobs.delete(jobId); storageErrors.delete(jobId);
        try { await updateManifest(jobId, { status: state.phase === "awaiting_review" ? "awaiting_review" : state.operation === "prepare" ? "preparing" : "running", csvDelimiter: state.delimiter, error: undefined }); }
        catch (error) { storageErrors.set(jobId, error instanceof Error ? error : new Error("Resumed manifest publication failed.")); }
        await audit(() => deps.audit.recordEvent({ jobId, eventType: "execution.control.resumed", payload: { actor: input.actor, rationale: input.rationale, operation: state.operation } }));
      });
      const phaseAfterResume = (state as ExecutionState).phase; // the short commit callback mutated state
      if (phaseAfterResume === "awaiting_review" && state.autoApprove && !await applyPendingControl(state)) {
        await verifyInputs(state); await verifyPreparedFiles(state, await loadManifest(deps.dataDir, jobId));
        const suggestions = await readJson<ChangeSuggestion[]>(path.join(paths(jobId).provenanceDir, "suggestions.json"));
        await sealDecisions(state, suggestions.map(item => unattendedReviewDecision(item, "automatic")));
        await applyPendingControl(state);
      }
    });
    reconcileControl(jobId);
    if (!zeebeJobs.has(jobId) && (await readState(jobId)).state.phase === "queued") {
      await tickets.get(jobId)?.done;
      schedule(jobId);
    }
  };
  const acknowledgeBrokerCancellation = async (jobId: string, body: unknown) => {
    if (!body || typeof body !== "object") throw new JobExecutionError("Invalid cancellation observation.", 400);
    const observation = body as { requestId?: unknown; processInstanceKey?: unknown; correlationToken?: unknown; outcome?: unknown };
    if (typeof observation.requestId !== "string" || !uuid.test(observation.requestId) || !isZeebeKey(observation.processInstanceKey) ||
      !["cancelled", "not_found"].includes(String(observation.outcome))) throw new JobExecutionError("Invalid cancellation observation.", 400);
    await withMetadataLock(paths(jobId).jobDir, async () => {
      const { state } = await readState(jobId);
      const binding = state.zeebe;
      if (state.phase !== "cancelled" || state.appliedControlId !== observation.requestId || !binding ||
        binding.processInstanceKey !== observation.processInstanceKey || binding.correlationToken !== observation.correlationToken) throw new JobExecutionError("Cancellation does not match the retained stopped process.");
      if (binding.cancellation) return;
      binding.cancellation = { requestId: observation.requestId as string, observedAt: new Date().toISOString(), outcome: observation.outcome as "cancelled" | "not_found" };
      await persist(state, "zeebe.cancellation.observed");
      pendingZeebeJobs.delete(jobId);
      await audit(() => deps.audit.recordEvent({ jobId, eventType: "execution.zeebe.cancellation", payload: {
        requestId: observation.requestId, processInstanceKey: observation.processInstanceKey, outcome: observation.outcome } }));
    });
  };
  // Commands are derived from durable intent; an HTTP acknowledgement is not
  // interpreted as message correlation or process/task completion.
  const brokerCommands = async (after?: string) => {
    const ids = [...pendingZeebeJobs].sort().filter(id => !after || id > after).slice(0, 101);
    const page = ids.slice(0, 100);
    const commands: ZeebeExecutionCommand[] = [];
    for (const jobId of page) {
      if (storageErrors.has(jobId)) continue;
      let state: ExecutionState;
      try { state = (await readState(jobId)).state; }
      catch (error) { storageErrors.set(jobId, error instanceof Error ? error : new Error("Broker journal unavailable.")); continue; }
      const binding = state.zeebe!;
      if (state.phase === "cancelled") {
        if (binding.processInstanceKey && !binding.cancellation && state.appliedControlId) commands.push({ kind: "cancel", jobId,
          requestId: state.appliedControlId, processInstanceKey: binding.processInstanceKey, correlationToken: binding.correlationToken });
        continue;
      }
      if (state.phase === "failed" || state.phase === "completed" || state.phase === "paused") continue;
      const correlationKey = jobId + ":" + binding.correlationToken;
      const variables = { sodpubJobId: jobId, sodpubCorrelationToken: binding.correlationToken };
      const messages = zeebeBindingMessages(binding);
      if (!binding.processInstanceKey && state.operation === "prepare") {
        // TTL zero prevents a stale start from being buffered and creating a new
        // instance after the first one ends. Deployment precedes dispatch.
        commands.push({ kind: "message", jobId, name: messages.start, correlationKey, messageId: "start:" + correlationKey, timeToLive: 0, variables });
      } else if (state.operation === "complete" && state.submissionSha256 && !(binding.protocol === 'sodpub-zeebe-2' ? binding.tasks?.improve : binding.completeJobKey)) {
        commands.push({ kind: "message", jobId, name: messages.review, correlationKey, messageId: "review:" + correlationKey + ":" + state.submissionSha256,
          timeToLive: 300000, variables: {} });
      }
    }
    return { commands, nextCursor: ids.length > 100 ? page.at(-1) : null };
  };
  const boundActivation = (state: ExecutionState, activation: ZeebeActivation, allowUnbound = false) => {
    const binding = state.zeebe;
    if (!binding || binding.protocol !== 'sodpub-zeebe-1' || activation.task !== undefined || activation.bpmnProcessId !== zeebeBindingProcess(binding) || binding.correlationToken !== activation.correlationToken ||
      (binding.processInstanceKey && binding.processInstanceKey !== activation.processInstanceKey) ||
      (!binding.processInstanceKey && (!allowUnbound || activation.operation !== "prepare")) ||
      (activation.operation === "complete" && !binding.prepareJobKey)) {
      throw new JobExecutionError("Broker activation does not match the retained process binding.");
    }
    const key = activation.operation === "prepare" ? binding.prepareJobKey : binding.completeJobKey;
    if (key && key !== activation.jobKey) throw new JobExecutionError("Broker task key changed. The retained stage will not be rebound.");
    return binding;
  };
  const brokerResult = (state: ExecutionState, operation: "prepare" | "complete"): ZeebeStageObservation => ({
    jobId: state.jobId, phase: state.phase,
    status: state.phase === "cancelled" ? "cancelled" : state.phase === "paused" ? "paused" : operation === "prepare" && (state.phase === "awaiting_review" || state.operation === "complete") ? "ready"
      : operation === "complete" && state.phase === "completed" ? "ready"
      : state.phase === "failed" ? "failed" : "running",
    operation, sourceSha256: state.sourceSha256,
    submissionSha256: operation === "complete" ? state.submissionSha256 : undefined,
    packageSha256: operation === "complete" && state.phase === "completed" ? state.packageSha256 : undefined
  });
  const activateBrokerStage = async (jobId: string, body: unknown) => {
    ensureOpen();
    const activation = parseZeebeActivation(body);
    if (!activation) throw new JobExecutionError("Invalid broker activation. Keys must be exact decimal strings.", 400);
    if (activation.task) return activateBrokerTask(jobId, activation);
    // Progress polling of the same activation must not wait on the pipeline's
    // long-held mutation lock. Atomic journal reads preserve a complete snapshot.
    const snapshot = (await readState(jobId)).state;
    const binding = boundActivation(snapshot, activation, true);
    const existingKey = activation.operation === "prepare" ? binding.prepareJobKey : binding.completeJobKey;
    if (tickets.has(jobId) && existingKey === activation.jobKey) return brokerResult(snapshot, activation.operation);
    const result = await withMetadataLock(paths(jobId).jobDir, async () => {
      const { state } = await readState(jobId);
      const current = boundActivation(state, activation, true);
      await applyPendingControl(state);
      if (activation.operation === "complete" && (state.operation !== "complete" || !state.submissionSha256)) {
        throw new JobExecutionError("Completion requires a retained review submission.");
      }
      if (state.phase === "queued" || state.phase === "executing") {
        if (state.operation === activation.operation && recoveryLimitReached(state)) {
          state.phase = "failed"; state.error = "Automatic recovery limit reached. Explicitly retry in SODPUB."; state.errorStatus = 409;
          delete state.quiescence;
          await persist(state, "recovery.limit");
          await updateManifest(jobId, { status: "failed", error: state.error });
        }
      }
      const keyField = activation.operation === "prepare" ? "prepareJobKey" : "completeJobKey";
      if (!current[keyField]) {
        current.processInstanceKey = activation.processInstanceKey;
        current[keyField] = activation.jobKey;
        await persist(state, "zeebe." + activation.operation + ".bound");
        if (state.phase === "cancelled") pendingZeebeJobs.add(jobId);
        await audit(() => deps.audit.recordEvent({ jobId, eventType: "execution.zeebe.bound", payload: {
          operation: activation.operation, processInstanceKey: activation.processInstanceKey, jobKey: activation.jobKey } }));
      }
      return state;
    });
    if (result.operation === activation.operation && (result.phase === "queued" || result.phase === "executing")) schedule(jobId);
    return brokerResult(result, activation.operation);
  };
  const acknowledgeBrokerStage = async (jobId: string, body: unknown) => {
    const activation = parseZeebeActivation(body);
    if (!activation) throw new JobExecutionError("Invalid broker acknowledgement.", 400);
    if (activation.task) return acknowledgeBrokerTask(jobId, activation);
    await withMetadataLock(paths(jobId).jobDir, async () => {
      const { state } = await readState(jobId);
      const binding = boundActivation(state, activation);
      const key = activation.operation === "prepare" ? binding.prepareJobKey : binding.completeJobKey;
      if (key !== activation.jobKey || brokerResult(state, activation.operation).status !== "ready") throw new JobExecutionError("Stage has no retained success receipt.");
      const field = activation.operation === "prepare" ? "prepareAcknowledgedAt" : "completeAcknowledgedAt";
      if (binding[field]) return;
      binding[field] = new Date().toISOString();
      await persist(state, "zeebe." + activation.operation + ".acknowledged");
      await audit(() => deps.audit.recordEvent({ jobId, eventType: "execution.zeebe.acknowledged", payload: {
        operation: activation.operation, processInstanceKey: activation.processInstanceKey, jobKey: activation.jobKey } }));
    });
  };
  const boundTask = (state: ExecutionState, activation: ZeebeActivation) => {
    const binding = state.zeebe, task = activation.task;
    if (!binding || binding.protocol !== 'sodpub-zeebe-2' || !task || activation.bpmnProcessId !== zeebeBindingProcess(binding)
      || binding.correlationToken !== activation.correlationToken || binding.processInstanceKey && binding.processInstanceKey !== activation.processInstanceKey
      || !binding.processInstanceKey && task !== 'precheck') throw new JobExecutionError('Task activation does not match the retained process binding.');
    const index = SODPUB_ZEEBE_STEPS.indexOf(task), existing = binding.tasks?.[task];
    if (existing && existing.jobKey !== activation.jobKey) throw new JobExecutionError('Task key changed; rebinding is refused.');
    if (!existing && (index !== Object.keys(binding.tasks!).length || index > 0 && !binding.tasks![SODPUB_ZEEBE_STEPS[index - 1]]?.receiptSha256
      || Object.values(binding.tasks!).some(value => value?.jobKey === activation.jobKey))) throw new JobExecutionError('Task activation is out of order or reuses a predecessor key.');
    return { binding, task, existing };
  };
  const brokerTaskResult = (state: ExecutionState, task: ZeebePipelineStep): ZeebeStageObservation => {
    const receiptSha256 = state.zeebe?.tasks?.[task]?.receiptSha256;
    return { jobId: state.jobId, operation: zeebeStepOperation(task), task, phase: state.phase, sourceSha256: state.sourceSha256,
      status: state.phase === 'cancelled' ? 'cancelled' : state.phase === 'paused' ? 'paused' : receiptSha256 ? 'ready' : state.phase === 'failed' ? 'failed' : 'running',
      receiptSha256, submissionSha256: zeebeStepOperation(task) === 'complete' ? state.submissionSha256 : undefined,
      packageSha256: task === 'report' && receiptSha256 ? state.packageSha256 : undefined };
  };
  const activateBrokerTask = async (jobId: string, activation: ZeebeActivation) => {
    const snapshot = (await readState(jobId)).state, initial = boundTask(snapshot, activation);
    if (initial.existing && (initial.existing.receiptSha256 || tickets.has(jobId))) return brokerTaskResult(snapshot, initial.task);
    const state = await withMetadataLock(paths(jobId).jobDir, async () => {
      const current = (await readState(jobId)).state, { binding, task, existing } = boundTask(current, activation);
      await applyPendingControl(current);
      if (zeebeStepOperation(task) === 'complete' && (current.operation !== 'complete' || !current.submissionSha256)) throw new JobExecutionError('Completion task requires a retained review submission.');
      if (!existing) {
        binding.processInstanceKey = activation.processInstanceKey; binding.activeTask = task;
        binding.tasks![task] = { jobKey: activation.jobKey };
        if (task === 'precheck') binding.prepareJobKey = activation.jobKey;
        if (task === 'report') binding.completeJobKey = activation.jobKey;
        current.attempt = 0; delete current.progress; delete current.quiescence; delete current.quiescedAttempts;
        await persist(current, `zeebe.task.${task}.bound`);
        if (current.phase === 'cancelled') pendingZeebeJobs.add(jobId);
        await audit(() => deps.audit.recordEvent({ jobId, eventType: 'execution.zeebe.task.bound', payload: { task, processInstanceKey: activation.processInstanceKey, jobKey: activation.jobKey } }));
      }
      if (task === 'suggest' && !binding.tasks!.suggest!.receiptSha256 && (current.phase === 'awaiting_review' || current.operation === 'complete')) {
        await verifyInputs(current); await verifyPreparedFiles(current, await loadManifest(deps.dataDir, jobId));
        if (current.autoApprove && current.operation === 'prepare') {
          const suggestions = await readJson<ChangeSuggestion[]>(path.join(paths(jobId).provenanceDir, 'suggestions.json'));
          await sealDecisions(current, suggestions.map(item => unattendedReviewDecision(item, 'automatic')));
        } else {
          retainTaskReady(current, task, current.preparationObservation?.receiptSha256s[3]); await persist(current, 'zeebe.task.suggest.ready');
        }
      }
      if (!binding.tasks![task]!.receiptSha256 && ['queued', 'executing'].includes(current.phase) && recoveryLimitReached(current)) {
        current.phase = 'failed'; current.error = 'Automatic task recovery limit reached. Explicitly retry in SODPUB.'; current.errorStatus = 409;
        delete current.quiescence;
        await persist(current, 'recovery.limit'); await updateManifest(jobId, { status: 'failed', error: current.error });
      }
      return current;
    });
    if (!state.zeebe!.tasks![activation.task!]!.receiptSha256 && ['queued', 'executing'].includes(state.phase)) {
      // A predecessor ticket can still be leaving the serial queue after releasing the lock.
      await tickets.get(jobId)?.done;
      const fresh = (await readState(jobId)).state;
      if (fresh.zeebe?.activeTask === activation.task && !fresh.zeebe?.tasks?.[activation.task!]?.receiptSha256 && ['queued', 'executing'].includes(fresh.phase)) schedule(jobId);
    }
    return brokerTaskResult(state, activation.task!);
  };
  const acknowledgeBrokerTask = async (jobId: string, activation: ZeebeActivation) => withMetadataLock(paths(jobId).jobDir, async () => {
    const state = (await readState(jobId)).state, { task, existing } = boundTask(state, activation);
    if (!existing?.receiptSha256 || brokerTaskResult(state, task).status !== 'ready') throw new JobExecutionError('Task has no retained ready receipt.');
    if (existing.acknowledgedAt) return;
    existing.acknowledgedAt = new Date().toISOString();
    await persist(state, `zeebe.task.${task}.acknowledged`);
    await audit(() => deps.audit.recordEvent({ jobId, eventType: 'execution.zeebe.task.acknowledged', payload: { task, processInstanceKey: activation.processInstanceKey, jobKey: activation.jobKey, receiptSha256: existing.receiptSha256 } }));
  });
  const workerStatus = () => ({ configured: Boolean(deps.workerEnabled), lastSeenAt: workerHeartbeat?.at ?? null,
    broker: workerHeartbeat?.broker ?? "unknown", control: workerHeartbeat?.control ?? "unknown",
    fresh: Boolean(workerHeartbeat && Date.now() - Date.parse(workerHeartbeat.at) < 45000) });
  const overview = () => ({ schemaVersion: "sodpub-local-executor-1", engine: "local", newJobEngine: deps.engine ?? "local",
    zeebeManagedJobs: zeebeJobs.size, zeebePendingJobs: pendingZeebeJobs.size, worker: workerStatus(), concurrency: 1,
    pausedCount: pausedJobs.size, cancelledCount: cancelledJobs.size,
    accepting: !closing, activeJobId: activeJobId ?? null, queuedJobIds: [...queue], queuedCount: queue.length,
    recoveryIssues: [...storageErrors].slice(-100).map(([jobId, error]) => ({ jobId, error: error.message })),
    implementation, ownership: "One API process per data directory; no distributed execution lease." });
  const close = async () => {
    closing = true; await draining; await Promise.all([...controlTasks]);
    for (const ticket of tickets.values()) ticket.resolve();
    tickets.clear();
    if (shutdownFailure) throw shutdownFailure;
  };
  const inspectPreparation = async (jobId: string) => withMetadataLock(paths(jobId).jobDir, async () => {
    const { state } = await readState(jobId);
    if (!state.preparationProtocol) throw new JobExecutionError('This retained job uses legacy preparation.');
    await checkTree(await jobRoot(jobId));
    return { ...await inspectPreparationSteps(preparationInput(state)), currentImplementation: state.implementation === implementation };
  });
  const inspectCompletion = async (jobId: string) => withMetadataLock(paths(jobId).jobDir, async () => {
    const { state } = await readState(jobId);
    if (!state.completionProtocol || state.operation !== 'complete') throw new JobExecutionError('No managed completion handoff is available for this job.');
    await checkTree(await jobRoot(jobId));
    return { ...await inspectCompletionSteps(completionInput(state, (await submission(state)).decisions), { verifyWorkingFiles: state.phase !== 'completed' }),
      currentImplementation: state.implementation === implementation };
  });
  const inspectFinalization = async (jobId: string) => withMetadataLock(paths(jobId).jobDir, async () => {
    const { state } = await readState(jobId);
    if (!state.finalizationProtocol || state.operation !== 'complete') throw new JobExecutionError('No managed finalization is available for this job.');
    await checkTree(await jobRoot(jobId));
    return { ...await inspectPipelineFinalization(completionInput(state, (await submission(state)).decisions), { verifyWorkingFiles: state.phase !== 'completed' }), currentImplementation: state.implementation === implementation };
  });
  const inspectWriters = async (jobId: string) => withMetadataLock(paths(jobId).jobDir, async () => {
    const { state } = await readState(jobId);
    if (!state.writerProtocol || state.operation !== 'complete') throw new JobExecutionError('No managed writer checkpoints are available for this job.');
    await checkTree(await jobRoot(jobId));
    return { ...await inspectWriterCheckpoints(completionInput(state, (await submission(state)).decisions), { verifyWorkingFiles: state.phase !== 'completed' }), currentImplementation: state.implementation === implementation };
  });
  const downloadInitialPackage = async (jobId: string, expectedSha256: unknown, deliver: (archive: { path: string; bytes: number; sha256: string }) => Promise<void>) => withMetadataLock(paths(jobId).jobDir, async () => {
    const { state } = await readState(jobId);
    if (!state.finalizationProtocol || state.operation !== 'complete' || !validHash(expectedSha256)) throw new JobExecutionError('A managed initial package and exact SHA-256 pin are required.');
    await checkTree(await jobRoot(jobId));
    const archive = await verifiedInitialArchive(completionInput(state, (await submission(state)).decisions), expectedSha256, { verifyWorkingFiles: state.phase !== 'completed' });
    await deliver(archive); // Keep the owning job lock through file delivery, including disconnected requests.
  });
  return { init, enqueueInitial, submitReview, inspect, retry, wait, overview, close, inspectPreparation, inspectCompletion, inspectFinalization, inspectWriters, downloadInitialPackage,
    initialPolicy: () => { ensureOpen(); return { implementation, engine: deps.engine === 'zeebe' ? 'zeebe' as const : 'local' as const }; },
    executionJobs: executionMonitor.list,
    usesZeebe: (jobId: string) => zeebeJobs.has(jobId),
    heartbeat: (observation: ZeebeBridgeHeartbeat) => { workerHeartbeat = { at: new Date().toISOString(), ...observation }; },
    brokerCommands, activateBrokerStage, acknowledgeBrokerStage, requestControl, resume, acknowledgeBrokerCancellation };
};
export type JobExecutor = ReturnType<typeof createJobExecutor>;
