import test from "node:test";
import assert from "node:assert/strict";
import { createDcatFieldEditorSchema, createMetadataApiContract, createMetadataApprovalState, createMetadataChangeLog, createMetadataChangeTemplate, createMetadataCompletenessReport, createMetadataStewardshipPlan, createPublicationMetadataDraft } from "./metadataStewardship.js";

test("creates publication metadata draft", () => {
  const draft = createPublicationMetadataDraft({ jobId: "job-1", title: "Dataset", description: "Description" });
  assert.equal(draft.jobId, "job-1");
  assert.equal(draft.reviewed, false);
});

test("creates metadata stewardship plan and editor schema", () => {
  const plan = createMetadataStewardshipPlan();
  const schema = createDcatFieldEditorSchema();
  assert.ok(plan.workflow.some((step) => step.role === "data-steward"));
  assert.ok(schema.fields.some((field) => field.field === "license" && field.required));
});

test("creates metadata completeness report and approval state", () => {
  const draft = createPublicationMetadataDraft({ jobId: "job-1", title: "Dataset", description: "Description" });
  const report = createMetadataCompletenessReport(draft);
  const state = createMetadataApprovalState(draft);
  assert.ok(report.missingRequiredFields.includes("license"));
  assert.equal(state.state, "metadata-steward-review-required");
});

test("complete reviewed metadata needs a current successful official validation", () => {
  const draft = {
    ...createPublicationMetadataDraft({ jobId: "job-1", title: "Dataset", description: "Description" }),
    license: "CC-BY-4.0",
    reviewed: true
  };
  const state = createMetadataApprovalState(draft);
  assert.equal(state.readyForHarvesting, false);
  assert.equal(createMetadataApprovalState(draft, { status: "completed", current: true, conforms: true }).readyForHarvesting, true);
  for (const validation of [
    { status: "not-run", current: false, conforms: false },
    { status: "stale", current: false, conforms: true },
    { status: "error", current: false, conforms: false },
    { status: "completed", current: true, conforms: false }
  ]) assert.equal(createMetadataApprovalState(draft, validation).readyForHarvesting, false);
  assert.equal(createMetadataApprovalState({ ...draft, reviewed: false }, { status: "completed", current: true, conforms: true }).readyForHarvesting, false);
});

test("creates metadata change template, log, and API contract", () => {
  const template = createMetadataChangeTemplate();
  const log = createMetadataChangeLog();
  const contract = createMetadataApiContract();
  assert.equal(template.fields.actor, "string");
  assert.equal(log.changes.length, 0);
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("update")));
});
