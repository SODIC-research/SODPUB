import test from "node:test";
import assert from "node:assert/strict";
import { createPilotBaselineComparisonApiContract, createPilotBaselineComparisonCiContract, createPilotBaselineComparisonDecisionPolicy, createPilotBaselineComparisonExportContract, createPilotBaselineComparisonInputContract, createPilotBaselineComparisonMetricCatalog, createPilotBaselineComparisonReadinessGate, createPilotBaselineComparisonRuntimePlan, createPilotBaselineComparisonTemplateContract } from "./pilotBaselineComparison.js";

test("creates pilot baseline comparison runtime plan", () => {
  const plan = createPilotBaselineComparisonRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:baseline-comparison");
  assert.ok(plan.phases.some((phase) => phase.phase === "delta-computation"));
});

test("creates pilot baseline comparison input contract", () => {
  const contract = createPilotBaselineComparisonInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-findings-report")));
  assert.ok(contract.baselineObservationFields.includes("operatorFriction"));
});

test("creates pilot baseline comparison metric catalog", () => {
  const catalog = createPilotBaselineComparisonMetricCatalog();
  assert.ok(catalog.metrics.some((metric) => metric.name === "skippedStepsDelta"));
  assert.ok(catalog.metrics.some((metric) => metric.name === "evidenceArtifactRatio"));
});

test("creates pilot baseline comparison template contract", () => {
  const contract = createPilotBaselineComparisonTemplateContract();
  assert.ok(contract.output.includes("pilot-baseline-observations-template"));
  assert.ok(contract.scoreGuidance.operatorFriction.includes("blocks"));
});

test("creates pilot baseline comparison export contract", () => {
  const contract = createPilotBaselineComparisonExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".csv")));
  assert.ok(contract.csvColumns.includes("deltaOrRatio"));
});

test("creates pilot baseline comparison decision policy", () => {
  const policy = createPilotBaselineComparisonDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-baseline-comparison-ready"));
  assert.ok(policy.pendingCriteria.some((criterion) => criterion.includes("missing")));
});

test("creates pilot baseline comparison CI contract", () => {
  const contract = createPilotBaselineComparisonCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:baseline-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-baseline-comparison.json")));
});

test("creates pilot baseline comparison readiness gate", () => {
  const gate = createPilotBaselineComparisonReadinessGate();
  assert.equal(gate.readyForPilotBaselineComparisonUse, true);
  assert.equal(gate.decision, "pilot-baseline-comparison-executable");
});

test("creates pilot baseline comparison API contract", () => {
  const contract = createPilotBaselineComparisonApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-baseline-comparison")));
});
