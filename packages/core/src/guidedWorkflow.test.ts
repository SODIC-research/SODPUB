import test from "node:test";
import assert from "node:assert/strict";
import { createActionCenterSummary, createFrontendPanelRegistry, createGuidedActionApiContract, createGuidedWorkflowState, createJobProgressChecklist, createUserJourneyMap, createUxReadinessGate } from "./guidedWorkflow.js";

const input = {
  jobId: "job-1",
  status: "completed",
  suggestionCount: 10,
  acceptedSuggestionCount: 8,
  qualityBefore: 0.6,
  qualityAfter: 0.9,
  validationIssueCount: 1,
  packageStale: true,
  metadataReady: false,
  dictionaryReady: false,
  releaseFrozen: false
};

test("creates guided workflow state", () => {
  const state = createGuidedWorkflowState(input);
  assert.equal(state.jobId, "job-1");
  assert.ok(state.steps.some((step) => step.id === "refresh-package" && step.status === "active"));
});

test("creates action center summary", () => {
  const summary = createActionCenterSummary(input);
  assert.ok(summary.cards.some((card) => card.id === "quality" && card.value === "0.3"));
  assert.ok(summary.nextActions.some((action) => action.includes("package refresh")));
});

test("creates job progress checklist and panel registry", () => {
  const checklist = createJobProgressChecklist();
  const registry = createFrontendPanelRegistry();
  assert.ok(checklist.checklist.some((item) => item.api.includes("review")));
  assert.ok(registry.panels.some((panel) => panel.id === "publication-metadata"));
});

test("creates user journey map", () => {
  const journey = createUserJourneyMap();
  assert.ok(journey.personas.some((persona) => persona.persona === "data-steward"));
});

test("creates UX readiness gate", () => {
  const gate = createUxReadinessGate(input);
  assert.equal(gate.passed, true);
  assert.equal(gate.score, 1);
});

test("creates guided action API contract", () => {
  const contract = createGuidedActionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("action-center")));
});
