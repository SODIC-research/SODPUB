import test from "node:test";
import assert from "node:assert/strict";
import { createLegacyArtifactAuditRouterAuthParityRecord, createLegacyArtifactAuditRouterExtractionApiContract, createLegacyArtifactAuditRouterExtractionReadinessGate, createLegacyArtifactAuditRouterResponseShapeContract, createLegacyArtifactAuditRouterRuntimeExtractionRecord, createLegacyArtifactAuditRouterSafetyContract, createLegacyArtifactAuditRouterSmokeTestPlan } from "./legacyArtifactAuditRouterExtraction.js";

test("creates legacy artifact audit router runtime extraction record", () => {
  const record = createLegacyArtifactAuditRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/artifact"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/audit-events"));
});

test("creates legacy artifact audit router safety contract", () => {
  const contract = createLegacyArtifactAuditRouterSafetyContract();
  assert.ok(contract.routes.some((route) => route.requiredQuery === "path"));
  assert.ok(contract.rule.includes("path traversal"));
});

test("creates legacy artifact audit router response shape contract", () => {
  const contract = createLegacyArtifactAuditRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/jobs/:jobId/audit-events"));
  assert.ok(contract.routes.some((route) => Array.isArray(route.badRequest)));
});

test("creates legacy artifact audit router auth parity record", () => {
  const record = createLegacyArtifactAuditRouterAuthParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.routes.every((route) => route.authAfterExtraction.includes("/api")));
});

test("creates legacy artifact audit router smoke test plan", () => {
  const plan = createLegacyArtifactAuditRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "LAR-004"));
});

test("creates legacy artifact audit router extraction readiness gate", () => {
  const gate = createLegacyArtifactAuditRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "none");
});

test("creates legacy artifact audit router extraction API contract", () => {
  const contract = createLegacyArtifactAuditRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("legacy-artifact-audit-router-extraction")));
});
