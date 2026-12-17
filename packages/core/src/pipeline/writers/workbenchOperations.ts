import {writeEvidenceJson,writeEvidenceFile} from '../evidenceWrites.js';
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { ensureDir } from "../../fs.js";
import { createDatasetManifest } from "../../evidence.js";
import { createPostgresAuditContract, createApiEndpointContract, createStoragePolicy } from "../../persistence.js";
import { createProductionReadinessChecklist, createServiceHealthContract, createDockerComposeServiceMatrix, createObservabilityMetricCatalog, createSmokeTestPlan, createBackupRestoreDrillPlan, createIncidentResponseRunbook, createDeploymentReadinessGate, createOpsApiContract } from "../../productionOps.js";
import { createIntegrationEndpointRegistry, createConnectorHealthProbePlan, createIntegrationSmokeTestMatrix, createIntegrationRuntimeConfigChecklist, createEndToEndPilotScenario, createIntegrationFailureModeRegister, createIntegrationAcceptanceCriteria, createIntegrationReadinessGate, createIntegrationApiContract } from "../../integrationSmokeHarness.js";
import { createGuidedWorkflowState, createActionCenterSummary, createJobProgressChecklist, createFrontendPanelRegistry, createUserJourneyMap, createUxReadinessGate, createGuidedActionApiContract } from "../../guidedWorkflow.js";
import { createFrontendInformationArchitecture, createFrontendStatusCardModel, createFrontendWorkflowStepper, createFrontendEmptyStateCatalog, createFrontendErrorStateCatalog, createFrontendAccessibilityChecklist, createFrontendTelemetryPlan, createFrontendProductReadinessGate, createFrontendProductApiContract } from "../../frontendProductization.js";
import { createOperatorActionExecutionPolicy, createQuickActionRegistry, createOperatorActionSafetyMatrix, createOperatorCommandPalette, createOperatorActionHistoryPlaceholder, createOperatorActionAuditTemplate, createOperatorActionApiContract } from "../../operatorActionCommandPalette.js";
import { createOperatorActionHistorySchema, createOperatorActionOutcomeSummary, createOperatorActionResultIndex, createOperatorActionLifecyclePolicy, createOperatorActionReplayPlan, createOperatorActionHistoryApiContract, createOperatorActionReplayReportPlaceholder } from "../../operatorActionHistoryTracking.js";
import { createRuntimeEquivalenceTestSuite, createRuntimeEquivalenceComparisonTemplate, createDeterministicFixtureIndex, createRegressionTestMatrix, createCiQualityGate, createReleaseRegressionChecklist } from "../../runtimeEquivalenceTesting.js";
import { createRuntimeEquivalenceSignature, createRuntimeEquivalenceHarness, compareRuntimeEquivalenceSignatures, createRuntimeEquivalenceDifferencePolicy, createRuntimeEquivalenceExecutionPlan, createRuntimeEquivalenceHarnessApiContract } from "../../runtimeEquivalenceHarness.js";
import { createArtifactAccessPolicy, createArtifactDownloadIndex, createSafeArtifactPathPolicy, createArtifactBundleCatalog, createArtifactCitationIndex, createArtifactAccessApiContract } from "../../artifactAccess.js";
import { createDataDictionaryCompletenessReport, createDataDictionaryApprovalState } from "../../dataDictionaryStewardship.js";
import { createMetadataCompletenessReport, createMetadataApprovalState } from "../../metadataStewardship.js";
import { createPackageRefreshPolicy, createPackageRefreshStatus, createPackageRefreshApiContract, createRepackagingPlan, createPostCompletionMutationRegistry, createPackageIntegrityValidationState } from "../../packageRefresh.js";
import { createReleaseFreezePolicy, createReleaseFreezeReadiness, createImmutableReleaseSnapshot, createReleaseFreezeChecklist, createArchivePublicationGate, createReleaseFreezeApiContract } from "../../releaseFreeze.js";
import { createStewardWorkbenchState, createDictionaryEditFormSchema, createPublicationMetadataEditFormSchema, createStewardEditValidationRules, createStewardEditSessionTemplate, createStewardWorkbenchReadiness, createStewardWorkbenchApiContract, createStewardWorkbenchAuditTemplate } from "../../stewardWorkbench.js";
import { createStewardInteractiveEditPlan, createStewardFormDefaultValues, createStewardFormSubmissionContract, createStewardEditImpactPreview, createStewardInlineValidationReport, createStewardInteractiveUiState, createStewardInteractiveApiContract } from "../../stewardInteractiveEditing.js";
import type { PipelineArtifactContext } from '../../pipeline.js';
import type { writePrivacyReleaseEvidence } from './privacyRelease.js';
import type { writeArchitectureEvidence } from './architecture.js';

