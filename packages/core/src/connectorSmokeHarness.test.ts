import test from "node:test";
import assert from "node:assert/strict";
import { createConnectorSmokeHarnessApiContract, createConnectorSmokeHarnessAssertionPolicy, createConnectorSmokeHarnessCiContract, createConnectorSmokeHarnessCoverageMatrix, createConnectorSmokeHarnessEnvironmentContract, createConnectorSmokeHarnessReadinessGate, createConnectorSmokeHarnessRuntimePlan } from "./connectorSmokeHarness.js";

test("creates connector smoke harness runtime plan", () => {
  const plan = createConnectorSmokeHarnessRuntimePlan();
  assert.equal(plan.command, "npm run test:connector-smoke");
  assert.ok(plan.phases.some((phase) => phase.phase === "fail-closed"));
});

test("creates connector smoke harness coverage matrix", () => {
  const matrix = createConnectorSmokeHarnessCoverageMatrix();
  assert.ok(matrix.connectors.some((connector) => connector.connector === "CKAN"));
  assert.ok(matrix.connectors.every((connector) => connector.coveredModes.includes("unconfigured-fail-closed")));
});

test("creates connector smoke harness environment contract", () => {
  const contract = createConnectorSmokeHarnessEnvironmentContract();
  assert.ok(contract.configuredRunRequirements.neo4j.includes("NEO4J_URI"));
  assert.ok(contract.recommendedConfiguredTestServices.some((service) => service.includes("MinIO")));
});

test("creates connector smoke harness assertion policy", () => {
  const policy = createConnectorSmokeHarnessAssertionPolicy();
  assert.ok(policy.assertions.some((assertion) => assertion.type === "role-boundary"));
  assert.ok(policy.nonGoals.includes("configured external service publication"));
});

test("creates connector smoke harness CI contract", () => {
  const contract = createConnectorSmokeHarnessCiContract();
  assert.ok(contract.commands.includes("npm run test:pilot-smoke"));
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("connector-smoke-test-report")));
});

test("creates connector smoke harness readiness gate", () => {
  const gate = createConnectorSmokeHarnessReadinessGate();
  assert.equal(gate.readyForPilotSmokeUse, true);
  assert.equal(gate.decision, "connector-smoke-harness-executable");
});

test("creates connector smoke harness API contract", () => {
  const contract = createConnectorSmokeHarnessApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("connector-smoke-harness")));
});
