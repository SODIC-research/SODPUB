import {effectiveEvidenceProfile,type EvidenceProfileId} from './evidenceProfile.js';
import { prepareCompletionArtifacts, runReportTask } from './pipeline/completion.js';
import { runStagedCompletionArtifacts, prepareStagedCompletionReport } from './stagedCompletion.js';
import { createWriterCheckpointSession } from './writerCheckpoints.js';
import type { WriterCheckpointObservation, WriterCheckpointStep } from './writerCheckpointProtocol.js';
import type { CompletionObservation } from './completionProtocol.js';
import type { FinalizationObservation } from './finalizationProtocol.js';
import type { ZeebePipelineStep } from './workflowExecution.js';
import { runPipelineFinalization } from './pipelineFinalization.js';
export { applyReviewDecisions } from './pipeline/review.js';
import { writeCoreEvidence } from './pipeline/writers/core.js';
import { observeArtifactGroup, type PipelineArtifactObserver } from './pipelineArtifactProgress.js';
import type { PreparationObservation } from './preparationProtocol.js';
import { writePrivacyReleaseEvidence, pipelineRepositoryRoot } from './pipeline/writers/privacyRelease.js';
import { writeGovernanceEvidence } from './pipeline/writers/governance.js';
import { writeResearchOrchestrationEvidence } from './pipeline/writers/researchOrchestration.js';
import { writeArchitectureEvidence } from './pipeline/writers/architecture.js';
import { writeWorkbenchOperationsEvidence } from './pipeline/writers/workbenchOperations.js';
import { writeIntegrationDistributionEvidence } from './pipeline/writers/integrationDistribution.js';
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { parseCsvFile } from "./csv.js";
import { preCheckCsv } from "./precheck.js";
import { profileCsv } from "./profiling.js";
import { createRunLog } from "./provenance.js";
import { computeQuality, createQualityMethodology } from "./quality.js";
import { generateSuggestions } from "./suggestions.js";
import type { ReviewDecision, RunLogEntry } from "./types.js";
import { validateDataset } from "./validation.js";
import { safeJsonWrite, zipDirectory } from "./fs.js";
import { createChecksumFile } from "./evidence.js";

/** Snapshot supplied by the owning API, distinct from the core's local step log. */
export type PipelineExecutionContext = {
  schemaVersion: "sodpub-pipeline-execution-context-1";
  jobId: string;
  capturedAt: string;
  operation: "prepare" | "complete";
  coordinator: "local" | "zeebe";
  computationOwner: "single-api-process";
  /** The API remains the owner; this separately identifies an observed delegated Node computation. */
  computation?: import('./initialComputationProtocol.js').InitialComputationRuntime;
  implementation: string;
  sourceSha256: string;
  submissionSha256?: string;
  attempt?: number;
  /** Confirmed orderly shutdowns within the current section/task; actual attempt stays unchanged. */
  quiescedAttempts?: number;
  intentEpoch?: string;
  controlEvents?: Array<{ timestamp: string; event: string; attempt: number }>;
  broker?: { processId: string; processInstanceKey: string; prepareJobKey: string; completeJobKey?: string;
    protocol?: 'sodpub-zeebe-2'; activeTask?: ZeebePipelineStep; tasks?: Array<{ task: ZeebePipelineStep; jobKey: string; receiptSha256?: string; acknowledgedAt?: string }>;
    prepareAcknowledgedAt?: string; completeAcknowledgedAt?: string };
  scope: string;
};
export type InitialPipelineInput = PipelineArtifactObserver & {
  evidenceProfile?:EvidenceProfileId;
  preparationProtocol?: 'sodpub-preparation-stages-1';
  preparationAnchor?: Pick<PreparationObservation, 'completedSteps' | 'headSha256' | 'bindingSha256'>;
  /** Awaited execution observer; it does not replace the evidence run log. */
  onProgress?: (entry: RunLogEntry) => void | Promise<void>;
  executionContext?: PipelineExecutionContext;
  delimiter?: string;
  jobId: string;
  title: string;
  description: string;
  originalCsvPath: string;
  metadataDir: string;
  provenanceDir: string;
  validationDir: string;
};