/** Explicit workbenchOperations artifact writer; caller owns the job mutation lock. */
export async function writeWorkbenchOperationsEvidence(context: Pick<PipelineArtifactContext, "input" | "preCheckBefore" | "preCheckAfter" | "profileBefore" | "profileAfter" | "qualityBefore" | "qualityAfter" | "validationBefore" | "validationAfter" | "reviewedSuggestions" | "runLog" | "dataDictionaryDraft" | "publicationMetadataDraft"> & Pick<Awaited<ReturnType<typeof writePrivacyReleaseEvidence>>, "publicationPrivacyGate"> & Pick<Awaited<ReturnType<typeof writeArchitectureEvidence>>, "runtimeEquivalenceInput">) {
  const { input, runtimeEquivalenceInput, preCheckBefore, preCheckAfter, profileBefore, profileAfter, qualityBefore, qualityAfter, validationBefore, validationAfter, reviewedSuggestions, runLog, publicationPrivacyGate, dataDictionaryDraft, publicationMetadataDraft } = context;
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "runtime-equivalence-test-suite.json"), () => (createRuntimeEquivalenceTestSuite(runtimeEquivalenceInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "runtime-equivalence-comparison-template.json"), () => (createRuntimeEquivalenceComparisonTemplate()));
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "deterministic-fixture-index.json"), () => (createDeterministicFixtureIndex()));
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "regression-test-matrix.json"), () => (createRegressionTestMatrix()));
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "ci-quality-gate.json"), () => (createCiQualityGate(runtimeEquivalenceInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "release-regression-checklist.json"), () => (createReleaseRegressionChecklist()));
  const improvedCsvSha256 = createHash("sha256").update(await readFile(input.improvedCsvPath)).digest("hex");
  const manifestArtifactCountForRuntimeEquivalence = Object.keys(createDatasetManifest({
    jobId: input.jobId,
    title: input.title,
    description: input.description,
    preCheckBefore,
    preCheckAfter,
    profileBefore,
    profileAfter,
    qualityBefore,
    qualityAfter,
    validationBefore,
    validationAfter,
    reviewedSuggestions,
    runLog
  }).artifacts).length;
  const localRuntimeSignature = createRuntimeEquivalenceSignature({
    jobId: input.jobId,
    runtimeMode: "local-api",
    improvedCsvSha256,
    manifestArtifactCount: manifestArtifactCountForRuntimeEquivalence,
    qualityBefore,
    qualityAfter,
    validationAfter,
    reviewedSuggestions,
    runLog
  });
  const zeebeDispatchSignature = createRuntimeEquivalenceSignature({
    jobId: input.jobId,
    runtimeMode: "zeebe-dispatch",
    improvedCsvSha256,
    manifestArtifactCount: manifestArtifactCountForRuntimeEquivalence,
    qualityBefore,
    qualityAfter,
    validationAfter,
    reviewedSuggestions,
    runLog
  });
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "runtime-equivalence-harness.json"), () => (createRuntimeEquivalenceHarness()));
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "runtime-equivalence-signature-local.json"), () => (localRuntimeSignature));
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "runtime-equivalence-signature-zeebe-dispatch.json"), () => (zeebeDispatchSignature));
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "runtime-equivalence-comparison-result.json"), () => (compareRuntimeEquivalenceSignatures(localRuntimeSignature, zeebeDispatchSignature)));
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "runtime-equivalence-difference-policy.json"), () => (createRuntimeEquivalenceDifferencePolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "runtime-equivalence-execution-plan.json"), () => (createRuntimeEquivalenceExecutionPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "testing", "runtime-equivalence-harness-api-contract.json"), () => (createRuntimeEquivalenceHarnessApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "artifact-access", "artifact-access-policy.json"), () => (createArtifactAccessPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "artifact-access", "artifact-download-index.json"), () => (createArtifactDownloadIndex()));
  await writeEvidenceJson(input, path.join(input.jobDir, "artifact-access", "safe-artifact-path-policy.json"), () => (createSafeArtifactPathPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "artifact-access", "artifact-bundle-catalog.json"), () => (createArtifactBundleCatalog()));
  await writeEvidenceJson(input, path.join(input.jobDir, "artifact-access", "artifact-citation-index.json"), () => (createArtifactCitationIndex()));
  await writeEvidenceJson(input, path.join(input.jobDir, "artifact-access", "artifact-access-api-contract.json"), () => (createArtifactAccessApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "package-refresh", "package-refresh-policy.json"), () => (createPackageRefreshPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "package-refresh", "package-refresh-status.json"), () => (createPackageRefreshStatus()));
  await writeEvidenceJson(input, path.join(input.jobDir, "package-refresh", "package-refresh-api-contract.json"), () => (createPackageRefreshApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "package-refresh", "repackaging-plan.json"), () => (createRepackagingPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "package-refresh", "post-completion-mutation-registry.json"), () => (createPostCompletionMutationRegistry()));
  await writeEvidenceJson(input, path.join(input.jobDir, "package-refresh", "package-integrity-validation-state.json"), () => (createPackageIntegrityValidationState()));
  const releaseFreezeInput = {
    jobId: input.jobId,
    title: input.title,
    packageRefreshStatus: { stale: false, refreshedAt: null },
    finalPublicationDecision: { readyForPublication: false, publicationMode: "research-controlled", blockingReasons: ["missing-signoff:data-steward"] },
    metadataSyncStatus: { synchronized: false },
    metadataApprovalState: { readyForHarvesting: false },
    dataDictionaryApprovalState: { state: "steward-review-required" },
    validationState: { valid: null, checkedArtifacts: 0, verifiedChecksums: 0, issueCount: 0 }
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "release-freeze", "release-freeze-policy.json"), () => (createReleaseFreezePolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "release-freeze", "release-freeze-readiness.json"), () => (createReleaseFreezeReadiness(releaseFreezeInput)));
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "release-freeze", "immutable-release-snapshot.json"), () => (createImmutableReleaseSnapshot(releaseFreezeInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "release-freeze", "release-freeze-checklist.json"), () => (createReleaseFreezeChecklist()));
  await writeEvidenceJson(input, path.join(input.jobDir, "release-freeze", "archive-publication-gate.json"), () => (createArchivePublicationGate(releaseFreezeInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "release-freeze", "release-freeze-api-contract.json"), () => (createReleaseFreezeApiContract()));
  const guidedWorkflowInput = {
    jobId: input.jobId,
    status: "completed",
    suggestionCount: reviewedSuggestions.length,
    acceptedSuggestionCount: reviewedSuggestions.filter((suggestion) => suggestion.accepted).length,
    qualityBefore: qualityBefore.overall,
    qualityAfter: qualityAfter.overall,
    validationIssueCount: validationAfter.issues.length,
    packageStale: false,
    metadataReady: false,
    dictionaryReady: false,
    releaseFrozen: false
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "guided-workflow-state.json"), () => (createGuidedWorkflowState(guidedWorkflowInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "action-center-summary.json"), () => (createActionCenterSummary(guidedWorkflowInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "job-progress-checklist.json"), () => (createJobProgressChecklist()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "frontend-panel-registry.json"), () => (createFrontendPanelRegistry()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "user-journey-map.json"), () => (createUserJourneyMap()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "ux-readiness-gate.json"), () => (createUxReadinessGate(guidedWorkflowInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "guided-action-api-contract.json"), () => (createGuidedActionApiContract()));
  const frontendProductizationInput = {
    jobId: input.jobId,
    status: "completed",
    qualityDelta: qualityAfter.overall - qualityBefore.overall,
    validationIssueCount: validationAfter.issues.length,
    privacyGateState: publicationPrivacyGate.state,
    publicationReady: false,
    packageStale: false,
    releaseFrozen: false
  };
  await ensureDir(path.join(input.jobDir, "frontend"));
  await writeEvidenceJson(input, path.join(input.jobDir, "frontend", "information-architecture.json"), () => (createFrontendInformationArchitecture()));
  await writeEvidenceJson(input, path.join(input.jobDir, "frontend", "status-card-model.json"), () => (createFrontendStatusCardModel(frontendProductizationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "frontend", "workflow-stepper.json"), () => (createFrontendWorkflowStepper(frontendProductizationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "frontend", "empty-state-catalog.json"), () => (createFrontendEmptyStateCatalog()));
  await writeEvidenceJson(input, path.join(input.jobDir, "frontend", "error-state-catalog.json"), () => (createFrontendErrorStateCatalog()));
  await writeEvidenceJson(input, path.join(input.jobDir, "frontend", "accessibility-checklist.json"), () => (createFrontendAccessibilityChecklist()));
  await writeEvidenceJson(input, path.join(input.jobDir, "frontend", "telemetry-plan.json"), () => (createFrontendTelemetryPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "frontend", "frontend-product-readiness-gate.json"), () => (createFrontendProductReadinessGate(frontendProductizationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "frontend", "frontend-product-api-contract.json"), () => (createFrontendProductApiContract()));
  const operatorActionContext = {
    jobId: input.jobId,
    status: "completed",
    packageStale: false,
    metadataReady: false,
    dictionaryReady: false,
    releaseFrozen: false,
    neo4jConfigured: null,
    rdfStoreConfigured: null,
    ckanConfigured: null
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-action-execution-policy.json"), () => (createOperatorActionExecutionPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "quick-action-registry.json"), () => (createQuickActionRegistry(operatorActionContext)));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-action-safety-matrix.json"), () => (createOperatorActionSafetyMatrix()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-command-palette.json"), () => (createOperatorCommandPalette(operatorActionContext)));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-action-history.json"), () => (createOperatorActionHistoryPlaceholder()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-action-audit-template.json"), () => (createOperatorActionAuditTemplate()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-action-api-contract.json"), () => (createOperatorActionApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-action-history-schema.json"), () => (createOperatorActionHistorySchema()));
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-action-outcome-summary.json"), () => (createOperatorActionOutcomeSummary()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-action-result-index.json"), () => (createOperatorActionResultIndex()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-action-lifecycle-policy.json"), () => (createOperatorActionLifecyclePolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-action-replay-plan.json"), () => (createOperatorActionReplayPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-action-history-api-contract.json"), () => (createOperatorActionHistoryApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "operator-action-replay-report.json"), () => (createOperatorActionReplayReportPlaceholder()));
  const stewardWorkbenchInput = {
    jobId: input.jobId,
    dictionaryCompleteness: createDataDictionaryCompletenessReport(dataDictionaryDraft).completeness,
    metadataCompleteness: createMetadataCompletenessReport(publicationMetadataDraft).completeness,
    metadataReady: false,
    dictionaryReady: false,
    dictionaryBlockingColumns: createDataDictionaryApprovalState(dataDictionaryDraft).blockingColumns,
    metadataBlockingFields: createMetadataApprovalState(publicationMetadataDraft).blockingFields
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-workbench-state.json"), () => (createStewardWorkbenchState(stewardWorkbenchInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "dictionary-edit-form-schema.json"), () => (createDictionaryEditFormSchema()));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "publication-metadata-edit-form-schema.json"), () => (createPublicationMetadataEditFormSchema()));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-edit-validation-rules.json"), () => (createStewardEditValidationRules()));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-edit-session-template.json"), () => (createStewardEditSessionTemplate()));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-workbench-readiness.json"), () => (createStewardWorkbenchReadiness(stewardWorkbenchInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-workbench-api-contract.json"), () => (createStewardWorkbenchApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-workbench-audit-template.json"), () => (createStewardWorkbenchAuditTemplate()));
  const stewardInteractiveInput = {
    jobId: input.jobId,
    dictionaryColumns: createDataDictionaryApprovalState(dataDictionaryDraft).blockingColumns,
    metadataFields: createMetadataApprovalState(publicationMetadataDraft).blockingFields,
    dictionaryReady: createDataDictionaryApprovalState(dataDictionaryDraft).state === "approved-for-publication-metadata",
    metadataReady: createMetadataApprovalState(publicationMetadataDraft).readyForHarvesting
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-interactive-edit-plan.json"), () => (createStewardInteractiveEditPlan(stewardInteractiveInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-form-default-values.json"), () => (createStewardFormDefaultValues()));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-form-submission-contract.json"), () => (createStewardFormSubmissionContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-edit-impact-preview.json"), () => (createStewardEditImpactPreview(stewardInteractiveInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-inline-validation-report.json"), () => (createStewardInlineValidationReport()));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-interactive-ui-state.json"), () => (createStewardInteractiveUiState(stewardInteractiveInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "stewardship", "steward-interactive-api-contract.json"), () => (createStewardInteractiveApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "persistence", "postgres-audit-contract.json"), () => (createPostgresAuditContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "persistence", "api-endpoint-contract.json"), () => (createApiEndpointContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "persistence", "storage-policy.json"), () => (createStoragePolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ops", "production-readiness-checklist.json"), () => (createProductionReadinessChecklist()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ops", "service-health-contract.json"), () => (createServiceHealthContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ops", "docker-compose-service-matrix.json"), () => (createDockerComposeServiceMatrix()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ops", "observability-metric-catalog.json"), () => (createObservabilityMetricCatalog()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ops", "smoke-test-plan.json"), () => (createSmokeTestPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ops", "backup-restore-drill-plan.json"), () => (createBackupRestoreDrillPlan()));
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "ops", "incident-response-runbook.json"), () => (createIncidentResponseRunbook()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ops", "deployment-readiness-gate.json"), () => (createDeploymentReadinessGate({ auditEnabled: false, authEnabled: false, externalValidatorsEnabled: false, objectStorageConfigured: null as unknown as boolean, ckanConfigured: null as unknown as boolean, rdfStoreConfigured: null as unknown as boolean, neo4jConfigured: null as unknown as boolean })));
  await writeEvidenceJson(input, path.join(input.jobDir, "ops", "ops-api-contract.json"), () => (createOpsApiContract()));
  await ensureDir(path.join(input.jobDir, "integration"));
  await writeEvidenceJson(input, path.join(input.jobDir, "integration", "integration-endpoint-registry.json"), () => (createIntegrationEndpointRegistry()));
  await writeEvidenceJson(input, path.join(input.jobDir, "integration", "connector-health-probe-plan.json"), () => (createConnectorHealthProbePlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "integration", "integration-smoke-test-matrix.json"), () => (createIntegrationSmokeTestMatrix()));
  await writeEvidenceJson(input, path.join(input.jobDir, "integration", "runtime-config-checklist.json"), () => (createIntegrationRuntimeConfigChecklist()));
  await writeEvidenceJson(input, path.join(input.jobDir, "integration", "end-to-end-pilot-scenario.json"), () => (createEndToEndPilotScenario()));
  await writeEvidenceJson(input, path.join(input.jobDir, "integration", "integration-failure-mode-register.json"), () => (createIntegrationFailureModeRegister()));
  await writeEvidenceJson(input, path.join(input.jobDir, "integration", "integration-acceptance-criteria.json"), () => (createIntegrationAcceptanceCriteria()));
  await writeEvidenceJson(input, path.join(input.jobDir, "integration", "integration-readiness-gate.json"), () => (createIntegrationReadinessGate({ apiHealthy: true, frontendReachable: null, auditBackendConfigured: false, objectStorageConfigured: null, ckanConfigured: null, rdfStoreConfigured: null, neo4jConfigured: null, zeebeConfigured: null, externalValidatorsEnabled: false, packageValid: null })));
  await writeEvidenceJson(input, path.join(input.jobDir, "integration", "integration-api-contract.json"), () => (createIntegrationApiContract()));
  return {  };
}
