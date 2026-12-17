import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalCameraReadyPackageApiContract, createPilotEmpiricalCameraReadyPackageChangeLogContract, createPilotEmpiricalCameraReadyPackageCiContract, createPilotEmpiricalCameraReadyPackageDecisionPolicy, createPilotEmpiricalCameraReadyPackageDoiRepositoryContract, createPilotEmpiricalCameraReadyPackageExportContract, createPilotEmpiricalCameraReadyPackageInputContract, createPilotEmpiricalCameraReadyPackageReadinessGate, createPilotEmpiricalCameraReadyPackageResponseIntegrationContract, createPilotEmpiricalCameraReadyPackageRuntimePlan, createPilotEmpiricalCameraReadyPackageSupplementSyncContract } from "./pilotEmpiricalCameraReadyPackage.js";

test("creates pilot empirical camera-ready runtime plan", () => {
  const plan = createPilotEmpiricalCameraReadyPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-camera-ready-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "camera-ready-change-log"));
});

test("creates pilot empirical camera-ready input contract", () => {
  const contract = createPilotEmpiricalCameraReadyPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-response-to-reviewers-draft.md")));
  assert.ok(contract.rule.includes("actual reviewer comments"));
});

test("creates pilot empirical camera-ready response integration contract", () => {
  const contract = createPilotEmpiricalCameraReadyPackageResponseIntegrationContract();
  assert.ok(contract.steps.some((step) => step.includes("reviewer comments")));
});

test("creates pilot empirical camera-ready change log contract", () => {
  const contract = createPilotEmpiricalCameraReadyPackageChangeLogContract();
  assert.ok(contract.columns.includes("evidenceSource"));
  assert.ok(contract.requiredAreas.includes("Empirical claims"));
});

test("creates pilot empirical camera-ready DOI repository contract", () => {
  const contract = createPilotEmpiricalCameraReadyPackageDoiRepositoryContract();
  assert.equal(contract.manualVerificationRequired, true);
  assert.ok(contract.checks.some((check) => check.includes("repository DOI")));
});

test("creates pilot empirical camera-ready supplement sync contract", () => {
  const contract = createPilotEmpiricalCameraReadyPackageSupplementSyncContract();
  assert.equal(contract.manualVerificationRequired, true);
  assert.ok(contract.checks.some((check) => check.includes("checksum inventory")));
});

test("creates pilot empirical camera-ready export contract", () => {
  const contract = createPilotEmpiricalCameraReadyPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-camera-ready-overview.md")));
  assert.ok(contract.csvFiles.includes("pilot-camera-ready-change-log.csv"));
});

test("creates pilot empirical camera-ready decision policy", () => {
  const policy = createPilotEmpiricalCameraReadyPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-camera-ready-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("actual reviewer comment import"));
});

test("creates pilot empirical camera-ready CI contract", () => {
  const contract = createPilotEmpiricalCameraReadyPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-camera-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("supplement-sync")));
});

test("creates pilot empirical camera-ready readiness gate", () => {
  const gate = createPilotEmpiricalCameraReadyPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalCameraReadyPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-camera-ready-package-executable");
});

test("creates pilot empirical camera-ready API contract", () => {
  const contract = createPilotEmpiricalCameraReadyPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-camera-ready-package")));
});
