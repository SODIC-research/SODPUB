import test from "node:test";
import assert from "node:assert/strict";
import { createPilotRepositoryReleasePackageApiContract, createPilotRepositoryReleasePackageChecklistContract, createPilotRepositoryReleasePackageCiContract, createPilotRepositoryReleasePackageCitationMetadataContract, createPilotRepositoryReleasePackageDecisionPolicy, createPilotRepositoryReleasePackageExportContract, createPilotRepositoryReleasePackageInputContract, createPilotRepositoryReleasePackageReadinessGate, createPilotRepositoryReleasePackageReleaseNotesContract, createPilotRepositoryReleasePackageRuntimePlan, createPilotRepositoryReleasePackageZenodoMetadataContract } from "./pilotRepositoryReleasePackage.js";

test("creates pilot repository release package runtime plan", () => {
  const plan = createPilotRepositoryReleasePackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:repository-release-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "metadata-generation"));
});

test("creates pilot repository release package input contract", () => {
  const contract = createPilotRepositoryReleasePackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-release-archive-package")));
  assert.ok(contract.rule.includes("repository release"));
});

test("creates pilot repository release notes contract", () => {
  const contract = createPilotRepositoryReleasePackageReleaseNotesContract();
  assert.ok(contract.requiredSections.includes("non-certification note"));
  assert.ok(contract.requiredSections.includes("archive summary"));
});

test("creates pilot repository citation metadata contract", () => {
  const contract = createPilotRepositoryReleasePackageCitationMetadataContract();
  assert.ok(contract.requiredFields.includes("DOI"));
  assert.equal(contract.artifactType, "software and pilot evidence package");
});

test("creates pilot repository Zenodo metadata contract", () => {
  const contract = createPilotRepositoryReleasePackageZenodoMetadataContract();
  assert.equal(contract.uploadType, "software");
  assert.ok(contract.relatedIdentifierFields.includes("GitHub release URL"));
});

test("creates pilot repository checklist contract", () => {
  const contract = createPilotRepositoryReleasePackageChecklistContract();
  assert.ok(contract.checklistItems.some((item) => item.includes("license")));
  assert.ok(contract.statusValues.includes("needs-manual-work"));
});

test("creates pilot repository export contract", () => {
  const contract = createPilotRepositoryReleasePackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".md")));
  assert.ok(contract.csvColumns.includes("status"));
});

test("creates pilot repository decision policy", () => {
  const policy = createPilotRepositoryReleasePackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-repository-release-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("DOI"));
});

test("creates pilot repository CI contract", () => {
  const contract = createPilotRepositoryReleasePackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:repository-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-repository-release-notes")));
});

test("creates pilot repository readiness gate", () => {
  const gate = createPilotRepositoryReleasePackageReadinessGate();
  assert.equal(gate.readyForPilotRepositoryReleasePackageUse, true);
  assert.equal(gate.decision, "pilot-repository-release-package-executable");
});

test("creates pilot repository API contract", () => {
  const contract = createPilotRepositoryReleasePackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-repository-release-package")));
});
