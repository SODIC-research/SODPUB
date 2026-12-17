import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEvaluationMetricsApiContract, createPilotEvaluationMetricsCiContract, createPilotEvaluationMetricsDecisionPolicy, createPilotEvaluationMetricsExportContract, createPilotEvaluationMetricsInputContract, createPilotEvaluationMetricsMetricCatalog, createPilotEvaluationMetricsReadinessGate, createPilotEvaluationMetricsRuntimePlan } from "./pilotEvaluationMetrics.js";

test("creates pilot evaluation metrics runtime plan", () => {
  const plan = createPilotEvaluationMetricsRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:evaluation-metrics");
  assert.ok(plan.phases.some((phase) => phase.phase === "composite-scoring"));
});

test("creates pilot evaluation metrics input contract", () => {
  const contract = createPilotEvaluationMetricsInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-readiness-report")));
  assert.ok(contract.rule.includes("upstream"));
});

test("creates pilot evaluation metrics catalog", () => {
  const catalog = createPilotEvaluationMetricsMetricCatalog();
  assert.ok(catalog.metrics.some((metric) => metric.name === "compositeReadinessScore"));
  assert.ok(catalog.metrics.some((metric) => metric.name === "datasetArtifactCount"));
});

test("creates pilot evaluation metrics export contract", () => {
  const contract = createPilotEvaluationMetricsExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".csv")));
  assert.ok(contract.csvColumns.includes("metric"));
});

test("creates pilot evaluation metrics decision policy", () => {
  const policy = createPilotEvaluationMetricsDecisionPolicy();
  assert.ok(policy.passCriteria.includes("blockerCount equals 0"));
  assert.ok(policy.decisionValues.includes("pilot-evaluation-metrics-blocked"));
});

test("creates pilot evaluation metrics CI contract", () => {
  const contract = createPilotEvaluationMetricsCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:evaluation-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-evaluation-summary")));
});

test("creates pilot evaluation metrics readiness gate", () => {
  const gate = createPilotEvaluationMetricsReadinessGate();
  assert.equal(gate.readyForPilotEvaluationMetricsUse, true);
  assert.equal(gate.decision, "pilot-evaluation-metrics-executable");
});

test("creates pilot evaluation metrics API contract", () => {
  const contract = createPilotEvaluationMetricsApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-evaluation-metrics")));
});
