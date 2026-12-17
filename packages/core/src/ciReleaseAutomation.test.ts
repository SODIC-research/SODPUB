import test from "node:test";
import assert from "node:assert/strict";
import { createBranchProtectionPolicy, createCiQualityGateStatus, createCiReleaseApiContract, createContainerBuildMatrix, createDependencyUpdatePolicy, createGithubCiWorkflowSpec, createGithubReleaseWorkflowSpec, createReleaseTaggingPolicy, createReproducibleBuildAttestationPlan } from "./ciReleaseAutomation.js";

test("creates GitHub CI workflow spec", () => {
  const spec = createGithubCiWorkflowSpec();
  assert.equal(spec.workflowFile, ".github/workflows/ci.yml");
  assert.ok(spec.jobs[0].commands.includes("npm run validate:demo"));
});

test("creates GitHub release workflow spec", () => {
  const spec = createGithubReleaseWorkflowSpec();
  assert.equal(spec.workflowFile, ".github/workflows/release.yml");
  assert.ok(spec.releaseArtifacts.includes("sodpub-source-release.zip"));
});

test("creates branch protection and dependency policies", () => {
  const branch = createBranchProtectionPolicy();
  const dependency = createDependencyUpdatePolicy();
  assert.ok(branch.requiredStatusChecks.includes("build-test-validate"));
  assert.ok(dependency.checksAfterUpdate.includes("npm test"));
});

test("creates reproducible build attestation plan and container matrix", () => {
  const attestation = createReproducibleBuildAttestationPlan();
  const matrix = createContainerBuildMatrix();
  assert.ok(attestation.attestationInputs.includes("package-lock.json hash"));
  assert.ok(matrix.images.some((image) => image.name === "sodpub-api"));
});

test("creates CI quality gate status", () => {
  const failed = createCiQualityGateStatus({ buildPassed: true, testsPassed: true });
  const passed = createCiQualityGateStatus({ buildPassed: true, testsPassed: true, validateDemoPassed: true, evidenceArtifactCount: 326, verifiedChecksums: 333, securityReviewPassed: true });
  assert.equal(failed.passed, false);
  assert.equal(passed.passed, true);
});

test("creates release tagging policy and CI release API contract", () => {
  const policy = createReleaseTaggingPolicy();
  const contract = createCiReleaseApiContract();
  assert.equal(policy.tagPattern, "v*.*.*");
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path === "/api/ci/release-readiness"));
});
