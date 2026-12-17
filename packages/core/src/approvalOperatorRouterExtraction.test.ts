import test from "node:test";
import assert from "node:assert/strict";
import { createApprovalOperatorRouterAuditParityRecord, createApprovalOperatorRouterExtractionApiContract, createApprovalOperatorRouterExtractionReadinessGate, createApprovalOperatorRouterMutationSafetyContract, createApprovalOperatorRouterResponseShapeContract, createApprovalOperatorRouterRuntimeExtractionRecord, createApprovalOperatorRouterSmokeTestPlan } from "./approvalOperatorRouterExtraction.js";

test("creates approval operator router runtime extraction record", () => {
  const record = createApprovalOperatorRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("POST /api/jobs/:jobId/approval/signoff"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/operator-console"));
});

test("creates approval operator router mutation safety contract", () => {
  const contract = createApprovalOperatorRouterMutationSafetyContract();
  assert.ok(contract.mutationRoutes.some((route) => route.route === "POST /api/jobs/:jobId/approval/signoff"));
  assert.ok(contract.rule.includes("mark the evidence package stale"));
});

test("creates approval operator router response shape contract", () => {
  const contract = createApprovalOperatorRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/jobs/:jobId/action-center"));
  assert.ok(contract.routes.some((route) => route.conflict?.error.includes("completed")));
});

test("creates approval operator router audit parity record", () => {
  const record = createApprovalOperatorRouterAuditParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.auditedRoutes.some((route) => route.eventsAfterExtraction.includes("approval.final_decision.updated")));
});

test("creates approval operator router smoke test plan", () => {
  const plan = createApprovalOperatorRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "AOR-006"));
});

test("creates approval operator router extraction readiness gate", () => {
  const gate = createApprovalOperatorRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "runtime equivalence and worker router");
});

test("creates approval operator router extraction API contract", () => {
  const contract = createApprovalOperatorRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("approval-operator-router-extraction")));
});
