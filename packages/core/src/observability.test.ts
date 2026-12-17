import test from "node:test";
import assert from "node:assert/strict";
import { createErrorTaxonomy, createMonitoringDashboardSpec, createRuntimeHealthReport, createRuntimeMetrics, createServiceLevelObjectivePolicy } from "./observability.js";

const qualityBefore = { technical: 1, completeness: 0.8, consistency: 0.5, metadata: 0.5, overall: 0.7, metrics: {} };
const qualityAfter = { technical: 1, completeness: 0.9, consistency: 0.9, metadata: 0.8, overall: 0.9, metrics: {} };
const validationAfter = { csvwConformant: true, shaclConformant: true, issues: [] };
const runLog = [
  { step: "start", status: "completed" as const, timestamp: "2026-01-01T00:00:00.000Z" },
  { step: "end", status: "completed" as const, timestamp: "2026-01-01T00:00:01.500Z" }
];
const reviewedSuggestions = [
  { id: "s1", rowIndex: 0, column: "date", oldValue: "01.01.2026", newValue: "2026-01-01", rule: "value.normalize_iso_date", confidence: 0.9, accepted: true, rationale: "ok" },
  { id: "s2", rowIndex: null, column: "note", oldValue: "note", newValue: "note", rule: "metadata", confidence: 0.7, accepted: false, rationale: "rejected" }
];

test("creates runtime metrics", () => {
  const metrics = createRuntimeMetrics({ jobId: "job-1", runLog, qualityBefore, qualityAfter, validationAfter, reviewedSuggestions });
  assert.equal(metrics.execution.durationMs, 1500);
  assert.equal(metrics.quality.delta, 0.2);
  assert.equal(metrics.review.acceptanceRate, 0.5);
});

test("creates runtime health report", () => {
  const health = createRuntimeHealthReport({ runLog, validationAfter, qualityAfter });
  assert.equal(health.healthy, true);
  assert.equal(health.status, "healthy");
});

test("creates SLO policy", () => {
  const policy = createServiceLevelObjectivePolicy();
  assert.ok(policy.objectives.length >= 4);
  assert.ok(policy.objectives.some((objective) => objective.id === "slo-evidence-package-validity"));
});

test("creates error taxonomy", () => {
  const taxonomy = createErrorTaxonomy();
  assert.ok(taxonomy.categories.some((category) => category.code === "EVIDENCE_PACKAGE_INCOMPLETE"));
});

test("creates monitoring dashboard spec", () => {
  const spec = createMonitoringDashboardSpec();
  assert.ok(spec.widgets.some((widget) => widget.id === "mean-quality-delta"));
  assert.ok(spec.recommendedLabels.includes("jobId"));
});
