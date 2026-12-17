import test from "node:test";
import assert from "node:assert/strict";
import { createPilotOperationalLaunchPackageAgendaContract, createPilotOperationalLaunchPackageApiContract, createPilotOperationalLaunchPackageCiContract, createPilotOperationalLaunchPackageDecisionPolicy, createPilotOperationalLaunchPackageExportContract, createPilotOperationalLaunchPackageInputContract, createPilotOperationalLaunchPackageNinetyDayPlanContract, createPilotOperationalLaunchPackageOwnerContract, createPilotOperationalLaunchPackageReadinessGate, createPilotOperationalLaunchPackageRuntimePlan } from "./pilotOperationalLaunchPackage.js";

test("creates pilot operational launch package runtime plan", () => {
  const plan = createPilotOperationalLaunchPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:operational-launch-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "owner-assignment"));
});

test("creates pilot operational launch package input contract", () => {
  const contract = createPilotOperationalLaunchPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-governance-handover-package")));
  assert.ok(contract.rule.includes("operational launch"));
});

test("creates pilot operational launch owner contract", () => {
  const contract = createPilotOperationalLaunchPackageOwnerContract();
  assert.ok(contract.ownerFields.includes("backup owner"));
  assert.ok(contract.statusValues.includes("needs-owner"));
});

test("creates pilot operational launch agenda contract", () => {
  const contract = createPilotOperationalLaunchPackageAgendaContract();
  assert.equal(contract.targetDurationMinutes, 95);
  assert.ok(contract.agendaTopics.some((topic) => topic.includes("non-certification")));
});

test("creates pilot operational launch ninety-day plan contract", () => {
  const contract = createPilotOperationalLaunchPackageNinetyDayPlanContract();
  assert.ok(contract.milestones.includes("first 90 days"));
  assert.ok(contract.requiredObjectives.some((objective) => objective.includes("stewardship")));
});

test("creates pilot operational launch export contract", () => {
  const contract = createPilotOperationalLaunchPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".md")));
  assert.ok(contract.csvColumns.includes("statusOrDuration"));
});

test("creates pilot operational launch decision policy", () => {
  const policy = createPilotOperationalLaunchPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-operational-launch-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("calendar entry creation"));
});

test("creates pilot operational launch CI contract", () => {
  const contract = createPilotOperationalLaunchPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:operational-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-operational-launch-package.md")));
});

test("creates pilot operational launch readiness gate", () => {
  const gate = createPilotOperationalLaunchPackageReadinessGate();
  assert.equal(gate.readyForPilotOperationalLaunchPackageUse, true);
  assert.equal(gate.decision, "pilot-operational-launch-package-executable");
});

test("creates pilot operational launch API contract", () => {
  const contract = createPilotOperationalLaunchPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-operational-launch-package")));
});
