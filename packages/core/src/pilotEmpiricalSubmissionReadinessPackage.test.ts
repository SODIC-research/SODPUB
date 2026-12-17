import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalSubmissionReadinessPackageApiContract, createPilotEmpiricalSubmissionReadinessPackageArtifactManifestContract, createPilotEmpiricalSubmissionReadinessPackageBlindingContract, createPilotEmpiricalSubmissionReadinessPackageCiContract, createPilotEmpiricalSubmissionReadinessPackageDecisionPolicy, createPilotEmpiricalSubmissionReadinessPackageExportContract, createPilotEmpiricalSubmissionReadinessPackageInputContract, createPilotEmpiricalSubmissionReadinessPackageMetadataContract, createPilotEmpiricalSubmissionReadinessPackageReadinessGate, createPilotEmpiricalSubmissionReadinessPackageRiskContract, createPilotEmpiricalSubmissionReadinessPackageRuntimePlan } from "./pilotEmpiricalSubmissionReadinessPackage.js";

test("creates pilot empirical submission readiness runtime plan", () => {
  const plan = createPilotEmpiricalSubmissionReadinessPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-submission-readiness-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "submission-safeguards"));
});

test("creates pilot empirical submission readiness input contract", () => {
  const contract = createPilotEmpiricalSubmissionReadinessPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-empirical-manuscript-results-section.md")));
  assert.ok(contract.rule.includes("ready manuscript integration artifacts"));
});

test("creates pilot empirical submission metadata contract", () => {
  const contract = createPilotEmpiricalSubmissionReadinessPackageMetadataContract();
  assert.ok(contract.metadataFields.includes("abstractDraft"));
  assert.ok(contract.rule.includes("selected venue"));
});

test("creates pilot empirical submission artifact manifest contract", () => {
  const contract = createPilotEmpiricalSubmissionReadinessPackageArtifactManifestContract();
  assert.ok(contract.artifacts.includes("results manuscript insert"));
  assert.ok(contract.manifestColumns.includes("exists"));
});

test("creates pilot empirical submission blinding contract", () => {
  const contract = createPilotEmpiricalSubmissionReadinessPackageBlindingContract();
  assert.equal(contract.manualVerificationRequired, true);
  assert.ok(contract.checks.some((check) => check.includes("repository links")));
});

test("creates pilot empirical submission risk contract", () => {
  const contract = createPilotEmpiricalSubmissionReadinessPackageRiskContract();
  assert.ok(contract.risks.some((risk) => risk.includes("DOI placeholders")));
});

test("creates pilot empirical submission export contract", () => {
  const contract = createPilotEmpiricalSubmissionReadinessPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-submission-cover-letter-draft.md")));
  assert.ok(contract.csvFiles.includes("pilot-submission-blinding-checklist.csv"));
});

test("creates pilot empirical submission decision policy", () => {
  const policy = createPilotEmpiricalSubmissionReadinessPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-submission-readiness-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("submission portal metadata entry"));
});

test("creates pilot empirical submission CI contract", () => {
  const contract = createPilotEmpiricalSubmissionReadinessPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-submission-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("submission-readiness-report")));
});

test("creates pilot empirical submission readiness gate", () => {
  const gate = createPilotEmpiricalSubmissionReadinessPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalSubmissionReadinessPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-submission-readiness-package-executable");
});

test("creates pilot empirical submission API contract", () => {
  const contract = createPilotEmpiricalSubmissionReadinessPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-submission-readiness-package")));
});
