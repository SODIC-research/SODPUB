import test from "node:test";
import assert from "node:assert/strict";
import { createPilotCameraReadyPackageAccessStatementContract, createPilotCameraReadyPackageApiContract, createPilotCameraReadyPackageChecklistContract, createPilotCameraReadyPackageCiContract, createPilotCameraReadyPackageDecisionPolicy, createPilotCameraReadyPackageExportContract, createPilotCameraReadyPackageInputContract, createPilotCameraReadyPackageReadinessGate, createPilotCameraReadyPackageReproducibilityContract, createPilotCameraReadyPackageRuntimePlan } from "./pilotCameraReadyPackage.js";

test("creates pilot camera-ready package runtime plan", () => {
  const plan = createPilotCameraReadyPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:camera-ready-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "camera-ready-checklist"));
});

test("creates pilot camera-ready package input contract", () => {
  const contract = createPilotCameraReadyPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-conference-submission-package")));
  assert.ok(contract.rule.includes("camera-ready"));
});

test("creates pilot camera-ready package checklist contract", () => {
  const contract = createPilotCameraReadyPackageChecklistContract();
  assert.ok(contract.checklistItems.some((item) => item.includes("limitations")));
  assert.ok(contract.statusValues.includes("needs-manual-work"));
});

test("creates pilot camera-ready access statement contract", () => {
  const contract = createPilotCameraReadyPackageAccessStatementContract();
  assert.ok(contract.requiredFields.includes("repository URL"));
  assert.ok(contract.requiredRepositoryContents.includes("source code"));
});

test("creates pilot camera-ready reproducibility contract", () => {
  const contract = createPilotCameraReadyPackageReproducibilityContract();
  assert.ok(contract.commands.includes("npm run validate:demo"));
  assert.ok(contract.note.includes("production connector certification"));
});

test("creates pilot camera-ready export contract", () => {
  const contract = createPilotCameraReadyPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".md")));
  assert.ok(contract.csvColumns.includes("required"));
});

test("creates pilot camera-ready decision policy", () => {
  const policy = createPilotCameraReadyPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-camera-ready-package-ready"));
  assert.ok(policy.manualWorkAllowed.some((item) => item.includes("citations")));
});

test("creates pilot camera-ready CI contract", () => {
  const contract = createPilotCameraReadyPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:camera-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-camera-ready-package.md")));
});

test("creates pilot camera-ready readiness gate", () => {
  const gate = createPilotCameraReadyPackageReadinessGate();
  assert.equal(gate.readyForPilotCameraReadyPackageUse, true);
  assert.equal(gate.decision, "pilot-camera-ready-package-executable");
});

test("creates pilot camera-ready API contract", () => {
  const contract = createPilotCameraReadyPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-camera-ready-package")));
});
