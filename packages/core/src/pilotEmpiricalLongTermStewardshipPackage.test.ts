import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalLongTermStewardshipPackageApiContract, createPilotEmpiricalLongTermStewardshipPackageCiContract, createPilotEmpiricalLongTermStewardshipPackageDecisionPolicy, createPilotEmpiricalLongTermStewardshipPackageExportContract, createPilotEmpiricalLongTermStewardshipPackageInputContract, createPilotEmpiricalLongTermStewardshipPackageMaintenanceContract, createPilotEmpiricalLongTermStewardshipPackagePreservationContract, createPilotEmpiricalLongTermStewardshipPackageReadinessGate, createPilotEmpiricalLongTermStewardshipPackageRerunContract, createPilotEmpiricalLongTermStewardshipPackageRuntimePlan, createPilotEmpiricalLongTermStewardshipPackageScheduleContract } from "./pilotEmpiricalLongTermStewardshipPackage.js";

test("creates pilot empirical long-term stewardship runtime plan", () => {
  const plan = createPilotEmpiricalLongTermStewardshipPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-long-term-stewardship-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "stewardship-schedule"));
});

test("creates pilot empirical long-term stewardship input contract", () => {
  const contract = createPilotEmpiricalLongTermStewardshipPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-impact-report-draft.md")));
  assert.ok(contract.rule.includes("does not assert"));
});

test("creates pilot empirical long-term stewardship schedule contract", () => {
  const contract = createPilotEmpiricalLongTermStewardshipPackageScheduleContract();
  assert.ok(contract.activities.includes("Reproducibility rerun"));
  assert.ok(contract.rule.includes("responsible role"));
});

test("creates pilot empirical long-term stewardship preservation contract", () => {
  const contract = createPilotEmpiricalLongTermStewardshipPackagePreservationContract();
  assert.ok(contract.checks.includes("restricted raw data controls"));
  assert.ok(contract.restrictedDataRule.includes("must not be made public"));
});

test("creates pilot empirical long-term stewardship rerun contract", () => {
  const contract = createPilotEmpiricalLongTermStewardshipPackageRerunContract();
  assert.ok(contract.steps.some((step) => step.includes("core validation")));
  assert.ok(contract.rule.includes("environment"));
});

test("creates pilot empirical long-term stewardship maintenance contract", () => {
  const contract = createPilotEmpiricalLongTermStewardshipPackageMaintenanceContract();
  assert.ok(contract.decisionTypes.includes("patch-release"));
  assert.ok(contract.rule.includes("timestamp"));
});

test("creates pilot empirical long-term stewardship export contract", () => {
  const contract = createPilotEmpiricalLongTermStewardshipPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-long-term-stewardship-overview.md")));
  assert.ok(contract.csvFiles.includes("pilot-long-term-rerun-plan.csv"));
});

test("creates pilot empirical long-term stewardship decision policy", () => {
  const policy = createPilotEmpiricalLongTermStewardshipPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-long-term-stewardship-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("maintenance decision approval"));
});

test("creates pilot empirical long-term stewardship CI contract", () => {
  const contract = createPilotEmpiricalLongTermStewardshipPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-long-term-stewardship-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("maintenance-decision-log")));
});

test("creates pilot empirical long-term stewardship readiness gate", () => {
  const gate = createPilotEmpiricalLongTermStewardshipPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalLongTermStewardshipPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-long-term-stewardship-package-executable");
});

test("creates pilot empirical long-term stewardship API contract", () => {
  const contract = createPilotEmpiricalLongTermStewardshipPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-long-term-stewardship-package")));
});
