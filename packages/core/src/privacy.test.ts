import test from "node:test";
import assert from "node:assert/strict";
import { createAccessControlPolicy, createDataMinimizationChecklist, createDisclosureRiskRegister, createPrivacyRiskAssessment, createRedactionSuggestionPlan } from "./privacy.js";

const profile = {
  rowCount: 10,
  columnCount: 4,
  duplicateRowCount: 0,
  columns: [
    { name: "id", normalizedName: "id", datatype: "integer" as const, missingCount: 0, nonEmptyCount: 10, distinctCount: 10, examples: ["1", "2"] },
    { name: "email", normalizedName: "email", datatype: "string" as const, missingCount: 0, nonEmptyCount: 10, distinctCount: 10, examples: ["a@example.org"] },
    { name: "health_status", normalizedName: "health_status", datatype: "string" as const, missingCount: 0, nonEmptyCount: 10, distinctCount: 3, examples: ["x"] },
    { name: "district", normalizedName: "district", datatype: "string" as const, missingCount: 0, nonEmptyCount: 10, distinctCount: 2, examples: ["north"] }
  ]
};

const suggestions = [
  { id: "s1", rowIndex: 0, column: "email", oldValue: " A@example.org ", newValue: "A@example.org", rule: "value.trim_whitespace", confidence: 0.99, accepted: true }
];

test("creates privacy risk assessment", () => {
  const assessment = createPrivacyRiskAssessment(profile);
  assert.equal(assessment.overallRisk, "high");
  assert.ok(assessment.highRiskColumns >= 1);
  assert.ok(assessment.mediumRiskColumns >= 1);
});

test("creates disclosure risk register", () => {
  const register = createDisclosureRiskRegister(profile);
  assert.ok(register.riskCount >= 2);
  assert.ok(register.risks.some((risk) => risk.column === "email"));
});

test("creates data minimization checklist", () => {
  const checklist = createDataMinimizationChecklist(profile);
  assert.equal(checklist.checklist.length, 4);
  assert.ok(checklist.checklist.some((item) => item.column === "health_status" && item.privacyRisk === "high"));
});

test("creates access control policy", () => {
  const assessment = createPrivacyRiskAssessment(profile);
  const policy = createAccessControlPolicy(assessment);
  assert.equal(policy.publicationGate, "blocked-until-human-privacy-review");
  assert.ok(policy.roles.some((role) => role.role === "privacy-reviewer"));
});

test("creates redaction suggestion plan", () => {
  const plan = createRedactionSuggestionPlan(profile, suggestions);
  assert.ok(plan.riskyColumns.includes("email"));
  assert.ok(plan.interactionWithTransformationRules.some((item) => item.suggestionId === "s1"));
});
