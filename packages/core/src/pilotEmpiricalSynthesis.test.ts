import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalSynthesisApiContract, createPilotEmpiricalSynthesisCiContract, createPilotEmpiricalSynthesisDecisionPolicy, createPilotEmpiricalSynthesisExportContract, createPilotEmpiricalSynthesisInputContract, createPilotEmpiricalSynthesisMetricCatalog, createPilotEmpiricalSynthesisReadinessGate, createPilotEmpiricalSynthesisRuntimePlan, createPilotEmpiricalSynthesisThresholdPolicy } from "./pilotEmpiricalSynthesis.js";

test("creates pilot empirical synthesis runtime plan", () => {
  const plan = createPilotEmpiricalSynthesisRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-synthesis");
  assert.ok(plan.phases.some((phase) => phase.phase === "acceptance-scoring"));
});

test("creates pilot empirical synthesis input contract", () => {
  const contract = createPilotEmpiricalSynthesisInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-evaluation-summary")));
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-participant-feedback")));
});

test("creates pilot empirical synthesis metric catalog", () => {
  const catalog = createPilotEmpiricalSynthesisMetricCatalog();
  assert.ok(catalog.metrics.some((metric) => metric.name === "empiricalCompletenessScore"));
  assert.ok(catalog.metrics.some((metric) => metric.name === "averageFriction"));
});

test("creates pilot empirical synthesis threshold policy", () => {
  const policy = createPilotEmpiricalSynthesisThresholdPolicy();
  assert.ok(policy.thresholds.some((threshold) => threshold.metric === "averageUsability"));
  assert.ok(policy.note.includes("prototype evaluation"));
});

test("creates pilot empirical synthesis export contract", () => {
  const contract = createPilotEmpiricalSynthesisExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".csv")));
  assert.ok(contract.csvColumns.includes("metric"));
});

test("creates pilot empirical synthesis decision policy", () => {
  const policy = createPilotEmpiricalSynthesisDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-synthesis-accepted"));
  assert.ok(policy.acceptedCriteria.some((criterion) => criterion.includes("averageFriction")));
});

test("creates pilot empirical synthesis CI contract", () => {
  const contract = createPilotEmpiricalSynthesisCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-empirical-synthesis-decision")));
});

test("creates pilot empirical synthesis readiness gate", () => {
  const gate = createPilotEmpiricalSynthesisReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalSynthesisUse, true);
  assert.equal(gate.decision, "pilot-empirical-synthesis-executable");
});

test("creates pilot empirical synthesis API contract", () => {
  const contract = createPilotEmpiricalSynthesisApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-synthesis")));
});
