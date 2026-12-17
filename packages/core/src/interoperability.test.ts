import test from "node:test";
import assert from "node:assert/strict";
import { createFairAssessment, createInteroperabilityScore, createSemanticMappingSuggestions } from "./interoperability.js";
import { DatasetProfile, PreCheckResult, QualityReport, ValidationResult } from "./types.js";

const preCheck: PreCheckResult = {
  encoding: "utf-8",
  delimiter: ",",
  hasBom: false,
  header: ["id", "name", "date"],
  rowCount: 2,
  columnCount: 3,
  malformedRowCount: 0,
  emptyColumnNames: []
};

const profile: DatasetProfile = {
  rowCount: 2,
  columnCount: 3,
  duplicateRowCount: 0,
  columns: [
    { name: "id", normalizedName: "id", datatype: "integer", missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["1", "2"] },
    { name: "name", normalizedName: "name", datatype: "string", missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["A", "B"] },
    { name: "date", normalizedName: "date", datatype: "date", missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["2026-01-01", "2026-01-02"] }
  ]
};

const quality: QualityReport = {
  technical: 1,
  completeness: 1,
  consistency: 1,
  metadata: 0.8,
  overall: 0.95,
  metrics: {}
};

const validation: ValidationResult = {
  csvwConformant: true,
  shaclConformant: true,
  issues: []
};

test("creates bounded interoperability score", () => {
  const result = createInteroperabilityScore({ preCheck, profile, quality, validation, reviewedSuggestions: [] });
  assert.ok(result.score >= 0);
  assert.ok(result.score <= 1);
  assert.equal(result.dimensions.stableIdentifiers, true);
});

test("creates FAIR assessment dimensions", () => {
  const result = createFairAssessment({ profile, quality, validation });
  assert.ok(result.findable.score >= 0);
  assert.ok(result.interoperable.score <= 1);
});

test("suggests semantic mappings for known columns", () => {
  const result = createSemanticMappingSuggestions(profile);
  assert.equal(result.mappings[0].candidatePredicate, "dcterms:identifier");
});
