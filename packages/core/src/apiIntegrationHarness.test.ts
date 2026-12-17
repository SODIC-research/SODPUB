import test from "node:test";
import assert from "node:assert/strict";
import { createApiIntegrationHarnessApiContract, createApiIntegrationHarnessAssertionPolicy, createApiIntegrationHarnessAuthFixtureContract, createApiIntegrationHarnessCiContract, createApiIntegrationHarnessReadinessGate, createApiIntegrationHarnessRouteCoverageMatrix, createApiIntegrationHarnessRuntimePlan, createApiIntegrationHarnessSmokeScenarioCatalog } from "./apiIntegrationHarness.js";

test("creates API integration harness runtime plan", () => {
  const plan = createApiIntegrationHarnessRuntimePlan();
  assert.ok(plan.phases.some((phase) => phase.phase === "job-lifecycle"));
  assert.ok(plan.exitCriteria.includes("evidence package remains valid after allowed stewardship, approval, runtime, and refresh mutations"));
});

test("creates API integration harness route coverage matrix", () => {
  const matrix = createApiIntegrationHarnessRouteCoverageMatrix();
  assert.ok(matrix.groups.some((group) => group.group === "artifact-access" && group.priority === "critical"));
  assert.ok(matrix.groups.some((group) => group.coverageMode === "dry-run-and-fail-closed"));
});

test("creates API integration harness auth fixture contract", () => {
  const contract = createApiIntegrationHarnessAuthFixtureContract();
  assert.ok(contract.fixtures.some((fixture) => fixture.name === "data-steward-token"));
  assert.ok(contract.fixtures.some((fixture) => fixture.name === "missing-token" && fixture.expectedDenials.includes("all /api routes")));
});

test("creates API integration harness smoke scenario catalog", () => {
  const catalog = createApiIntegrationHarnessSmokeScenarioCatalog();
  assert.ok(catalog.scenarios.some((scenario) => scenario.id === "API-SMOKE-003"));
  assert.ok(catalog.scenarios.some((scenario) => scenario.name === "stewardship-approval-runtime-mutations"));
  assert.ok(catalog.scenarios.some((scenario) => scenario.name === "evaluation-export"));
});

test("creates API integration harness assertion policy", () => {
  const policy = createApiIntegrationHarnessAssertionPolicy();
  assert.ok(policy.assertions.some((assertion) => assertion.type === "artifact-safety"));
  assert.ok(policy.nonGoals.includes("load testing"));
});

test("creates API integration harness CI contract", () => {
  const contract = createApiIntegrationHarnessCiContract();
  assert.equal(contract.commandProposal, "npm run test:api-integration");
  assert.equal(contract.implementationStatus, "executable mutation-boundary harness available in services/api/src/apiIntegrationHarness.ts");
  assert.ok(contract.requiredEnvironment.includes("SODPUB_AUTH_MODE=test"));
});

test("creates API integration harness readiness gate", () => {
  const gate = createApiIntegrationHarnessReadinessGate();
  assert.equal(gate.readyForExecutableHarnessImplementation, true);
  assert.equal(gate.executableMutationBoundaryHarnessAvailable, true);
  assert.equal(gate.recommendedNextStep, "add configured external connector integration tests and browser-level frontend smoke tests");
});

test("creates API integration harness API contract", () => {
  const contract = createApiIntegrationHarnessApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("api-integration-harness")));
});
