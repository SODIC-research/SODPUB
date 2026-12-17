import test from "node:test";
import assert from "node:assert/strict";
import { appendOperatorActionHistoryEntry, createOperatorActionHistoryApiContract, createOperatorActionHistorySchema, createOperatorActionLifecyclePolicy, createOperatorActionOutcomeSummary, createOperatorActionReplayPlan, createOperatorActionReplayReportPlaceholder, createOperatorActionResultIndex } from "./operatorActionHistoryTracking.js";

const emptyHistory = {
  schemaVersion: "sodpub-operator-action-history-1.43.0",
  generatedAt: "2026-01-01T00:00:00.000Z",
  actions: []
};

const entry = {
  actionId: "refresh-package",
  label: "Refresh evidence package",
  endpoint: "/api/jobs/job-1/package-refresh/run",
  method: "POST",
  result: "completed" as const,
  actor: "steward@example.org",
  requestedAt: "2026-01-01T00:00:00.000Z",
  completedAt: "2026-01-01T00:00:01.000Z",
  evidenceEffect: "regenerates checksums and archive",
  requiresRefreshAfterwards: false,
  error: null
};

test("creates operator action history schema", () => {
  const schema = createOperatorActionHistorySchema();
  assert.equal(schema.fields.actionId, "string");
  assert.ok(schema.rule.includes("history entry"));
});

test("appends operator action history entry", () => {
  const history = appendOperatorActionHistoryEntry(emptyHistory, entry);
  assert.equal(history.actions.length, 1);
  assert.equal(history.actions[0].actionId, "refresh-package");
});

test("creates operator action outcome summary", () => {
  const history = appendOperatorActionHistoryEntry(emptyHistory, entry);
  const summary = createOperatorActionOutcomeSummary(history);
  assert.equal(summary.completed, 1);
  assert.equal(summary.state, "ok");
});

test("creates operator action result index", () => {
  const history = appendOperatorActionHistoryEntry(emptyHistory, entry);
  const index = createOperatorActionResultIndex(history);
  assert.ok(index.actionIds.includes("refresh-package"));
  assert.equal(index.results[0].completed, 1);
});

test("creates lifecycle policy, replay plan, API contract, and replay placeholder", () => {
  const lifecycle = createOperatorActionLifecyclePolicy();
  const replayPlan = createOperatorActionReplayPlan();
  const contract = createOperatorActionHistoryApiContract();
  const replayReport = createOperatorActionReplayReportPlaceholder();
  assert.ok(lifecycle.lifecycle.some((state) => state.state === "refresh-required"));
  assert.ok(replayPlan.replayInputs.includes("operator-console/operator-action-history.json"));
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("operator-actions")));
  assert.equal(replayReport.replayState, "not-executed");
});
