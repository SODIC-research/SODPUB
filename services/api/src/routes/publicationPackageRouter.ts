import { sendSemanticComputationAdmissionFailure } from '../semanticComputationAdmission.js';
import type { Express } from "express";
import path from "node:path";
import { readFile } from "node:fs/promises";
import {
  createPipelinePaths,
  loadManifest,
  readJson, createReleaseFreezeReadiness, createArchivePublicationGate, createMetadataMaterializationReadiness
} from "@sodpub/core";
import { requireAnyRole, requireMinimumRole } from "../auth.js";
import { readWorkingRevisions, inspectWorkingRevision, WorkingRevisionError } from '../workingRevisions.js';
import { archiveJobPaths } from '../archivalFiles.js';
import { materializePublicationMetadata } from "../metadataMaterialization.js";
import { MetadataRevisionConflict, withMetadataLock } from "../metadataMutation.js";
import { readPublicationMetadataState } from "../officialMetadataValidation.js";
import { markPackageStale, refreshEvidencePackageArchive } from "../packageRefresh.js";
import { createReleaseFreezeStateFromDisk, freezeReleaseSnapshot } from "../releaseFreeze.js";
import { recordOperatorAction } from "../operatorActionHistory.js";

type AuditLike = {
  recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown>;
};

export const registerPublicationPackageRoutes = (app: Express, deps: { dataDir: string; audit: AuditLike }) => {
  app.get('/api/jobs/:jobId/working-revisions', requireMinimumRole('auditor'), async (req,res) => {
    res.set('Cache-Control','no-store').vary('Authorization');
    if(Object.keys(req.query).length){res.status(400).json({error:'working-revision-query-invalid'});return;}
    try {const paths=await archiveJobPaths(deps.dataDir,req.params.jobId);res.json(await withMetadataLock(paths.lockDir,()=>readWorkingRevisions(paths.jobDir)));}
    catch(error){res.status((error as NodeJS.ErrnoException).code==='ENOENT'?404:503).json({error:'working-revision-history-unavailable'});}
  });
  app.get('/api/jobs/:jobId/working-revisions/:attemptId', requireMinimumRole('auditor'), async (req,res) => {
    res.set('Cache-Control','no-store').vary('Authorization');
    if(Object.keys(req.query).length){res.status(400).json({error:'working-revision-query-invalid'});return;}
    const controller=new AbortController(),abort=()=>controller.abort();req.once('aborted',abort);res.once('close',abort);
    if(req.aborted||res.destroyed)abort();
    try {
      const paths=await archiveJobPaths(deps.dataDir,req.params.jobId);
      const value=await withMetadataLock(paths.lockDir,()=>inspectWorkingRevision(paths.jobDir,req.params.attemptId,controller.signal));
      if(!controller.signal.aborted)res.json(value);
    }catch(error){if(!res.destroyed)res.status((error as NodeJS.ErrnoException).code==='ENOENT'?404:503).json({error:'working-revision-inspection-unavailable'});}
    finally{req.off('aborted',abort);res.off('close',abort);}
  });
  app.get("/api/jobs/:jobId/release-freeze", async (req, res) => {
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const policy = await readJson(path.join(paths.jobDir, "release-freeze", "release-freeze-policy.json"));
      const checklist = await readJson(path.join(paths.jobDir, "release-freeze", "release-freeze-checklist.json"));
      const apiContract = await readJson(path.join(paths.jobDir, "release-freeze", "release-freeze-api-contract.json"));
      const state = await createReleaseFreezeStateFromDisk(paths.jobDir, req.params.jobId, manifest.title);
      const readiness = createReleaseFreezeReadiness(state);
      const snapshot = await readJson(path.join(paths.jobDir, "release-freeze", "immutable-release-snapshot.json"));
      const gate = createArchivePublicationGate(state);
      res.json({ policy, checklist, apiContract, state, readiness, snapshot, gate, storageSemantics: "descriptor-only", retainedFiles: false });
    } catch (caughtAdmissionError) {
      if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return;
      res.status(404).json({ error: "Release freeze artifacts not found" });
    }
  });

  app.post("/api/jobs/:jobId/release-freeze/run", requireAnyRole(["data-steward", "admin"]), async (req, res) => {
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== "completed") {
        res.status(409).json({ error: "Job must be completed before the release can be frozen" });
        return;
      }
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const result = await freezeReleaseSnapshot({
        jobDir: paths.jobDir,
        jobId: req.params.jobId,
        title: manifest.title,
        actor: typeof req.body.actor === "string" ? req.body.actor : null,
        rationale: typeof req.body.rationale === "string" ? req.body.rationale : null
      });
      await recordOperatorAction(paths.jobDir, {
        actionId: "release-freeze",
        label: "Freeze archival release",
        endpoint: `/api/jobs/${req.params.jobId}/release-freeze/run`,
        method: "POST",
        result: "completed",
        actor: typeof req.body.actor === "string" ? req.body.actor : null,
        evidenceEffect: "updated release-freeze/immutable-release-snapshot.json",
        requiresRefreshAfterwards: true,
        error: null
      });
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "release.frozen", payload: { frozen: result.snapshot.frozen, actor: result.snapshot.actor, retainedFiles: false, storageSemantics: "descriptor-only" } });
      res.json(result);
    } catch (error) {
      if (sendSemanticComputationAdmissionFailure(error, res)) return;
      res.status(400).json({ error: error instanceof Error ? error.message : "Release freeze failed" });
    }
  });

  app.get("/api/jobs/:jobId/package-refresh", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const policy = await readJson(path.join(paths.jobDir, "package-refresh", "package-refresh-policy.json"));
      const status = await readJson(path.join(paths.jobDir, "package-refresh", "package-refresh-status.json"));
      const apiContract = await readJson(path.join(paths.jobDir, "package-refresh", "package-refresh-api-contract.json"));
      const repackagingPlan = await readJson(path.join(paths.jobDir, "package-refresh", "repackaging-plan.json"));
      const mutationRegistry = await readJson(path.join(paths.jobDir, "package-refresh", "post-completion-mutation-registry.json"));
      const validationState = await readJson(path.join(paths.jobDir, "package-refresh", "package-integrity-validation-state.json"));
      res.json({ policy, status, apiContract, repackagingPlan, mutationRegistry, validationState });
    } catch (caughtAdmissionError) {
      if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return;
      res.status(404).json({ error: "Package refresh artifacts not found" });
    }
  });

  app.post("/api/jobs/:jobId/package-refresh/run", requireAnyRole(["data-steward", "admin"]), async (req, res) => {
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== "completed") {
        res.status(409).json({ error: "Job must be completed before the evidence package can be refreshed" });
        return;
      }
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const result = await withMetadataLock(paths.jobDir, () => refreshEvidencePackageArchive({
        jobDir: paths.jobDir,
        packagePath: paths.packagePath,
        actor: typeof req.body.actor === "string" ? req.body.actor : null,
        rationale: typeof req.body.rationale === "string" ? req.body.rationale : null,
        beforeFinalArchive: async (validation) => {
          await recordOperatorAction(paths.jobDir, {
            actionId: "refresh-package-assessment", label: "Assess evidence before archive creation",
            endpoint: `/api/jobs/${req.params.jobId}/package-refresh/run`, method: "POST",
            result: validation.valid ? "completed" : "failed",
            actor: typeof req.body.actor === "string" ? req.body.actor : null,
            evidenceEffect: "assessed local evidence; final archive creation follows", requiresRefreshAfterwards: false,
            error: validation.valid ? null : "Package integrity assessment failed"
          });
        }
      }));
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "package.refreshed", payload: { valid: result.validation.valid, verifiedChecksums: result.validation.verifiedChecksums } });
      res.json(result);
    } catch (error) {
      if (sendSemanticComputationAdmissionFailure(error, res)) return;
      res.status(400).json({ error: error instanceof Error ? error.message : "Package refresh failed" });
    }
  });

  app.get("/api/jobs/:jobId/metadata-materialization", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const plan = await readJson(path.join(paths.jobDir, "metadata-stewardship", "metadata-materialization-plan.json"));
      const metadata = await readPublicationMetadataState(paths.jobDir);
      const readiness = createMetadataMaterializationReadiness(metadata.draft);
      const report = await readJson(path.join(paths.jobDir, "metadata-stewardship", "metadata-materialization-report.json"));
      const syncStatus = await readJson(path.join(paths.jobDir, "metadata-stewardship", "metadata-sync-status.json"));
      const apiContract = await readJson(path.join(paths.jobDir, "metadata-stewardship", "metadata-materialization-api-contract.json"));
      res.json({ plan, readiness, report, syncStatus: { ...syncStatus as Record<string, unknown>, synchronized: metadata.officialValidation.current }, apiContract, ...metadata });
    } catch (caughtAdmissionError) {
      if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return;
      res.status(404).json({ error: "Metadata materialization artifacts not found" });
    }
  });

  app.post("/api/jobs/:jobId/metadata-materialization/run", requireAnyRole(["data-steward", "admin"]), async (req, res) => {
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== "completed") {
        res.status(409).json({ error: "Job must be completed before metadata can be materialized" });
        return;
      }
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const result = await materializePublicationMetadata(paths.jobDir, req.body.draftRevision);
      await markPackageStale(paths.jobDir, "metadata materialized");
      await recordOperatorAction(paths.jobDir, {
        actionId: "metadata-materialization",
        label: "Materialize metadata",
        endpoint: `/api/jobs/${req.params.jobId}/metadata-materialization/run`,
        method: "POST",
        result: "completed",
        actor: typeof req.body.actor === "string" ? req.body.actor : null,
        evidenceEffect: "updated metadata/dcat.ttl and metadata/dcat-ap-de.ttl",
        requiresRefreshAfterwards: true,
        error: null
      });
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "metadata.materialized", payload: result.report });
      res.json(result);
    } catch (error) {
      if (sendSemanticComputationAdmissionFailure(error, res)) return;
      res.status(error instanceof WorkingRevisionError ? error.status : error instanceof MetadataRevisionConflict ? 409 : 400).json({ error: error instanceof Error ? error.message : "Metadata materialization failed" });
    }
  });

  app.get("/api/jobs/:jobId/deposit", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const researchRepositoryDepositPlan = await readJson(path.join(paths.jobDir, "deposit", "research-repository-deposit-plan.json"));
      const zenodoMetadata = await readJson(path.join(paths.jobDir, "deposit", "zenodo-metadata.json"));
      const codeMetaMetadata = await readJson(path.join(paths.jobDir, "deposit", "codemeta.json"));
      const githubReleaseDraft = await readFile(path.join(paths.jobDir, "deposit", "github-release-draft.md"), "utf-8");
      const softwareAvailabilityStatement = await readFile(path.join(paths.jobDir, "deposit", "software-availability-statement.md"), "utf-8");
      const dataAvailabilityStatement = await readFile(path.join(paths.jobDir, "deposit", "data-availability-statement.md"), "utf-8");
      const openScienceComplianceChecklist = await readJson(path.join(paths.jobDir, "deposit", "open-science-compliance-checklist.json"));
      const releaseArtifactInventory = await readJson(path.join(paths.jobDir, "deposit", "release-artifact-inventory.json"));
      const depositReadinessGate = await readJson(path.join(paths.jobDir, "deposit", "deposit-readiness-gate.json"));
      const depositApiContract = await readJson(path.join(paths.jobDir, "deposit", "deposit-api-contract.json"));
      res.json({ researchRepositoryDepositPlan, zenodoMetadata, codeMetaMetadata, githubReleaseDraft, softwareAvailabilityStatement, dataAvailabilityStatement, openScienceComplianceChecklist, releaseArtifactInventory, depositReadinessGate, depositApiContract });
    } catch (caughtAdmissionError) {
      if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return;
      res.status(404).json({ error: "Deposit artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/public-release", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const publicReleaseBundleManifest = await readJson(path.join(paths.jobDir, "release", "public-release-bundle-manifest.json"));
      const publicReleaseFileIndex = await readJson(path.join(paths.jobDir, "release", "public-release-file-index.json"));
      const publicReleaseLicenseNote = await readJson(path.join(paths.jobDir, "release", "public-release-license-note.json"));
      const publicReleaseReuseGuide = await readJson(path.join(paths.jobDir, "release", "public-release-reuse-guide.json"));
      const publicReleaseCitationNote = await readJson(path.join(paths.jobDir, "release", "public-release-citation-note.json"));
      const recordedGate = await readJson<{ ready?: boolean; blockingChecks?: string[]; checks?: unknown[] }>(path.join(paths.jobDir, "release", "public-release-readiness-gate.json"));
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      const liveState = await createReleaseFreezeStateFromDisk(paths.jobDir, req.params.jobId, manifest.title);
      const liveReadiness = createReleaseFreezeReadiness(liveState);
      const ready = recordedGate.ready === true && liveReadiness.readyToFreeze;
      const publicReleaseReadinessGate = { ...recordedGate, ready, decision: ready ? "public-release-ready" : "public-release-not-ready", checks: [...(recordedGate.checks ?? []), ...liveReadiness.checks], blockingChecks: [...new Set([...(recordedGate.blockingChecks ?? []), ...liveReadiness.blockingChecks])] };
      const publicReleaseApiContract = await readJson(path.join(paths.jobDir, "release", "public-release-api-contract.json"));
      res.json({ readyForPublicRelease: ready, publicReleaseBundleManifest, publicReleaseFileIndex, publicReleaseLicenseNote, publicReleaseReuseGuide, publicReleaseCitationNote, publicReleaseReadinessGate, publicReleaseApiContract });
    } catch (caughtAdmissionError) {
      if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return;
      res.status(404).json({ error: "Public release artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/release-candidate", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const releaseCandidateDatasetSelector = await readJson(path.join(paths.jobDir, "release", "release-candidate-dataset-selector.json"));
      const releaseCandidateManifest = await readJson(path.join(paths.jobDir, "release", "release-candidate-manifest.json"));
      const releaseArtifactRoutingPlan = await readJson(path.join(paths.jobDir, "release", "release-artifact-routing-plan.json"));
      const releaseDownloadIndex = await readJson(path.join(paths.jobDir, "release", "release-download-index.json"));
      const connectorDatasetRoutingPolicy = await readJson(path.join(paths.jobDir, "release", "connector-dataset-routing-policy.json"));
      const publicationPackageReadinessGate = await readJson(path.join(paths.jobDir, "release", "publication-package-readiness-gate.json"));
      const releaseCandidateProvenance = await readJson(path.join(paths.jobDir, "release", "release-candidate-provenance.json"));
      const releaseCandidateApiContract = await readJson(path.join(paths.jobDir, "release", "release-candidate-api-contract.json"));
      res.json({ releaseCandidateDatasetSelector, releaseCandidateManifest, releaseArtifactRoutingPlan, releaseDownloadIndex, connectorDatasetRoutingPolicy, publicationPackageReadinessGate, releaseCandidateProvenance, releaseCandidateApiContract });
    } catch (caughtAdmissionError) {
      if (sendSemanticComputationAdmissionFailure(caughtAdmissionError, res)) return;
      res.status(404).json({ error: "Release candidate artifacts not found" });
    }
  });
};
