import test from "node:test";
import assert from "node:assert/strict";
import { createFrontendAccessibilityChecklist, createFrontendEmptyStateCatalog, createFrontendErrorStateCatalog, createFrontendInformationArchitecture, createFrontendProductApiContract, createFrontendProductReadinessGate, createFrontendStatusCardModel, createFrontendTelemetryPlan, createFrontendWorkflowStepper } from "./frontendProductization.js";

const input = {
  jobId: "job-1",
  status: "completed",
  qualityDelta: 0.125,
  validationIssueCount: 0,
  privacyGateState: "passed",
  publicationReady: true,
  packageStale: false,
  releaseFrozen: false
};

test("creates frontend information architecture", () => {
  const architecture = createFrontendInformationArchitecture();
  assert.ok(architecture.navigationGroups.some((group) => group.group === "Publication"));
  assert.ok(architecture.rule.includes("artifact-path knowledge"));
});

test("creates frontend status card model", () => {
  const cards = createFrontendStatusCardModel(input);
  assert.ok(cards.cards.some((card) => card.id === "privacy-gate" && card.severity === "ok"));
  assert.ok(cards.cards.some((card) => card.id === "quality-delta" && card.value === "0.125"));
});

test("creates workflow stepper", () => {
  const stepper = createFrontendWorkflowStepper(input);
  assert.equal(stepper.currentStep, "done");
  assert.equal(stepper.completedSteps, stepper.totalSteps);
});

test("creates empty and error state catalogs", () => {
  const empty = createFrontendEmptyStateCatalog();
  const errors = createFrontendErrorStateCatalog();
  assert.ok(empty.emptyStates.some((state) => state.panel === "Jobs"));
  assert.ok(errors.errors.some((error) => error.code === "connector-blocked"));
});

test("creates accessibility checklist and telemetry plan", () => {
  const accessibility = createFrontendAccessibilityChecklist();
  const telemetry = createFrontendTelemetryPlan();
  assert.ok(accessibility.checklist.some((item) => item.check === "keyboard-navigation"));
  assert.equal(telemetry.privacyDefault, "off");
});

test("creates frontend product readiness gate", () => {
  const ready = createFrontendProductReadinessGate(input);
  const blocked = createFrontendProductReadinessGate({ ...input, status: "awaiting_review", privacyGateState: null });
  assert.equal(ready.ready, true);
  assert.equal(blocked.ready, false);
});

test("creates frontend product API contract", () => {
  const contract = createFrontendProductApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("frontend-readiness")));
});
