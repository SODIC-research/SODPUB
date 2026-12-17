import test from "node:test";
import assert from "node:assert/strict";
import { createAutomationDecisionMatrix, createRuleExecutionTrace, createRuleExplainabilityReport, createRulePluginContract, createRuleRegistry } from "./ruleEngine.js";

const suggestions = [
  {
    id: "s1",
    rowIndex: null,
    column: "Accident Date",
    oldValue: "Accident Date",
    newValue: "accident_date",
    rule: "header.normalized_snake_case",
    confidence: 0.98,
    accepted: true,
    rationale: "ok"
  },
  {
    id: "s2",
    rowIndex: 0,
    column: "date",
    oldValue: "31.01.2026",
    newValue: "2026-01-31",
    rule: "value.normalize_iso_date",
    confidence: 0.9,
    accepted: true,
    rationale: "ok"
  },
  {
    id: "s3",
    rowIndex: 1,
    column: "category",
    oldValue: "transport",
    newValue: "TRAN",
    rule: "semantic.value_mapping",
    confidence: 0.65,
    accepted: false,
    rationale: "insufficient evidence"
  }
];

test("creates rule registry", () => {
  const registry = createRuleRegistry();
  assert.ok(registry.ruleCount >= 5);
  assert.ok(registry.rules.some((rule) => rule.ruleId === "value.normalize_iso_date"));
});

test("creates rule execution trace", () => {
  const trace = createRuleExecutionTrace(suggestions);
  assert.equal(trace.suggestionCount, 3);
  assert.equal(trace.executions[2].severity, "high");
});

test("creates rule explainability report", () => {
  const report = createRuleExplainabilityReport(suggestions);
  assert.equal(report.rules.length, 3);
  assert.ok(report.rules.some((rule) => rule.ruleId === "semantic.value_mapping" && rule.rejectedChanges === 1));
});

test("creates automation decision matrix", () => {
  const matrix = createAutomationDecisionMatrix(suggestions);
  assert.equal(matrix.totalSuggestions, 3);
  assert.ok(matrix.humanReviewRequired >= 2);
});

test("creates rule plugin contract", () => {
  const contract = createRulePluginContract();
  assert.ok(contract.pluginInterface.requiredFields.includes("evaluate(parsedCsv, profile)"));
  assert.ok(contract.safetyRequirements.length >= 3);
});
