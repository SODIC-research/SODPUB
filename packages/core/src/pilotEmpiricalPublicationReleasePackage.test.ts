import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalPublicationReleasePackageApiContract, createPilotEmpiricalPublicationReleasePackageArtifactSyncContract, createPilotEmpiricalPublicationReleasePackageCiContract, createPilotEmpiricalPublicationReleasePackageCitationSyncContract, createPilotEmpiricalPublicationReleasePackageDecisionPolicy, createPilotEmpiricalPublicationReleasePackageExportContract, createPilotEmpiricalPublicationReleasePackageIdentifierContract, createPilotEmpiricalPublicationReleasePackageInputContract, createPilotEmpiricalPublicationReleasePackageReadinessGate, createPilotEmpiricalPublicationReleasePackageReleaseNotesContract, createPilotEmpiricalPublicationReleasePackageRuntimePlan } from "./pilotEmpiricalPublicationReleasePackage.js";

test("creates pilot empirical publication release runtime plan", () => {
  const plan = createPilotEmpiricalPublicationReleasePackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-publication-release-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "identifier-finalization"));
});

test("creates pilot empirical publication release input contract", () => {
  const contract = createPilotEmpiricalPublicationReleasePackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-camera-ready-overview.md")));
  assert.ok(contract.rule.includes("does not assert"));
});

test("creates pilot empirical publication release identifier contract", () => {
  const contract = createPilotEmpiricalPublicationReleasePackageIdentifierContract();
  assert.ok(contract.identifierSlots.includes("paper DOI"));
  assert.ok(contract.rule.includes("placeholders"));
});

test("creates pilot empirical publication release citation sync contract", () => {
  const contract = createPilotEmpiricalPublicationReleasePackageCitationSyncContract();
  assert.ok(contract.citationTargets.includes("data availability statement"));
  assert.ok(contract.rule.includes("same final DOI"));
});

test("creates pilot empirical publication release artifact sync contract", () => {
  const contract = createPilotEmpiricalPublicationReleasePackageArtifactSyncContract();
  assert.ok(contract.artifactClasses.includes("raw run-level data"));
  assert.ok(contract.restrictedArtifactRule.includes("restricted"));
});

test("creates pilot empirical publication release notes contract", () => {
  const contract = createPilotEmpiricalPublicationReleasePackageReleaseNotesContract();
  assert.ok(contract.sections.includes("public artifacts"));
});

test("creates pilot empirical publication release export contract", () => {
  const contract = createPilotEmpiricalPublicationReleasePackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-publication-release-notes-draft.md")));
  assert.ok(contract.csvFiles.includes("pilot-publication-identifier-register.csv"));
});

test("creates pilot empirical publication release decision policy", () => {
  const policy = createPilotEmpiricalPublicationReleasePackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-publication-release-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("final paper DOI insertion"));
});

test("creates pilot empirical publication release CI contract", () => {
  const contract = createPilotEmpiricalPublicationReleasePackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-publication-release-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("public-artifact-sync")));
});

test("creates pilot empirical publication release readiness gate", () => {
  const gate = createPilotEmpiricalPublicationReleasePackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalPublicationReleasePackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-publication-release-package-executable");
});

test("creates pilot empirical publication release API contract", () => {
  const contract = createPilotEmpiricalPublicationReleasePackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-publication-release-package")));
});
