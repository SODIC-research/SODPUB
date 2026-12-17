import test from "node:test";
import assert from "node:assert/strict";
import { createDomainArtifactSummaryRouterAuthParityRecord, createDomainArtifactSummaryRouterExtractionApiContract, createDomainArtifactSummaryRouterExtractionReadinessGate, createDomainArtifactSummaryRouterResponseShapeContract, createDomainArtifactSummaryRouterRuntimeExtractionRecord, createDomainArtifactSummaryRouterSafetyContract, createDomainArtifactSummaryRouterSmokeTestPlan } from "./domainArtifactSummaryRouterExtraction.js";

test("creates domain artifact summary router runtime extraction record", () => {
  const record = createDomainArtifactSummaryRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/federation"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/release"));
});

test("creates domain artifact summary router safety contract", () => {
  const contract = createDomainArtifactSummaryRouterSafetyContract();
  assert.equal(contract.sideEffects.length, 0);
  assert.ok(contract.rule.includes("read-only"));
});

test("creates domain artifact summary router response shape contract", () => {
  const contract = createDomainArtifactSummaryRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/jobs/:jobId/compliance"));
  assert.ok(contract.routes.some((route) => route.notFound?.error.includes("Security")));
});

test("creates domain artifact summary router auth parity record", () => {
  const record = createDomainArtifactSummaryRouterAuthParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.routes.every((route) => route.authAfterExtraction.includes("/api")));
});

test("creates domain artifact summary router smoke test plan", () => {
  const plan = createDomainArtifactSummaryRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "DAR-008"));
});

test("creates domain artifact summary router extraction readiness gate", () => {
  const gate = createDomainArtifactSummaryRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "legacy artifact and audit event router");
});

test("creates domain artifact summary router extraction API contract", () => {
  const contract = createDomainArtifactSummaryRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("domain-artifact-summary-router-extraction")));
});