export type CompletionPipelineInput = InitialPipelineInput & {
  writerProtocol?: 'sodpub-evidence-writers-1';
  writerAnchor?: Pick<WriterCheckpointObservation, 'bindingSha256' | 'completedSteps' | 'headSha256'>;
  finalizationProtocol?: 'sodpub-finalization-1';
  finalizationAnchor?: Pick<FinalizationObservation, 'bindingSha256' | 'generationSha256' | 'packageReceiptSha256' | 'phase'>;
  completionProtocol?: 'sodpub-completion-stages-1';
  completionAnchor?: Pick<CompletionObservation, 'completedSteps' | 'headSha256' | 'bindingSha256'>;
  reviewMode?: "automatic" | "human-review";
  improvedCsvPath: string;
  reportDir: string;
  jobDir: string;
  packagePath: string;
  decisions: ReviewDecision[] | null;
};

const log = async (input: InitialPipelineInput, entries: RunLogEntry[], step: string, status: RunLogEntry["status"], details?: Record<string, unknown>) => {
  const entry = { step, status, timestamp: new Date().toISOString(), details };
  entries.push(entry);
  await input.onProgress?.(entry);
};

export const runInitialPipeline = async (input: InitialPipelineInput) => {
  effectiveEvidenceProfile(input.evidenceProfile);
  const runLog: RunLogEntry[] = [];
  await log(input, runLog, "pre-check", "started");
  const parsed = await parseCsvFile(input.originalCsvPath, { delimiter: input.delimiter });
  await safeJsonWrite(path.join(input.provenanceDir, "csv-dialect.json"), {
    schemaVersion: "sodpub-csv-dialect-1", delimiter: parsed.delimiter,
    selection: input.delimiter === undefined ? "automatic" : "explicit", encoding: "UTF-8"
  });
  const preCheck = preCheckCsv(parsed);
  await log(input, runLog, "pre-check", "completed", { rowCount: preCheck.rowCount, columnCount: preCheck.columnCount });

  await log(input, runLog, "profiling", "started");
  const profile = profileCsv(parsed);
  await log(input, runLog, "profiling", "completed", { duplicateRowCount: profile.duplicateRowCount });

  await log(input, runLog, "validation", "started");
  const validation = validateDataset(preCheck, profile);
  const qualityBefore = computeQuality(preCheck, profile, { title: input.title, description: input.description });
  await log(input, runLog, "validation", "completed", { issueCount: validation.issues.length });

  await log(input, runLog, "best-practice-suggestions", "started");
  const suggestions = generateSuggestions(parsed, profile);
  await log(input, runLog, "best-practice-suggestions", "completed", { suggestionCount: suggestions.length });

  await safeJsonWrite(path.join(input.validationDir, "quality-before.json"), qualityBefore);
  await safeJsonWrite(path.join(input.validationDir, "quality-methodology.json"), createQualityMethodology());
  await safeJsonWrite(path.join(input.validationDir, "validation-result.json"), validation);
  await safeJsonWrite(path.join(input.provenanceDir, "suggestions.json"), suggestions);
  await safeJsonWrite(path.join(input.provenanceDir, "bpmn-run-log-initial.json"), createRunLog(runLog));
  if (input.executionContext) await safeJsonWrite(path.join(input.provenanceDir, "execution-context-initial.json"), input.executionContext);

  return { preCheck, profile, validation, qualityBefore, suggestions, runLog };
};

export type PipelineArtifactContext = Awaited<ReturnType<typeof prepareCompletionArtifacts>>;
export type CompletionPipelineResult = Pick<PipelineArtifactContext, 'qualityBefore' | 'qualityAfter' | 'validationAfter' | 'reviewedSuggestions'> & { packagePath: string };

