import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalReviewResponsePackageApiContract, createPilotEmpiricalReviewResponsePackageCameraReadyContract, createPilotEmpiricalReviewResponsePackageCiContract, createPilotEmpiricalReviewResponsePackageDecisionPolicy, createPilotEmpiricalReviewResponsePackageExportContract, createPilotEmpiricalReviewResponsePackageInputContract, createPilotEmpiricalReviewResponsePackageMatrixContract, createPilotEmpiricalReviewResponsePackageReadinessGate, createPilotEmpiricalReviewResponsePackageResponsePrinciplesContract, createPilotEmpiricalReviewResponsePackageRiskContract, createPilotEmpiricalReviewResponsePackageRuntimePlan } from "./pilotEmpiricalReviewResponsePackage.js";

test("creates pilot empirical review response runtime plan", () => {
  const plan = createPilotEmpiricalReviewResponsePackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-review-response-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "review-matrix"));
});

test("creates pilot empirical review response input contract", () => {
  const contract = createPilotEmpiricalReviewResponsePackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-final-submission-file-inventory.csv")));
  assert.ok(contract.rule.includes("final submission archive package"));
});

test("creates pilot empirical review response matrix contract", () => {
  const contract = createPilotEmpiricalReviewResponsePackageMatrixContract();
  assert.ok(contract.columns.includes("responseStrategy"));
  assert.ok(contract.placeholderPolicy.includes("actual reviewer comments"));
});

test("creates pilot empirical review response camera-ready contract", () => {
  const contract = createPilotEmpiricalReviewResponsePackageCameraReadyContract();
  assert.equal(contract.manualVerificationRequired, true);
  assert.ok(contract.checks.some((check) => check.includes("empirical claims")));
});

test("creates pilot empirical review response principles contract", () => {
  const contract = createPilotEmpiricalReviewResponsePackageResponsePrinciplesContract();
  assert.ok(contract.principles.some((principle) => principle.includes("reviewer concern")));
});

test("creates pilot empirical review response risk contract", () => {
  const contract = createPilotEmpiricalReviewResponsePackageRiskContract();
  assert.ok(contract.risks.some((risk) => risk.includes("DOI")));
});

test("creates pilot empirical review response export contract", () => {
  const contract = createPilotEmpiricalReviewResponsePackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-response-to-reviewers-draft.md")));
  assert.ok(contract.csvFiles.includes("pilot-reviewer-comment-matrix.csv"));
});

test("creates pilot empirical review response decision policy", () => {
  const policy = createPilotEmpiricalReviewResponsePackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-review-response-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("actual reviewer comment import"));
});

test("creates pilot empirical review response CI contract", () => {
  const contract = createPilotEmpiricalReviewResponsePackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-review-response-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("camera-ready-checklist")));
});

test("creates pilot empirical review response readiness gate", () => {
  const gate = createPilotEmpiricalReviewResponsePackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalReviewResponsePackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-review-response-package-executable");
});

test("creates pilot empirical review response API contract", () => {
  const contract = createPilotEmpiricalReviewResponsePackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-review-response-package")));
});
