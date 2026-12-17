import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalImpactReportPackageApiContract, createPilotEmpiricalImpactReportPackageCiContract, createPilotEmpiricalImpactReportPackageClaimLimitContract, createPilotEmpiricalImpactReportPackageDecisionPolicy, createPilotEmpiricalImpactReportPackageExportContract, createPilotEmpiricalImpactReportPackageInputContract, createPilotEmpiricalImpactReportPackageReadinessGate, createPilotEmpiricalImpactReportPackageRuntimePlan, createPilotEmpiricalImpactReportPackageSectionContract, createPilotEmpiricalImpactReportPackageSummaryContract } from "./pilotEmpiricalImpactReportPackage.js";

test("creates pilot empirical impact report runtime plan", () => {
  const plan = createPilotEmpiricalImpactReportPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-impact-report-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "report-sections"));
});

test("creates pilot empirical impact report input contract", () => {
  const contract = createPilotEmpiricalImpactReportPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-impact-narrative-guard.csv")));
  assert.ok(contract.rule.includes("source-backed evidence"));
});

test("creates pilot empirical impact report section contract", () => {
  const contract = createPilotEmpiricalImpactReportPackageSectionContract();
  assert.ok(contract.sections.includes("Citation evidence"));
  assert.ok(contract.rule.includes("named source observations"));
});

test("creates pilot empirical impact report summary contract", () => {
  const contract = createPilotEmpiricalImpactReportPackageSummaryContract();
  assert.ok(contract.columns.includes("strongestAllowedClaim"));
  assert.ok(contract.rule.includes("Pending values"));
});

test("creates pilot empirical impact report claim limit contract", () => {
  const contract = createPilotEmpiricalImpactReportPackageClaimLimitContract();
  assert.ok(contract.riskyClaims.includes("The paper has high impact."));
  assert.ok(contract.rule.includes("conservative"));
});

test("creates pilot empirical impact report export contract", () => {
  const contract = createPilotEmpiricalImpactReportPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-impact-report-draft.md")));
  assert.ok(contract.csvFiles.includes("pilot-impact-summary-table-template.csv"));
});

test("creates pilot empirical impact report decision policy", () => {
  const policy = createPilotEmpiricalImpactReportPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-impact-report-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("final impact narrative verification"));
});

test("creates pilot empirical impact report CI contract", () => {
  const contract = createPilotEmpiricalImpactReportPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-impact-report-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("claim-limits")));
});

test("creates pilot empirical impact report readiness gate", () => {
  const gate = createPilotEmpiricalImpactReportPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalImpactReportPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-impact-report-package-executable");
});

test("creates pilot empirical impact report API contract", () => {
  const contract = createPilotEmpiricalImpactReportPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-impact-report-package")));
});
