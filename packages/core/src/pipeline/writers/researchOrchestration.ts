import {writeEvidenceJson,writeEvidenceFile} from '../evidenceWrites.js';
import { readFile } from "node:fs/promises";

import path from "node:path";

import { createBenchmarkProtocol, createProcessMiningEventLog, createXesEventLog, createRuleCoverageMatrix, createDatasetFingerprint, createReviewBurdenEstimate } from "../../researchEvaluation.js";
import { createCamundaTaskContract, createWorkerBindingMatrix, createBpmnLintReport, createCamundaDeploymentPlan, createWorkflowStateMachine } from "../../orchestration.js";
import { createZeebeCutoverPlan, createZeebeRuntimeOperationalReadiness, createZeebeTaskRetryBoundary, createZeebeWorkerHeartbeatPolicy, createZeebeVariableMappingContract, createZeebeLocalParityGate, createZeebeIncidentRunbook, createZeebePilotRolloutChecklist, createZeebeCutoverApiContract } from "../../zeebeRuntimeCutover.js";
import { createEvaluationMeasurementModel, createDatasetSuitabilityCard, createComparativeBaselineProtocol, createDissertationEvaluationReadiness } from "../../evaluationSuite.js";
import { createDissertationStudyProtocol, createEvaluationRunRecordSchema, createConditionComparisonTemplate, createBatchEvaluationAggregationPlan, createDescriptiveStatisticsTemplate, createValidityThreatRegister, createDissertationEvaluationApiContract } from "../../dissertationEvaluationRunner.js";
import { createEvaluationDashboardSpec, createEvaluationMetricCatalog, createEvaluationCsvExportSchema, createEvaluationParticipantTaskProtocol, createEvaluationDataManagementPlan, createEvaluationAnalysisNotebookPlan, createEvaluationExportApiContract } from "../../evaluationExportDashboard.js";
import { createRuntimeExecutionMode, createCamundaRuntimeAdapterContract, createWorkerRuntimeChecklist, createRuntimeEquivalencePlan } from "../../runtimeExecution.js";
import { createWorkerTaskIoSchema, createZeebeSubscriptionPlan, createWorkerErrorHandlingPolicy, createWorkerDeadLetterQueueTemplate, createWorkerReplayPlan } from "../../workerRuntime.js";
import { createWorkerHandlerRegistry, createWorkerHandlerImplementationPlan, createWorkerTaskSimulationPlan, createWorkerEvidenceWriteContract, createWorkerRuntimeAcceptanceCriteria } from "../../workerHandlerScaffold.js";
import { createWorkerDispatcherContract, createWorkerDispatchSimulationResult, createWorkerVariableValidationSchema, createWorkerTaskOutputEnvelopeSchema, createWorkerDispatchAuditTemplate } from "../../workerDispatcher.js";
import { createZeebeWorkerSubscriptionRuntime, createZeebeWorkerHandlerStatus, createZeebeJobCompletionContract, createZeebeRuntimeEquivalenceCheckpoint, createZeebeRuntimeRiskRegister, createZeebeRuntimeApiContract } from "../../zeebeRuntimeExecution.js";
import type { PipelineArtifactContext } from '../../pipeline.js';
import type { writePrivacyReleaseEvidence } from './privacyRelease.js';
import type { writeGovernanceEvidence } from './governance.js';

