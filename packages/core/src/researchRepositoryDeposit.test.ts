import test from "node:test";
import assert from "node:assert/strict";
import { createCodeMetaMetadata, createDataAvailabilityStatement, createDepositApiContract, createDepositReadinessGate, createGithubReleaseDraft, createOpenScienceComplianceChecklist, createReleaseArtifactInventory, createResearchRepositoryDepositPlan, createSoftwareAvailabilityStatement, createZenodoMetadata } from "./researchRepositoryDeposit.js";

const input = {
  jobId: "job-1",
  title: "Dataset",
  description: "Dataset description",
  version: "1.56.0",
  license: "CC-BY-4.0",
  publisher: "Example Publisher",
  releaseReady: true,
  publicReleaseZip: "release/public-release.zip"
};

test("creates research repository deposit plan", () => {
  const plan = createResearchRepositoryDepositPlan(input);
  assert.ok(plan.targetRepositories.some((repository) => repository.repository === "Zenodo"));
  assert.ok(plan.recommendedOrder.some((step) => step.includes("DOI")));
});

test("creates Zenodo and CodeMeta metadata", () => {
  const zenodo = createZenodoMetadata(input);
  const codemeta = createCodeMetaMetadata(input);
  assert.equal(zenodo.metadata.title, "Dataset");
  assert.equal(codemeta.version, "1.56.0");
  assert.ok(codemeta.programmingLanguage.includes("TypeScript"));
});

test("creates release draft and availability statements", () => {
  const github = createGithubReleaseDraft(input);
  const software = createSoftwareAvailabilityStatement(input);
  const data = createDataAvailabilityStatement(input);
  assert.ok(github.includes("SODPUB 1.56.0"));
  assert.ok(software.includes("npm run validate:demo"));
  assert.ok(data.includes("release/public-release.zip"));
});

test("creates open science checklist and artifact inventory", () => {
  const checklist = createOpenScienceComplianceChecklist(input);
  const inventory = createReleaseArtifactInventory(input);
  assert.ok(checklist.checks.some((check) => check.check === "license-present" && check.passed));
  assert.ok(inventory.artifacts.some((artifact) => artifact.path === "deposit/zenodo-metadata.json"));
});

test("creates deposit readiness gate", () => {
  const ready = createDepositReadinessGate(input);
  const blocked = createDepositReadinessGate({ ...input, releaseReady: false, license: null });
  assert.equal(ready.ready, true);
  assert.equal(blocked.ready, false);
  assert.ok(blocked.blockingChecks.includes("license-present"));
});

test("creates deposit API contract", () => {
  const contract = createDepositApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("deposit")));
});
