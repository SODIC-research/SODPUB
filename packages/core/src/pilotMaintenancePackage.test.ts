import test from "node:test";
import assert from "node:assert/strict";
import { createPilotMaintenancePackageApiContract, createPilotMaintenancePackageChecklistContract, createPilotMaintenancePackageCiContract, createPilotMaintenancePackageDecisionPolicy, createPilotMaintenancePackageEscalationContract, createPilotMaintenancePackageExportContract, createPilotMaintenancePackageInputContract, createPilotMaintenancePackageReadinessGate, createPilotMaintenancePackageRuntimePlan, createPilotMaintenancePackageScheduleContract } from "./pilotMaintenancePackage.js";

test("creates pilot maintenance package runtime plan", () => {
  const plan = createPilotMaintenancePackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:maintenance-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "maintenance-planning"));
});

test("creates pilot maintenance package input contract", () => {
  const contract = createPilotMaintenancePackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-preservation-package")));
  assert.ok(contract.rule.includes("post-release maintenance"));
});

test("creates pilot maintenance schedule contract", () => {
  const contract = createPilotMaintenancePackageScheduleContract();
  assert.ok(contract.scheduledActivities.includes("verify SHA-256 fixity"));
  assert.ok(contract.cadenceValues.includes("quarterly"));
});

test("creates pilot maintenance escalation contract", () => {
  const contract = createPilotMaintenancePackageEscalationContract();
  assert.ok(contract.conditions.includes("checksum mismatch"));
  assert.ok(contract.requiredAction.includes("Document"));
});

test("creates pilot maintenance checklist contract", () => {
  const contract = createPilotMaintenancePackageChecklistContract();
  assert.ok(contract.checklistItems.some((item) => item.includes("escalation")));
  assert.ok(contract.statusValues.includes("needs-manual-work"));
});

test("creates pilot maintenance export contract", () => {
  const contract = createPilotMaintenancePackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".md")));
  assert.ok(contract.csvColumns.includes("ownerRole"));
});

test("creates pilot maintenance decision policy", () => {
  const policy = createPilotMaintenancePackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-maintenance-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("calendar reminder setup"));
});

test("creates pilot maintenance CI contract", () => {
  const contract = createPilotMaintenancePackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:maintenance-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-maintenance-package.md")));
});

test("creates pilot maintenance readiness gate", () => {
  const gate = createPilotMaintenancePackageReadinessGate();
  assert.equal(gate.readyForPilotMaintenancePackageUse, true);
  assert.equal(gate.decision, "pilot-maintenance-package-executable");
});

test("creates pilot maintenance API contract", () => {
  const contract = createPilotMaintenancePackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-maintenance-package")));
});
