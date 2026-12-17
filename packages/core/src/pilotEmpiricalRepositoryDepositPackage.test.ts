import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalRepositoryDepositPackageAccessContract, createPilotEmpiricalRepositoryDepositPackageApiContract, createPilotEmpiricalRepositoryDepositPackageCiContract, createPilotEmpiricalRepositoryDepositPackageCitationContract, createPilotEmpiricalRepositoryDepositPackageDecisionPolicy, createPilotEmpiricalRepositoryDepositPackageExportContract, createPilotEmpiricalRepositoryDepositPackageFileInventoryContract, createPilotEmpiricalRepositoryDepositPackageInputContract, createPilotEmpiricalRepositoryDepositPackageMetadataContract, createPilotEmpiricalRepositoryDepositPackageReadinessGate, createPilotEmpiricalRepositoryDepositPackageRuntimePlan } from "./pilotEmpiricalRepositoryDepositPackage.js";

test("creates pilot empirical repository deposit runtime plan", () => {
  const plan = createPilotEmpiricalRepositoryDepositPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-repository-deposit-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "repository-metadata"));
});

test("creates pilot empirical repository deposit input contract", () => {
  const contract = createPilotEmpiricalRepositoryDepositPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-empirical-data-codebook.md")));
  assert.ok(contract.rule.includes("publication-ready documentation"));
});

test("creates pilot empirical repository metadata contract", () => {
  const contract = createPilotEmpiricalRepositoryDepositPackageMetadataContract();
  assert.ok(contract.requiredMetadataFields.includes("relatedIdentifiers"));
  assert.ok(contract.repositoryTargets.includes("Zenodo"));
});

test("creates pilot empirical repository access contract", () => {
  const contract = createPilotEmpiricalRepositoryDepositPackageAccessContract();
  assert.ok(contract.accessClasses.includes("restricted-until-anonymization-approved"));
  assert.ok(contract.rule.includes("Run-level measurement data"));
});

test("creates pilot empirical repository file inventory contract", () => {
  const contract = createPilotEmpiricalRepositoryDepositPackageFileInventoryContract();
  assert.ok(contract.columns.includes("publishRecommendation"));
  assert.ok(contract.columns.includes("access"));
});

test("creates pilot empirical repository citation contract", () => {
  const contract = createPilotEmpiricalRepositoryDepositPackageCitationContract();
  assert.ok(contract.citationElements.includes("DOI placeholder"));
  assert.ok(contract.rule.includes("actual repository deposit"));
});

test("creates pilot empirical repository export contract", () => {
  const contract = createPilotEmpiricalRepositoryDepositPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-empirical-repository-metadata.md")));
  assert.ok(contract.csvFiles.includes("pilot-empirical-deposit-file-inventory.csv"));
});

test("creates pilot empirical repository decision policy", () => {
  const policy = createPilotEmpiricalRepositoryDepositPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-repository-deposit-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("DOI assignment"));
});

test("creates pilot empirical repository CI contract", () => {
  const contract = createPilotEmpiricalRepositoryDepositPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-repository-deposit-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("access-plan")));
});

test("creates pilot empirical repository readiness gate", () => {
  const gate = createPilotEmpiricalRepositoryDepositPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalRepositoryDepositPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-repository-deposit-package-executable");
});

test("creates pilot empirical repository API contract", () => {
  const contract = createPilotEmpiricalRepositoryDepositPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-repository-deposit-package")));
});
