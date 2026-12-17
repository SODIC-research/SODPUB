import test from "node:test";
import assert from "node:assert/strict";
import { createArtifactRouterAuditParityRecord, createArtifactRouterExtractionApiContract, createArtifactRouterExtractionReadinessGate, createArtifactRouterPathSafetyContract, createArtifactRouterResponseShapeContract, createArtifactRouterRuntimeExtractionRecord, createArtifactRouterSmokeTestPlan } from "./artifactRouterExtraction.js";

test("creates artifact router runtime extraction record", () => {
  const record = createArtifactRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/download"));
});

test("creates artifact router path safety contract", () => {
  const contract = createArtifactRouterPathSafetyContract();
  assert.ok(contract.rejectedInputs.includes("../ traversal"));
  assert.ok(contract.protectedRoutes.some((route) => route.route.includes("artifact/*")));
});

test("creates artifact router response shape contract", () => {
  const contract = createArtifactRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/jobs/:jobId/validation"));
  assert.ok(contract.routes.some((route) => route.conflict?.error === "Package is not ready"));
});

test("creates artifact router audit parity record", () => {
  const record = createArtifactRouterAuditParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.auditedRoutes.some((route) => route.eventAfterExtraction === "package.downloaded"));
});

test("creates artifact router smoke test plan", () => {
  const plan = createArtifactRouterSmokeTestPlan();
  assert.ok(plan.tests.some((entry) => entry.id === "ART-005"));
  assert.ok(plan.tests.some((entry) => entry.assertion.includes("path traversal")));
});

test("creates artifact router extraction readiness gate", () => {
  const gate = createArtifactRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "read-only ops readiness router");
});

test("creates artifact router extraction API contract", () => {
  const contract = createArtifactRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("artifact-router-extraction")));
});
