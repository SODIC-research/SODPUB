import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalResultsComputationPackageApiContract, createPilotEmpiricalResultsComputationPackageCiContract, createPilotEmpiricalResultsComputationPackageDataQualityContract, createPilotEmpiricalResultsComputationPackageDecisionPolicy, createPilotEmpiricalResultsComputationPackageExportContract, createPilotEmpiricalResultsComputationPackageInputContract, createPilotEmpiricalResultsComputationPackageInterpretationContract, createPilotEmpiricalResultsComputationPackageKpiComputationContract, createPilotEmpiricalResultsComputationPackageReadinessGate, createPilotEmpiricalResultsComputationPackageRuntimePlan } from "./pilotEmpiricalResultsComputationPackage.js";

test("creates pilot empirical results computation runtime plan", () => {
  const plan = createPilotEmpiricalResultsComputationPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-results-computation-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "kpi-computation"));
});

test("creates pilot empirical results input contract", () => {
  const contract = createPilotEmpiricalResultsComputationPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-measurement-data.csv")));
  assert.ok(contract.rule.includes("real filled measurement data"));
});

test("creates pilot empirical results data quality contract", () => {
  const contract = createPilotEmpiricalResultsComputationPackageDataQualityContract();
  assert.ok(contract.checks.includes("required fields are present"));
  assert.ok(contract.checks.includes("condition summaries are computed"));
});

test("creates pilot empirical results KPI computation contract", () => {
  const contract = createPilotEmpiricalResultsComputationPackageKpiComputationContract();
  assert.equal(contract.groupingKey, "conditionId");
  assert.ok(contract.computedKpis.includes("compliant release share"));
});

test("creates pilot empirical results interpretation contract", () => {
  const contract = createPilotEmpiricalResultsComputationPackageInterpretationContract();
  assert.ok(contract.allowedClaims.some((claim) => claim.includes("descriptive KPI")));
  assert.ok(contract.forbiddenClaims.includes("production readiness"));
});

test("creates pilot empirical results export contract", () => {
  const contract = createPilotEmpiricalResultsComputationPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-empirical-condition-kpi-summary.csv")));
  assert.ok(contract.csvFiles.includes("pilot-empirical-results-data-quality-checklist.csv"));
});

test("creates pilot empirical results decision policy", () => {
  const policy = createPilotEmpiricalResultsComputationPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-results-computation-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("statistical interpretation review"));
});

test("creates pilot empirical results CI contract", () => {
  const contract = createPilotEmpiricalResultsComputationPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-results-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("interpretation-guard")));
});

test("creates pilot empirical results readiness gate", () => {
  const gate = createPilotEmpiricalResultsComputationPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalResultsComputationPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-results-computation-package-executable");
});

test("creates pilot empirical results API contract", () => {
  const contract = createPilotEmpiricalResultsComputationPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-results-computation-package")));
});
