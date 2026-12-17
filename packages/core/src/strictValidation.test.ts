import test from "node:test";
import assert from "node:assert/strict";
import { createExternalValidatorContract, createProfileValidationSummary, createStrictValidationGate, createStrictValidationPolicy, createValidatorCommandTemplates } from "./strictValidation.js";

const preCheck = { encoding: "utf-8", delimiter: ",", hasBom: false, header: ["id"], rowCount: 1, columnCount: 1, malformedRowCount: 0, emptyColumnNames: [] };
const profile = { rowCount: 1, columnCount: 1, duplicateRowCount: 0, columns: [{ name: "id", normalizedName: "id", datatype: "integer" as const, missingCount: 0, nonEmptyCount: 1, distinctCount: 1, examples: ["1"] }] };
const qualityAfter = { technical: 1, completeness: 1, consistency: 1, metadata: 0.9, overall: 0.975, metrics: {} };
const validationAfter = { csvwConformant: true, shaclConformant: true, issues: [] };

test("creates strict validation policy", () => {
  const policy = createStrictValidationPolicy();
  assert.ok(policy.validators.some((validator) => validator.validator === "DCAT-AP.de"));
});

test("creates external validator contract", () => {
  const contract = createExternalValidatorContract();
  assert.ok(contract.inputContract.files.some((file) => file.key === "dcatApDe"));
  assert.equal(contract.importLocation, "validation/external-validator-results.json");
});

test("creates profile validation summary", () => {
  const summary = createProfileValidationSummary({ preCheck, profile, qualityAfter, validationAfter });
  assert.equal(summary.ready, true);
  assert.ok(summary.profiles.some((item) => item.profile === "CSVW"));
});

test("creates strict validation gate", () => {
  const gate = createStrictValidationGate({ validationAfter, profileValidationReady: true, externalValidatorResultsAvailable: true });
  assert.equal(gate.passedForProductionPublication, true);
});

test("creates validator command templates", () => {
  const templates = createValidatorCommandTemplates();
  assert.ok(templates.commands.some((command) => command.validator === "pySHACL"));
});
