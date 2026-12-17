import test from "node:test";
import assert from "node:assert/strict";
import { createPilotReadinessGateApiContract, createPilotReadinessGateCiContract, createPilotReadinessGateDecisionPolicy, createPilotReadinessGateInputContract, createPilotReadinessGateLimitations, createPilotReadinessGateOutputContract, createPilotReadinessGateReadinessGate, createPilotReadinessGateRuntimePlan } from "./pilotReadinessGate.js";

test("creates pilot readiness gate runtime plan", () => {
  const plan = createPilotReadinessGateRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:readiness");
  assert.ok(plan.phases.some((phase) => phase.phase === "decision"));
});

test("creates pilot readiness gate input contract", () => {
  const contract = createPilotReadinessGateInputContract();
  assert.ok(contract.requiredReports.some((report) => report.includes("api-integration-test-report")));
  assert.ok(contract.allowedSkippedReports.some((report) => report.report.includes("neo4j-configured")));
});

test("creates pilot readiness gate decision policy", () => {
  const policy = createPilotReadinessGateDecisionPolicy();
  assert.ok(policy.passCriteria.includes("all required reports are present"));
  assert.ok(policy.decisionValues.includes("pilot-readiness-blocked"));
});

test("creates pilot readiness gate output contract", () => {
  const contract = createPilotReadinessGateOutputContract();
  assert.ok(contract.outputs.some((output) => output.includes("pilot-readiness-report")));
  assert.ok(contract.reportFields.includes("blockingFailures"));
});

test("creates pilot readiness gate limitations", () => {
  const limitations = createPilotReadinessGateLimitations();
  assert.ok(limitations.allowedLimitations.some((limitation) => limitation.includes("Neo4j")));
  assert.ok(limitations.requiredDisclosure.includes("prototype"));
});

test("creates pilot readiness gate CI contract", () => {
  const contract = createPilotReadinessGateCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:full");
  assert.ok(contract.commands.includes("npm run test:pilot-smoke"));
});

test("creates pilot readiness gate readiness gate", () => {
  const gate = createPilotReadinessGateReadinessGate();
  assert.equal(gate.readyForPilotGateUse, true);
  assert.equal(gate.decision, "pilot-readiness-gate-executable");
});

test("creates pilot readiness gate API contract", () => {
  const contract = createPilotReadinessGateApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-readiness-gate")));
});
