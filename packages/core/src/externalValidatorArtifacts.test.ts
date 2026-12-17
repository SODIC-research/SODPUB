import test from "node:test";
import assert from "node:assert/strict";
import { createExternalValidatorAdapterStatus, createExternalValidatorNormalizationMap, createExternalValidatorRawReadme, createExternalValidatorReadiness, createExternalValidatorResultsPlaceholder, createExternalValidatorRunPlan } from "./externalValidatorArtifacts.js";

const input = {
  jobId: "job-1",
  qualityAfter: { technical: 1, completeness: 1, consistency: 1, metadata: 0.9, overall: 0.975, metrics: {} },
  validationAfter: { csvwConformant: true, shaclConformant: true, issues: [] }
};

test("creates external validator run plan", () => {
  const plan = createExternalValidatorRunPlan(input);
  assert.equal(plan.defaultMode, "dry-run");
  assert.ok(plan.validators.some((validator) => validator.id === "shacl-dcat-ap-de"));
});

test("creates external validator readiness", () => {
  const readiness = createExternalValidatorReadiness(input);
  assert.equal(readiness.readyForExternalValidators, true);
  assert.ok(readiness.checks.some((check) => check.check === "external-validator-run-plan-generated"));
});

test("creates external validator results placeholder", () => {
  const placeholder = createExternalValidatorResultsPlaceholder();
  assert.equal(placeholder.executionState, "not-executed");
  assert.equal(placeholder.conforms, null);
});

test("creates normalization map", () => {
  const map = createExternalValidatorNormalizationMap();
  assert.ok(map.mappings.some((mapping) => mapping.validator === "pySHACL"));
});

test("creates adapter status and raw readme", () => {
  const status = createExternalValidatorAdapterStatus();
  const readme = createExternalValidatorRawReadme();
  assert.ok(status.adapters.some((adapter) => adapter.validator === "DCAT-AP.de"));
  assert.ok(readme.includes("External Validator Raw Outputs"));
});
