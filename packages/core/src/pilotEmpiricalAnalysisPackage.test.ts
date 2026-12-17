import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalAnalysisPackageApiContract, createPilotEmpiricalAnalysisPackageCiContract, createPilotEmpiricalAnalysisPackageComparisonContract, createPilotEmpiricalAnalysisPackageDecisionPolicy, createPilotEmpiricalAnalysisPackageExportContract, createPilotEmpiricalAnalysisPackageInputContract, createPilotEmpiricalAnalysisPackageKpiContract, createPilotEmpiricalAnalysisPackageMissingDataContract, createPilotEmpiricalAnalysisPackageReadinessGate, createPilotEmpiricalAnalysisPackageRuntimePlan, createPilotEmpiricalAnalysisPackageValidityContract } from "./pilotEmpiricalAnalysisPackage.js";

test("creates pilot empirical analysis runtime plan", () => {
  const plan = createPilotEmpiricalAnalysisPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-analysis-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "kpi-design"));
});

test("creates pilot empirical analysis input contract", () => {
  const contract = createPilotEmpiricalAnalysisPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-empirical-study-execution-package")));
  assert.ok(contract.rule.includes("empirical analysis"));
});

test("creates pilot empirical analysis KPI contract", () => {
  const contract = createPilotEmpiricalAnalysisPackageKpiContract();
  assert.ok(contract.kpis.includes("evidence completeness ratio"));
  assert.ok(contract.rule.includes("filled measurement data"));
});

test("creates pilot empirical analysis comparison contract", () => {
  const contract = createPilotEmpiricalAnalysisPackageComparisonContract();
  assert.ok(contract.contrasts.includes("SODPUB vs ad hoc publishing"));
  assert.ok(contract.targetOutcomes.includes("task duration"));
});

test("creates pilot empirical analysis missing data contract", () => {
  const contract = createPilotEmpiricalAnalysisPackageMissingDataContract();
  assert.ok(contract.rules.some((rule) => rule.includes("requiredStepsTotal")));
});

test("creates pilot empirical analysis validity contract", () => {
  const contract = createPilotEmpiricalAnalysisPackageValidityContract();
  assert.ok(contract.validityThreats.includes("learning effects across repeated runs"));
  assert.ok(contract.overclaimBoundary.includes("real filled measurement data"));
});

test("creates pilot empirical analysis export contract", () => {
  const contract = createPilotEmpiricalAnalysisPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-empirical-analysis-plan.md")));
  assert.ok(contract.csvFiles.includes("pilot-empirical-kpi-definitions.csv"));
});

test("creates pilot empirical analysis decision policy", () => {
  const policy = createPilotEmpiricalAnalysisPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-analysis-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("filled measurement data collection"));
});

test("creates pilot empirical analysis CI contract", () => {
  const contract = createPilotEmpiricalAnalysisPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-analysis-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-empirical-result-table-template")));
});

test("creates pilot empirical analysis readiness gate", () => {
  const gate = createPilotEmpiricalAnalysisPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalAnalysisPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-analysis-package-executable");
});

test("creates pilot empirical analysis API contract", () => {
  const contract = createPilotEmpiricalAnalysisPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-analysis-package")));
});
