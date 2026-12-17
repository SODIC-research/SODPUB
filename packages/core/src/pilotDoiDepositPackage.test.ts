import test from "node:test";
import assert from "node:assert/strict";
import { createPilotDoiDepositPackageApiContract, createPilotDoiDepositPackageChecklistContract, createPilotDoiDepositPackageCiContract, createPilotDoiDepositPackageCitationContract, createPilotDoiDepositPackageDecisionPolicy, createPilotDoiDepositPackageExportContract, createPilotDoiDepositPackageInputContract, createPilotDoiDepositPackageMetadataContract, createPilotDoiDepositPackageReadinessGate, createPilotDoiDepositPackageRuntimePlan } from "./pilotDoiDepositPackage.js";

test("creates pilot DOI deposit package runtime plan", () => {
  const plan = createPilotDoiDepositPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:doi-deposit-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "deposit-metadata-generation"));
});

test("creates pilot DOI deposit package input contract", () => {
  const contract = createPilotDoiDepositPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-repository-release-package")));
  assert.ok(contract.rule.includes("DOI deposit"));
});

test("creates pilot DOI deposit metadata contract", () => {
  const contract = createPilotDoiDepositPackageMetadataContract();
  assert.ok(contract.requiredDepositFields.includes("keywords"));
  assert.ok(contract.manualFields.includes("Zenodo DOI after deposition"));
});

test("creates pilot DOI deposit citation contract", () => {
  const contract = createPilotDoiDepositPackageCitationContract();
  assert.equal(contract.cffVersion, "1.2.0");
  assert.ok(contract.requiredCitationFields.includes("doi"));
});

test("creates pilot DOI deposit checklist contract", () => {
  const contract = createPilotDoiDepositPackageChecklistContract();
  assert.ok(contract.checklistItems.some((item) => item.includes("creator names")));
  assert.ok(contract.statusValues.includes("needs-manual-work"));
});

test("creates pilot DOI deposit export contract", () => {
  const contract = createPilotDoiDepositPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".md")));
  assert.ok(contract.csvColumns.includes("status"));
});

test("creates pilot DOI deposit decision policy", () => {
  const policy = createPilotDoiDepositPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-doi-deposit-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("venue policy check"));
});

test("creates pilot DOI deposit CI contract", () => {
  const contract = createPilotDoiDepositPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:doi-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-doi-deposit-package.md")));
});

test("creates pilot DOI deposit readiness gate", () => {
  const gate = createPilotDoiDepositPackageReadinessGate();
  assert.equal(gate.readyForPilotDoiDepositPackageUse, true);
  assert.equal(gate.decision, "pilot-doi-deposit-package-executable");
});

test("creates pilot DOI deposit API contract", () => {
  const contract = createPilotDoiDepositPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-doi-deposit-package")));
});
