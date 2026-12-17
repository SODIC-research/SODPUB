import type { Express } from "express";
import path from "node:path";
import {
  createPipelinePaths,
  readJson
} from "@sodpub/core";

export const registerDomainArtifactSummaryRoutes = (app: Express, deps: { dataDir: string }) => {
  app.get("/api/jobs/:jobId/federation", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const catalogFederationPlan = await readJson(path.join(paths.jobDir, "federation", "catalog-federation-plan.json"));
      const harvestingEndpointDescriptor = await readJson(path.join(paths.jobDir, "federation", "harvesting-endpoint-descriptor.json"));
      const portalFederationChecklist = await readJson(path.join(paths.jobDir, "federation", "portal-federation-checklist.json"));
      const catalogRecordPreview = await readJson(path.join(paths.jobDir, "federation", "catalog-record-preview.json"));
      const federationQualityGate = await readJson(path.join(paths.jobDir, "federation", "federation-quality-gate.json"));
      res.json({ catalogFederationPlan, harvestingEndpointDescriptor, portalFederationChecklist, catalogRecordPreview, federationQualityGate });
    } catch {
      res.status(404).json({ error: "Federation artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/connectors", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const connectorCapabilityMatrix = await readJson(path.join(paths.jobDir, "connectors", "connector-capability-matrix.json"));
      const connectorHealthChecklist = await readJson(path.join(paths.jobDir, "connectors", "connector-health-checklist.json"));
      const connectorFallbackPlan = await readJson(path.join(paths.jobDir, "connectors", "connector-fallback-plan.json"));
      const connectorPublicationSafetyMatrix = await readJson(path.join(paths.jobDir, "connectors", "connector-publication-safety-matrix.json"));
      const connectorIntegrationTestPlan = await readJson(path.join(paths.jobDir, "connectors", "connector-integration-test-plan.json"));
      res.json({ connectorCapabilityMatrix, connectorHealthChecklist, connectorFallbackPlan, connectorPublicationSafetyMatrix, connectorIntegrationTestPlan });
    } catch {
      res.status(404).json({ error: "Connector health artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/deployment", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const productionDeploymentReadiness = await readJson(path.join(paths.jobDir, "deployment", "production-readiness.json"));
      const environmentVariableMatrix = await readJson(path.join(paths.jobDir, "deployment", "environment-variable-matrix.json"));
      const dockerComposeProductionProfile = await readJson(path.join(paths.jobDir, "deployment", "docker-compose-production-profile.json"));
      const kubernetesDeploymentSketch = await readJson(path.join(paths.jobDir, "deployment", "kubernetes-deployment-sketch.json"));
      const operationalRunbook = await readJson(path.join(paths.jobDir, "deployment", "operational-runbook.json"));
      res.json({ productionDeploymentReadiness, environmentVariableMatrix, dockerComposeProductionProfile, kubernetesDeploymentSketch, operationalRunbook });
    } catch {
      res.status(404).json({ error: "Deployment artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/publication", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const replicationPackageManifest = await readJson(path.join(paths.jobDir, "publication", "replication-package-manifest.json"));
      const zenodoMetadataDraft = await readJson(path.join(paths.jobDir, "publication", "zenodo-metadata-draft.json"));
      const githubReleasePlan = await readJson(path.join(paths.jobDir, "publication", "github-release-plan.json"));
      const artifactCitationBundle = await readJson(path.join(paths.jobDir, "publication", "artifact-citation-bundle.json"));
      const openScienceReadiness = await readJson(path.join(paths.jobDir, "publication", "open-science-readiness.json"));
      res.json({ replicationPackageManifest, zenodoMetadataDraft, githubReleasePlan, artifactCitationBundle, openScienceReadiness });
    } catch {
      res.status(404).json({ error: "Publication artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/compliance", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const standardsCoverageMatrix = await readJson(path.join(paths.jobDir, "compliance", "standards-coverage-matrix.json"));
      const profileConformanceRoadmap = await readJson(path.join(paths.jobDir, "compliance", "profile-conformance-roadmap.json"));
      const vocabularyUsageIndex = await readJson(path.join(paths.jobDir, "compliance", "vocabulary-usage-index.json"));
      const interoperabilityRiskAssessment = await readJson(path.join(paths.jobDir, "compliance", "interoperability-risk-assessment.json"));
      const standardsCitationMap = await readJson(path.join(paths.jobDir, "compliance", "standards-citation-map.json"));
      res.json({ standardsCoverageMatrix, profileConformanceRoadmap, vocabularyUsageIndex, interoperabilityRiskAssessment, standardsCitationMap });
    } catch {
      res.status(404).json({ error: "Compliance artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/security", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const securityThreatModel = await readJson(path.join(paths.jobDir, "security", "threat-model.json"));
      const apiSecurityPolicy = await readJson(path.join(paths.jobDir, "security", "api-security-policy.json"));
      const secretsConfigurationChecklist = await readJson(path.join(paths.jobDir, "security", "secrets-configuration-checklist.json"));
      const deploymentHardeningChecklist = await readJson(path.join(paths.jobDir, "security", "deployment-hardening-checklist.json"));
      const securityReviewGate = await readJson(path.join(paths.jobDir, "security", "security-review-gate.json"));
      res.json({ securityThreatModel, apiSecurityPolicy, secretsConfigurationChecklist, deploymentHardeningChecklist, securityReviewGate });
    } catch {
      res.status(404).json({ error: "Security artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/observability", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const runtimeMetrics = await readJson(path.join(paths.jobDir, "observability", "runtime-metrics.json"));
      const runtimeHealthReport = await readJson(path.join(paths.jobDir, "observability", "runtime-health-report.json"));
      const sloPolicy = await readJson(path.join(paths.jobDir, "observability", "slo-policy.json"));
      const errorTaxonomy = await readJson(path.join(paths.jobDir, "observability", "error-taxonomy.json"));
      const monitoringDashboardSpec = await readJson(path.join(paths.jobDir, "observability", "monitoring-dashboard-spec.json"));
      res.json({ runtimeMetrics, runtimeHealthReport, sloPolicy, errorTaxonomy, monitoringDashboardSpec });
    } catch {
      res.status(404).json({ error: "Observability artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/release", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const versionManifest = await readJson(path.join(paths.jobDir, "release", "version-manifest.json"));
      const datasetVersionDiff = await readJson(path.join(paths.jobDir, "release", "dataset-version-diff.json"));
      const publicationDecisionRecord = await readJson(path.join(paths.jobDir, "release", "publication-decision-record.json"));
      const landingPageMetadata = await readJson(path.join(paths.jobDir, "release", "landing-page-metadata.json"));
      res.json({ versionManifest, datasetVersionDiff, publicationDecisionRecord, landingPageMetadata });
    } catch {
      res.status(404).json({ error: "Release artifacts not found" });
    }
  });
};
