import test from "node:test";
import assert from "node:assert/strict";
import { computeQuality } from "./quality.js";
import { createCsvwMetadata } from "./metadata.js";
import { PreCheckResult, DatasetProfile } from "./types.js";

const preCheck: PreCheckResult = {
  encoding: "utf-8",
  delimiter: ",",
  hasBom: false,
  header: ["id", "name"],
  rowCount: 2,
  columnCount: 2,
  malformedRowCount: 0,
  emptyColumnNames: []
};

const profile: DatasetProfile = {
  rowCount: 2,
  columnCount: 2,
  duplicateRowCount: 0,
  columns: [
    { name: "id", normalizedName: "id", datatype: "integer", missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["1", "2"] },
    { name: "name", normalizedName: "name", datatype: "string", missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["A", "B"] }
  ]
};

test("computes bounded quality scores", () => {
  const result = computeQuality(preCheck, profile, { title: "Observed title" });
  assert.ok(result.overall >= 0);
  assert.ok(result.overall <= 1);
  assert.equal(result.technical, 1);
  assert.equal(result.completeness, 1);
  assert.equal(result.metadata, 1 / 8);
});

test("identical observations produce identical scores without a before/after bonus", () => {
  const evidence = { title: "People", description: "Example records" };
  assert.deepEqual(computeQuality(preCheck, profile, evidence), computeQuality(preCheck, profile, evidence));
  assert.equal(computeQuality(preCheck, profile).metadata, 0);
});

test("metadata coverage is measured from matching artifacts and explains missing fields", () => {
  const csvw = createCsvwMetadata("test", profile, preCheck);
  const result = computeQuality(preCheck, profile, { title: "People", description: "Records", csvw });
  assert.equal(result.metadata, 7 / 8);
  assert.equal(result.metrics.metadataChecksPassed, 7);
  assert.deepEqual(result.measurement?.metadataChecks.filter((check) => !check.passed).map((check) => check.id), ["license"]);
  csvw.tableSchema.columns[0].datatype = "string";
  const mismatch = computeQuality(preCheck, profile, { title: "People", description: "Records", csvw });
  assert.equal(mismatch.metadata, 6 / 8);
  assert.equal(mismatch.metrics.dataQuality, result.metrics.dataQuality);
});

test("valid text columns are not penalized merely for being strings", () => {
  const textProfile: DatasetProfile = { ...profile, columns: profile.columns.map((column) => ({ ...column, datatype: "string" })) };
  assert.equal(computeQuality(preCheck, textProfile).consistency, 1);
  assert.equal(computeQuality(preCheck, textProfile).metrics.dataQuality, 1);
});

test("duplicate source headers reduce technical quality", () => {
  const duplicate = { ...preCheck, header: ["name", "name"], duplicateColumnNames: ["name"] };
  assert.ok(computeQuality(duplicate, profile).technical < computeQuality(preCheck, profile).technical);
});
