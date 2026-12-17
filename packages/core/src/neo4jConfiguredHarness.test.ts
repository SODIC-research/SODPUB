import test from "node:test";
import assert from "node:assert/strict";
import { createNeo4jConfiguredHarnessApiContract, createNeo4jConfiguredHarnessAssertionPolicy, createNeo4jConfiguredHarnessCiContract, createNeo4jConfiguredHarnessCoverageMatrix, createNeo4jConfiguredHarnessEnvironmentContract, createNeo4jConfiguredHarnessReadinessGate, createNeo4jConfiguredHarnessRuntimePlan } from "./neo4jConfiguredHarness.js";

test("creates Neo4j configured harness runtime plan", () => {
  const plan = createNeo4jConfiguredHarnessRuntimePlan();
  assert.equal(plan.command, "npm run test:neo4j-configured");
  assert.equal(plan.activation, "SODPUB_RUN_NEO4J_CONFIGURED=true");
});

test("creates Neo4j configured harness coverage matrix", () => {
  const matrix = createNeo4jConfiguredHarnessCoverageMatrix();
  assert.ok(matrix.routes.some((route) => route.route.includes("neo4j/import")));
  assert.ok(matrix.coverageRule.includes("Bolt-compatible"));
});

test("creates Neo4j configured harness environment contract", () => {
  const contract = createNeo4jConfiguredHarnessEnvironmentContract();
  assert.ok(contract.requiredEnvironment.some((entry) => entry.name === "NEO4J_URI"));
  assert.equal(contract.recommendedDisposableService.image, "neo4j:5");
});

test("creates Neo4j configured harness assertion policy", () => {
  const policy = createNeo4jConfiguredHarnessAssertionPolicy();
  assert.ok(policy.assertions.some((assertion) => assertion.type === "explicit-skip"));
  assert.ok(policy.nonGoals.includes("starting Docker containers automatically"));
});

test("creates Neo4j configured harness CI contract", () => {
  const contract = createNeo4jConfiguredHarnessCiContract();
  assert.ok(contract.commands.includes("npm run test:pilot-smoke"));
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("neo4j-configured-test-report")));
});

test("creates Neo4j configured harness readiness gate", () => {
  const gate = createNeo4jConfiguredHarnessReadinessGate();
  assert.equal(gate.readyForBaselineCiUse, true);
  assert.equal(gate.readyForConfiguredConnectorCertification, false);
});

test("creates Neo4j configured harness API contract", () => {
  const contract = createNeo4jConfiguredHarnessApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("neo4j-configured-harness")));
});
