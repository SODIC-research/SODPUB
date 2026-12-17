import test from "node:test";
import assert from "node:assert/strict";
import { createOpsRouterAuthBoundaryRecord, createOpsRouterConfigDependencyContract, createOpsRouterExtractionApiContract, createOpsRouterExtractionReadinessGate, createOpsRouterResponseShapeContract, createOpsRouterRuntimeExtractionRecord, createOpsRouterSmokeTestPlan } from "./opsRouterExtraction.js";

test("creates ops router runtime extraction record", () => {
  const record = createOpsRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("GET /health"));
  assert.ok(record.extractedRoutes.includes("GET /api/ci/release-readiness"));
});

test("creates ops router response shape contract", () => {
  const contract = createOpsRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /health"));
  assert.ok(contract.routes.some((route) => route.expectedTopLevel.includes("deploymentReadinessGate")));
});

test("creates ops router auth boundary record", () => {
  const record = createOpsRouterAuthBoundaryRecord();
  assert.equal(record.parity, true);
  assert.ok(record.routes.some((route) => route.route === "GET /health" && route.authAfterExtraction === "public"));
});

test("creates ops router config dependency contract", () => {
  const contract = createOpsRouterConfigDependencyContract();
  assert.ok(contract.dependencies.some((dependency) => dependency.name === "audit.enabled"));
  assert.ok(contract.rule.includes("must not mutate"));
});

test("creates ops router smoke test plan", () => {
  const plan = createOpsRouterSmokeTestPlan();
  assert.ok(plan.tests.some((entry) => entry.id === "OPS-001"));
  assert.ok(plan.tests.some((entry) => entry.route === "GET /api/ops/readiness"));
});

test("creates ops router extraction readiness gate", () => {
  const gate = createOpsRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "frontend and security readiness artifact router");
});

test("creates ops router extraction API contract", () => {
  const contract = createOpsRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("ops-router-extraction")));
});
