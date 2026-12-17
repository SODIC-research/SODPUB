import test from "node:test";
import assert from "node:assert/strict";
import { createBatchEvaluationSummary, createComparativeBaselineProtocol, createDatasetSuitabilityCard, createDissertationEvaluationReadiness, createEvaluationMeasurementModel } from "./evaluationSuite.js";

const preCheck = {
  encoding: "utf-8",
  delimiter: ",",
  hasBom: false,
  header: ["id", "date"],
  rowCount: 2,
  columnCount: 2,
  malformedRowCount: 0,
  emptyColumnNames: []
};

const profile = {
  rowCount: 2,
  columnCount: 2,
  duplicateRowCount: 0,
  columns: [
    { name: "id", normalizedName: "id", datatype: "integer" as const, missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["1", "2"] },
    { name: "date", normalizedName: "date", datatype: "date" as const, missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["2026-01-01"] }
  ]
};

const qualityBefore = {
  technical: 1,
  completeness: 1,
  consistency: 0.5,
  metadata: 0.35,
  overall: 0.713,
  metrics: {}
};

const qualityAfter = {
  technical: 1,
  completeness: 1,
  consistency: 1,
  metadata: 0.85,
  overall: 0.963,
  metrics: {}
};

const validationAfter = {
  csvwConformant: true,
  shaclConformant: true,
  issues: []
};

test("creates evaluation measurement model", () => {
  const model = createEvaluationMeasurementModel();
  assert.ok(model.constructs.length >= 5);
  assert.ok(model.comparisonConditions.includes("SODPUB workflow"));
});

test("creates dataset suitability card", () => {
  const card = createDatasetSuitabilityCard({
    jobId: "job-1",
    title: "Dataset",
    preCheck,
    profile,
    qualityBefore,
    qualityAfter,
    validationAfter
  });
  assert.equal(card.suitableForEvaluation, true);
  assert.ok(card.suitabilityScore >= 0.7);
});

test("creates comparative baseline protocol", () => {
  const protocol = createComparativeBaselineProtocol();
  assert.equal(protocol.design.conditions.length, 3);
  assert.ok(protocol.dependentVariables.includes("qualityAfter.overall"));
});

test("creates dissertation evaluation readiness", () => {
  const readiness = createDissertationEvaluationReadiness({
    qualityBefore,
    qualityAfter,
    validationAfter,
    reviewedSuggestions: [
      { id: "s1", rowIndex: 0, column: "date", oldValue: "01.01.2026", newValue: "2026-01-01", rule: "date", confidence: 0.9, accepted: true, rationale: "ok" }
    ]
  });
  assert.equal(readiness.ready, true);
});

test("creates batch evaluation summary", () => {
  const summary = createBatchEvaluationSummary([
    { jobId: "1", datasetTitle: "A", rows: 2, columns: 2, qualityBefore: 0.5, qualityAfter: 0.8, acceptedChanges: 2, rejectedChanges: 1, validationIssuesAfter: 0 },
    { jobId: "2", datasetTitle: "B", rows: 3, columns: 2, qualityBefore: 0.6, qualityAfter: 0.9, acceptedChanges: 3, rejectedChanges: 0, validationIssuesAfter: 1 }
  ]);
  assert.equal(summary.runCount, 2);
  assert.equal(summary.aggregate.totalAcceptedChanges, 5);
});

test("negative quality outcomes remain eligible for evaluation evidence inspection", () => {
  const negativeAfter = { ...qualityAfter, overall: 0.2 };
  assert.equal(createDissertationEvaluationReadiness({ qualityBefore, qualityAfter: negativeAfter, validationAfter, reviewedSuggestions: [] }).ready, true);
  const input = { jobId: "negative", title: "Negative outcome", preCheck, profile, qualityBefore, validationAfter };
  assert.equal(createDatasetSuitabilityCard({ ...input, qualityAfter: negativeAfter }).suitabilityScore, createDatasetSuitabilityCard({ ...input, qualityAfter }).suitabilityScore);
});

test("batch summaries reject mixed scoring methods", () => {
  const run = { jobId: "1", datasetTitle: "A", rows: 2, columns: 2, qualityBefore: 0.5, qualityAfter: 0.8, acceptedChanges: 2, rejectedChanges: 1, validationIssuesAfter: 0 };
  assert.throws(() => createBatchEvaluationSummary([run, { ...run, jobId: "2", qualityMethodologyVersion: "sodpub-quality-2" }]), /different quality methodology/);
});
