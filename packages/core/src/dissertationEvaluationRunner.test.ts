import test from "node:test";
import assert from "node:assert/strict";
import { createBatchEvaluationAggregationPlan, createConditionComparisonTemplate, createDescriptiveStatisticsTemplate, createDissertationEvaluationAggregation, createDissertationEvaluationApiContract, createDissertationStudyProtocol, createEvaluationRunRecordSchema, createValidityThreatRegister } from "./dissertationEvaluationRunner.js";

const runs = [
  {
    jobId: "job-1",
    datasetTitle: "Dataset 1",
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
    evidenceArtifactCount: 267,
    verifiedChecksums: 274,
    timeToPublicationSeconds: 120
  },
  {
    jobId: "job-2",
    datasetTitle: "Dataset 2",
    condition: "sodpub" as const,
    rows: 20,
    columns: 5,
    qualityBefore: 0.7,
    qualityAfter: 0.95,
    qualityDelta: 0.25,
    metadataBefore: 0.5,
    metadataAfter: 0.9,
    metadataDelta: 0.4,
    acceptedChanges: 8,
    rejectedChanges: 2,
    validationIssuesAfter: 0,
    validationViolationsAfter: 0,
    evidenceArtifactCount: 267,
    verifiedChecksums: 274,
    timeToPublicationSeconds: 180
  }
];

test("creates dissertation study protocol", () => {
  const protocol = createDissertationStudyProtocol();
  assert.ok(protocol.researchQuestions.some((question) => question.id === "RQ1"));
  assert.ok(protocol.primaryMeasures.includes("qualityDelta"));
});

test("creates run record schema and comparison template", () => {
  const schema = createEvaluationRunRecordSchema();
  const template = createConditionComparisonTemplate();
  assert.equal(schema.fields.jobId, "string");
  assert.ok(template.conditions.some((condition) => condition.condition === "sodpub"));
});

test("creates aggregation plan, statistics template, validity register, and API contract", () => {
  const plan = createBatchEvaluationAggregationPlan();
  const stats = createDescriptiveStatisticsTemplate();
  const validity = createValidityThreatRegister();
  const contract = createDissertationEvaluationApiContract();
  assert.ok(plan.groupingKeys.includes("condition"));
  assert.ok(stats.metrics.includes("qualityDelta"));
  assert.ok(validity.threats.some((threat) => threat.category === "construct validity"));
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path === "/api/evaluation/aggregate"));
});

test("aggregates dissertation evaluation records", () => {
  const aggregate = createDissertationEvaluationAggregation(runs);
  assert.equal(aggregate.runCount, 2);
  assert.equal(aggregate.conditions[0].condition, "sodpub");
  const qualityDelta = aggregate.overall.find((metric) => metric.metric === "qualityDelta");
  assert.equal(qualityDelta?.mean, 0.275);
  assert.equal(qualityDelta?.median, 0.275);
});

test("does not pool legacy and corrected quality scores", () => {
  assert.throws(() => createDissertationEvaluationAggregation([
    runs[0], { ...runs[1], qualityMethodologyVersion: "sodpub-quality-2" }
  ]), /different quality methodology versions/);
  const aggregate = createDissertationEvaluationAggregation(runs.map((run) => ({ ...run, qualityMethodologyVersion: "sodpub-quality-2" })));
  assert.equal(aggregate.qualityMethodologyVersion, "sodpub-quality-2");
});
