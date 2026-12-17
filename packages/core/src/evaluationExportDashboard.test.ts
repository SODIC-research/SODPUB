import test from "node:test";
import assert from "node:assert/strict";
import { createEvaluationAnalysisNotebookPlan, createEvaluationCsvExportSchema, createEvaluationDashboardSpec, createEvaluationDataManagementPlan, createEvaluationExportApiContract, createEvaluationMetricCatalog, createEvaluationParticipantTaskProtocol, serializeEvaluationRunsCsv } from "./evaluationExportDashboard.js";

const runs = [
  {
    jobId: "job-1",
    datasetTitle: "Dataset, 1",
    condition: "sodpub" as const,
    rows: 10,
    columns: 4,
    qualityBefore: 0.6,
    qualityAfter: 0.9,
    qualityDelta: 0.3,
    metadataBefore: 0.4,
    metadataAfter: 0.8,
    metadataDelta: 0.4,
    acceptedChanges: 5,
    rejectedChanges: 1,
    validationIssuesAfter: 1,
    validationViolationsAfter: 0,
    evidenceArtifactCount: 310,
    verifiedChecksums: 317,
    timeToPublicationSeconds: 120
  }
];

test("creates evaluation dashboard spec", () => {
  const spec = createEvaluationDashboardSpec();
  assert.ok(spec.cards.some((card) => card.id === "mean-quality-delta"));
  assert.ok(spec.charts.some((chart) => chart.id === "quality-delta-by-condition"));
});

test("creates evaluation metric catalog", () => {
  const catalog = createEvaluationMetricCatalog();
  assert.ok(catalog.metrics.some((metric) => metric.id === "qualityDelta"));
  assert.ok(catalog.rule.includes("metric definitions"));
});

test("creates CSV export schema and serializes runs", () => {
  const schema = createEvaluationCsvExportSchema();
  const csv = serializeEvaluationRunsCsv(runs);
  assert.equal(schema.fileName, "dissertation-evaluation-runs.csv");
  assert.ok(csv.startsWith("jobId,datasetTitle"));
  assert.ok(csv.includes('"Dataset, 1"'));
});

test("creates participant task protocol and data management plan", () => {
  const protocol = createEvaluationParticipantTaskProtocol();
  const plan = createEvaluationDataManagementPlan();
  assert.ok(protocol.tasks.some((task) => task.id === "T4"));
  assert.ok(plan.openScienceRule.includes("technical evidence"));
});

test("creates analysis notebook plan and export API contract", () => {
  const plan = createEvaluationAnalysisNotebookPlan();
  const contract = createEvaluationExportApiContract();
  assert.ok(plan.notebooks.some((notebook) => notebook.file.includes("descriptive_statistics")));
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("runs.csv")));
});
