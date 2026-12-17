import test from "node:test";
import assert from "node:assert/strict";
import { createColumnQualityMatrix, createQualityIssueRegister, createRemediationPlan, createRuleSeverityProfile } from "./dataQuality.js";

const preCheck = {
  encoding: "utf-8",
  delimiter: ",",
  hasBom: false,
  header: ["id", "bad header", "empty"],
  rowCount: 4,
  columnCount: 3,
  malformedRowCount: 0,
  emptyColumnNames: []
};

const profile = {
  rowCount: 4,
  columnCount: 3,
  duplicateRowCount: 1,
  columns: [
    { name: "id", normalizedName: "id", datatype: "integer" as const, missingCount: 0, nonEmptyCount: 4, distinctCount: 4, examples: ["1", "2"] },
    { name: "bad header", normalizedName: "bad_header", datatype: "string" as const, missingCount: 2, nonEmptyCount: 2, distinctCount: 2, examples: ["a", "b"] },
    { name: "empty", normalizedName: "empty", datatype: "empty" as const, missingCount: 4, nonEmptyCount: 0, distinctCount: 0, examples: [] }
  ]
};

const quality = {
  technical: 1,
  completeness: 0.5,
  consistency: 0.5,
  metadata: 0.75,
  overall: 0.688,
  metrics: {}
};

const validation = {
  csvwConformant: false,
  shaclConformant: false,
  issues: [{ severity: "warning" as const, message: "Missing recommended metadata", path: "metadata" }]
};

const suggestions = [
  { id: "s1", rowIndex: null, column: "bad header", oldValue: "bad header", newValue: "bad_header", rule: "header.normalized_snake_case", confidence: 0.98, accepted: true, rationale: "ok" },
  { id: "s2", rowIndex: 1, column: "value", oldValue: "x", newValue: "y", rule: "semantic.value_mapping", confidence: 0.65, accepted: true, rationale: "manual" }
];

test("creates quality issue register", () => {
  const register = createQualityIssueRegister({ preCheck, profile, quality, validation, suggestions });
  assert.ok(register.issueCount >= 4);
  assert.ok(register.issues.some((issue) => issue.dimension === "governance"));
});

test("creates column quality matrix", () => {
  const matrix = createColumnQualityMatrix(profile);
  assert.equal(matrix.columns.length, 3);
  assert.ok(matrix.columns[0].score > matrix.columns[2].score);
});

test("creates remediation plan", () => {
  const register = createQualityIssueRegister({ preCheck, profile, quality, validation, suggestions });
  const plan = createRemediationPlan(register);
  assert.equal(plan.plan.length, register.issueCount);
  assert.ok(plan.plan[0].priority === "high" || plan.plan[0].priority === "medium");
});

test("creates rule severity profile", () => {
  const profile = createRuleSeverityProfile(suggestions);
  assert.equal(profile.rules.length, 2);
  assert.ok(profile.rules.some((rule) => rule.severity === "high"));
});
