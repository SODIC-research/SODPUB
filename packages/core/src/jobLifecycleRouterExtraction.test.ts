import test from "node:test";
import assert from "node:assert/strict";
import { createJobLifecycleRouterAuditParityRecord, createJobLifecycleRouterExtractionApiContract, createJobLifecycleRouterExtractionReadinessGate, createJobLifecycleRouterMutationSafetyContract, createJobLifecycleRouterResponseShapeContract, createJobLifecycleRouterRuntimeExtractionRecord, createJobLifecycleRouterSmokeTestPlan } from "./jobLifecycleRouterExtraction.js";

test("creates job lifecycle router runtime extraction record", () => {
  const record = createJobLifecycleRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("POST /api/jobs"));
  assert.ok(record.extractedRoutes.includes("POST /api/jobs/:jobId/review"));
});

test("creates job lifecycle router mutation safety contract", () => {
  const contract = createJobLifecycleRouterMutationSafetyContract();
  assert.ok(contract.mutationRoutes.some((route) => route.route === "POST /api/jobs"));
  assert.ok(contract.rule.includes("status transitions"));
});

test("creates job lifecycle router response shape contract", () => {
  const contract = createJobLifecycleRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/jobs/:jobId/suggestions"));
  assert.ok(contract.routes.some((route) => route.badRequest?.error.includes("Missing file")));
});

test("creates job lifecycle router audit parity record", () => {
  const record = createJobLifecycleRouterAuditParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.auditedRoutes.some((route) => route.eventsAfterExtraction.includes("package.completed")));
});

test("creates job lifecycle router smoke test plan", () => {
  const plan = createJobLifecycleRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "JLR-006"));
});

test("creates job lifecycle router extraction readiness gate", () => {
  const gate = createJobLifecycleRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "approval, signoff, and operator action router");
});

test("creates job lifecycle router extraction API contract", () => {
  const contract = createJobLifecycleRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("job-lifecycle-router-extraction")));
});
