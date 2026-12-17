import test from "node:test";
import assert from "node:assert/strict";
import { createPilotStewardshipReviewPackageApiContract, createPilotStewardshipReviewPackageCiContract, createPilotStewardshipReviewPackageDecisionPolicy, createPilotStewardshipReviewPackageExportContract, createPilotStewardshipReviewPackageInputContract, createPilotStewardshipReviewPackageIssueRegisterContract, createPilotStewardshipReviewPackageMetricContract, createPilotStewardshipReviewPackageReadinessGate, createPilotStewardshipReviewPackageRoleContract, createPilotStewardshipReviewPackageRuntimePlan } from "./pilotStewardshipReviewPackage.js";

test("creates pilot stewardship review package runtime plan", () => {
  const plan = createPilotStewardshipReviewPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:stewardship-review-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "issue-review"));
});

test("creates pilot stewardship review package input contract", () => {
  const contract = createPilotStewardshipReviewPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-maintenance-package")));
  assert.ok(contract.rule.includes("stewardship review"));
});

test("creates pilot stewardship issue register contract", () => {
  const contract = createPilotStewardshipReviewPackageIssueRegisterContract();
  assert.ok(contract.issueTypes.includes("manual-metadata"));
  assert.ok(contract.severityValues.includes("high"));
});

test("creates pilot stewardship role contract", () => {
  const contract = createPilotStewardshipReviewPackageRoleContract();
  assert.ok(contract.roles.includes("data steward"));
  assert.ok(contract.requiredManualAction.includes("Assign"));
});

test("creates pilot stewardship metric contract", () => {
  const contract = createPilotStewardshipReviewPackageMetricContract();
  assert.ok(contract.metrics.includes("archiveMissingFiles"));
  assert.ok(contract.metrics.includes("manualWorkRemaining"));
});

test("creates pilot stewardship export contract", () => {
  const contract = createPilotStewardshipReviewPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".md")));
  assert.ok(contract.csvColumns.includes("status"));
});

test("creates pilot stewardship decision policy", () => {
  const policy = createPilotStewardshipReviewPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-stewardship-review-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("role assignment"));
});

test("creates pilot stewardship CI contract", () => {
  const contract = createPilotStewardshipReviewPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:stewardship-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-stewardship-review-package.md")));
});

test("creates pilot stewardship readiness gate", () => {
  const gate = createPilotStewardshipReviewPackageReadinessGate();
  assert.equal(gate.readyForPilotStewardshipReviewPackageUse, true);
  assert.equal(gate.decision, "pilot-stewardship-review-package-executable");
});

test("creates pilot stewardship API contract", () => {
  const contract = createPilotStewardshipReviewPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-stewardship-review-package")));
});
