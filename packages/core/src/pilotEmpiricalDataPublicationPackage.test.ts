import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalDataPublicationPackageAnonymizationContract, createPilotEmpiricalDataPublicationPackageApiContract, createPilotEmpiricalDataPublicationPackageCiContract, createPilotEmpiricalDataPublicationPackageCodebookContract, createPilotEmpiricalDataPublicationPackageDecisionPolicy, createPilotEmpiricalDataPublicationPackageExportContract, createPilotEmpiricalDataPublicationPackageInputContract, createPilotEmpiricalDataPublicationPackageLicenseContract, createPilotEmpiricalDataPublicationPackageManifestContract, createPilotEmpiricalDataPublicationPackageReadinessGate, createPilotEmpiricalDataPublicationPackageReplicationContract, createPilotEmpiricalDataPublicationPackageRuntimePlan } from "./pilotEmpiricalDataPublicationPackage.js";

test("creates pilot empirical data publication runtime plan", () => {
  const plan = createPilotEmpiricalDataPublicationPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-data-publication-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "codebook-generation"));
});

test("creates pilot empirical data publication input contract", () => {
  const contract = createPilotEmpiricalDataPublicationPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-measurement-data.csv")));
  assert.ok(contract.rule.includes("filled measurement data"));
});

test("creates pilot empirical data publication codebook contract", () => {
  const contract = createPilotEmpiricalDataPublicationPackageCodebookContract();
  assert.ok(contract.expectedFields.includes("conditionId"));
  assert.ok(contract.expectedFields.includes("workloadRating1to7"));
});

test("creates pilot empirical data publication anonymization contract", () => {
  const contract = createPilotEmpiricalDataPublicationPackageAnonymizationContract();
  assert.equal(contract.manualVerificationRequired, true);
  assert.ok(contract.checks.some((check) => check.includes("indirect identifiers")));
});

test("creates pilot empirical data publication manifest contract", () => {
  const contract = createPilotEmpiricalDataPublicationPackageManifestContract();
  assert.ok(contract.manifestColumns.includes("publishRecommendation"));
  assert.ok(contract.artifactCategories.includes("data"));
});

test("creates pilot empirical data publication replication contract", () => {
  const contract = createPilotEmpiricalDataPublicationPackageReplicationContract();
  assert.ok(contract.reproductionSteps.includes("npm run build"));
  assert.ok(contract.reproductionSteps.some((step) => step.includes("empirical-results-ready")));
});

test("creates pilot empirical data publication license contract", () => {
  const contract = createPilotEmpiricalDataPublicationPackageLicenseContract();
  assert.ok(contract.recommendedDocumentationLicense.includes("CC-BY"));
  assert.ok(contract.rawDataCaution.includes("pseudonymization"));
});

test("creates pilot empirical data publication export contract", () => {
  const contract = createPilotEmpiricalDataPublicationPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-empirical-data-codebook.md")));
  assert.ok(contract.csvFiles.includes("pilot-empirical-publication-manifest.csv"));
});

test("creates pilot empirical data publication decision policy", () => {
  const policy = createPilotEmpiricalDataPublicationPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-data-publication-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("consent review"));
});

test("creates pilot empirical data publication CI contract", () => {
  const contract = createPilotEmpiricalDataPublicationPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-data-publication-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("replication-readme")));
});

test("creates pilot empirical data publication readiness gate", () => {
  const gate = createPilotEmpiricalDataPublicationPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalDataPublicationPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-data-publication-package-executable");
});

test("creates pilot empirical data publication API contract", () => {
  const contract = createPilotEmpiricalDataPublicationPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-data-publication-package")));
});
