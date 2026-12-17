import test from "node:test";
import assert from "node:assert/strict";
import { createAutomationScriptIndex, createBatchEvaluationCommandContract, createCliApiContract, createCliCommandCatalog, createCliOutputSchema, createCommandReadinessGate, createEnvironmentDiagnosticsPlan, createPackageValidationCommandContract, createResearcherCommandCookbook } from "./researcherCli.js";

test("creates CLI command catalog", () => {
  const catalog = createCliCommandCatalog();
  assert.ok(catalog.commands.some((command) => command.id === "doctor"));
  assert.ok(catalog.commands.some((command) => command.id === "validate-package"));
});

test("creates researcher command cookbook", () => {
  const cookbook = createResearcherCommandCookbook();
  assert.ok(cookbook.recipes.some((recipe) => recipe.id === "first-local-demo"));
  assert.ok(cookbook.recipes.some((recipe) => recipe.commands.includes("npm run validate:demo")));
});

test("creates automation script index and diagnostics plan", () => {
  const index = createAutomationScriptIndex();
  const diagnostics = createEnvironmentDiagnosticsPlan();
  assert.ok(index.scripts.some((script) => script.script === "npm run doctor"));
  assert.ok(diagnostics.checks.some((check) => check.id === "node-version"));
});

test("creates command contracts", () => {
  const validation = createPackageValidationCommandContract();
  const batch = createBatchEvaluationCommandContract();
  assert.ok(validation.exitCodes.some((exitCode) => exitCode.code === 0));
  assert.ok(batch.outputFiles.includes("batch-evaluation-summary.csv"));
});

test("creates CLI output schema and readiness gate", () => {
  const schema = createCliOutputSchema();
  const gate = createCommandReadinessGate();
  assert.ok(schema.outputs.some((output) => output.commandId === "doctor"));
  assert.equal(gate.passed, true);
});

test("creates CLI API contract", () => {
  const contract = createCliApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path === "/api/cli/commands"));
});
