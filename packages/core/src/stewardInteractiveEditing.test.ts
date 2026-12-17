import test from "node:test";
import assert from "node:assert/strict";
import { createStewardEditImpactPreview, createStewardFormDefaultValues, createStewardFormSubmissionContract, createStewardInlineValidationReport, createStewardInteractiveApiContract, createStewardInteractiveEditPlan, createStewardInteractiveUiState } from "./stewardInteractiveEditing.js";

const input = {
  jobId: "job-1",
  dictionaryColumns: ["name", "date"],
  metadataFields: ["license", "publisher"],
  dictionaryReady: false,
  metadataReady: false
};

test("creates steward interactive edit plan", () => {
  const plan = createStewardInteractiveEditPlan(input);
  assert.equal(plan.editingTargets.length, 2);
  assert.equal(plan.recommendedOrder[0], "publication-metadata");
});

test("creates steward form default values", () => {
  const defaults = createStewardFormDefaultValues();
  assert.equal(defaults.publicationMetadata.license, "CC-BY-4.0");
  assert.equal(defaults.dictionary.reviewed, true);
});

test("creates steward form submission contract", () => {
  const contract = createStewardFormSubmissionContract();
  assert.ok(contract.submissions.some((submission) => submission.id === "dictionary-entry"));
  assert.ok(contract.submissions.every((submission) => submission.postAction === "mark-package-stale"));
});

test("creates steward edit impact preview", () => {
  const preview = createStewardEditImpactPreview(input);
  assert.equal(preview.currentBlockingState.metadataBlockingFields.length, 2);
});

test("creates steward inline validation report", () => {
  const report = createStewardInlineValidationReport({ actor: "", rationale: "", description: "", license: "" });
  assert.equal(report.valid, false);
  assert.equal(report.issues.length, 4);
});

test("creates steward interactive UI state and API contract", () => {
  const state = createStewardInteractiveUiState(input);
  const contract = createStewardInteractiveApiContract();
  assert.equal(state.selectedDictionaryColumn, "name");
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("publication-metadata/update")));
});
