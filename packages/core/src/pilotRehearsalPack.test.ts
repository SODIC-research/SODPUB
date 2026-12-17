import test from "node:test";
import assert from "node:assert/strict";
import { createPilotRehearsalPackAgendaContract, createPilotRehearsalPackApiContract, createPilotRehearsalPackCiContract, createPilotRehearsalPackDecisionPolicy, createPilotRehearsalPackObservationContract, createPilotRehearsalPackReadinessGate, createPilotRehearsalPackRoleMatrix, createPilotRehearsalPackRuntimePlan } from "./pilotRehearsalPack.js";

test("creates pilot rehearsal runtime plan", () => {
  const plan = createPilotRehearsalPackRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:rehearsal");
  assert.ok(plan.phases.some((phase) => phase.phase === "observation-template-generation"));
});

test("creates pilot rehearsal role matrix", () => {
  const matrix = createPilotRehearsalPackRoleMatrix();
  assert.ok(matrix.roles.some((role) => role.role === "observer"));
  assert.ok(matrix.rule.includes("operator"));
});

test("creates pilot rehearsal agenda contract", () => {
  const agenda = createPilotRehearsalPackAgendaContract();
  assert.equal(agenda.expectedDurationMinutes, 90);
  assert.ok(agenda.agenda.some((item) => item.activity.includes("Debrief")));
});

test("creates pilot rehearsal observation contract", () => {
  const contract = createPilotRehearsalPackObservationContract();
  assert.ok(contract.requiredFields.includes("frictionLevel"));
  assert.ok(contract.frictionScale.some((entry) => entry.value === 4));
});

test("creates pilot rehearsal decision policy", () => {
  const policy = createPilotRehearsalPackDecisionPolicy();
  assert.ok(policy.passCriteria.some((criterion) => criterion.includes("readyForPilotDeployment")));
  assert.ok(policy.decisionValues.includes("pilot-rehearsal-blocked"));
});

test("creates pilot rehearsal CI contract", () => {
  const contract = createPilotRehearsalPackCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:rehearsal-full");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("observation-log-template")));
});

test("creates pilot rehearsal readiness gate", () => {
  const gate = createPilotRehearsalPackReadinessGate();
  assert.equal(gate.readyForPilotRehearsalPackUse, true);
  assert.equal(gate.decision, "pilot-rehearsal-pack-executable");
});

test("creates pilot rehearsal API contract", () => {
  const contract = createPilotRehearsalPackApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-rehearsal-pack")));
});
