import test from "node:test";
import assert from "node:assert/strict";
import { createApiAuthAuditParityMatrix, createApiMiddlewareBoundaryPlan, createApiRouteExtractionStatus, createApiRouteSmokeAssertionCatalog, createApiRouterFileScaffoldIndex, createApiRouterMigrationSequence, createApiRouterModularizationApiContract, createApiRouterModularizationReadinessGate, createApiRouterRegistry, createRouteHandlerContract } from "./apiRouterModularization.js";

test("creates API router registry", () => {
  const registry = createApiRouterRegistry();
  assert.ok(registry.routerCount >= 6);
  assert.ok(registry.routers.some((router) => router.router === "connectors" && router.highRiskRouteCount > 0));
});

test("creates route handler contract and middleware boundary plan", () => {
  const contract = createRouteHandlerContract();
  const plan = createApiMiddlewareBoundaryPlan();
  assert.ok(contract.contract.requiredBehavior.includes("preserve response shape"));
  assert.ok(plan.middlewareOrder.includes("router registration"));
});

test("creates API router migration sequence", () => {
  const sequence = createApiRouterMigrationSequence();
  assert.ok(sequence.steps.some((step) => step.step.includes("extract docs router")));
  assert.ok(sequence.steps.some((step) => step.safeToMerge === false));
});

test("creates route smoke assertion catalog", () => {
  const catalog = createApiRouteSmokeAssertionCatalog();
  assert.ok(catalog.assertions.some((assertion) => assertion.route === "GET /api/docs/openapi.json"));
});

test("creates auth audit parity matrix", () => {
  const matrix = createApiAuthAuditParityMatrix();
  assert.ok(matrix.routes.some((route) => route.auditBeforeExtraction === "ckan.publish.executed"));
  assert.ok(matrix.routes.every((route) => route.parityRequired));
});

test("creates router file scaffold index and extraction status", () => {
  const index = createApiRouterFileScaffoldIndex();
  const status = createApiRouteExtractionStatus();
  assert.ok(index.files.some((file) => file.file.endsWith("routes/jobs.ts")));
  assert.equal(status.actualRuntimeExtractionComplete, false);
});

test("creates router modularization readiness gate and API contract", () => {
  const gate = createApiRouterModularizationReadinessGate();
  const contract = createApiRouterModularizationApiContract();
  assert.equal(gate.readyForDocsRouterExtraction, true);
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("api-router-modularization")));
});
