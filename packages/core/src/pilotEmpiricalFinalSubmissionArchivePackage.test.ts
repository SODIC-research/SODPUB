import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalFinalSubmissionArchivePackageApiContract, createPilotEmpiricalFinalSubmissionArchivePackageChecksumContract, createPilotEmpiricalFinalSubmissionArchivePackageCiContract, createPilotEmpiricalFinalSubmissionArchivePackageDecisionPolicy, createPilotEmpiricalFinalSubmissionArchivePackageExportContract, createPilotEmpiricalFinalSubmissionArchivePackageInputContract, createPilotEmpiricalFinalSubmissionArchivePackageInventoryContract, createPilotEmpiricalFinalSubmissionArchivePackagePortalMetadataContract, createPilotEmpiricalFinalSubmissionArchivePackageReadinessGate, createPilotEmpiricalFinalSubmissionArchivePackageRuntimePlan, createPilotEmpiricalFinalSubmissionArchivePackageUploadGateContract } from "./pilotEmpiricalFinalSubmissionArchivePackage.js";

test("creates pilot empirical final submission archive runtime plan", () => {
  const plan = createPilotEmpiricalFinalSubmissionArchivePackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-final-submission-archive-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "checksum-generation"));
});

test("creates pilot empirical final submission archive input contract", () => {
  const contract = createPilotEmpiricalFinalSubmissionArchivePackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-submission-cover-letter-draft.md")));
  assert.ok(contract.rule.includes("submission readiness package"));
});

test("creates pilot empirical final submission archive inventory contract", () => {
  const contract = createPilotEmpiricalFinalSubmissionArchivePackageInventoryContract();
  assert.ok(contract.inventoryColumns.includes("sha256"));
  assert.ok(contract.requiredArchiveFiles.includes("pilot-submission-checklist.csv"));
});

test("creates pilot empirical final submission archive portal metadata contract", () => {
  const contract = createPilotEmpiricalFinalSubmissionArchivePackagePortalMetadataContract();
  assert.ok(contract.fields.includes("coverLetterSource"));
  assert.ok(contract.rule.includes("selected venue portal"));
});

test("creates pilot empirical final submission archive upload gate contract", () => {
  const contract = createPilotEmpiricalFinalSubmissionArchivePackageUploadGateContract();
  assert.equal(contract.manualVerificationRequired, true);
  assert.ok(contract.gates.some((gate) => gate.includes("final archive zip")));
});

test("creates pilot empirical final submission archive checksum contract", () => {
  const contract = createPilotEmpiricalFinalSubmissionArchivePackageChecksumContract();
  assert.equal(contract.algorithm, "sha256");
  assert.ok(contract.purpose.includes("generated submission readiness artifacts"));
});

test("creates pilot empirical final submission archive export contract", () => {
  const contract = createPilotEmpiricalFinalSubmissionArchivePackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-final-submission-archive-readme.md")));
  assert.ok(contract.csvFiles.includes("pilot-final-upload-checklist.csv"));
});

test("creates pilot empirical final submission archive decision policy", () => {
  const policy = createPilotEmpiricalFinalSubmissionArchivePackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-final-submission-archive-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("final manuscript PDF creation"));
});

test("creates pilot empirical final submission archive CI contract", () => {
  const contract = createPilotEmpiricalFinalSubmissionArchivePackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-final-submission-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("file-inventory")));
});

test("creates pilot empirical final submission archive readiness gate", () => {
  const gate = createPilotEmpiricalFinalSubmissionArchivePackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalFinalSubmissionArchivePackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-final-submission-archive-package-executable");
});

test("creates pilot empirical final submission archive API contract", () => {
  const contract = createPilotEmpiricalFinalSubmissionArchivePackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-final-submission-archive-package")));
});
