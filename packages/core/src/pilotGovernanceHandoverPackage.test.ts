import test from "node:test";
import assert from "node:assert/strict";
import { createPilotGovernanceHandoverPackageApiContract, createPilotGovernanceHandoverPackageCalendarContract, createPilotGovernanceHandoverPackageCiContract, createPilotGovernanceHandoverPackageDashboardContract, createPilotGovernanceHandoverPackageDecisionPolicy, createPilotGovernanceHandoverPackageExportContract, createPilotGovernanceHandoverPackageInputContract, createPilotGovernanceHandoverPackageReadinessGate, createPilotGovernanceHandoverPackageRoleContract, createPilotGovernanceHandoverPackageRunbookContract, createPilotGovernanceHandoverPackageRuntimePlan } from "./pilotGovernanceHandoverPackage.js";

test("creates pilot governance handover package runtime plan", () => {
  const plan = createPilotGovernanceHandoverPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:governance-handover-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "governance-dashboard"));
});

test("creates pilot governance handover package input contract", () => {
  const contract = createPilotGovernanceHandoverPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-stewardship-review-package")));
  assert.ok(contract.rule.includes("governance handover"));
});

test("creates pilot governance handover dashboard contract", () => {
  const contract = createPilotGovernanceHandoverPackageDashboardContract();
  assert.ok(contract.metrics.includes("rolesNeedingAssignee"));
  assert.ok(contract.metrics.includes("reviewCalendarEvents"));
});

test("creates pilot governance handover role contract", () => {
  const contract = createPilotGovernanceHandoverPackageRoleContract();
  assert.ok(contract.roles.includes("research lead"));
  assert.ok(contract.statusValues.includes("needs-assignee"));
});

test("creates pilot governance handover calendar contract", () => {
  const contract = createPilotGovernanceHandoverPackageCalendarContract();
  assert.ok(contract.events.includes("fixity verification"));
  assert.ok(contract.cadenceValues.includes("quarterly"));
});

test("creates pilot governance handover runbook contract", () => {
  const contract = createPilotGovernanceHandoverPackageRunbookContract();
  assert.ok(contract.requiredSteps.includes("verify checksums"));
  assert.ok(contract.requiredSteps.includes("escalate critical incidents"));
});

test("creates pilot governance handover export contract", () => {
  const contract = createPilotGovernanceHandoverPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".md")));
  assert.ok(contract.csvColumns.includes("statusOrCadence"));
});

test("creates pilot governance handover decision policy", () => {
  const policy = createPilotGovernanceHandoverPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-governance-handover-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("named owner assignment"));
});

test("creates pilot governance handover CI contract", () => {
  const contract = createPilotGovernanceHandoverPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:governance-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-governance-handover-package.md")));
});

test("creates pilot governance handover readiness gate", () => {
  const gate = createPilotGovernanceHandoverPackageReadinessGate();
  assert.equal(gate.readyForPilotGovernanceHandoverPackageUse, true);
  assert.equal(gate.decision, "pilot-governance-handover-package-executable");
});

test("creates pilot governance handover API contract", () => {
  const contract = createPilotGovernanceHandoverPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-governance-handover-package")));
});
