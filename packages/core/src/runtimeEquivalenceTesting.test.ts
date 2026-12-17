import test from "node:test";
import assert from "node:assert/strict";
import { createCiQualityGate, createDeterministicFixtureIndex, createRegressionTestMatrix, createReleaseRegressionChecklist, createRuntimeEquivalenceComparisonTemplate, createRuntimeEquivalenceTestSuite } from "./runtimeEquivalenceTesting.js";

const input = {
  jobId: "job-1",
  title: "Dataset",
  qualityBefore: { technical: 1, completeness: 0.8, consistency: 0.6, metadata: 0.6, overall: 0.75, metrics: {} },
  qualityAfter: { technical: 1, completeness: 0.9, consistency: 0.9, metadata: 0.9, overall: 0.925, metrics: {} },
  validationAfter: { csvwConformant: true, shaclConformant: true, issues: [] }
};

test("creates runtime equivalence test suite", () => {
  const suite = createRuntimeEquivalenceTestSuite(input);
  assert.equal(suite.currentBaseline.qualityDelta, 0.175);
  assert.ok(suite.testCases.some((testCase) => testCase.id === "eq-improved-csv"));
});

test("creates runtime equivalence comparison template", () => {
  const template = createRuntimeEquivalenceComparisonTemplate();
  assert.ok(template.allowedDecisions.includes("equivalent"));
  assert.equal(template.comparisonRecord.decision, "pending");
});

test("creates deterministic fixture index", () => {
  const index = createDeterministicFixtureIndex();
  assert.ok(index.fixtures.some((fixture) => fixture.id === "accidents-sample"));
});

test("creates regression test matrix", () => {
  const matrix = createRegressionTestMatrix();
  assert.ok(matrix.matrix.some((entry) => entry.area === "Worker runtime"));
  assert.ok(matrix.matrix.every((entry) => entry.requiredInCi));
});

test("creates CI quality gate", () => {
  const gate = createCiQualityGate(input);
  assert.equal(gate.passed, true);
  assert.ok(gate.gates.some((item) => item.gate === "runtime-equivalence-plan-present"));
});

test("creates release regression checklist", () => {
  const checklist = createReleaseRegressionChecklist();
  assert.ok(checklist.checklist.some((item) => item.command === "npm test"));
  assert.ok(checklist.releaseRule.includes("Do not publish"));
});