async function generateCompletionEvidence(input: CompletionPipelineInput) {
  const prerequisites = input.writerProtocol ? await prepareStagedCompletionReport({ ...input, executionContext: input.executionContext! }) : undefined;
  const writers = input.writerProtocol ? await createWriterCheckpointSession({ ...input, executionContext: input.executionContext! }) : undefined;
  const context = writers ? (await writers.run('reports', async () => {
    const value = await runReportTask(input, prerequisites!);
    await log(input, value.runLog, 'evidence-generation', 'started');
    return value;
  }, { encode: ({ input: _input, ...value }) => value, decode: value => ({ ...value, input }) as PipelineArtifactContext })).value
    : input.completionProtocol ? await runStagedCompletionArtifacts({ ...input, executionContext: input.executionContext! }) : await prepareCompletionArtifacts(input);
  const { runLog, qualityBefore, qualityAfter, validationAfter, reviewedSuggestions } = context;
  if (!writers) await log(input, runLog, "evidence-generation", "started");
  const group = async <T extends object>(id: Exclude<WriterCheckpointStep, 'reports'>, produce: () => Promise<T>, codec = {
    encode: (value: T) => ({ ...value }) as Record<string, unknown>, decode: (value: Record<string, unknown>) => value as T
  }) => {
    const execute = async () => { await observeArtifactGroup(input, id, 'started'); return produce(); };
    const result = writers ? await writers.run(id, execute, codec) : { value: await execute(), reused: false };
    if (!result.reused) await observeArtifactGroup(input, id, 'completed');
    return result.value;
  };
  const core = await group('core', () => writeCoreEvidence({ ...context }));
  const privacyRelease = await group('privacyRelease', () => writePrivacyReleaseEvidence({ ...context, ...core }), {
    encode: ({ repositoryRoot: _root, ...value }) => value,
    decode: value => ({ ...value, repositoryRoot: pipelineRepositoryRoot() }) as Awaited<ReturnType<typeof writePrivacyReleaseEvidence>>
  });
  const governance = await group('governance', () => writeGovernanceEvidence({ ...context, ...core, ...privacyRelease }));
  const researchOrchestration = await group('researchOrchestration', () => writeResearchOrchestrationEvidence({ ...context, ...core, ...privacyRelease, ...governance }));
  const architecture = await group('architecture', () => writeArchitectureEvidence({ ...context, ...core, ...privacyRelease, ...governance, ...researchOrchestration }));
  const workbenchOperations = await group('workbenchOperations', () => writeWorkbenchOperationsEvidence({ ...context, ...core, ...privacyRelease, ...governance, ...researchOrchestration, ...architecture }));
  await group('integrationDistribution', () => writeIntegrationDistributionEvidence({ ...context, ...core, ...privacyRelease, ...governance, ...researchOrchestration, ...architecture, ...workbenchOperations }));

  await log(input, runLog, "evidence-generation", "completed");
  return { runLog, result: { qualityBefore, qualityAfter, validationAfter, reviewedSuggestions } };
}

export const completePipelineAfterReview = async (input: CompletionPipelineInput): Promise<CompletionPipelineResult> => {
  effectiveEvidenceProfile(input.evidenceProfile);
  if (input.finalizationProtocol) return runPipelineFinalization({ ...input, executionContext: input.executionContext! }, async () => (await generateCompletionEvidence(input)).result);
  const { runLog, result } = await generateCompletionEvidence(input);
  await log(input, runLog, "packaging", "started");
  if (input.executionContext) await safeJsonWrite(path.join(input.provenanceDir, "execution-context.json"), input.executionContext);
  await writeFile(path.join(input.jobDir, "checksums-sha256.txt"), await createChecksumFile(input.jobDir), "utf-8");

  await zipDirectory(input.jobDir, input.packagePath);
  await log(input, runLog, "packaging", "completed");

  return {
    ...result,
    packagePath: input.packagePath
  };

};

