import type { Express } from "express";
import {
  SODPUB_VERSION,
  createBackupRestoreDrillPlan,
  createBranchProtectionPolicy,
  createCiQualityGateStatus,
  createCiReleaseApiContract,
  createContainerBuildMatrix,
  createDependencyUpdatePolicy,
  createDeploymentReadinessGate,
  createDockerComposeServiceMatrix,
  createGithubCiWorkflowSpec,
  createGithubReleaseWorkflowSpec,
  createIncidentResponseRunbook,
  createObservabilityMetricCatalog,
  createOpsApiContract,
  createProductionReadinessChecklist,
  createReleaseTaggingPolicy,
  createReproducibleBuildAttestationPlan,
  createServiceHealthContract,
  createSmokeTestPlan
} from "@sodpub/core";
import { getAuthStatus, requireMinimumRole } from "../auth.js";
import type { createServiceMonitor } from "../serviceStatus.js";
import type { JobExecutor } from "../jobExecution.js";
import { isCkanConfigured } from "../ckan.js";
import { isNeo4jConfigured } from "../neo4j.js";
import { isObjectStorageConfigured } from "../objectStorage.js";
import { isRdfStoreConfigured } from "../rdfStore.js";
import type { ApiDataOwnership } from '../dataOwnership.js';
import { observeBuildIdentity } from '../buildIdentity.js';
import { semanticComputationSnapshot } from '../semanticComputation.js';

type AuditLike = {
  enabled: boolean;
  summary?: () => { local: { healthy: boolean; error?: string; retainedCount: number; pendingCount: number }; delivery: { mode: string; error?: string } };
};

export const registerOpsHealthRoutes = (app: Express, deps: { audit: AuditLike; serviceMonitor?: ReturnType<typeof createServiceMonitor>; executor?: JobExecutor; ownership?: ApiDataOwnership }) => {
  let buildVerificationActive = false;
  app.get('/api/ops/build-identity', requireMinimumRole('auditor'), async (req, res) => {
    res.set('Cache-Control', 'no-store').vary('Authorization');
    if (Object.keys(req.query).some(key => key !== 'verify') || req.query.verify !== undefined && req.query.verify !== 'files') { res.status(400).json({ error: 'Use optional verify=files' }); return; }
    const verify = req.query.verify === 'files';
    if (verify && buildVerificationActive) { res.status(409).json({ error: 'Another explicit build verification is active' }); return; }
    const controller = new AbortController(), abort = () => controller.abort(); req.once('aborted', abort); res.once('close', abort);
    if (req.aborted || res.destroyed) abort();
    if (verify) buildVerificationActive = true;
    try {
      const result = await observeBuildIdentity(verify, AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]));
      if (!controller.signal.aborted) res.json(result);
    } catch { if (!res.headersSent && !res.destroyed) res.status(503).json({ error: 'Build observation unavailable' }); }
    finally { if (verify) buildVerificationActive = false; req.off('aborted', abort); res.off('close', abort); }
  });
  app.get("/api/ops/services", requireMinimumRole("auditor"), async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!deps.serviceMonitor) { res.status(503).json({ error: "Service monitoring unavailable" }); return; }
    try {
      const state = deps.executor?.overview();
      const audit = deps.audit.summary?.();
      res.json({ ...await deps.serviceMonitor.snapshot(), computation: semanticComputationSnapshot(), ...(state ? { execution: {
        engine: state.engine, accepting: state.accepting, activeJobId: state.activeJobId,
        queuedCount: state.queuedCount, recoveryIssueCount: state.recoveryIssues.length,
        newJobEngine: state.newJobEngine, zeebePendingJobs: state.zeebePendingJobs, worker: state.worker,
        pausedCount: state.pausedCount, cancelledCount: state.cancelledCount
      } } : {}), ...(audit ? { operationalAudit: { localHealthy: audit.local.healthy, retainedCount: audit.local.retainedCount, pendingCount: audit.local.pendingCount, mode: audit.delivery.mode, error: audit.local.error ?? audit.delivery.error } } : {}) });
    }
    catch { res.status(503).json({ error: "Service monitoring failed" }); }
  });

  app.get("/health", (_req, res) => {
    const owner = deps.ownership?.snapshot();
    res.set('Cache-Control', 'no-store').status(owner && owner.state !== 'held' ? 503 : 200).json({
      status: owner && owner.state !== 'held' ? 'unavailable' : "ok",
      ...(owner ? { dataOwnership: { state: owner.state, checkedAt: owner.checkedAt, error: owner.error } } : {}),
      service: "sodpub-api",
      version: SODPUB_VERSION,
      auditEnabled: deps.audit.enabled,
      objectStorageConfigured: isObjectStorageConfigured(),
      ckanConfigured: isCkanConfigured(),
      rdfStoreConfigured: isRdfStoreConfigured(),
      neo4jConfigured: isNeo4jConfigured(),
      auth: getAuthStatus()
    });
  });

  app.get("/api/ops/readiness", (_req, res) => {
    const authStatus = getAuthStatus() as { enabled?: boolean };
    const readinessGate = createDeploymentReadinessGate({
      auditEnabled: deps.audit.enabled,
      objectStorageConfigured: isObjectStorageConfigured(),
      ckanConfigured: isCkanConfigured(),
      rdfStoreConfigured: isRdfStoreConfigured(),
      neo4jConfigured: isNeo4jConfigured(),
      authEnabled: authStatus.enabled === true,
      externalValidatorsEnabled: process.env.SODPUB_ENABLE_EXTERNAL_VALIDATORS === "true"
    });
    res.json({
      productionReadinessChecklist: createProductionReadinessChecklist(),
      serviceHealthContract: createServiceHealthContract(),
      dockerComposeServiceMatrix: createDockerComposeServiceMatrix(),
      observabilityMetricCatalog: createObservabilityMetricCatalog(),
      smokeTestPlan: createSmokeTestPlan(),
      backupRestoreDrillPlan: createBackupRestoreDrillPlan(),
      incidentResponseRunbook: createIncidentResponseRunbook(),
      deploymentReadinessGate: readinessGate,
      opsApiContract: createOpsApiContract()
    });
  });

  app.get("/api/ci/release-readiness", (_req, res) => {
    res.json({
      githubCiWorkflowSpec: createGithubCiWorkflowSpec(),
      githubReleaseWorkflowSpec: createGithubReleaseWorkflowSpec(),
      branchProtectionPolicy: createBranchProtectionPolicy(),
      dependencyUpdatePolicy: createDependencyUpdatePolicy(),
      reproducibleBuildAttestationPlan: createReproducibleBuildAttestationPlan(),
      containerBuildMatrix: createContainerBuildMatrix(),
      ciQualityGateStatus: createCiQualityGateStatus(),
      releaseTaggingPolicy: createReleaseTaggingPolicy(),
      ciReleaseApiContract: createCiReleaseApiContract()
    });
  });
};
