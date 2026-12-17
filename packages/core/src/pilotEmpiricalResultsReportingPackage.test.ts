import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalResultsReportingPackageApiContract, createPilotEmpiricalResultsReportingPackageCiContract, createPilotEmpiricalResultsReportingPackageClaimGuardContract, createPilotEmpiricalResultsReportingPackageDecisionPolicy, createPilotEmpiricalResultsReportingPackageDiscussionContract, createPilotEmpiricalResultsReportingPackageExportContract, createPilotEmpiricalResultsReportingPackageInputContract, createPilotEmpiricalResultsReportingPackageNarrativeContract, createPilotEmpiricalResultsReportingPackageReadinessGate, createPilotEmpiricalResultsReportingPackageRuntimePlan, createPilotEmpiricalResultsReportingPackageTableContract } from "./pilotEmpiricalResultsReportingPackage.js";

test("creates pilot empirical results reporting runtime plan", () => {
  const plan = createPilotEmpiricalResultsReportingPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-results-reporting-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "narrative-drafting"));
});

test("creates pilot empirical results reporting input contract", () => {
  const contract = createPilotEmpiricalResultsReportingPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-empirical-condition-kpi-summary.csv")));
  assert.ok(contract.rule.includes("computed empirical KPI summaries"));
});

test("creates pilot empirical results reporting narrative contract", () => {
  const contract = createPilotEmpiricalResultsReportingPackageNarrativeContract();
  assert.ok(contract.requiredSections.includes("Process completeness"));
  assert.ok(contract.rule.includes("descriptive pilot observations"));
});

test("creates pilot empirical results reporting claim guard contract", () => {
  const contract = createPilotEmpiricalResultsReportingPackageClaimGuardContract();
  assert.ok(contract.claimStatuses.includes("forbidden"));
  assert.ok(contract.forbiddenClaims.some((claim) => claim.includes("production readiness")));
});

test("creates pilot empirical results reporting table contract", () => {
  const contract = createPilotEmpiricalResultsReportingPackageTableContract();
  assert.ok(contract.columns.includes("medianEvidenceCompletenessRatio"));
  assert.ok(contract.columns.includes("compliantReleaseShare"));
});

test("creates pilot empirical results reporting discussion contract", () => {
  const contract = createPilotEmpiricalResultsReportingPackageDiscussionContract();
  assert.ok(contract.discussionPrompts.some((prompt) => prompt.includes("workload")));
  assert.ok(contract.limitationTopics.includes("sample size"));
});

test("creates pilot empirical results reporting export contract", () => {
  const contract = createPilotEmpiricalResultsReportingPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-empirical-results-report-draft.md")));
  assert.ok(contract.csvFiles.includes("pilot-empirical-claims-guard.csv"));
});

test("creates pilot empirical results reporting decision policy", () => {
  const policy = createPilotEmpiricalResultsReportingPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-results-reporting-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("statistical wording review"));
});

test("creates pilot empirical results reporting CI contract", () => {
  const contract = createPilotEmpiricalResultsReportingPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-reporting-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("report-draft")));
});

test("creates pilot empirical results reporting readiness gate", () => {
  const gate = createPilotEmpiricalResultsReportingPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalResultsReportingPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-results-reporting-package-executable");
});

test("creates pilot empirical results reporting API contract", () => {
  const contract = createPilotEmpiricalResultsReportingPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-results-reporting-package")));
});
