import test from "node:test";
import assert from "node:assert/strict";
import { createPilotPreservationPackageApiContract, createPilotPreservationPackageChecklistContract, createPilotPreservationPackageCiContract, createPilotPreservationPackageDecisionPolicy, createPilotPreservationPackageExportContract, createPilotPreservationPackageFairContract, createPilotPreservationPackageInputContract, createPilotPreservationPackagePolicyContract, createPilotPreservationPackageReadinessGate, createPilotPreservationPackageRuntimePlan } from "./pilotPreservationPackage.js";

test("creates pilot preservation package runtime plan", () => {
  const plan = createPilotPreservationPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:preservation-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "fair-assessment"));
});

test("creates pilot preservation package input contract", () => {
  const contract = createPilotPreservationPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-doi-deposit-package")));
  assert.ok(contract.rule.includes("long-term preservation"));
});

test("creates pilot preservation FAIR contract", () => {
  const contract = createPilotPreservationPackageFairContract();
  assert.ok(contract.dimensions.includes("reusable"));
  assert.ok(contract.statusValues.includes("needs-manual-work"));
});

test("creates pilot preservation policy contract", () => {
  const contract = createPilotPreservationPackagePolicyContract();
  assert.equal(contract.checksumAlgorithm, "sha256");
  assert.ok(contract.policies.includes("fixity policy"));
});

test("creates pilot preservation checklist contract", () => {
  const contract = createPilotPreservationPackageChecklistContract();
  assert.ok(contract.checklistItems.some((item) => item.includes("FAIR")));
  assert.ok(contract.statusValues.includes("blocked"));
});

test("creates pilot preservation export contract", () => {
  const contract = createPilotPreservationPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".md")));
  assert.ok(contract.csvColumns.includes("dimension"));
});

test("creates pilot preservation decision policy", () => {
  const policy = createPilotPreservationPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-preservation-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("annual fixity verification scheduling"));
});

test("creates pilot preservation CI contract", () => {
  const contract = createPilotPreservationPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:preservation-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-preservation-package.md")));
});

test("creates pilot preservation readiness gate", () => {
  const gate = createPilotPreservationPackageReadinessGate();
  assert.equal(gate.readyForPilotPreservationPackageUse, true);
  assert.equal(gate.decision, "pilot-preservation-package-executable");
});

test("creates pilot preservation API contract", () => {
  const contract = createPilotPreservationPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-preservation-package")));
});
