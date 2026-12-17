import test from "node:test";
import assert from "node:assert/strict";
import { createResearchCoreFinalReviewPackageApiContract, createResearchCoreFinalReviewPackageCiContract, createResearchCoreFinalReviewPackageDecisionPolicy, createResearchCoreFinalReviewPackageExportContract, createResearchCoreFinalReviewPackageGapResolutionContract, createResearchCoreFinalReviewPackageInputContract, createResearchCoreFinalReviewPackageReadinessGate, createResearchCoreFinalReviewPackageReviewItemContract, createResearchCoreFinalReviewPackageRuntimePlan, createResearchCoreFinalReviewPackageSignoffContract } from "./researchCoreFinalReviewPackage.js";

test("creates research core final review runtime plan", () => {
  const plan = createResearchCoreFinalReviewPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- system:research-core-final-review-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "gap-resolution-plan"));
});

test("creates research core final review input contract", () => {
  const contract = createResearchCoreFinalReviewPackageInputContract();
  assert.ok(contract.requiredInputs.includes("data/research-core-audit-report-package/research-core-audit-report-package.json"));
  assert.ok(contract.rule.includes("human sign-off"));
});

test("creates research core final review item contract", () => {
  const contract = createResearchCoreFinalReviewPackageReviewItemContract();
  assert.ok(contract.reviewAreas.includes("DOI"));
  assert.ok(contract.rule.includes("required action"));
});

test("creates research core final review gap contract", () => {
  const contract = createResearchCoreFinalReviewPackageGapResolutionContract();
  assert.ok(contract.gapTypes.includes("resolvable DOI"));
  assert.ok(contract.rule.includes("completion rule"));
});

test("creates research core final review signoff contract", () => {
  const contract = createResearchCoreFinalReviewPackageSignoffContract();
  assert.ok(contract.checks.includes("human sign-off required"));
  assert.ok(contract.rule.includes("manual work item"));
});

test("creates research core final review export contract", () => {
  const contract = createResearchCoreFinalReviewPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("research-core-final-review-report.md")));
  assert.ok(contract.csvFiles.includes("research-core-gap-resolution-plan.csv"));
});

test("creates research core final review decision policy", () => {
  const policy = createResearchCoreFinalReviewPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("research-core-final-review-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("human sign-off"));
});

test("creates research core final review CI contract", () => {
  const contract = createResearchCoreFinalReviewPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- system:research-core-final-review-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("release-readiness-summary")));
});

test("creates research core final review readiness gate", () => {
  const gate = createResearchCoreFinalReviewPackageReadinessGate();
  assert.equal(gate.readyForResearchCoreFinalReviewPackageUse, true);
  assert.equal(gate.decision, "research-core-final-review-package-executable");
});

test("creates research core final review API contract", () => {
  const contract = createResearchCoreFinalReviewPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("research-core-final-review-package")));
});
