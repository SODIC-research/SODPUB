import test from "node:test";
import assert from "node:assert/strict";
import { createPublicationPackageAuditParityRecord, createPublicationPackageMutationSafetyContract, createPublicationPackageResponseShapeContract, createPublicationPackageRouterExtractionApiContract, createPublicationPackageRouterExtractionReadinessGate, createPublicationPackageRouterRuntimeExtractionRecord, createPublicationPackageRouterSmokeTestPlan } from "./publicationPackageRouterExtraction.js";

test("creates publication package router runtime extraction record", () => {
  const record = createPublicationPackageRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/release-candidate"));
  assert.ok(record.extractedRoutes.includes("POST /api/jobs/:jobId/package-refresh/run"));
});

test("creates publication package mutation safety contract", () => {
  const contract = createPublicationPackageMutationSafetyContract();
  assert.ok(contract.mutationRoutes.some((route) => route.route.includes("release-freeze/run")));
  assert.ok(contract.rule.includes("package freshness"));
});

test("creates publication package response shape contract", () => {
  const contract = createPublicationPackageResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/jobs/:jobId/deposit"));
  assert.ok(contract.routes.some((route) => route.conflict?.error.includes("completed")));
});

test("creates publication package audit parity record", () => {
  const record = createPublicationPackageAuditParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.auditedRoutes.some((route) => route.eventAfterExtraction === "package.refreshed"));
});

test("creates publication package router smoke test plan", () => {
  const plan = createPublicationPackageRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "PPR-006"));
});

test("creates publication package router extraction readiness gate", () => {
  const gate = createPublicationPackageRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "connector side-effect router");
});

test("creates publication package router extraction API contract", () => {
  const contract = createPublicationPackageRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("publication-package-router-extraction")));
});
