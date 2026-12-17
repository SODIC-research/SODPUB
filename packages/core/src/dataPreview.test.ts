import test from "node:test";
import assert from "node:assert/strict";
import { createColumnIssueIndex, createColumnProfileIndex, createDataDictionaryDraft, createDataPreviewSample, createPreviewApiContract, createTransformationPreview } from "./dataPreview.js";

const original = {
  delimiter: ",",
  header: ["Date", "Value"],
  records: [
    { Date: "01.01.2026", Value: "1.234,56" },
    { Date: "02.01.2026", Value: "" }
  ],
  rows: [],
  raw: "",
  hasBom: false
};

const improved = {
  delimiter: ",",
  header: ["date", "value"],
  records: [
    { date: "2026-01-01", value: "1234.56" },
    { date: "2026-01-02", value: "" }
  ],
  rows: [],
  raw: "",
  hasBom: false
};

const profileBefore = {
  rowCount: 2,
  columnCount: 2,
  duplicateRowCount: 0,
  columns: [
    { name: "Date", normalizedName: "date", datatype: "date" as const, missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["01.01.2026"] },
    { name: "Value", normalizedName: "value", datatype: "decimal" as const, missingCount: 1, nonEmptyCount: 1, distinctCount: 1, examples: ["1.234,56"] }
  ]
};

const profileAfter = {
  rowCount: 2,
  columnCount: 2,
  duplicateRowCount: 0,
  columns: [
    { name: "date", normalizedName: "date", datatype: "date" as const, missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["2026-01-01"] },
    { name: "value", normalizedName: "value", datatype: "decimal" as const, missingCount: 1, nonEmptyCount: 1, distinctCount: 1, examples: ["1234.56"] }
  ]
};

const input = {
  original,
  improved,
  profileBefore,
  profileAfter,
  validationAfter: {
    csvwConformant: true,
    shaclConformant: true,
    issues: [{ severity: "warning" as const, message: "Value has missing values", path: "value" }]
  },
  reviewedSuggestions: [
    { id: "s1", rowIndex: null, column: "Date", oldValue: "Date", newValue: "date", rule: "header.normalized_snake_case", confidence: 0.99, accepted: true },
    { id: "s2", rowIndex: 0, column: "Value", oldValue: "1.234,56", newValue: "1234.56", rule: "value.normalize_german_thousands_decimal", confidence: 0.86, accepted: true }
  ]
};

test("creates data preview sample", () => {
  const preview = createDataPreviewSample(input, 1);
  assert.equal(preview.original.rows.length, 1);
  assert.equal(preview.improved.header[0], "date");
});

test("creates column profile index", () => {
  const index = createColumnProfileIndex(input);
  assert.ok(index.columns.some((column) => column.name === "value" && column.before?.name === "Value"));
});

test("creates transformation preview", () => {
  const preview = createTransformationPreview(input);
  assert.equal(preview.totalAcceptedChanges, 2);
  assert.ok(preview.shownChanges.some((change) => change.rule === "value.normalize_german_thousands_decimal"));
});

test("creates data dictionary draft", () => {
  const dictionary = createDataDictionaryDraft(input);
  assert.equal(dictionary.completionStatus, "draft");
  assert.ok(dictionary.dictionary.some((item) => item.column === "date"));
});

test("creates column issue index", () => {
  const issues = createColumnIssueIndex(input);
  assert.ok(issues.columns.some((column) => column.column === "value" && column.issueCount >= 1));
});

test("creates preview API contract", () => {
  const contract = createPreviewApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path === "/api/jobs/:jobId/preview"));
});
