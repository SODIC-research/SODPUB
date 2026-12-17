import test from "node:test";
import assert from "node:assert/strict";
import { createControlledVocabularyHintIndex, createDataDictionaryApiContract, createDataDictionaryApprovalState, createDataDictionaryChangeLog, createDataDictionaryChangeTemplate, createDataDictionaryCompletenessReport, createDataDictionaryStewardshipPlan } from "./dataDictionaryStewardship.js";

const profile = {
  rowCount: 2,
  columnCount: 3,
  duplicateRowCount: 0,
  columns: [
    { name: "theme", normalizedName: "theme", datatype: "string" as const, missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["transport"] },
    { name: "license", normalizedName: "license", datatype: "string" as const, missingCount: 0, nonEmptyCount: 2, distinctCount: 1, examples: ["CC-BY"] },
    { name: "date", normalizedName: "date", datatype: "date" as const, missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["2026-01-01"] }
  ]
};

const draft = {
  schemaVersion: "sodpub-data-dictionary-draft-1.30.0",
  generatedAt: "2026-01-01T00:00:00.000Z",
  completionStatus: "draft",
  dictionary: [
    { column: "theme", normalizedName: "theme", datatype: "string", description: "Open data theme.", required: true, reviewed: true },
    { column: "license", normalizedName: "license", datatype: "string", description: "Column 'license' inferred as string. Description should be completed by the data steward.", required: true, reviewed: false }
  ]
};

test("creates stewardship plan", () => {
  const plan = createDataDictionaryStewardshipPlan();
  assert.ok(plan.workflow.some((step) => step.role === "data-steward"));
});

test("creates controlled vocabulary hints", () => {
  const hints = createControlledVocabularyHintIndex(profile);
  assert.ok(hints.hints.some((hint) => hint.column === "theme" && hint.suggestions.length > 0));
  assert.ok(hints.hints.some((hint) => hint.column === "license" && hint.suggestions.length > 0));
});

test("creates completeness report and approval state", () => {
  const report = createDataDictionaryCompletenessReport(draft);
  const state = createDataDictionaryApprovalState(draft);
  assert.equal(report.completeColumns, 1);
  assert.equal(state.state, "steward-review-required");
  assert.ok(state.blockingColumns.includes("license"));
});

test("creates change template and API contract", () => {
  const template = createDataDictionaryChangeTemplate();
  const contract = createDataDictionaryApiContract();
  assert.equal(template.fields.actor, "string");
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("update")));
});

test("creates change log", () => {
  const log = createDataDictionaryChangeLog();
  assert.equal(log.changes.length, 0);
});
