import test from "node:test";
import assert from "node:assert/strict";
import { createApiBootstrapCompositionApiContract, createApiBootstrapCompositionBoundaryContract, createApiBootstrapCompositionOrderContract, createApiBootstrapCompositionReadinessGate, createApiBootstrapCompositionRuntimeExtractionRecord, createApiBootstrapCompositionSmokeTestPlan } from "./apiBootstrapCompositionExtraction.js";

test("creates API bootstrap composition runtime extraction record", () => {
  const record = createApiBootstrapCompositionRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.equal(record.directRouteHandlersInIndex, 0);
  assert.ok(record.registeredRouters.includes("legacy-artifact-audit"));
});

test("creates API bootstrap composition boundary contract", () => {
  const contract = createApiBootstrapCompositionBoundaryContract();
  assert.ok(contract.indexForbiddenResponsibilities.includes("declare direct app.get handlers"));
  assert.ok(contract.rule.includes("composition root"));
});

test("creates API bootstrap composition order contract", () => {
  const contract = createApiBootstrapCompositionOrderContract();
  assert.equal(contract.registrationOrder[0], "registerOpsHealthRoutes");
  assert.ok(contract.registrationOrder.includes("registerLegacyArtifactAuditRoutes"));
});

test("creates API bootstrap composition smoke test plan", () => {
  const plan = createApiBootstrapCompositionSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "ABC-005"));
});

test("creates API bootstrap composition readiness gate", () => {
  const gate = createApiBootstrapCompositionReadinessGate();
  assert.equal(gate.readyForNextArchitectureHardening, true);
  assert.equal(gate.recommendedNextStep, "runtime route smoke tests and API integration test harness");
});

test("creates API bootstrap composition API contract", () => {
  const contract = createApiBootstrapCompositionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("api-bootstrap-composition")));
});
