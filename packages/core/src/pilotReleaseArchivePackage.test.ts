import test from "node:test";
import assert from "node:assert/strict";
import { createPilotReleaseArchivePackageApiContract, createPilotReleaseArchivePackageChecklistContract, createPilotReleaseArchivePackageCiContract, createPilotReleaseArchivePackageDecisionPolicy, createPilotReleaseArchivePackageExportContract, createPilotReleaseArchivePackageInputContract, createPilotReleaseArchivePackageManifestContract, createPilotReleaseArchivePackageReadinessGate, createPilotReleaseArchivePackageRuntimePlan } from "./pilotReleaseArchivePackage.js";

test("creates pilot release archive package runtime plan", () => {
  const plan = createPilotReleaseArchivePackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:release-archive-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "checksum-generation"));
});

test("creates pilot release archive package input contract", () => {
  const contract = createPilotReleaseArchivePackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-camera-ready-package")));
  assert.ok(contract.rule.includes("release archive"));
});

test("creates pilot release archive package manifest contract", () => {
  const contract = createPilotReleaseArchivePackageManifestContract();
  assert.equal(contract.checksumAlgorithm, "sha256");
  assert.ok(contract.candidateArtifactGroups.includes("findings report"));
});

test("creates pilot release archive package checklist contract", () => {
  const contract = createPilotReleaseArchivePackageChecklistContract();
  assert.ok(contract.checklistItems.some((item) => item.includes("checksums")));
  assert.ok(contract.statusValues.includes("blocked"));
});

test("creates pilot release archive package export contract", () => {
  const contract = createPilotReleaseArchivePackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".csv")));
  assert.ok(contract.csvColumns.includes("sha256"));
});

test("creates pilot release archive package decision policy", () => {
  const policy = createPilotReleaseArchivePackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-release-archive-package-ready"));
  assert.ok(policy.readyCriteria.some((criterion) => criterion.includes("archive files")));
});

test("creates pilot release archive package CI contract", () => {
  const contract = createPilotReleaseArchivePackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:archive-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-release-archive-manifest")));
});

test("creates pilot release archive package readiness gate", () => {
  const gate = createPilotReleaseArchivePackageReadinessGate();
  assert.equal(gate.readyForPilotReleaseArchivePackageUse, true);
  assert.equal(gate.decision, "pilot-release-archive-package-executable");
});

test("creates pilot release archive package API contract", () => {
  const contract = createPilotReleaseArchivePackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-release-archive-package")));
});
