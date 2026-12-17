import {writeEvidenceJson,writeEvidenceFile} from '../evidenceWrites.js';

import path from "node:path";

import { createQualityDelta, summarizeRuleResults } from "../../ruleCatalog.js";
import { createPublishabilityAssessment, createDcatProfileCompliance, createRiskRegister, createAutomationPolicy, createResearchClaimTrace, createCitationCff } from "../../publishability.js";
import { createFairAssessment, createInteroperabilityScore, createSemanticMappingSuggestions, createReplayPlan } from "../../interoperability.js";
import { createFrictionlessDataPackage, createWorkflowTrace, createRoCrateMetadata, createSpdxLite, createPortalConnectorContract, createEvaluationSnapshot } from "../../publicationBundle.js";
import { createOperatorActionList } from "../../evidenceContracts.js";
import { createManualReviewRequirements } from "../../reviewGovernance.js";
import { createCkanMetadataArtifacts, createCkanPublicationContract, createPortalPublicationReadiness } from "../../ckanConnector.js";
import { createQualityIssueRegister, createColumnQualityMatrix, createRemediationPlan, createRuleSeverityProfile } from "../../dataQuality.js";
import { createRuleRegistry, createRuleExecutionTrace, createRuleExplainabilityReport, createAutomationDecisionMatrix, createRulePluginContract } from "../../ruleEngine.js";
import { createRuntimeMetrics, createRuntimeHealthReport, createServiceLevelObjectivePolicy, createErrorTaxonomy, createMonitoringDashboardSpec } from "../../observability.js";
import { createSecurityThreatModel, createApiSecurityPolicy, createSecretsConfigurationChecklist, createDeploymentHardeningChecklist, createSecurityReviewGate } from "../../security.js";
import { createProductionSecurityRolePermissionMatrix, createEndpointAuthorizationMatrix, createSecurityHeadersPolicy, createRateLimitPolicy, createSecretExposureScanPlan, createProductionAuthConfigurationGuide, createAuditTrailCompletenessPolicy, createSecurityHardeningReadinessGate, createSecurityHardeningApiContract } from "../../productionSecurityHardening.js";
import { createStandardsCoverageMatrix, createProfileConformanceRoadmap, createVocabularyUsageIndex, createInteroperabilityRiskAssessment, createStandardsCitationMap } from "../../standardsCompliance.js";
import { createReplicationPackageManifest, createZenodoMetadataDraft, createGitHubReleasePlan, createArtifactCitationBundle, createOpenScienceReadiness } from "../../publication.js";
import { createProductionDeploymentReadiness, createEnvironmentVariableMatrix, createDockerComposeProductionProfile, createKubernetesDeploymentSketch, createOperationalRunbook } from "../../deployment.js";
import { createConnectorCapabilityMatrix, createConnectorHealthChecklist, createConnectorFallbackPlan, createConnectorPublicationSafetyMatrix, createConnectorIntegrationTestPlan } from "../../connectorHealth.js";
import { createCatalogFederationPlan, createHarvestingEndpointDescriptor, createPortalFederationChecklist, createCatalogRecordPreview, createFederationQualityGate } from "../../catalogFederation.js";
import { createOperatorWorkflowDashboard, createGateDecisionSummary, createReviewQueue, createDownloadBundleIndex, createNextActionPlan } from "../../operatorConsole.js";
import { createRolePermissionMatrix, createApprovalWorkflowState, createPublicationApprovalRecord, createExceptionRequestTemplate, createSignOffChecklist } from "../../approvalWorkflow.js";
import { createSignoffLedger, createSignoffApiContract, createApprovalAuditPolicy, createSignoffValidationReport, createFinalPublicationDecision } from "../../signoffExecution.js";
import type { PipelineArtifactContext } from '../../pipeline.js';
import type { writeCoreEvidence } from './core.js';

