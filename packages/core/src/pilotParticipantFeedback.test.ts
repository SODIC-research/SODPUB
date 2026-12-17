import test from "node:test";
import assert from "node:assert/strict";
import { createPilotParticipantFeedbackApiContract, createPilotParticipantFeedbackCiContract, createPilotParticipantFeedbackDecisionPolicy, createPilotParticipantFeedbackExportContract, createPilotParticipantFeedbackInputContract, createPilotParticipantFeedbackMetricCatalog, createPilotParticipantFeedbackReadinessGate, createPilotParticipantFeedbackRuntimePlan } from "./pilotParticipantFeedback.js";

test("creates pilot participant feedback runtime plan", () => {
  const plan = createPilotParticipantFeedbackRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:participant-feedback");
  assert.ok(plan.phases.some((phase) => phase.phase === "role-summary"));
});

test("creates pilot participant feedback input contract", () => {
  const contract = createPilotParticipantFeedbackInputContract();
  assert.ok(contract.requiredRowFields.includes("evidenceTrustScore"));
  assert.ok(contract.scoreScale.higherIsBetter.includes("transparencyScore"));
});

test("creates pilot participant feedback metric catalog", () => {
  const catalog = createPilotParticipantFeedbackMetricCatalog();
  assert.ok(catalog.metrics.some((metric) => metric.name === "averageUsability"));
  assert.ok(catalog.metrics.some((metric) => metric.name === "wouldUseAgainShare"));
});

test("creates pilot participant feedback export contract", () => {
  const contract = createPilotParticipantFeedbackExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".csv")));
  assert.ok(contract.csvColumns.includes("comment"));
});

test("creates pilot participant feedback decision policy", () => {
  const policy = createPilotParticipantFeedbackDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-participant-feedback-pending"));
  assert.ok(policy.actionCriteria.some((criterion) => criterion.includes("averageUsability")));
});

test("creates pilot participant feedback CI contract", () => {
  const contract = createPilotParticipantFeedbackCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:feedback-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-participant-feedback-metrics")));
});

test("creates pilot participant feedback readiness gate", () => {
  const gate = createPilotParticipantFeedbackReadinessGate();
  assert.equal(gate.readyForPilotParticipantFeedbackUse, true);
  assert.equal(gate.decision, "pilot-participant-feedback-executable");
});

test("creates pilot participant feedback API contract", () => {
  const contract = createPilotParticipantFeedbackApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-participant-feedback")));
});
