import test from "node:test";
import assert from "node:assert/strict";
import { createRuntimeWorkerRouterAuditParityRecord, createRuntimeWorkerRouterExtractionApiContract, createRuntimeWorkerRouterExtractionReadinessGate, createRuntimeWorkerRouterMutationSafetyContract, createRuntimeWorkerRouterResponseShapeContract, createRuntimeWorkerRouterRuntimeExtractionRecord, createRuntimeWorkerRouterSmokeTestPlan } from "./runtimeWorkerRouterExtraction.js";

test("creates runtime worker router runtime extraction record", () => {
  const record = createRuntimeWorkerRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("POST /api/jobs/:jobId/runtime-equivalence/compare"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/worker-runtime"));
});

test("creates runtime worker router mutation safety contract", () => {
  const contract = createRuntimeWorkerRouterMutationSafetyContract();
  assert.ok(contract.mutationRoutes.some((route) => route.route === "POST /api/jobs/:jobId/runtime-equivalence/compare"));
  assert.ok(contract.rule.includes("package staleness"));
});

test("creates runtime worker router response shape contract", () => {
  const contract = createRuntimeWorkerRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/jobs/:jobId/worker-dispatcher"));
  assert.ok(contract.routes.some((route) => route.conflict?.error.includes("completed")));
});

test("creates runtime worker router audit parity record", () => {
  const record = createRuntimeWorkerRouterAuditParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.auditedRoutes.some((route) => route.eventAfterExtraction === "runtime_equivalence.compared"));
});

test("creates runtime worker router smoke test plan", () => {
  const plan = createRuntimeWorkerRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "RWR-006"));
});

test("creates runtime worker router extraction readiness gate", () => {
  const gate = createRuntimeWorkerRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "orchestration overview router");
});

test("creates runtime worker router extraction API contract", () => {
  const contract = createRuntimeWorkerRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("runtime-worker-router-extraction")));
});
