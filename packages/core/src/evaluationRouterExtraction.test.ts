import test from "node:test";
import assert from "node:assert/strict";
import { createEvaluationRouterAuditParityRecord, createEvaluationRouterExtractionApiContract, createEvaluationRouterExtractionReadinessGate, createEvaluationRouterMutationSafetyContract, createEvaluationRouterResponseShapeContract, createEvaluationRouterRuntimeExtractionRecord, createEvaluationRouterSmokeTestPlan } from "./evaluationRouterExtraction.js";

test("creates evaluation router runtime extraction record", () => {
  const record = createEvaluationRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("GET /api/evaluation/dashboard"));
  assert.ok(record.extractedRoutes.includes("POST /api/evaluation/aggregate"));
});

test("creates evaluation router mutation safety contract", () => {
  const contract = createEvaluationRouterMutationSafetyContract();
  assert.ok(contract.mutationRoutes.some((route) => route.route === "POST /api/evaluation/aggregate"));
  assert.ok(contract.rule.includes("must not mutate job evidence packages"));
});

test("creates evaluation router response shape contract", () => {
  const contract = createEvaluationRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/evaluation/export/runs.csv"));
  assert.ok(contract.routes.some((route) => route.badRequest?.error.includes("failed")));
});

test("creates evaluation router audit parity record", () => {
  const record = createEvaluationRouterAuditParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.auditedRoutes.some((route) => route.eventAfterExtraction === "evaluation.aggregated"));
});

test("creates evaluation router smoke test plan", () => {
  const plan = createEvaluationRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "EVR-006"));
});

test("creates evaluation router extraction readiness gate", () => {
  const gate = createEvaluationRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "preview and artifact access metadata router");
});

test("creates evaluation router extraction API contract", () => {
  const contract = createEvaluationRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("evaluation-router-extraction")));
});
