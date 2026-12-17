import test from "node:test";
import assert from "node:assert/strict";
import { createResearchCoreReleaseCapsulePackageApiContract, createResearchCoreReleaseCapsulePackageCiContract, createResearchCoreReleaseCapsulePackageCitationContract, createResearchCoreReleaseCapsulePackageDecisionPolicy, createResearchCoreReleaseCapsulePackageExportContract, createResearchCoreReleaseCapsulePackageInputContract, createResearchCoreReleaseCapsulePackageIntegrityContract, createResearchCoreReleaseCapsulePackageManifestContract, createResearchCoreReleaseCapsulePackageReadinessGate, createResearchCoreReleaseCapsulePackageRuntimePlan, createResearchCoreReleaseCapsulePackageSharingContract } from "./researchCoreReleaseCapsulePackage.js";

test("creates research core release capsule runtime plan", () => {
  const plan = createResearchCoreReleaseCapsulePackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- system:research-core-release-capsule-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "integrity-list"));
});

test("creates research core release capsule input contract", () => {
  const contract = createResearchCoreReleaseCapsulePackageInputContract();
  assert.ok(contract.requiredInputs.includes("data/research-core-reviewer-handoff-package/reviewer-scope-guard.md"));
  assert.ok(contract.rule.includes("publication"));
});

test("creates research core release capsule manifest contract", () => {
  const contract = createResearchCoreReleaseCapsulePackageManifestContract();
  assert.ok(contract.files.includes("research-core-release-capsule-readme.md"));
  assert.ok(contract.rule.includes("sharing role"));
});

test("creates research core release capsule integrity contract", () => {
  const contract = createResearchCoreReleaseCapsulePackageIntegrityContract();
  assert.equal(contract.algorithm, "sha256");
  assert.ok(contract.sourceFiles.includes("reviewer-evidence-map.csv"));
});

test("creates research core release capsule citation contract", () => {
  const contract = createResearchCoreReleaseCapsulePackageCitationContract();
  assert.ok(contract.requiredManualFields.includes("resolving DOI"));
  assert.ok(contract.rule.includes("pending"));
});

test("creates research core release capsule sharing contract", () => {
  const contract = createResearchCoreReleaseCapsulePackageSharingContract();
  assert.ok(contract.audiences.includes("paper reviewers"));
  assert.ok(contract.rule.includes("impact events"));
});

test("creates research core release capsule export contract", () => {
  const contract = createResearchCoreReleaseCapsulePackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("research-core-release-capsule-readme.md")));
  assert.ok(contract.csvFiles.includes("research-core-release-capsule-integrity-list.csv"));
});

test("creates research core release capsule decision policy", () => {
  const policy = createResearchCoreReleaseCapsulePackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("research-core-release-capsule-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("DOI insertion after resolution"));
});

test("creates research core release capsule CI contract", () => {
  const contract = createResearchCoreReleaseCapsulePackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- system:research-core-release-capsule-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("integrity-list")));
});

test("creates research core release capsule readiness gate", () => {
  const gate = createResearchCoreReleaseCapsulePackageReadinessGate();
  assert.equal(gate.readyForResearchCoreReleaseCapsulePackageUse, true);
  assert.equal(gate.decision, "research-core-release-capsule-package-executable");
});

test("creates research core release capsule API contract", () => {
  const contract = createResearchCoreReleaseCapsulePackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("research-core-release-capsule-package")));
});
