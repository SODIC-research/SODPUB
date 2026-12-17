import test from "node:test";
import assert from "node:assert/strict";
import { createPrivacyValidationRouterAuditParityRecord, createPrivacyValidationRouterExtractionApiContract, createPrivacyValidationRouterExtractionReadinessGate, createPrivacyValidationRouterResponseShapeContract, createPrivacyValidationRouterRuntimeExtractionRecord, createPrivacyValidationRouterSafetyContract, createPrivacyValidationRouterSmokeTestPlan } from "./privacyValidationRouterExtraction.js";

test("creates privacy validation router runtime extraction record", () => {
  const record = createPrivacyValidationRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/privacy"));
  assert.ok(record.extractedRoutes.includes("POST /api/jobs/:jobId/validators/run"));
});

test("creates privacy validation router safety contract", () => {
  const contract = createPrivacyValidationRouterSafetyContract();
  assert.ok(contract.readOnlyRoutes.includes("GET /api/jobs/:jobId/redaction"));
  assert.ok(contract.mutationRoutes.some((route) => route.dryRunDefault === true));
});

test("creates privacy validation router response shape contract", () => {
  const contract = createPrivacyValidationRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/jobs/:jobId/schema-intelligence"));
  assert.ok(contract.routes.some((route) => route.conflict?.error.includes("completed")));
});

test("creates privacy validation router audit parity record", () => {
  const record = createPrivacyValidationRouterAuditParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.auditedRoutes.some((route) => route.eventAfterExtraction === "validators.external.executed"));
});

test("creates privacy validation router smoke test plan", () => {
  const plan = createPrivacyValidationRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "PVR-007"));
});

test("creates privacy validation router extraction readiness gate", () => {
  const gate = createPrivacyValidationRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "job lifecycle and review router");
});

test("creates privacy validation router extraction API contract", () => {
  const contract = createPrivacyValidationRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("privacy-validation-router-extraction")));
});
