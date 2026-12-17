import test from "node:test";
import assert from "node:assert/strict";
import { createPilotDeploymentPackApiContract, createPilotDeploymentPackChecklistContract, createPilotDeploymentPackCiContract, createPilotDeploymentPackHandoverContract, createPilotDeploymentPackLimitations, createPilotDeploymentPackOperatorRunbookContract, createPilotDeploymentPackReadinessGate, createPilotDeploymentPackRuntimePlan } from "./pilotDeploymentPack.js";

test("creates pilot deployment pack runtime plan", () => {
  const plan = createPilotDeploymentPackRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:deployment");
  assert.ok(plan.phases.some((phase) => phase.phase === "handover-report-generation"));
});

test("creates pilot deployment checklist contract", () => {
  const contract = createPilotDeploymentPackChecklistContract();
  assert.ok(contract.requiredChecklistSections.includes("limitations"));
  assert.ok(contract.requiredItems.includes("Pilot readiness decision passed"));
});

test("creates pilot deployment operator runbook contract", () => {
  const contract = createPilotDeploymentPackOperatorRunbookContract();
  assert.ok(contract.baselineCommands.includes("npm run research -- pilot:full"));
  assert.ok(contract.requiredSections.includes("emergencyStop"));
});

test("creates pilot deployment handover contract", () => {
  const contract = createPilotDeploymentPackHandoverContract();
  assert.ok(contract.requiredFields.includes("nextMilestone"));
  assert.ok(contract.rule.includes("production certification"));
});

test("creates pilot deployment limitations", () => {
  const limitations = createPilotDeploymentPackLimitations();
  assert.ok(limitations.limitations.some((limitation) => limitation.includes("Local mock connector")));
  assert.ok(limitations.requiredDisclosure.includes("prototype"));
});

test("creates pilot deployment CI contract", () => {
  const contract = createPilotDeploymentPackCiContract();
  assert.ok(contract.commands.includes("npm run research -- pilot:release"));
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-handover-report")));
});

test("creates pilot deployment readiness gate", () => {
  const gate = createPilotDeploymentPackReadinessGate();
  assert.equal(gate.readyForPilotDeploymentPackUse, true);
  assert.equal(gate.decision, "pilot-deployment-pack-executable");
});

test("creates pilot deployment API contract", () => {
  const contract = createPilotDeploymentPackApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-deployment-pack")));
});
