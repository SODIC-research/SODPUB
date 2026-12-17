import test from "node:test";
import assert from "node:assert/strict";
import { generateSuggestions } from "./suggestions.js";

const parsed = {
  delimiter: ",",
  header: ["AGS", "amount", "missing", "date_time"],
  records: [
    { AGS: "14511", amount: "1.234,56", missing: "n/a", date_time: "2026-01-31T10:15:00" }
  ],
  rows: [["AGS", "amount", "missing", "date_time"], ["14511", "1.234,56", "n/a", "2026-01-31T10:15:00"]],
  raw: "",
  hasBom: false
};

const profile = {
  rowCount: 1,
  columnCount: 4,
  duplicateRowCount: 0,
  columns: [
    { name: "AGS", normalizedName: "ags", datatype: "string" as const, missingCount: 0, nonEmptyCount: 1, distinctCount: 1, examples: ["14511"] },
    { name: "amount", normalizedName: "amount", datatype: "decimal" as const, missingCount: 0, nonEmptyCount: 1, distinctCount: 1, examples: ["1.234,56"] },
    { name: "missing", normalizedName: "missing", datatype: "string" as const, missingCount: 0, nonEmptyCount: 1, distinctCount: 1, examples: ["n/a"] },
    { name: "date_time", normalizedName: "date_time", datatype: "date" as const, missingCount: 0, nonEmptyCount: 1, distinctCount: 1, examples: ["2026-01-31T10:15:00"] }
  ]
};

test("generates advanced normalization suggestions", () => {
  const suggestions = generateSuggestions(parsed, profile);
  assert.ok(suggestions.some((suggestion) => suggestion.rule === "value.normalize_ags_code" && suggestion.newValue === "00014511"));
  assert.ok(suggestions.some((suggestion) => suggestion.rule === "value.normalize_german_thousands_decimal" && suggestion.newValue === "1234.56"));
  assert.ok(suggestions.some((suggestion) => suggestion.rule === "value.normalize_missing_marker" && suggestion.newValue === ""));
  assert.ok(suggestions.some((suggestion) => suggestion.rule === "value.normalize_datetime_to_date" && suggestion.newValue === "2026-01-31"));
});
