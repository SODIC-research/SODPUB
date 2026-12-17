import {writeEvidenceJson,writeEvidenceFile} from '../evidenceWrites.js';
import { readFile } from "node:fs/promises";

import path from "node:path";

import { writeEvidenceArtifacts } from "../../evidence.js";
import { createEnvironmentSnapshot, createReplayScript } from "../../reproducibility.js";
import { writeReviewedReplay } from '../../reviewedReplay.js';
import { createEvidenceManifestSchema, createChangesetSchema, createQualityReportSchema, createReviewDecisionSchema, createArtifactIndex, createCompletenessMatrix } from "../../evidenceContracts.js";
import { createAuditEventExport } from "../../persistence.js";
import { createObjectStorageExportPlan, createObjectStorageRetentionPolicy, createObjectStorageIndex, createBackupRestorePlan } from "../../objectStorage.js";
import { createRdfStoreExportPlan, createNamedGraphIndex, createSparqlSmokeQueries, createRdfStoreReadiness, rdfArtifacts } from "../../rdfStore.js";
import { createGithubCiWorkflowSpec, createGithubReleaseWorkflowSpec, createBranchProtectionPolicy, createDependencyUpdatePolicy, createReproducibleBuildAttestationPlan, createContainerBuildMatrix, createCiQualityGateStatus, createReleaseTaggingPolicy, createCiReleaseApiContract } from "../../ciReleaseAutomation.js";
import { createOpenApiSpec, createOpenApiEndpointIndex, createApiClientGenerationPlan, createApiDocumentationPortalSpec, createApiExampleRequests, createPostmanCollection, createApiDocsReadinessGate, createOpenApiApiContract } from "../../openApiDocumentation.js";
import { createDeveloperOnboardingGuide, createLocalDemoRunbook, createEvidencePackageGuide, createArchitectureDecisionRecordIndex, createDissertationIntegrationGuide, createTroubleshootingKnowledgeBase, createDocumentationSiteMap, createDocumentationReadinessGate, createDeveloperDocumentationApiContract } from "../../developerDocumentation.js";
import { createCliCommandCatalog, createResearcherCommandCookbook, createAutomationScriptIndex, createEnvironmentDiagnosticsPlan, createPackageValidationCommandContract, createBatchEvaluationCommandContract, createCliOutputSchema, createCommandReadinessGate, createCliApiContract } from "../../researcherCli.js";
import { createNeo4jGraphModel, createNeo4jImportPlan, createNeo4jReadiness, createNeo4jSmokeQuerySuite, createNeo4jImportResultPlaceholder, createNeo4jApiContract, createNeo4jConstraintCypher, createNeo4jImportCypher, createNeo4jSmokeQueryCypher } from "../../neo4jGraph.js";
import type { PipelineArtifactContext } from '../../pipeline.js';

