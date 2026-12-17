import test from "node:test";
import assert from "node:assert/strict";
import { createDictionaryEditFormSchema, createPublicationMetadataEditFormSchema, createStewardEditSessionTemplate, createStewardEditValidationRules, createStewardWorkbenchApiContract, createStewardWorkbenchAuditTemplate, createStewardWorkbenchReadiness, createStewardWorkbenchState } from "./stewardWorkbench.js";

const input = {
  jobId: "job-1",
  dictionaryCompleteness: 0.6,
  metadataCompleteness: 0.8,
  metadataReady: false,
  dictionaryReady: false,
  dictionaryBlockingColumns: ["name"],
  metadataBlockingFields: ["license"]
};

test("creates steward workbench state", () => {
  const state = createStewardWorkbenchState(input);
  assert.equal(state.state, "steward-action-required");
  assert.equal(state.currentFocus, "publication-metadata");
});

test("creates dictionary and publication metadata form schemas", () => {
  const dictionary = createDictionaryEditFormSchema();
  const metadata = createPublicationMetadataEditFormSchema();
  assert.ok(dictionary.fields.some((field) => field.field === "description" && field.required));
  assert.ok(metadata.fields.some((field) => field.field === "license" && field.required));
});

test("creates steward edit validation rules and session template", () => {
  const rules = createStewardEditValidationRules();
  const session = createStewardEditSessionTemplate();
  assert.ok(rules.rules.some((rule) => rule.id === "actor-required"));
  assert.equal(session.session.outcome, "open|completed|abandoned");
});

test("creates steward workbench readiness", () => {
  const readiness = createStewardWorkbenchReadiness(input);
  assert.equal(readiness.ready, true);
});

test("creates steward workbench API contract and audit template", () => {
  const contract = createStewardWorkbenchApiContract();
  const audit = createStewardWorkbenchAuditTemplate();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("steward-workbench")));
  assert.ok(audit.events.some((event) => event.eventType === "publication_metadata.updated"));
});
