import type { Express } from "express";
import path from "node:path";
import {
  createPipelinePaths,
  loadManifest,
  readJson
} from "@sodpub/core";
import { requireAnyRole } from "../auth.js";
import { markPackageStale } from "../packageRefresh.js";
import { recordOperatorAction } from "../operatorActionHistory.js";
import { runExternalValidators } from "../validators.js";

type AuditLike = {
  recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown>;
};

export const registerPrivacyValidationRoutes = (app: Express, deps: { dataDir: string; audit: AuditLike }) => {
  app.get("/api/jobs/:jobId/redaction", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const redactionRuleCatalog = await readJson(path.join(paths.jobDir, "redaction", "redaction-rule-catalog.json"));
      const redactionExecutionPlan = await readJson(path.join(paths.jobDir, "redaction", "redaction-execution-plan.json"));
      const redactedDatasetPreview = await readJson(path.join(paths.jobDir, "redaction", "redacted-dataset-preview.json"));
      const redactionImpactSummary = await readJson(path.join(paths.jobDir, "redaction", "redaction-impact-summary.json"));
      const releaseSafeColumnSet = await readJson(path.join(paths.jobDir, "redaction", "release-safe-column-set.json"));
      const anonymizationPolicy = await readJson(path.join(paths.jobDir, "redaction", "anonymization-policy.json"));
      const redactionWorkflowState = await readJson(path.join(paths.jobDir, "redaction", "redaction-workflow-state.json"));
      const redactionApiContract = await readJson(path.join(paths.jobDir, "redaction", "redaction-api-contract.json"));
      res.json({ redactionRuleCatalog, redactionExecutionPlan, redactedDatasetPreview, redactionImpactSummary, releaseSafeColumnSet, anonymizationPolicy, redactionWorkflowState, redactionApiContract });
    } catch {
      res.status(404).json({ error: "Redaction artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/privacy", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const privacyRiskAssessment = await readJson(path.join(paths.jobDir, "privacy", "privacy-risk-assessment.json"));
      const disclosureRiskRegister = await readJson(path.join(paths.jobDir, "privacy", "disclosure-risk-register.json"));
      const dataMinimizationChecklist = await readJson(path.join(paths.jobDir, "privacy", "data-minimization-checklist.json"));
      const accessControlPolicy = await readJson(path.join(paths.jobDir, "privacy", "access-control-policy.json"));
      const redactionSuggestionPlan = await readJson(path.join(paths.jobDir, "privacy", "redaction-suggestion-plan.json"));
      const personalDataPatternReport = await readJson(path.join(paths.jobDir, "privacy", "personal-data-pattern-report.json"));
      const quasiIdentifierRiskScore = await readJson(path.join(paths.jobDir, "privacy", "quasi-identifier-risk-score.json"));
      const sensitiveColumnEvidence = await readJson(path.join(paths.jobDir, "privacy", "sensitive-column-evidence.json"));
      const publicationPrivacyGate = await readJson(path.join(paths.jobDir, "privacy", "publication-privacy-gate.json"));
      const privacyReviewWorkflow = await readJson(path.join(paths.jobDir, "privacy", "privacy-review-workflow.json"));
      const redactionDecisionTemplate = await readJson(path.join(paths.jobDir, "privacy", "redaction-decision-template.json"));
      const dataProtectionImpactNote = await readJson(path.join(paths.jobDir, "privacy", "data-protection-impact-note.json"));
      const privacyAuditApiContract = await readJson(path.join(paths.jobDir, "privacy", "privacy-audit-api-contract.json"));
      res.json({ privacyRiskAssessment, disclosureRiskRegister, dataMinimizationChecklist, accessControlPolicy, redactionSuggestionPlan, personalDataPatternReport, quasiIdentifierRiskScore, sensitiveColumnEvidence, publicationPrivacyGate, privacyReviewWorkflow, redactionDecisionTemplate, dataProtectionImpactNote, privacyAuditApiContract });
    } catch {
      res.status(404).json({ error: "Privacy screening artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/rules", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const ruleRegistry = await readJson(path.join(paths.jobDir, "rules", "rule-registry.json"));
      const ruleExecutionTrace = await readJson(path.join(paths.jobDir, "rules", "rule-execution-trace.json"));
      const ruleExplainabilityReport = await readJson(path.join(paths.jobDir, "rules", "rule-explainability-report.json"));
      const automationDecisionMatrix = await readJson(path.join(paths.jobDir, "rules", "automation-decision-matrix.json"));
      const rulePluginContract = await readJson(path.join(paths.jobDir, "rules", "rule-plugin-contract.json"));
      res.json({ ruleRegistry, ruleExecutionTrace, ruleExplainabilityReport, automationDecisionMatrix, rulePluginContract });
    } catch {
      res.status(404).json({ error: "Rule artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/schema-intelligence", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const primaryKeyCandidates = await readJson(path.join(paths.jobDir, "schema-intelligence", "primary-key-candidates.json"));
      const columnConstraintProfile = await readJson(path.join(paths.jobDir, "schema-intelligence", "column-constraint-profile.json"));
      const schemaDriftPolicy = await readJson(path.join(paths.jobDir, "schema-intelligence", "schema-drift-policy.json"));
      const schemaValidationPlan = await readJson(path.join(paths.jobDir, "schema-intelligence", "schema-validation-plan.json"));
      const foreignKeyCandidateHints = await readJson(path.join(paths.jobDir, "schema-intelligence", "foreign-key-candidate-hints.json"));
      res.json({ primaryKeyCandidates, columnConstraintProfile, schemaDriftPolicy, schemaValidationPlan, foreignKeyCandidateHints });
    } catch {
      res.status(404).json({ error: "Schema intelligence artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/data-quality", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const issueRegister = await readJson(path.join(paths.jobDir, "data-quality", "issue-register.json"));
      const columnQualityMatrix = await readJson(path.join(paths.jobDir, "data-quality", "column-quality-matrix.json"));
      const remediationPlan = await readJson(path.join(paths.jobDir, "data-quality", "remediation-plan.json"));
      const ruleSeverityProfile = await readJson(path.join(paths.jobDir, "data-quality", "rule-severity-profile.json"));
      res.json({ issueRegister, columnQualityMatrix, remediationPlan, ruleSeverityProfile });
    } catch {
      res.status(404).json({ error: "Data quality artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/quality", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const before = await readJson(path.join(paths.validationDir, "quality-before.json"));
      const after = await readJson(path.join(paths.validationDir, "quality-after.json"));
      const delta = await readJson(path.join(paths.validationDir, "quality-delta.json"));
      res.json({ before, after, delta });
    } catch {
      res.status(404).json({ error: "Quality artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/validators", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const runPlan = await readJson(path.join(paths.validationDir, "external-validator-run-plan.json"));
      const readiness = await readJson(path.join(paths.validationDir, "external-validator-readiness.json"));
      const executionProfile = await readJson(path.join(paths.validationDir, "external-validator-execution-profile.json"));
      const commandAvailability = await readJson(path.join(paths.validationDir, "external-validator-command-availability.json"));
      const results = await readJson(path.join(paths.validationDir, "external-validator-results.json"));
      const normalizedIssues = await readJson(path.join(paths.validationDir, "external-validator-normalized-issues.json"));
      const executionSummary = await readJson(path.join(paths.validationDir, "external-validator-execution-summary.json"));
      const ciRecipe = await readJson(path.join(paths.validationDir, "external-validator-ci-recipe.json"));
      const apiContract = await readJson(path.join(paths.validationDir, "external-validator-execution-api-contract.json"));
      res.json({ runPlan, readiness, executionProfile, commandAvailability, results, normalizedIssues, executionSummary, ciRecipe, apiContract });
    } catch {
      res.status(404).json({ error: "External validator artifacts not found" });
    }
  });

  app.post("/api/jobs/:jobId/validators/run", requireAnyRole(["data-steward"]), async (req, res) => {
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== "completed") {
        res.status(409).json({ error: "Job must be completed before external validators can be executed" });
        return;
      }
      const dryRun = req.query.dryRun !== "false";
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const result = await runExternalValidators(paths.jobDir, { dryRun });
      if (!dryRun) await markPackageStale(paths.jobDir, "external validators executed");
      await recordOperatorAction(paths.jobDir, {
        actionId: dryRun ? "validators-dry-run" : "validators-run",
        label: dryRun ? "Run validator dry-run" : "Run external validators",
        endpoint: `/api/jobs/${req.params.jobId}/validators/run?dryRun=${String(dryRun)}`,
        method: "POST",
        result: "completed",
        actor: typeof req.body.actor === "string" ? req.body.actor : null,
        evidenceEffect: "updated external validator artifacts",
        requiresRefreshAfterwards: true,
        error: null
      });
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: dryRun ? "validators.external.dry_run" : "validators.external.executed", payload: result as Record<string, unknown> });
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "External validator execution failed" });
    }
  });
};
