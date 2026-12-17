import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalStudyExecutionPackageAnalysisPlanContract, createPilotEmpiricalStudyExecutionPackageApiContract, createPilotEmpiricalStudyExecutionPackageCiContract, createPilotEmpiricalStudyExecutionPackageDecisionPolicy, createPilotEmpiricalStudyExecutionPackageExportContract, createPilotEmpiricalStudyExecutionPackageInputContract, createPilotEmpiricalStudyExecutionPackageMetricContract, createPilotEmpiricalStudyExecutionPackageReadinessGate, createPilotEmpiricalStudyExecutionPackageRuntimePlan, createPilotEmpiricalStudyExecutionPackageStudyDesignContract, createPilotEmpiricalStudyExecutionPackageTaskProtocolContract } from "./pilotEmpiricalStudyExecutionPackage.js";

test("creates pilot empirical study execution runtime plan", () => {
  const plan = createPilotEmpiricalStudyExecutionPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-study-execution-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "run-matrix"));
});

test("creates pilot empirical study execution input contract", () => {
  const contract = createPilotEmpiricalStudyExecutionPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-research-writing-package")));
  assert.ok(contract.rule.includes("empirical pilot execution"));
});

test("creates pilot empirical study design contract", () => {
  const contract = createPilotEmpiricalStudyExecutionPackageStudyDesignContract();
  assert.equal(contract.minimumRecommendedOrganizations, 5);
  assert.ok(contract.conditions.includes("SODPUB publishing"));
});

test("creates pilot empirical metric contract", () => {
  const contract = createPilotEmpiricalStudyExecutionPackageMetricContract();
  assert.ok(contract.primaryMetrics.includes("evidence completeness"));
  assert.ok(contract.secondaryMetrics.includes("perceived workload"));
});

test("creates pilot empirical task protocol contract", () => {
  const contract = createPilotEmpiricalStudyExecutionPackageTaskProtocolContract();
  assert.ok(contract.taskSteps.some((step) => step.includes("post-run ratings")));
});

test("creates pilot empirical analysis plan contract", () => {
  const contract = createPilotEmpiricalStudyExecutionPackageAnalysisPlanContract();
  assert.ok(contract.descriptiveComparisons.some((item) => item.includes("skipped")));
  assert.ok(contract.nonClaims.some((item) => item.includes("production readiness")));
});

test("creates pilot empirical export contract", () => {
  const contract = createPilotEmpiricalStudyExecutionPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-study-run-matrix.csv")));
  assert.ok(contract.csvFiles.includes("pilot-measurement-template.csv"));
});

test("creates pilot empirical decision policy", () => {
  const policy = createPilotEmpiricalStudyExecutionPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-study-execution-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("participant scheduling"));
});

test("creates pilot empirical CI contract", () => {
  const contract = createPilotEmpiricalStudyExecutionPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-execution-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-empirical-study-protocol")));
});

test("creates pilot empirical readiness gate", () => {
  const gate = createPilotEmpiricalStudyExecutionPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalStudyExecutionPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-study-execution-package-executable");
});

test("creates pilot empirical API contract", () => {
  const contract = createPilotEmpiricalStudyExecutionPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-study-execution-package")));
});
