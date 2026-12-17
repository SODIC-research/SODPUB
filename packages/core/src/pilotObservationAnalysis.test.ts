import test from "node:test";
import assert from "node:assert/strict";
import { createPilotObservationAnalysisApiContract, createPilotObservationAnalysisCiContract, createPilotObservationAnalysisDecisionPolicy, createPilotObservationAnalysisExportContract, createPilotObservationAnalysisInputContract, createPilotObservationAnalysisMetricCatalog, createPilotObservationAnalysisReadinessGate, createPilotObservationAnalysisRuntimePlan } from "./pilotObservationAnalysis.js";

test("creates pilot observation analysis runtime plan", () => {
  const plan = createPilotObservationAnalysisRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:observation-analysis");
  assert.ok(plan.phases.some((phase) => phase.phase === "severity-analysis"));
});

test("creates pilot observation analysis input contract", () => {
  const contract = createPilotObservationAnalysisInputContract();
  assert.ok(contract.requiredRowFields.includes("frictionLevel"));
  assert.ok(contract.frictionScaleValues.includes(4));
});

test("creates pilot observation analysis metric catalog", () => {
  const catalog = createPilotObservationAnalysisMetricCatalog();
  assert.ok(catalog.metrics.some((metric) => metric.name === "averageFriction"));
  assert.ok(catalog.metrics.some((metric) => metric.name === "unresolvedSeverity4Count"));
});

test("creates pilot observation analysis export contract", () => {
  const contract = createPilotObservationAnalysisExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".csv")));
  assert.ok(contract.csvColumns.includes("followUpOwner"));
});

test("creates pilot observation analysis decision policy", () => {
  const policy = createPilotObservationAnalysisDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-observation-analysis-pending"));
  assert.ok(policy.blockedCriteria.some((criterion) => criterion.includes("unresolvedSeverity4Count")));
});

test("creates pilot observation analysis CI contract", () => {
  const contract = createPilotObservationAnalysisCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:observation-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-observation-metrics")));
});

test("creates pilot observation analysis readiness gate", () => {
  const gate = createPilotObservationAnalysisReadinessGate();
  assert.equal(gate.readyForPilotObservationAnalysisUse, true);
  assert.equal(gate.decision, "pilot-observation-analysis-executable");
});

test("creates pilot observation analysis API contract", () => {
  const contract = createPilotObservationAnalysisApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-observation-analysis")));
});
