import test from "node:test";
import assert from "node:assert/strict";
import { createPilotDatasetExecutionApiContract, createPilotDatasetExecutionApiScenarioContract, createPilotDatasetExecutionCiContract, createPilotDatasetExecutionDatasetContract, createPilotDatasetExecutionDecisionPolicy, createPilotDatasetExecutionEvidenceSummaryContract, createPilotDatasetExecutionReadinessGate, createPilotDatasetExecutionRuntimePlan } from "./pilotDatasetExecution.js";

test("creates pilot dataset execution runtime plan", () => {
  const plan = createPilotDatasetExecutionRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:dataset-execution");
  assert.ok(plan.phases.some((phase) => phase.phase === "dataset-upload"));
});

test("creates pilot dataset execution dataset contract", () => {
  const contract = createPilotDatasetExecutionDatasetContract();
  assert.equal(contract.defaultDataset, "examples/datasets/accidents-sample.csv");
  assert.ok(contract.requiredProperties.some((property) => property.includes("CSV")));
});

test("creates pilot dataset execution API scenario contract", () => {
  const contract = createPilotDatasetExecutionApiScenarioContract();
  assert.ok(contract.scenarios.some((scenario) => scenario.route === "POST /api/jobs"));
  assert.ok(contract.scenarios.some((scenario) => scenario.role === "auditor"));
});

test("creates pilot dataset execution evidence summary contract", () => {
  const contract = createPilotDatasetExecutionEvidenceSummaryContract();
  assert.ok(contract.requiredFields.includes("checksumCount"));
  assert.ok(contract.rule.includes("greater than zero"));
});

test("creates pilot dataset execution decision policy", () => {
  const policy = createPilotDatasetExecutionDecisionPolicy();
  assert.ok(policy.passCriteria.includes("artifactCount > 0"));
  assert.ok(policy.decisionValues.includes("pilot-dataset-execution-blocked"));
});

test("creates pilot dataset execution CI contract", () => {
  const contract = createPilotDatasetExecutionCiContract();
  assert.ok(contract.commands.includes("npm run research -- pilot:dataset-ready"));
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-dataset-execution-report")));
});

test("creates pilot dataset execution readiness gate", () => {
  const gate = createPilotDatasetExecutionReadinessGate();
  assert.equal(gate.readyForPilotDatasetExecutionUse, true);
  assert.equal(gate.decision, "pilot-dataset-execution-executable");
});

test("creates pilot dataset execution API contract", () => {
  const contract = createPilotDatasetExecutionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-dataset-execution")));
});
