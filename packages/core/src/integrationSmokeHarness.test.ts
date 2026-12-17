import test from "node:test";
import assert from "node:assert/strict";
import { createConnectorHealthProbePlan, createEndToEndPilotScenario, createIntegrationAcceptanceCriteria, createIntegrationApiContract, createIntegrationEndpointRegistry, createIntegrationFailureModeRegister, createIntegrationReadinessGate, createIntegrationRuntimeConfigChecklist, createIntegrationSmokeTestMatrix } from "./integrationSmokeHarness.js";

test("creates integration endpoint registry", () => {
  const registry = createIntegrationEndpointRegistry();
  assert.ok(registry.endpoints.some((endpoint) => endpoint.id === "api-health"));
  assert.ok(registry.endpoints.some((endpoint) => endpoint.system.includes("CKAN")));
});

test("creates connector health probe plan", () => {
  const plan = createConnectorHealthProbePlan();
  assert.ok(plan.probes.some((probe) => probe.connector === "object-storage"));
  assert.ok(plan.safety.includes("not publish"));
});

test("creates integration smoke test matrix", () => {
  const matrix = createIntegrationSmokeTestMatrix();
  assert.ok(matrix.tests.some((entry) => entry.id === "INT-002"));
  assert.ok(matrix.tests.some((entry) => entry.scope === "release"));
});

test("creates runtime config checklist", () => {
  const checklist = createIntegrationRuntimeConfigChecklist();
  assert.ok(checklist.groups.some((group) => group.group === "CKAN"));
  assert.ok(checklist.groups.some((group) => group.variables.includes("NEO4J_PASSWORD")));
});

test("creates end-to-end pilot scenario", () => {
  const scenario = createEndToEndPilotScenario();
  assert.ok(scenario.steps.some((step) => step.includes("Upload CSV")));
  assert.ok(scenario.measuredOutputs.includes("public-release-readiness"));
});

test("creates failure mode register and acceptance criteria", () => {
  const failureModes = createIntegrationFailureModeRegister();
  const criteria = createIntegrationAcceptanceCriteria();
  assert.ok(failureModes.failures.some((failure) => failure.system === "CKAN"));
  assert.ok(criteria.criteria.every((criterion) => criterion.required === true));
});

test("creates integration readiness gate", () => {
  const blocked = createIntegrationReadinessGate({ apiHealthy: true, externalValidatorsEnabled: false });
  const ready = createIntegrationReadinessGate({ apiHealthy: true, frontendReachable: true, auditBackendConfigured: false, objectStorageConfigured: false, ckanConfigured: false, rdfStoreConfigured: false, neo4jConfigured: false, zeebeConfigured: false, externalValidatorsEnabled: false, packageValid: true });
  assert.equal(blocked.readyForControlledPilot, false);
  assert.equal(ready.readyForControlledPilot, true);
});

test("creates integration API contract", () => {
  const contract = createIntegrationApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("integration-health")));
});
