import type { Express } from "express";
import path from "node:path";
import {
  createPipelinePaths,
  loadManifest,
  readJson
} from "@sodpub/core";
import { authEnabled, getAuthenticatedActor, getRequestRoles, requireAnyRole } from "../auth.js";
import { readSignoffState, recordSignoff, ReviewerIdentityConflict } from "../signoff.js";
import { MetadataRevisionConflict } from "../metadataMutation.js";

type AuditLike = {
  recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown>;
};

export const registerApprovalOperatorRoutes = (app: Express, deps: { dataDir: string; audit: AuditLike }) => {
  app.get("/api/jobs/:jobId/approval/signoffs", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      res.json(await readSignoffState(paths.jobDir));
    } catch {
      res.status(404).json({ error: "Signoff ledger not found" });
    }
  });

  app.post("/api/jobs/:jobId/approval/signoff", requireAnyRole(["data-steward", "privacy-reviewer", "admin"]), async (req, res) => {
    try {
      if (![req.body.role, req.body.actor, req.body.decision, req.body.rationale].every((value) => typeof value === "string" && value.trim())) {
        res.status(400).json({ error: "role, actor, decision, and rationale must be non-empty strings" });
        return;
      }
      const roles = getRequestRoles(req);
      if (authEnabled() && !roles.includes("admin") && !roles.some((role) => role === req.body.role)) {
        res.status(403).json({ error: "A signoff must use one of the caller's roles; only admin may record another role" });
        return;
      }
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== "completed") {
        res.status(409).json({ error: "Job must be completed before signoff can be recorded" });
        return;
      }
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const result = await recordSignoff(paths.jobDir, {
        role: req.body.role,
        actor: req.body.actor,
        decision: req.body.decision,
        rationale: req.body.rationale,
        draftRevision: req.body.draftRevision,
        reviewRevision: req.body.reviewRevision,
        verifiedActor: getAuthenticatedActor(req)
      });
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "approval.signoff.recorded", payload: { role: req.body.role, actor: req.body.actor, verifiedActor: getAuthenticatedActor(req) ?? null, decision: req.body.decision, rationale: req.body.rationale, metadataBinding: result.ledger.records.find((record) => record.role === req.body.role)?.metadataBinding } });
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "approval.final_decision.updated", payload: result.finalDecision });
      res.json(result);
    } catch (error) {
      res.status(error instanceof MetadataRevisionConflict || error instanceof ReviewerIdentityConflict ? 409 : 400).json({ error: error instanceof Error ? error.message : "Signoff recording failed", ...(error instanceof ReviewerIdentityConflict ? { code: "distinct-reviewer-required" } : {}) });
    }
  });

  app.get("/api/jobs/:jobId/approval", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const rolePermissionMatrix = await readJson(path.join(paths.jobDir, "approval", "role-permission-matrix.json"));
      const approvalWorkflowState = await readJson(path.join(paths.jobDir, "approval", "approval-workflow-state.json"));
      const publicationApprovalRecord = await readJson(path.join(paths.jobDir, "approval", "publication-approval-record.json"));
      const exceptionRequestTemplate = await readJson(path.join(paths.jobDir, "approval", "exception-request-template.json"));
      const signoffChecklist = await readJson(path.join(paths.jobDir, "approval", "signoff-checklist.json"));
      res.json({ rolePermissionMatrix, approvalWorkflowState, publicationApprovalRecord, exceptionRequestTemplate, signoffChecklist });
    } catch {
      res.status(404).json({ error: "Approval artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/operator-actions", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const executionPolicy = await readJson(path.join(paths.jobDir, "operator-console", "operator-action-execution-policy.json"));
      const quickActionRegistry = await readJson(path.join(paths.jobDir, "operator-console", "quick-action-registry.json"));
      const safetyMatrix = await readJson(path.join(paths.jobDir, "operator-console", "operator-action-safety-matrix.json"));
      const commandPalette = await readJson(path.join(paths.jobDir, "operator-console", "operator-command-palette.json"));
      const actionHistory = await readJson(path.join(paths.jobDir, "operator-console", "operator-action-history.json"));
      const auditTemplate = await readJson(path.join(paths.jobDir, "operator-console", "operator-action-audit-template.json"));
      const apiContract = await readJson(path.join(paths.jobDir, "operator-console", "operator-action-api-contract.json"));
      const historySchema = await readJson(path.join(paths.jobDir, "operator-console", "operator-action-history-schema.json"));
      const outcomeSummary = await readJson(path.join(paths.jobDir, "operator-console", "operator-action-outcome-summary.json"));
      const resultIndex = await readJson(path.join(paths.jobDir, "operator-console", "operator-action-result-index.json"));
      const lifecyclePolicy = await readJson(path.join(paths.jobDir, "operator-console", "operator-action-lifecycle-policy.json"));
      const replayPlan = await readJson(path.join(paths.jobDir, "operator-console", "operator-action-replay-plan.json"));
      const historyApiContract = await readJson(path.join(paths.jobDir, "operator-console", "operator-action-history-api-contract.json"));
      const replayReport = await readJson(path.join(paths.jobDir, "operator-console", "operator-action-replay-report.json"));
      res.json({ executionPolicy, quickActionRegistry, safetyMatrix, commandPalette, actionHistory, auditTemplate, apiContract, historySchema, outcomeSummary, resultIndex, lifecyclePolicy, replayPlan, historyApiContract, replayReport });
    } catch {
      res.status(404).json({ error: "Operator action artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/action-center", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const guidedWorkflowState = await readJson(path.join(paths.jobDir, "operator-console", "guided-workflow-state.json"));
      const actionCenterSummary = await readJson(path.join(paths.jobDir, "operator-console", "action-center-summary.json"));
      const jobProgressChecklist = await readJson(path.join(paths.jobDir, "operator-console", "job-progress-checklist.json"));
      const frontendPanelRegistry = await readJson(path.join(paths.jobDir, "operator-console", "frontend-panel-registry.json"));
      const userJourneyMap = await readJson(path.join(paths.jobDir, "operator-console", "user-journey-map.json"));
      const uxReadinessGate = await readJson(path.join(paths.jobDir, "operator-console", "ux-readiness-gate.json"));
      const guidedActionApiContract = await readJson(path.join(paths.jobDir, "operator-console", "guided-action-api-contract.json"));
      res.json({ guidedWorkflowState, actionCenterSummary, jobProgressChecklist, frontendPanelRegistry, userJourneyMap, uxReadinessGate, guidedActionApiContract });
    } catch {
      res.status(404).json({ error: "Action center artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/operator-console", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const workflowDashboard = await readJson(path.join(paths.jobDir, "operator-console", "workflow-dashboard.json"));
      const gateDecisionSummary = await readJson(path.join(paths.jobDir, "operator-console", "gate-decision-summary.json"));
      const reviewQueue = await readJson(path.join(paths.jobDir, "operator-console", "review-queue.json"));
      const downloadBundleIndex = await readJson(path.join(paths.jobDir, "operator-console", "download-bundle-index.json"));
      const nextActionPlan = await readJson(path.join(paths.jobDir, "operator-console", "next-action-plan.json"));
      res.json({ workflowDashboard, gateDecisionSummary, reviewQueue, downloadBundleIndex, nextActionPlan });
    } catch {
      res.status(404).json({ error: "Operator console artifacts not found" });
    }
  });
};
