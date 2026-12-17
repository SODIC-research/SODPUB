import test from "node:test";
import assert from "node:assert/strict";
import { createOrchestrationOverviewRouterAuthParityRecord, createOrchestrationOverviewRouterExtractionApiContract, createOrchestrationOverviewRouterExtractionReadinessGate, createOrchestrationOverviewRouterResponseShapeContract, createOrchestrationOverviewRouterRuntimeExtractionRecord, createOrchestrationOverviewRouterSafetyContract, createOrchestrationOverviewRouterSmokeTestPlan } from "./orchestrationOverviewRouterExtraction.js";

test("creates orchestration overview router runtime extraction record", () => {
  const record = createOrchestrationOverviewRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("GET /api/orchestration/contract"));
  assert.ok(record.extractedRoutes.includes("GET /api/orchestration/bpmn-lint"));
});

test("creates orchestration overview router safety contract", () => {
  const contract = createOrchestrationOverviewRouterSafetyContract();
  assert.equal(contract.sideEffects.length, 0);
  assert.ok(contract.rule.includes("read-only"));
});

test("creates orchestration overview router response shape contract", () => {
  const contract = createOrchestrationOverviewRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/orchestration/deployment-plan"));
});

test("creates orchestration overview router auth parity record", () => {
  const record = createOrchestrationOverviewRouterAuthParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.routes.every((route) => route.authAfterExtraction.includes("/api")));
});

test("creates orchestration overview router smoke test plan", () => {
  const plan = createOrchestrationOverviewRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "OOR-004"));
});

test("creates orchestration overview router extraction readiness gate", () => {
  const gate = createOrchestrationOverviewRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "evaluation router");
});

test("creates orchestration overview router extraction API contract", () => {
  const contract = createOrchestrationOverviewRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("orchestration-overview-router-extraction")));
});
