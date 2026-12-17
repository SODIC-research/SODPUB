import test from "node:test";
import assert from "node:assert/strict";
import { createFrontendSmokeHarnessAccessibilitySmokePlan, createFrontendSmokeHarnessApiContract, createFrontendSmokeHarnessCiContract, createFrontendSmokeHarnessReadinessGate, createFrontendSmokeHarnessRuntimePlan, createFrontendSmokeHarnessStaticAssetContract, createFrontendSmokeHarnessUiCoverageMatrix } from "./frontendSmokeHarness.js";

test("creates frontend smoke harness runtime plan", () => {
  const plan = createFrontendSmokeHarnessRuntimePlan();
  assert.equal(plan.command, "npm run test:frontend-smoke");
  assert.ok(plan.phases.some((phase) => phase.phase === "source-route-coverage"));
});

test("creates frontend smoke harness static asset contract", () => {
  const contract = createFrontendSmokeHarnessStaticAssetContract();
  assert.ok(contract.requiredArtifacts.includes("apps/frontend/dist/index.html"));
  assert.ok(contract.assertions.some((assertion) => assertion.includes("JavaScript")));
});

test("creates frontend smoke harness UI coverage matrix", () => {
  const matrix = createFrontendSmokeHarnessUiCoverageMatrix();
  assert.ok(matrix.coveredUiSurfaces.some((surface) => surface.surface === "stewardship"));
  assert.ok(matrix.remainingUiSurfaces.includes("real browser rendering"));
});

test("creates frontend smoke harness accessibility smoke plan", () => {
  const plan = createFrontendSmokeHarnessAccessibilitySmokePlan();
  assert.ok(plan.staticChecks.some((check) => check.check === "keyboard focus styling"));
  assert.ok(plan.limitations.some((limitation) => limitation.includes("browser accessibility testing")));
});

test("creates frontend smoke harness CI contract", () => {
  const contract = createFrontendSmokeHarnessCiContract();
  assert.ok(contract.commands.includes("npm run test:pilot-smoke"));
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("frontend-smoke-test-report")));
});

test("creates frontend smoke harness readiness gate", () => {
  const gate = createFrontendSmokeHarnessReadinessGate();
  assert.equal(gate.readyForPilotSmokeUse, true);
  assert.equal(gate.decision, "frontend-smoke-harness-executable");
});

test("creates frontend smoke harness API contract", () => {
  const contract = createFrontendSmokeHarnessApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("frontend-smoke-harness")));
});
