import test from "node:test";
import assert from "node:assert/strict";
import { createDocsRouterAuthParityRecord, createDocsRouterExtractionApiContract, createDocsRouterExtractionReadinessGate, createDocsRouterImportReductionPlan, createDocsRouterResponseShapeContract, createDocsRouterRuntimeExtractionRecord, createDocsRouterSmokeTestPlan } from "./docsRouterExtraction.js";

test("creates docs router runtime extraction record", () => {
  const record = createDocsRouterRuntimeExtractionRecord();
  assert.equal(record.extractedRuntimeModule, "services/api/src/routes/docsRouter.ts");
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("GET /api/docs/openapi.json"));
});

test("creates docs router response shape contract", () => {
  const contract = createDocsRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/docs/guides"));
  assert.ok(contract.routes.every((route) => route.contentType === "application/json"));
});

test("creates docs router smoke test plan", () => {
  const plan = createDocsRouterSmokeTestPlan();
  assert.ok(plan.tests.some((entry) => entry.id === "DOCS-005"));
  assert.ok(plan.recommendedTooling.includes("API route smoke tests"));
});

test("creates docs router auth parity record", () => {
  const parity = createDocsRouterAuthParityRecord();
  assert.equal(parity.parity, true);
  assert.equal(parity.beforeExtraction.registeredAfterApiAuthMiddleware, true);
  assert.equal(parity.afterExtraction.registeredAfterApiAuthMiddleware, true);
});

test("creates import reduction plan", () => {
  const plan = createDocsRouterImportReductionPlan();
  assert.ok(plan.completed.some((item) => item.includes("docsRouter.ts")));
  assert.ok(plan.remaining.some((item) => item.includes("unused docs and CLI")));
});

test("creates docs router extraction readiness gate", () => {
  const gate = createDocsRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.ok(gate.checks.some((check) => check.check === "runtime-module-present"));
});

test("creates docs router extraction API contract", () => {
  const contract = createDocsRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("docs-router-extraction")));
});
