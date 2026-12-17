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
import { recomputeRuntimeEquivalenceComparison } from "../runtimeEquivalenceHarness.js";

type AuditLike = {
  recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown>;
};

export const registerRuntimeWorkerRoutes = (app: Express, deps: { dataDir: string; audit: AuditLike }) => {
  app.get("/api/jobs/:jobId/runtime-equivalence/harness", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const harness = await readJson(path.join(paths.jobDir, "testing", "runtime-equivalence-harness.json"));
      const localSignature = await readJson(path.join(paths.jobDir, "testing", "runtime-equivalence-signature-local.json"));
      const zeebeDispatchSignature = await readJson(path.join(paths.jobDir, "testing", "runtime-equivalence-signature-zeebe-dispatch.json"));
      const comparisonResult = await readJson(path.join(paths.jobDir, "testing", "runtime-equivalence-comparison-result.json"));
      const differencePolicy = await readJson(path.join(paths.jobDir, "testing", "runtime-equivalence-difference-policy.json"));
      const executionPlan = await readJson(path.join(paths.jobDir, "testing", "runtime-equivalence-execution-plan.json"));
      const apiContract = await readJson(path.join(paths.jobDir, "testing", "runtime-equivalence-harness-api-contract.json"));
      res.json({ harness, localSignature, zeebeDispatchSignature, comparisonResult, differencePolicy, executionPlan, apiContract });
    } catch {
      res.status(404).json({ error: "Runtime equivalence harness artifacts not found" });
    }
  });

  app.post("/api/jobs/:jobId/runtime-equivalence/compare", requireAnyRole(["data-steward", "admin"]), async (req, res) => {
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== "completed") {
        res.status(409).json({ error: "Job must be completed before runtime equivalence can be recomputed" });
        return;
      }
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const result = await recomputeRuntimeEquivalenceComparison(paths.jobDir, req.params.jobId);
      await markPackageStale(paths.jobDir, "runtime equivalence comparison recomputed");
      await recordOperatorAction(paths.jobDir, {
        actionId: "runtime-equivalence-compare",
        label: "Recompute runtime equivalence",
        endpoint: `/api/jobs/${req.params.jobId}/runtime-equivalence/compare`,
        method: "POST",
        result: "completed",
        actor: typeof req.body.actor === "string" ? req.body.actor : null,
        evidenceEffect: "updated runtime equivalence comparison artifacts",
        requiresRefreshAfterwards: true,
        error: null
      });
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "runtime_equivalence.compared", payload: { passed: result.comparison.passed, decision: result.comparison.decision } });
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Runtime equivalence comparison failed" });
    }
  });

  app.get("/api/jobs/:jobId/runtime-equivalence", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const runtimeEquivalenceTestSuite = await readJson(path.join(paths.jobDir, "testing", "runtime-equivalence-test-suite.json"));
      const runtimeEquivalenceComparisonTemplate = await readJson(path.join(paths.jobDir, "testing", "runtime-equivalence-comparison-template.json"));
      const deterministicFixtureIndex = await readJson(path.join(paths.jobDir, "testing", "deterministic-fixture-index.json"));
      const regressionTestMatrix = await readJson(path.join(paths.jobDir, "testing", "regression-test-matrix.json"));
      const ciQualityGate = await readJson(path.join(paths.jobDir, "testing", "ci-quality-gate.json"));
      const releaseRegressionChecklist = await readJson(path.join(paths.jobDir, "testing", "release-regression-checklist.json"));
      res.json({ runtimeEquivalenceTestSuite, runtimeEquivalenceComparisonTemplate, deterministicFixtureIndex, regressionTestMatrix, ciQualityGate, releaseRegressionChecklist });
    } catch {
      res.status(404).json({ error: "Runtime equivalence testing artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/worker-dispatcher", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const workerDispatcherContract = await readJson(path.join(paths.jobDir, "orchestration", "worker-dispatcher-contract.json"));
      const workerDispatchSimulationResult = await readJson(path.join(paths.jobDir, "orchestration", "worker-dispatch-simulation-result.json"));
      const workerVariableValidationSchema = await readJson(path.join(paths.jobDir, "orchestration", "worker-variable-validation-schema.json"));
      const workerTaskOutputEnvelopeSchema = await readJson(path.join(paths.jobDir, "orchestration", "worker-task-output-envelope-schema.json"));
      const workerDispatchAuditTemplate = await readJson(path.join(paths.jobDir, "orchestration", "worker-dispatch-audit-template.json"));
      res.json({ workerDispatcherContract, workerDispatchSimulationResult, workerVariableValidationSchema, workerTaskOutputEnvelopeSchema, workerDispatchAuditTemplate });
    } catch {
      res.status(404).json({ error: "Worker dispatcher artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/worker-handlers", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const workerHandlerRegistry = await readJson(path.join(paths.jobDir, "orchestration", "worker-handler-registry.json"));
      const workerHandlerImplementationPlan = await readJson(path.join(paths.jobDir, "orchestration", "worker-handler-implementation-plan.json"));
      const workerTaskSimulationPlan = await readJson(path.join(paths.jobDir, "orchestration", "worker-task-simulation-plan.json"));
      const workerEvidenceWriteContract = await readJson(path.join(paths.jobDir, "orchestration", "worker-evidence-write-contract.json"));
      const workerRuntimeAcceptanceCriteria = await readJson(path.join(paths.jobDir, "orchestration", "worker-runtime-acceptance-criteria.json"));
      res.json({ workerHandlerRegistry, workerHandlerImplementationPlan, workerTaskSimulationPlan, workerEvidenceWriteContract, workerRuntimeAcceptanceCriteria });
    } catch {
      res.status(404).json({ error: "Worker handler scaffold artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/worker-runtime", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const workerTaskIoSchema = await readJson(path.join(paths.jobDir, "orchestration", "worker-task-io-schema.json"));
      const zeebeSubscriptionPlan = await readJson(path.join(paths.jobDir, "orchestration", "zeebe-subscription-plan.json"));
      const workerErrorHandlingPolicy = await readJson(path.join(paths.jobDir, "orchestration", "worker-error-handling-policy.json"));
      const workerDeadLetterQueueTemplate = await readJson(path.join(paths.jobDir, "orchestration", "worker-dead-letter-queue-template.json"));
      const workerReplayPlan = await readJson(path.join(paths.jobDir, "orchestration", "worker-replay-plan.json"));
      res.json({ workerTaskIoSchema, zeebeSubscriptionPlan, workerErrorHandlingPolicy, workerDeadLetterQueueTemplate, workerReplayPlan });
    } catch {
      res.status(404).json({ error: "Worker runtime artifacts not found" });
    }
  });
};
