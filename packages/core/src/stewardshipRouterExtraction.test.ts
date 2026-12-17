import test from "node:test";
import assert from "node:assert/strict";
import { createStewardshipRouterAuditParityRecord, createStewardshipRouterExtractionApiContract, createStewardshipRouterExtractionReadinessGate, createStewardshipRouterMutationSafetyContract, createStewardshipRouterResponseShapeContract, createStewardshipRouterRuntimeExtractionRecord, createStewardshipRouterSmokeTestPlan } from "./stewardshipRouterExtraction.js";

test("creates stewardship router runtime extraction record", () => {
  const record = createStewardshipRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/steward-workbench"));
  assert.ok(record.extractedRoutes.includes("POST /api/jobs/:jobId/data-dictionary/update"));
});

test("creates stewardship router mutation safety contract", () => {
  const contract = createStewardshipRouterMutationSafetyContract();
  assert.ok(contract.mutationRoutes.some((route) => route.route.includes("data-dictionary/update")));
  assert.ok(contract.rule.includes("marking the package stale"));
});

test("creates stewardship router response shape contract", () => {
  const contract = createStewardshipRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/jobs/:jobId/steward-workbench"));
  assert.ok(contract.routes.some((route) => route.conflict?.error.includes("completed")));
});

test("creates stewardship router audit parity record", () => {
  const record = createStewardshipRouterAuditParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.auditedRoutes.some((route) => route.eventAfterExtraction === "publication_metadata.updated"));
});

test("creates stewardship router smoke test plan", () => {
  const plan = createStewardshipRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "STW-003"));
});

test("creates stewardship router extraction readiness gate", () => {
  const gate = createStewardshipRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "release and publication package router");
});

test("creates stewardship router extraction API contract", () => {
  const contract = createStewardshipRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("stewardship-router-extraction")));
});