/** Explicit researchOrchestration artifact writer; caller owns the job mutation lock. */
export async function writeResearchOrchestrationEvidence(context: Pick<PipelineArtifactContext, "input" | "preCheckAfter" | "profileAfter" | "qualityBefore" | "qualityAfter" | "validationAfter" | "reviewedSuggestions"> & Pick<Awaited<ReturnType<typeof writePrivacyReleaseEvidence>>, "repositoryRoot"> & Pick<Awaited<ReturnType<typeof writeGovernanceEvidence>>, "researchEvaluationInput">) {
  const { input, researchEvaluationInput, preCheckAfter, profileAfter, qualityBefore, qualityAfter, validationAfter, reviewedSuggestions, repositoryRoot } = context;
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "benchmark-protocol.json"), () => (createBenchmarkProtocol(researchEvaluationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "process-mining-event-log.json"), () => (createProcessMiningEventLog(researchEvaluationInput)));
  await writeEvidenceFile(input, path.join(input.jobDir, "evaluation", "process-mining-event-log.xes"), () => (createXesEventLog(researchEvaluationInput)), "utf-8");
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "rule-coverage-matrix.json"), () => (createRuleCoverageMatrix(researchEvaluationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "dataset-fingerprint.json"), () => (createDatasetFingerprint(researchEvaluationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "review-burden-estimate.json"), () => (createReviewBurdenEstimate(researchEvaluationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "measurement-model.json"), () => (createEvaluationMeasurementModel()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "dataset-suitability-card.json"), () => (createDatasetSuitabilityCard({
    jobId: input.jobId,
    title: input.title,
    preCheck: preCheckAfter,
    profile: profileAfter,
    qualityBefore,
    qualityAfter,
    validationAfter
  })));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "comparative-baseline-protocol.json"), () => (createComparativeBaselineProtocol()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "dissertation-evaluation-readiness.json"), () => (createDissertationEvaluationReadiness({ qualityBefore, qualityAfter, validationAfter, reviewedSuggestions })));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "dissertation-study-protocol.json"), () => (createDissertationStudyProtocol()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "evaluation-run-record-schema.json"), () => (createEvaluationRunRecordSchema()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "condition-comparison-template.json"), () => (createConditionComparisonTemplate()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "batch-evaluation-aggregation-plan.json"), () => (createBatchEvaluationAggregationPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "descriptive-statistics-template.json"), () => (createDescriptiveStatisticsTemplate()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "validity-threat-register.json"), () => (createValidityThreatRegister()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "dissertation-evaluation-api-contract.json"), () => (createDissertationEvaluationApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "evaluation-dashboard-spec.json"), () => (createEvaluationDashboardSpec()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "evaluation-metric-catalog.json"), () => (createEvaluationMetricCatalog()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "evaluation-csv-export-schema.json"), () => (createEvaluationCsvExportSchema()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "evaluation-participant-task-protocol.json"), () => (createEvaluationParticipantTaskProtocol()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "evaluation-data-management-plan.json"), () => (createEvaluationDataManagementPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "evaluation-analysis-notebook-plan.json"), () => (createEvaluationAnalysisNotebookPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "evaluation", "evaluation-export-api-contract.json"), () => (createEvaluationExportApiContract()));
  const bpmnContractSnippet = createCamundaTaskContract().tasks.map((task) => `<zeebe:taskDefinition type="${task.taskType}" />`).join("\n");
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "camunda-task-contract.json"), () => (createCamundaTaskContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-binding-matrix.json"), () => (createWorkerBindingMatrix()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "bpmn-lint-report.json"), () => (createBpmnLintReport(`<bpmn:process id="sodpub_csv_improvement" isExecutable="true">${bpmnContractSnippet}</bpmn:process>`)));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "camunda-deployment-plan.json"), () => (createCamundaDeploymentPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "workflow-state-machine.json"), () => (createWorkflowStateMachine()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "runtime-execution-mode.json"), () => (createRuntimeExecutionMode()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "camunda-runtime-adapter-contract.json"), () => (createCamundaRuntimeAdapterContract()));
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-runtime-checklist.json"), () => (createWorkerRuntimeChecklist()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "runtime-equivalence-plan.json"), () => (createRuntimeEquivalencePlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-task-io-schema.json"), () => (createWorkerTaskIoSchema()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-subscription-plan.json"), () => (createZeebeSubscriptionPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-error-handling-policy.json"), () => (createWorkerErrorHandlingPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-dead-letter-queue-template.json"), () => (createWorkerDeadLetterQueueTemplate()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-replay-plan.json"), () => (createWorkerReplayPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-handler-registry.json"), () => (createWorkerHandlerRegistry()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-handler-implementation-plan.json"), () => (createWorkerHandlerImplementationPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-task-simulation-plan.json"), () => (createWorkerTaskSimulationPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-evidence-write-contract.json"), () => (createWorkerEvidenceWriteContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-runtime-acceptance-criteria.json"), () => (createWorkerRuntimeAcceptanceCriteria()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-dispatcher-contract.json"), () => (createWorkerDispatcherContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-dispatch-simulation-result.json"), () => (createWorkerDispatchSimulationResult()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-variable-validation-schema.json"), () => (createWorkerVariableValidationSchema()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-task-output-envelope-schema.json"), () => (createWorkerTaskOutputEnvelopeSchema()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "worker-dispatch-audit-template.json"), () => (createWorkerDispatchAuditTemplate()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-worker-subscription-runtime.json"), () => (createZeebeWorkerSubscriptionRuntime()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-worker-handler-status.json"), () => (createZeebeWorkerHandlerStatus()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-job-completion-contract.json"), () => (createZeebeJobCompletionContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-runtime-equivalence-checkpoint.json"), () => (createZeebeRuntimeEquivalenceCheckpoint()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-runtime-risk-register.json"), () => (createZeebeRuntimeRiskRegister()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-runtime-api-contract.json"), () => (createZeebeRuntimeApiContract()));
  const zeebeCutoverInput = {
    zeebeConfigured: false,
    workerMode: "contract",
    localEquivalencePassed: false,
    packageValid: null,
    authEnabled: false,
    auditEnabled: false
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-cutover-plan.json"), () => (createZeebeCutoverPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-runtime-operational-readiness.json"), () => (createZeebeRuntimeOperationalReadiness(zeebeCutoverInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-task-retry-boundary.json"), () => (createZeebeTaskRetryBoundary()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-worker-heartbeat-policy.json"), () => (createZeebeWorkerHeartbeatPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-variable-mapping-contract.json"), () => (createZeebeVariableMappingContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-local-parity-gate.json"), () => (createZeebeLocalParityGate(zeebeCutoverInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-incident-runbook.json"), () => (createZeebeIncidentRunbook()));
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-pilot-rollout-checklist.json"), () => (createZeebePilotRolloutChecklist()));
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "orchestration", "zeebe-cutover-api-contract.json"), () => (createZeebeCutoverApiContract()));
  const maintainabilitySourceFiles = [
    "packages/core/src/pipeline.ts",
    "packages/core/src/initialComputationProtocol.ts",
    "packages/core/src/initialComputation.ts",
    "packages/core/src/initialComputationChild.ts",
    "packages/core/src/ownedComputationProtocol.ts",
    "packages/core/src/ownedComputation.ts",
    "packages/core/src/semanticComputationProtocol.ts",
    "packages/core/src/semanticComputation.ts",
    "packages/core/src/semanticComputationChild.ts",
    "packages/core/src/report.ts",
    "packages/core/src/reportContract.ts",
    "packages/core/src/workingRevisions.ts",
    "services/api/src/workingRevisions.ts",
    "packages/core/src/dcatProfile.ts",
    "services/api/src/semanticComputation.ts",
    "services/api/src/semanticComputationAdmission.ts",
    "packages/core/src/stagedPreparation.ts",
    "packages/core/src/preparationProtocol.ts",
    "packages/core/src/pipeline/completion.ts",
    "packages/core/src/pipeline/review.ts",
    "packages/core/src/stagedCompletion.ts",
    "packages/core/src/completionProtocol.ts",
    "packages/core/src/pipelineFinalization.ts",
    "packages/core/src/finalizationProtocol.ts",
    "packages/core/src/writerCheckpoints.ts",
    "packages/core/src/writerCheckpointProtocol.ts",
    "packages/core/src/processEventCollections.ts",
    "packages/core/src/reviewedReplay.ts",
    "packages/core/src/reviewedReplayRun.ts",
    "packages/core/src/reviewedReplayCli.ts",
    "packages/core/src/buildIdentityProtocol.ts",
    "packages/core/src/buildIdentityDocumentation.ts",
    "services/api/src/buildIdentity.ts",
    "apps/frontend/src/panels/BuildIdentityPanel.tsx",
    "scripts/buildIdentity.mjs",
    "packages/core/src/deploymentObservationProtocol.ts",
    "packages/core/src/deploymentDocker.ts",
    "packages/core/src/deploymentObservation.ts",
    "packages/core/src/deploymentObservationCli.ts",
    "packages/core/src/deploymentImageProtocol.ts",
    "packages/core/src/deploymentImageArchives.ts",
    "packages/core/src/installationPreservationProtocol.ts",
    "services/api/src/installationPreservationFiles.ts",
    "services/api/src/installationPreservation.ts",
    "services/api/src/manageInstallationPreservation.ts",
    "packages/core/src/installationMaterializationProtocol.ts",
    "services/api/src/installationMaterialization.ts",
    "services/api/src/manageInstallationMaterialization.ts",
    "packages/core/src/imageImportProtocol.ts",
    "services/api/src/installationImageImport.ts",
    "services/api/src/manageInstallationImages.ts",
    "packages/core/src/installationRuntimeProtocol.ts",
    "services/api/src/installationRuntime.ts",
    "services/api/src/manageInstallationRuntime.ts",
    "packages/core/src/deploymentStartupProtocol.ts",
    "services/api/src/deploymentStartup.ts",
    "services/api/src/manageDeploymentStartup.ts",
    "packages/core/src/deploymentLifecycleProtocol.ts",
    "services/api/src/deploymentLifecycle.ts",
    "services/api/src/manageDeploymentLifecycle.ts",
    "packages/core/src/semanticWorkflow.ts",
    "packages/core/src/semanticWorkflowDocumentation.ts",
    "services/api/src/semanticWorkflow.ts",
    "apps/frontend/src/panels/SemanticWorkflowPanel.tsx",
    "apps/frontend/src/panels/semanticWorkflowText.ts",
    "packages/core/src/propertyNameRanking.ts",
    "packages/core/src/propertyRankingProtocol.ts",
    "packages/core/src/referenceValues.ts",
    "packages/core/src/localOperations.ts",
    "packages/core/src/modelingOverview.ts",
    "packages/core/src/sharedChildIdentityProtocol.ts",
    "packages/core/src/sharedChildIdentity.ts",
    "packages/core/src/sharedChildDefinition.ts",
    "packages/core/src/sharedChildBinding.ts",
    "services/api/src/nestedIdentityBinding.ts",
    "services/api/src/semanticIdentity.ts",
    "apps/frontend/src/panels/ChildIdentity.tsx",
    "services/monitor/src/protocol.ts",
    "services/monitor/src/config.ts",
    "services/monitor/src/probe.ts",
    "services/monitor/src/monitor.ts",
    "services/monitor/src/index.ts",
    "packages/core/src/sharedNestedResources.ts",
    "packages/core/src/sharedResourceContext.ts",
    "packages/core/src/sharedResourceRelations.ts",
    "packages/core/src/sharedResourceExplanation.ts",
    "services/api/src/modelingOverview.ts",
    "apps/frontend/src/panels/ModelingOverview.tsx",
    "apps/frontend/src/panels/useModelingActivityGroup.ts",
    "packages/core/src/localOperationStop.ts",
    "services/api/src/localOperations.ts",
    "services/api/src/localOperationActions.ts",
    "apps/frontend/src/panels/LocalOperationStopControls.tsx",
    "apps/frontend/src/panels/operationStopClient.ts",
    "packages/core/src/rowRelations.ts",
    "packages/core/src/referenceCycles.ts",
    "packages/core/src/nestedRelations.ts",
    "packages/core/src/nestedResourceTarget.ts",
    "packages/core/src/sourceChildRelation.ts",
    "packages/core/src/instanceRdf.ts",
    "services/api/src/rowSubjectModels.ts",
    "apps/frontend/src/panels/ImportedPropertyRanking.tsx",
    "services/api/src/processEventLog.ts",
    "services/api/src/processEventCollection.ts",
    "services/api/src/processEventXes.ts",
    "apps/frontend/src/panels/ProcessEventCollectionPanel.tsx",
    "apps/frontend/src/panels/processExportClient.ts",
    "packages/core/src/pipeline/artifactWrites.ts",
    "packages/core/src/pipeline/checkpointFiles.ts",
    "packages/core/src/pipelineArtifactProgress.ts",
    "packages/core/src/pipeline/writers/core.ts",
    "packages/core/src/pipeline/writers/privacyRelease.ts",
    "packages/core/src/pipeline/writers/governance.ts",
    "packages/core/src/pipeline/writers/researchOrchestration.ts",
    "packages/core/src/pipeline/writers/architecture.ts",
    "packages/core/src/pipeline/writers/workbenchOperations.ts",
    "packages/core/src/pipeline/writers/integrationDistribution.ts",
    "packages/core/src/evidence.ts",
    "packages/core/src/evidenceProfile.ts",
    "packages/core/src/evidenceArtifactPaths.ts",
    "packages/core/src/datasetEvidenceReadme.ts",
    "packages/core/src/pipeline/evidenceWrites.ts",
    "services/api/src/index.ts",
    "apps/frontend/src/main.tsx",
    "apps/frontend/src/i18n.ts",
    "apps/frontend/src/i18nTerms.ts",
    "apps/frontend/src/locales/de.ts",
    "apps/frontend/src/locales/en.ts",
    "apps/frontend/src/locales/types.ts",
    "apps/frontend/src/useLocale.ts",
    "apps/frontend/src/LocaleBootstrap.tsx",
    "services/worker/src/index.ts",
    "services/worker/src/zeebeExecution.ts",
    "services/api/src/jobExecution.ts",
    "services/api/src/zeebeExecution.ts",
    "packages/core/src/workflowExecution.ts",
    "packages/core/src/initialExecutionMonitoring.ts",
    "packages/core/src/jobManifest.ts",
    "services/api/src/initialExecutionMonitor.ts",
    "apps/frontend/src/panels/InitialExecutionsPanel.tsx",
    "packages/core/src/types.ts",
    "packages/core/src/evidenceValidator.ts",
    "packages/core/src/runtimeEquivalenceHarness.ts",
    "packages/core/src/workerDispatcher.ts",
    "packages/core/src/productionSecurityHardening.ts",
    "packages/core/src/integrationSmokeHarness.ts",
    "packages/core/src/zeebeRuntimeCutover.ts"
  ];
  const sourceFileMetrics = await Promise.all(maintainabilitySourceFiles.map(async (sourcePath) => {
    const raw = await readFile(path.join(repositoryRoot, sourcePath), "utf-8");
    return { path: sourcePath, lines: raw.split(/\r?\n/).length, characters: raw.length };
  }));
  return { sourceFileMetrics };
}
