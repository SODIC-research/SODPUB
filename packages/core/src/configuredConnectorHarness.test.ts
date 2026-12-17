import test from "node:test";
import assert from "node:assert/strict";
import { createConfiguredConnectorHarnessApiContract, createConfiguredConnectorHarnessAssertionPolicy, createConfiguredConnectorHarnessCiContract, createConfiguredConnectorHarnessCoverageMatrix, createConfiguredConnectorHarnessMockServiceContract, createConfiguredConnectorHarnessReadinessGate, createConfiguredConnectorHarnessRuntimePlan } from "./configuredConnectorHarness.js";

test("creates configured connector harness runtime plan", () => {
  const plan = createConfiguredConnectorHarnessRuntimePlan();
  assert.equal(plan.command, "npm run test:configured-connectors");
  assert.ok(plan.phases.some((phase) => phase.phase === "configured-execution"));
});

test("creates configured connector harness coverage matrix", () => {
  const matrix = createConfiguredConnectorHarnessCoverageMatrix();
  assert.ok(matrix.configuredConnectors.some((connector) => connector.connector === "CKAN" && connector.configuredSuccessCovered));
  assert.ok(matrix.configuredConnectors.some((connector) => connector.connector === "Neo4j" && !connector.configuredSuccessCovered));
});

test("creates configured connector harness mock service contract", () => {
  const contract = createConfiguredConnectorHarnessMockServiceContract();
  assert.ok(contract.mockServices.some((service) => service.service === "RDF Graph Store"));
  assert.ok(contract.nonMockedServices.some((service) => service.service === "Neo4j"));
});

test("creates configured connector harness assertion policy", () => {
  const policy = createConfiguredConnectorHarnessAssertionPolicy();
  assert.ok(policy.assertions.some((assertion) => assertion.type === "side-effect-observed"));
  assert.ok(policy.nonGoals.includes("production connector certification"));
});

test("creates configured connector harness CI contract", () => {
  const contract = createConfiguredConnectorHarnessCiContract();
  assert.ok(contract.commands.includes("npm run test:pilot-smoke"));
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("configured-connector-test-report")));
});

test("creates configured connector harness readiness gate", () => {
  const gate = createConfiguredConnectorHarnessReadinessGate();
  assert.equal(gate.readyForPilotSmokeUse, true);
  assert.equal(gate.decision, "configured-connector-harness-executable");
});

test("creates configured connector harness API contract", () => {
  const contract = createConfiguredConnectorHarnessApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("configured-connector-harness")));
});
