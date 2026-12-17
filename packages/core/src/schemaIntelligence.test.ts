import test from "node:test";
import assert from "node:assert/strict";
import { createColumnConstraintProfile, createForeignKeyCandidateHints, createPrimaryKeyCandidates, createSchemaDriftPolicy, createSchemaValidationPlan } from "./schemaIntelligence.js";

const profile = {
  rowCount: 3,
  columnCount: 4,
  duplicateRowCount: 0,
  columns: [
    { name: "id", normalizedName: "id", datatype: "integer" as const, missingCount: 0, nonEmptyCount: 3, distinctCount: 3, examples: ["1", "2", "3"] },
    { name: "municipality_code", normalizedName: "municipality_code", datatype: "string" as const, missingCount: 0, nonEmptyCount: 3, distinctCount: 2, examples: ["14511", "14512"] },
    { name: "amount", normalizedName: "amount", datatype: "decimal" as const, missingCount: 1, nonEmptyCount: 2, distinctCount: 2, examples: ["1.5", "2.5"] },
    { name: "note", normalizedName: "note", datatype: "string" as const, missingCount: 2, nonEmptyCount: 1, distinctCount: 1, examples: ["x"] }
  ]
};

test("creates primary key candidates", () => {
  const candidates = createPrimaryKeyCandidates(profile);
  assert.equal(candidates.candidates[0].column, "id");
  assert.equal(candidates.candidates[0].recommended, true);
});

test("creates column constraint profile", () => {
  const constraints = createColumnConstraintProfile(profile);
  assert.equal(constraints.constraints.length, 4);
  assert.equal(constraints.constraints[0].required, true);
  assert.equal(constraints.constraints[2].nullable, true);
});

test("creates schema drift policy", () => {
  const policy = createSchemaDriftPolicy(profile);
  assert.equal(policy.policy.missingRequiredColumns, "block-publication");
  assert.equal(policy.baselineSchema.length, 4);
});

test("creates schema validation plan", () => {
  const plan = createSchemaValidationPlan(profile);
  assert.ok(plan.validationSteps.length >= 4);
  assert.ok(plan.recommendedPrimaryKeys.some((candidate) => candidate.column === "id"));
});

test("creates foreign key candidate hints", () => {
  const hints = createForeignKeyCandidateHints(profile);
  assert.ok(hints.hints.some((hint) => hint.column === "municipality_code"));
});
