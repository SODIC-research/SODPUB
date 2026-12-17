import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalDataAvailabilityPackageApiContract, createPilotEmpiricalDataAvailabilityPackageCiContract, createPilotEmpiricalDataAvailabilityPackageCitationContract, createPilotEmpiricalDataAvailabilityPackageDecisionPolicy, createPilotEmpiricalDataAvailabilityPackageExportContract, createPilotEmpiricalDataAvailabilityPackageInputContract, createPilotEmpiricalDataAvailabilityPackageReadinessGate, createPilotEmpiricalDataAvailabilityPackageReviewerAccessContract, createPilotEmpiricalDataAvailabilityPackageRuntimePlan, createPilotEmpiricalDataAvailabilityPackageStatementContract, createPilotEmpiricalDataAvailabilityPackageSupplementContract } from "./pilotEmpiricalDataAvailabilityPackage.js";

test("creates pilot empirical data availability runtime plan", () => {
  const plan = createPilotEmpiricalDataAvailabilityPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-data-availability-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "availability-statement"));
});

test("creates pilot empirical data availability input contract", () => {
  const contract = createPilotEmpiricalDataAvailabilityPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-empirical-repository-metadata.md")));
  assert.ok(contract.rule.includes("repository-facing metadata"));
});

test("creates pilot empirical data availability statement contract", () => {
  const contract = createPilotEmpiricalDataAvailabilityPackageStatementContract();
  assert.ok(contract.variants.includes("restricted data"));
  assert.ok(contract.requiredBoundary.includes("Raw run-level measurement data"));
});

test("creates pilot empirical data availability supplement contract", () => {
  const contract = createPilotEmpiricalDataAvailabilityPackageSupplementContract();
  assert.ok(contract.materials.includes("aggregated KPI summary"));
  assert.ok(contract.accessClasses.includes("restricted"));
});

test("creates pilot empirical data availability reviewer access contract", () => {
  const contract = createPilotEmpiricalDataAvailabilityPackageReviewerAccessContract();
  assert.ok(contract.reviewerModes.includes("private repository link"));
  assert.ok(contract.rule.includes("data protection"));
});

test("creates pilot empirical data availability citation contract", () => {
  const contract = createPilotEmpiricalDataAvailabilityPackageCitationContract();
  assert.ok(contract.snippets.includes("repository DOI placeholder citation"));
  assert.ok(contract.rule.includes("after deposit"));
});

test("creates pilot empirical data availability export contract", () => {
  const contract = createPilotEmpiricalDataAvailabilityPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-data-availability-statement.md")));
  assert.ok(contract.csvFiles.includes("pilot-supplementary-materials-checklist.csv"));
});

test("creates pilot empirical data availability decision policy", () => {
  const policy = createPilotEmpiricalDataAvailabilityPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-data-availability-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("DOI insertion"));
});

test("creates pilot empirical data availability CI contract", () => {
  const contract = createPilotEmpiricalDataAvailabilityPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-data-availability-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("reviewer-access-note")));
});

test("creates pilot empirical data availability readiness gate", () => {
  const gate = createPilotEmpiricalDataAvailabilityPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalDataAvailabilityPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-data-availability-package-executable");
});

test("creates pilot empirical data availability API contract", () => {
  const contract = createPilotEmpiricalDataAvailabilityPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-data-availability-package")));
});