/** Explicit governance artifact writer; caller owns the job mutation lock. */
export async function writeGovernanceEvidence(context: Pick<PipelineArtifactContext, "input" | "runLog" | "qualityBefore" | "qualityAfter" | "validationAfter" | "reviewedSuggestions" | "preCheckAfter" | "profileAfter" | "improvedParsed" | "publicationMetadataDraft" | "preCheckBefore" | "profileBefore" | "validationBefore"> & Pick<Awaited<ReturnType<typeof writeCoreEvidence>>, "privacyRiskAssessment">) {
  const { input, runLog, qualityBefore, qualityAfter, validationAfter, reviewedSuggestions, privacyRiskAssessment, preCheckAfter, profileAfter, improvedParsed, publicationMetadataDraft, preCheckBefore, profileBefore, validationBefore } = context;
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "observability", "runtime-metrics.json"), () => (createRuntimeMetrics({
    jobId: input.jobId,
    runLog,
    qualityBefore,
    qualityAfter,
    validationAfter,
    reviewedSuggestions
  })));
  await writeEvidenceJson(input, path.join(input.jobDir, "observability", "runtime-health-report.json"), () => (createRuntimeHealthReport({ runLog, validationAfter, qualityAfter })));
  await writeEvidenceJson(input, path.join(input.jobDir, "observability", "slo-policy.json"), () => (createServiceLevelObjectivePolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "observability", "error-taxonomy.json"), () => (createErrorTaxonomy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "observability", "monitoring-dashboard-spec.json"), () => (createMonitoringDashboardSpec()));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "threat-model.json"), () => (createSecurityThreatModel()));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "api-security-policy.json"), () => (createApiSecurityPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "secrets-configuration-checklist.json"), () => (createSecretsConfigurationChecklist()));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "deployment-hardening-checklist.json"), () => (createDeploymentHardeningChecklist()));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "security-review-gate.json"), () => (createSecurityReviewGate({
    validationAfter,
    privacyOverallRisk: privacyRiskAssessment.overallRisk,
    packageValidationAvailable: true
  })));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "role-permission-matrix.json"), () => (createProductionSecurityRolePermissionMatrix()));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "endpoint-authorization-matrix.json"), () => (createEndpointAuthorizationMatrix()));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "security-headers-policy.json"), () => (createSecurityHeadersPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "rate-limit-policy.json"), () => (createRateLimitPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "secret-exposure-scan-plan.json"), () => (createSecretExposureScanPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "production-auth-configuration-guide.json"), () => (createProductionAuthConfigurationGuide()));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "audit-trail-completeness-policy.json"), () => (createAuditTrailCompletenessPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "security-hardening-readiness-gate.json"), () => (createSecurityHardeningReadinessGate({ authEnabled: false, auditEnabled: false, objectStorageConfigured: null, ckanConfigured: null, rdfStoreConfigured: null, neo4jConfigured: null, externalValidatorsEnabled: false })));
  await writeEvidenceJson(input, path.join(input.jobDir, "security", "security-hardening-api-contract.json"), () => (createSecurityHardeningApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "compliance", "standards-coverage-matrix.json"), () => (createStandardsCoverageMatrix({ qualityAfter, validationAfter })));
  await writeEvidenceJson(input, path.join(input.jobDir, "compliance", "profile-conformance-roadmap.json"), () => (createProfileConformanceRoadmap()));
  await writeEvidenceJson(input, path.join(input.jobDir, "compliance", "vocabulary-usage-index.json"), () => (createVocabularyUsageIndex()));
  await writeEvidenceJson(input, path.join(input.jobDir, "compliance", "interoperability-risk-assessment.json"), () => (createInteroperabilityRiskAssessment({ qualityAfter, validationAfter })));
  await writeEvidenceJson(input, path.join(input.jobDir, "compliance", "standards-citation-map.json"), () => (createStandardsCitationMap()));
  const publicationInput = {
    jobId: input.jobId,
    title: input.title,
    description: input.description,
    qualityBefore,
    qualityAfter,
    validationAfter,
    reviewedSuggestions
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "publication", "replication-package-manifest.json"), () => (createReplicationPackageManifest(publicationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "publication", "zenodo-metadata-draft.json"), () => (createZenodoMetadataDraft(publicationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "publication", "github-release-plan.json"), () => (createGitHubReleasePlan(publicationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "publication", "artifact-citation-bundle.json"), () => (createArtifactCitationBundle(publicationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "publication", "open-science-readiness.json"), () => (createOpenScienceReadiness(publicationInput)));
  const deploymentInput = {
    jobId: input.jobId,
    title: input.title
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "deployment", "production-readiness.json"), () => (createProductionDeploymentReadiness()));
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "deployment", "environment-variable-matrix.json"), () => (createEnvironmentVariableMatrix()));
  await writeEvidenceJson(input, path.join(input.jobDir, "deployment", "docker-compose-production-profile.json"), () => (createDockerComposeProductionProfile()));
  await writeEvidenceJson(input, path.join(input.jobDir, "deployment", "kubernetes-deployment-sketch.json"), () => (createKubernetesDeploymentSketch()));
  await writeEvidenceJson(input, path.join(input.jobDir, "deployment", "operational-runbook.json"), () => (createOperationalRunbook(deploymentInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "connectors", "connector-capability-matrix.json"), () => (createConnectorCapabilityMatrix()));
  await writeEvidenceJson(input, path.join(input.jobDir, "connectors", "connector-health-checklist.json"), () => (createConnectorHealthChecklist()));
  await writeEvidenceJson(input, path.join(input.jobDir, "connectors", "connector-fallback-plan.json"), () => (createConnectorFallbackPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "connectors", "connector-publication-safety-matrix.json"), () => (createConnectorPublicationSafetyMatrix()));
  await writeEvidenceJson(input, path.join(input.jobDir, "connectors", "connector-integration-test-plan.json"), () => (createConnectorIntegrationTestPlan()));
  const catalogFederationInput = {
    jobId: input.jobId,
    title: input.title,
    description: input.description
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "federation", "catalog-federation-plan.json"), () => (createCatalogFederationPlan(catalogFederationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "federation", "harvesting-endpoint-descriptor.json"), () => (createHarvestingEndpointDescriptor(catalogFederationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "federation", "portal-federation-checklist.json"), () => (createPortalFederationChecklist()));
  await writeEvidenceJson(input, path.join(input.jobDir, "federation", "catalog-record-preview.json"), () => (createCatalogRecordPreview(catalogFederationInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "federation", "federation-quality-gate.json"), () => (createFederationQualityGate({
    validationIssuesAfter: validationAfter.issues.length,
    privacyRisk: privacyRiskAssessment.overallRisk,
    securityGatePassed: true,
    publicationReady: true,
    connectorSafetyDocumented: true
  })));
  const operatorConsoleInput = {
    jobId: input.jobId,
    title: input.title,
    qualityBefore,
    qualityAfter,
    validationAfter,
    reviewedSuggestions,
    privacyRisk: privacyRiskAssessment.overallRisk,
    securityGatePassed: true,
    federationReady: validationAfter.issues.length === 0 && privacyRiskAssessment.overallRisk !== "high"
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "workflow-dashboard.json"), () => (createOperatorWorkflowDashboard(operatorConsoleInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "gate-decision-summary.json"), () => (createGateDecisionSummary(operatorConsoleInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "review-queue.json"), () => (createReviewQueue(operatorConsoleInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "download-bundle-index.json"), () => (createDownloadBundleIndex()));
  await writeEvidenceJson(input, path.join(input.jobDir, "operator-console", "next-action-plan.json"), () => (createNextActionPlan(operatorConsoleInput)));
  const approvalWorkflowInput = {
    jobId: input.jobId,
    title: input.title,
    qualityBefore,
    qualityAfter,
    validationAfter,
    privacyRisk: privacyRiskAssessment.overallRisk,
    securityGatePassed: true,
    federationReady: validationAfter.issues.length === 0 && privacyRiskAssessment.overallRisk !== "high",
    strictValidationProductionPassed: false
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "approval", "role-permission-matrix.json"), () => (createRolePermissionMatrix()));
  await writeEvidenceJson(input, path.join(input.jobDir, "approval", "approval-workflow-state.json"), () => (createApprovalWorkflowState(approvalWorkflowInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "approval", "publication-approval-record.json"), () => (createPublicationApprovalRecord(approvalWorkflowInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "approval", "exception-request-template.json"), () => (createExceptionRequestTemplate(approvalWorkflowInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "approval", "signoff-checklist.json"), () => (createSignOffChecklist(approvalWorkflowInput)));
  const approvalWorkflowState = createApprovalWorkflowState(approvalWorkflowInput);
  const signoffInput = {
    jobId: input.jobId,
    privacyRisk: privacyRiskAssessment.overallRisk,
    approvalState: approvalWorkflowState.state,
    productionState: approvalWorkflowState.productionState
  };
  const signoffLedger = createSignoffLedger(signoffInput);
  await writeEvidenceJson(input, path.join(input.jobDir, "approval", "signoff-ledger.json"), () => (signoffLedger));
  await writeEvidenceJson(input, path.join(input.jobDir, "approval", "signoff-api-contract.json"), () => (createSignoffApiContract()));
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "approval", "approval-audit-policy.json"), () => (createApprovalAuditPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "approval", "signoff-validation-report.json"), () => (createSignoffValidationReport(signoffLedger)));
  await writeEvidenceJson(input, path.join(input.jobDir, "approval", "final-publication-decision.json"), () => (createFinalPublicationDecision(signoffInput, signoffLedger)));
  await writeEvidenceJson(input, path.join(input.validationDir, "quality-delta.json"), () => (createQualityDelta(qualityBefore, qualityAfter)));
  await writeEvidenceJson(input, path.join(input.validationDir, "rule-results.json"), () => (summarizeRuleResults(reviewedSuggestions)));
  await writeEvidenceJson(input, path.join(input.jobDir, "rules", "rule-registry.json"), () => (createRuleRegistry()));
  await writeEvidenceJson(input, path.join(input.jobDir, "rules", "rule-execution-trace.json"), () => (createRuleExecutionTrace(reviewedSuggestions)));
  await writeEvidenceJson(input, path.join(input.jobDir, "rules", "rule-explainability-report.json"), () => (createRuleExplainabilityReport(reviewedSuggestions)));
  await writeEvidenceJson(input, path.join(input.jobDir, "rules", "automation-decision-matrix.json"), () => (createAutomationDecisionMatrix(reviewedSuggestions)));
  await writeEvidenceJson(input, path.join(input.jobDir, "rules", "rule-plugin-contract.json"), () => (createRulePluginContract()));
  const qualityIssueRegister = createQualityIssueRegister({
    preCheck: preCheckAfter,
    profile: profileAfter,
    quality: qualityAfter,
    validation: validationAfter,
    suggestions: reviewedSuggestions
  });
  await writeEvidenceJson(input, path.join(input.jobDir, "data-quality", "issue-register.json"), () => (qualityIssueRegister));
  await writeEvidenceJson(input, path.join(input.jobDir, "data-quality", "column-quality-matrix.json"), () => (createColumnQualityMatrix(profileAfter)));
  await writeEvidenceJson(input, path.join(input.jobDir, "data-quality", "remediation-plan.json"), () => (createRemediationPlan(qualityIssueRegister)));
  await writeEvidenceJson(input, path.join(input.jobDir, "data-quality", "rule-severity-profile.json"), () => (createRuleSeverityProfile(reviewedSuggestions)));
  await writeEvidenceJson(input, path.join(input.validationDir, "publishability-assessment.json"), () => (createPublishabilityAssessment({ qualityBefore, qualityAfter, validationAfter, reviewedSuggestions })));
  await writeEvidenceJson(input, path.join(input.validationDir, "dcat-profile-compliance.json"), () => (createDcatProfileCompliance(profileAfter, validationAfter)));
  await writeEvidenceJson(input, path.join(input.jobDir, "governance", "risk-register.json"), () => (createRiskRegister(reviewedSuggestions)));
  await writeEvidenceJson(input, path.join(input.jobDir, "governance", "automation-policy.json"), () => (createAutomationPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "governance", "manual-review-requirements.json"), () => (createManualReviewRequirements()));
  await writeEvidenceJson(input, path.join(input.jobDir, "governance", "operator-action-list.json"), () => (createOperatorActionList(reviewedSuggestions, qualityBefore, qualityAfter)));
  await writeEvidenceJson(input, path.join(input.provenanceDir, "research-claim-trace.json"), () => (createResearchClaimTrace({ qualityBefore, qualityAfter, reviewedSuggestions })));
  await writeEvidenceFile(input, path.join(input.jobDir, "CITATION.cff"), () => (createCitationCff("1.140.0")), "utf-8");
  await writeEvidenceJson(input, path.join(input.validationDir, "fair-assessment.json"), () => (createFairAssessment({ profile: profileAfter, quality: qualityAfter, validation: validationAfter })));
  await writeEvidenceJson(input, path.join(input.validationDir, "interoperability-score.json"), () => (createInteroperabilityScore({ preCheck: preCheckAfter, profile: profileAfter, quality: qualityAfter, validation: validationAfter, reviewedSuggestions })));
  await writeEvidenceJson(input, path.join(input.metadataDir, "semantic-mapping-suggestions.json"), () => (createSemanticMappingSuggestions(profileAfter, improvedParsed.records)));
  await writeEvidenceJson(input, path.join(input.provenanceDir, "replay-plan.json"), () => (createReplayPlan({ jobId: input.jobId, reviewedSuggestions })));
  for (const [file, artifact] of Object.entries(createCkanMetadataArtifacts(publicationMetadataDraft))) {
    await writeEvidenceJson(input, path.join(input.jobDir, 'connectors', file), () => (artifact));
  }
  await writeEvidenceJson(input, path.join(input.jobDir, "connectors", "ckan-publication-contract.json"), () => (createCkanPublicationContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "connectors", "portal-publication-readiness.json"), () => (createPortalPublicationReadiness({
    qualityAfterOverall: qualityAfter.overall,
    dcatRequiredCoverage: 1,
    acceptedChanges: reviewedSuggestions.filter((item) => item.accepted).length,
    rejectedChanges: reviewedSuggestions.filter((item) => !item.accepted).length
  })));
  await writeEvidenceJson(input, path.join(input.metadataDir, "datapackage.json"), () => (createFrictionlessDataPackage({ jobId: input.jobId, title: input.title, description: input.description, profile: profileAfter, preCheck: preCheckAfter })));
  await writeEvidenceJson(input, path.join(input.provenanceDir, "workflow-trace.json"), () => (createWorkflowTrace({ jobId: input.jobId, runLog, reviewedSuggestions })));
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "reproducibility", "ro-crate-metadata.json"), () => (createRoCrateMetadata({ jobId: input.jobId, title: input.title, description: input.description })));
  await writeEvidenceJson(input, path.join(input.jobDir, "reproducibility", "spdx-lite.json"), () => (createSpdxLite({ jobId: input.jobId })));
  await writeEvidenceJson(input, path.join(input.jobDir, "connectors", "portal-connector-contract.json"), () => (createPortalConnectorContract()));
  await writeEvidenceJson(input, path.join(input.validationDir, "evaluation-snapshot.json"), () => (createEvaluationSnapshot({ qualityBefore, qualityAfter, validationAfter, reviewedSuggestions })));
  const researchEvaluationInput = {
    jobId: input.jobId,
    title: input.title,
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
  };
  return { researchEvaluationInput };
}
