import test from "node:test";
import assert from "node:assert/strict";
import { createPilotRehearsalExecutionAcceptanceWorksheetContract, createPilotRehearsalExecutionApiContract, createPilotRehearsalExecutionCiContract, createPilotRehearsalExecutionDecisionPolicy, createPilotRehearsalExecutionObservationWorkbookContract, createPilotRehearsalExecutionReadinessGate, createPilotRehearsalExecutionRuntimePlan, createPilotRehearsalExecutionSessionBriefContract } from "./pilotRehearsalExecution.js";

test("creates pilot rehearsal execution runtime plan", () => {
  const plan = createPilotRehearsalExecutionRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:rehearsal-execution");
  assert.ok(plan.phases.some((phase) => phase.phase === "execution-readiness"));
});

test("creates pilot rehearsal execution session brief contract", () => {
  const contract = createPilotRehearsalExecutionSessionBriefContract();
  assert.ok(contract.requiredRoles.includes("observer"));
  assert.ok(contract.requiredFields.includes("stopConditions"));
});

test("creates pilot rehearsal execution observation workbook contract", () => {
  const contract = createPilotRehearsalExecutionObservationWorkbookContract();
  assert.ok(contract.requiredPhases.includes("debrief"));
  assert.ok(contract.requiredFrictionScaleValues.includes(4));
});

test("creates pilot rehearsal execution acceptance worksheet contract", () => {
  const contract = createPilotRehearsalExecutionAcceptanceWorksheetContract();
  assert.ok(contract.requiredCriteria.some((criterion) => criterion.includes("severity-4")));
  assert.ok(contract.decisionValues.includes("rehearsal-accepted-with-actions"));
});

test("creates pilot rehearsal execution decision policy", () => {
  const policy = createPilotRehearsalExecutionDecisionPolicy();
  assert.ok(policy.passCriteria.some((criterion) => criterion.includes("readyForRehearsal")));
  assert.ok(policy.blockingCriteria.includes("missing pilot rehearsal decision record"));
});

test("creates pilot rehearsal execution CI contract", () => {
  const contract = createPilotRehearsalExecutionCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:session-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("acceptance-worksheet")));
});

test("creates pilot rehearsal execution readiness gate", () => {
  const gate = createPilotRehearsalExecutionReadinessGate();
  assert.equal(gate.readyForRehearsalExecutionUse, true);
  assert.equal(gate.decision, "pilot-rehearsal-execution-executable");
});

test("creates pilot rehearsal execution API contract", () => {
  const contract = createPilotRehearsalExecutionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-rehearsal-execution")));
});
