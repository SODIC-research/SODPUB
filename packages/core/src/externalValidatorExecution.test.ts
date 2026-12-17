import test from "node:test";
import assert from "node:assert/strict";
import { createExternalValidatorCiRecipe, createExternalValidatorCommandAvailability, createExternalValidatorExecutionApiContract, createExternalValidatorExecutionProfile, createExternalValidatorExecutionSummary, createExternalValidatorNormalizedIssues, normalizeExternalValidatorIssues } from "./externalValidatorExecution.js";

const validators = [
  {
    id: "shacl-dcat",
    label: "SHACL validator for DCAT",
    commandTemplate: "pyshacl -s shapes/dcat-shapes.ttl -f json metadata/dcat.ttl",
    rawOutputPath: "validation/external-validator-raw/shacl-dcat.json"
  }
];

const results = {
  dryRun: false,
  enabled: true,
  executionState: "executed",
  results: [
    {
      id: "shacl-dcat",
      label: "SHACL validator for DCAT",
      command: "pyshacl -s shapes/dcat-shapes.ttl -f json metadata/dcat.ttl",
      executed: true,
      exitCode: 1,
      rawOutputPath: "validation/external-validator-raw/shacl-dcat.json",
      error: "Validation Failure"
    }
  ]
};

test("creates external validator execution profile", () => {
  const profile = createExternalValidatorExecutionProfile(validators);
  assert.equal(profile.validators[0].command, "pyshacl");
  assert.ok(profile.safetyRules.some((rule) => rule.includes("never executed")));
});

test("creates external validator command availability", () => {
  const availability = createExternalValidatorCommandAvailability(validators, { "shacl-dcat": { available: true, resolvedCommand: "/usr/bin/pyshacl" } });
  assert.equal(availability.allAvailable, true);
  assert.equal(availability.validators[0].available, true);
});

test("normalizes external validator issues", () => {
  const issues = normalizeExternalValidatorIssues(results, { "shacl-dcat": "Violation: missing dcat:Dataset" });
  assert.equal(issues.length, 1);
  assert.equal(issues[0].severity, "violation");
});

test("creates normalized issues artifact", () => {
  const artifact = createExternalValidatorNormalizedIssues(results);
  assert.equal(artifact.issueCount, 1);
  assert.equal(artifact.issues[0].validatorId, "shacl-dcat");
});

test("creates external validator execution summary", () => {
  const summary = createExternalValidatorExecutionSummary(results);
  assert.equal(summary.executed, 1);
  assert.equal(summary.failed, 1);
  assert.equal(summary.productionGate, "not-passed");
});

test("creates CI recipe and API contract", () => {
  const recipe = createExternalValidatorCiRecipe();
  const contract = createExternalValidatorExecutionApiContract();
  assert.ok(recipe.dockerfileSketch.some((line) => line.includes("pyshacl")));
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("validators/run")));
});