/** Explicit integrationDistribution artifact writer; caller owns the job mutation lock. */
export async function writeIntegrationDistributionEvidence(context: Pick<PipelineArtifactContext, "input" | "qualityBefore" | "qualityAfter" | "preCheckBefore" | "preCheckAfter" | "profileBefore" | "profileAfter" | "validationBefore" | "validationAfter" | "reviewedSuggestions" | "runLog">) {
  const { input, qualityBefore, qualityAfter, preCheckBefore, preCheckAfter, profileBefore, profileAfter, validationBefore, validationAfter, reviewedSuggestions, runLog } = context;
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "ci", "github-ci-workflow-spec.json"), () => (createGithubCiWorkflowSpec()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ci", "github-release-workflow-spec.json"), () => (createGithubReleaseWorkflowSpec()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ci", "branch-protection-policy.json"), () => (createBranchProtectionPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ci", "dependency-update-policy.json"), () => (createDependencyUpdatePolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ci", "reproducible-build-attestation-plan.json"), () => (createReproducibleBuildAttestationPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ci", "container-build-matrix.json"), () => (createContainerBuildMatrix()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ci", "ci-quality-gate-status.json"), () => (createCiQualityGateStatus({ buildPassed: null as unknown as boolean, testsPassed: null as unknown as boolean, validateDemoPassed: null as unknown as boolean, evidenceArtifactCount: null as unknown as number, verifiedChecksums: null as unknown as number, securityReviewPassed: null as unknown as boolean })));
  await writeEvidenceJson(input, path.join(input.jobDir, "ci", "release-tagging-policy.json"), () => (createReleaseTaggingPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "ci", "ci-release-api-contract.json"), () => (createCiReleaseApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "api", "openapi.json"), () => (createOpenApiSpec()));
  await writeEvidenceJson(input, path.join(input.jobDir, "api", "openapi-endpoint-index.json"), () => (createOpenApiEndpointIndex()));
  await writeEvidenceJson(input, path.join(input.jobDir, "api", "api-client-generation-plan.json"), () => (createApiClientGenerationPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "api", "api-documentation-portal-spec.json"), () => (createApiDocumentationPortalSpec()));
  await writeEvidenceJson(input, path.join(input.jobDir, "api", "api-example-requests.json"), () => (createApiExampleRequests()));
  await writeEvidenceJson(input, path.join(input.jobDir, "api", "postman-collection.json"), () => (createPostmanCollection()));
  await writeEvidenceJson(input, path.join(input.jobDir, "api", "api-docs-readiness-gate.json"), () => (createApiDocsReadinessGate()));
  await writeEvidenceJson(input, path.join(input.jobDir, "api", "openapi-api-contract.json"), () => (createOpenApiApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "docs", "developer-onboarding-guide.json"), () => (createDeveloperOnboardingGuide()));
  await writeEvidenceJson(input, path.join(input.jobDir, "docs", "local-demo-runbook.json"), () => (createLocalDemoRunbook()));
  await writeEvidenceJson(input, path.join(input.jobDir, "docs", "evidence-package-guide.json"), () => (createEvidencePackageGuide()));
  await writeEvidenceJson(input, path.join(input.jobDir, "docs", "architecture-decision-record-index.json"), () => (createArchitectureDecisionRecordIndex()));
  await writeEvidenceJson(input, path.join(input.jobDir, "docs", "dissertation-integration-guide.json"), () => (createDissertationIntegrationGuide()));
  await writeEvidenceJson(input, path.join(input.jobDir, "docs", "troubleshooting-knowledge-base.json"), () => (createTroubleshootingKnowledgeBase()));
  await writeEvidenceJson(input, path.join(input.jobDir, "docs", "documentation-site-map.json"), () => (createDocumentationSiteMap()));
  await writeEvidenceJson(input, path.join(input.jobDir, "docs", "documentation-readiness-gate.json"), () => (createDocumentationReadinessGate()));
  await writeEvidenceJson(input, path.join(input.jobDir, "docs", "developer-documentation-api-contract.json"), () => (createDeveloperDocumentationApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "cli", "cli-command-catalog.json"), () => (createCliCommandCatalog()));
  await writeEvidenceJson(input, path.join(input.jobDir, "cli", "researcher-command-cookbook.json"), () => (createResearcherCommandCookbook()));
  await writeEvidenceJson(input, path.join(input.jobDir, "cli", "automation-script-index.json"), () => (createAutomationScriptIndex()));
  await writeEvidenceJson(input, path.join(input.jobDir, "cli", "environment-diagnostics-plan.json"), () => (createEnvironmentDiagnosticsPlan()));
  await writeEvidenceJson(input, path.join(input.jobDir, "cli", "package-validation-command-contract.json"), () => (createPackageValidationCommandContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "cli", "batch-evaluation-command-contract.json"), () => (createBatchEvaluationCommandContract()));
  await context.input.onCheckpoint?.();
  await writeEvidenceJson(input, path.join(input.jobDir, "cli", "cli-output-schema.json"), () => (createCliOutputSchema()));
  await writeEvidenceJson(input, path.join(input.jobDir, "cli", "command-readiness-gate.json"), () => (createCommandReadinessGate()));
  await writeEvidenceJson(input, path.join(input.jobDir, "cli", "cli-api-contract.json"), () => (createCliApiContract()));
  await writeEvidenceJson(input, path.join(input.jobDir, "persistence", "audit-event-export.json"), () => (createAuditEventExport(input.jobId, { jobId: input.jobId, title: input.title, description: input.description, originalFileName: "dataset.csv" }, qualityBefore, qualityAfter, input.decisions)));
  await writeEvidenceJson(input, path.join(input.jobDir, "reproducibility", "environment.json"), () => (createEnvironmentSnapshot(input.jobId)));
  await writeReviewedReplay(context);
  await writeEvidenceFile(input, path.join(input.jobDir, "reproducibility", "replay-command.sh"), () => (createReplayScript(input.jobId)), "utf-8");
  await writeEvidenceJson(input, path.join(input.jobDir, "schemas", "evidence-manifest.schema.json"), () => (createEvidenceManifestSchema(input.evidenceProfile)));
  await writeEvidenceJson(input, path.join(input.jobDir, "schemas", "changeset.schema.json"), () => (createChangesetSchema()));
  await writeEvidenceJson(input, path.join(input.jobDir, "schemas", "quality-report.schema.json"), () => (createQualityReportSchema()));
  await writeEvidenceJson(input, path.join(input.jobDir, "schemas", "review-decision.schema.json"), () => (createReviewDecisionSchema()));
  await writeEvidenceArtifacts(input.jobDir, {
    ...(input.evidenceProfile===undefined?{}:{evidenceProfile:input.evidenceProfile}),
    ...(input.preparationProtocol ? { preparationProtocol: input.preparationProtocol } : {}),
    ...(input.completionProtocol ? { completionProtocol: input.completionProtocol } : {}),
    ...(input.writerProtocol ? { writerProtocol: input.writerProtocol } : {}),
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
  });
  const evidenceManifest = JSON.parse(await readFile(path.join(input.jobDir, "manifest.json"), "utf-8")) as { artifacts?: Record<string, string> };
  await writeEvidenceJson(input, path.join(input.jobDir, "evidence", "artifact-index.json"), () => (createArtifactIndex(evidenceManifest)));
  await writeEvidenceJson(input, path.join(input.jobDir, "evidence", "completeness-matrix.json"), () => (createCompletenessMatrix(evidenceManifest)));
  await writeEvidenceJson(input, path.join(input.jobDir, "object-storage", "export-plan.json"), () => (createObjectStorageExportPlan(input.jobId, evidenceManifest)));
  await writeEvidenceJson(input, path.join(input.jobDir, "object-storage", "retention-policy.json"), () => (createObjectStorageRetentionPolicy()));
  await writeEvidenceJson(input, path.join(input.jobDir, "object-storage", "object-index.json"), () => (createObjectStorageIndex(input.jobId, evidenceManifest)));
  await writeEvidenceJson(input, path.join(input.jobDir, "object-storage", "backup-restore-plan.json"), () => (createBackupRestorePlan(input.jobId)));
  await writeEvidenceJson(input, path.join(input.jobDir, "rdf-store", "export-plan.json"), () => (createRdfStoreExportPlan({ jobId: input.jobId, title: input.title })));
  await writeEvidenceJson(input, path.join(input.jobDir, "rdf-store", "named-graph-index.json"), () => (createNamedGraphIndex({ jobId: input.jobId, title: input.title })));
  await writeEvidenceFile(input, path.join(input.jobDir, "rdf-store", "sparql-smoke-queries.rq"), () => (createSparqlSmokeQueries(input.jobId)), "utf-8");
  await writeEvidenceJson(input, path.join(input.jobDir, "rdf-store", "readiness.json"), () => (createRdfStoreReadiness({ rdfArtifactCount: rdfArtifacts.length, contractConformant: true, dcatRequiredCoverage: 1 })));
  const neo4jGraphInput = {
    jobId: input.jobId,
    title: input.title,
    description: input.description,
    qualityBefore,
    qualityAfter,
    validationAfter,
    reviewedSuggestions
  };
  await writeEvidenceJson(input, path.join(input.jobDir, "graph", "neo4j-graph-model.json"), () => (createNeo4jGraphModel()));
  await writeEvidenceJson(input, path.join(input.jobDir, "graph", "neo4j-import-plan.json"), () => (createNeo4jImportPlan(neo4jGraphInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "graph", "neo4j-readiness.json"), () => (createNeo4jReadiness(neo4jGraphInput)));
  await writeEvidenceJson(input, path.join(input.jobDir, "graph", "neo4j-smoke-query-suite.json"), () => (createNeo4jSmokeQuerySuite(input.jobId)));
  await writeEvidenceJson(input, path.join(input.jobDir, "graph", "neo4j-import-result.json"), () => (createNeo4jImportResultPlaceholder()));
  await writeEvidenceJson(input, path.join(input.jobDir, "graph", "neo4j-api-contract.json"), () => (createNeo4jApiContract()));
  await writeEvidenceFile(input, path.join(input.jobDir, "graph", "neo4j-constraints.cypher"), () => (createNeo4jConstraintCypher()), "utf-8");
  await writeEvidenceFile(input, path.join(input.jobDir, "graph", "neo4j-import.cypher"), () => (createNeo4jImportCypher(neo4jGraphInput)), "utf-8");
  await writeEvidenceFile(input, path.join(input.jobDir, "graph", "neo4j-smoke-queries.cypher"), () => (createNeo4jSmokeQueryCypher(input.jobId)), "utf-8");
  return {  };
}
