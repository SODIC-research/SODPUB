import test from "node:test";
import assert from "node:assert/strict";
import { createDownloadBundleIndex, createGateDecisionSummary, createNextActionPlan, createOperatorWorkflowDashboard, createReviewQueue } from "./operatorConsole.js";

const input = {
  jobId: "job-1",
  title: "Dataset",
  qualityBefore: { technical: 1, completeness: 0.8, consistency: 0.6, metadata: 0.6, overall: 0.75, metrics: {} },
  qualityAfter: { technical: 1, completeness: 0.9, consistency: 0.9, metadata: 0.9, overall: 0.925, metrics: {} },
  validationAfter: { csvwConformant: true, shaclConformant: true, issues: [] },
  privacyRisk: "low",
  securityGatePassed: true,
  federationReady: true,
  reviewedSuggestions: [
    { id: "s1", rowIndex: 0, column: "date", oldValue: "01.01.2026", newValue: "2026-01-01", rule: "value.normalize_iso_date", confidence: 0.9, accepted: true, rationale: "ok" },
    { id: "s2", rowIndex: 1, column: "category", oldValue: "x", newValue: "y", rule: "semantic.value_mapping", confidence: 0.6, accepted: false, rationale: "insufficient evidence" }
  ]
};

test("creates operator workflow dashboard", () => {
  const dashboard = createOperatorWorkflowDashboard(input);
  assert.equal(dashboard.keyMetrics.qualityDelta, 0.175);
  assert.ok(dashboard.stages.some((stage) => stage.stage === "publication"));
});

test("creates gate decision summary", () => {
  const summary = createGateDecisionSummary(input);
  assert.equal(summary.readyForPortalPublication, true);
  assert.equal(summary.failedGates.length, 0);
});

test("creates review queue", () => {
  const queue = createReviewQueue(input);
  assert.equal(queue.pendingItems.length, 1);
  assert.equal(queue.pendingItems[0].reason, "rejected-suggestion");
});

test("creates download bundle index", () => {
  const index = createDownloadBundleIndex();
  assert.ok(index.bundles.some((bundle) => bundle.id === "full-package"));
});

test("creates next action plan", () => {
  const plan = createNextActionPlan(input);
  assert.equal(plan.actions[0].priority, "normal");
});
