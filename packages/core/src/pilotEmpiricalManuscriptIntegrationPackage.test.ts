import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalManuscriptIntegrationPackageApiContract, createPilotEmpiricalManuscriptIntegrationPackageCiContract, createPilotEmpiricalManuscriptIntegrationPackageDecisionPolicy, createPilotEmpiricalManuscriptIntegrationPackageExportContract, createPilotEmpiricalManuscriptIntegrationPackageInputContract, createPilotEmpiricalManuscriptIntegrationPackageOverclaimContract, createPilotEmpiricalManuscriptIntegrationPackageReadinessGate, createPilotEmpiricalManuscriptIntegrationPackageRuntimePlan, createPilotEmpiricalManuscriptIntegrationPackageSectionContract, createPilotEmpiricalManuscriptIntegrationPackageSupplementMapContract } from "./pilotEmpiricalManuscriptIntegrationPackage.js";

test("creates pilot empirical manuscript integration runtime plan", () => {
  const plan = createPilotEmpiricalManuscriptIntegrationPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-manuscript-integration-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "results-integration"));
});

test("creates pilot empirical manuscript integration input contract", () => {
  const contract = createPilotEmpiricalManuscriptIntegrationPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-data-availability-statement.md")));
  assert.ok(contract.rule.includes("data availability and result reporting"));
});

test("creates pilot empirical manuscript integration section contract", () => {
  const contract = createPilotEmpiricalManuscriptIntegrationPackageSectionContract();
  assert.ok(contract.sections.includes("Results: empirical pilot observations"));
  assert.ok(contract.rule.includes("pilot-observation boundary"));
});

test("creates pilot empirical manuscript integration supplement map contract", () => {
  const contract = createPilotEmpiricalManuscriptIntegrationPackageSupplementMapContract();
  assert.ok(contract.manuscriptTargets.includes("Table 1"));
  assert.ok(contract.requiredArtifacts.includes("claims guard"));
});

test("creates pilot empirical manuscript integration overclaim contract", () => {
  const contract = createPilotEmpiricalManuscriptIntegrationPackageOverclaimContract();
  assert.ok(contract.allowedWording.includes("descriptive pilot observation"));
  assert.ok(contract.forbiddenWording.includes("production-ready"));
});

test("creates pilot empirical manuscript integration export contract", () => {
  const contract = createPilotEmpiricalManuscriptIntegrationPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-empirical-manuscript-results-section.md")));
  assert.ok(contract.csvFiles.includes("pilot-empirical-tables-and-supplements-map.csv"));
});

test("creates pilot empirical manuscript integration decision policy", () => {
  const policy = createPilotEmpiricalManuscriptIntegrationPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-manuscript-integration-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("venue-specific formatting"));
});

test("creates pilot empirical manuscript integration CI contract", () => {
  const contract = createPilotEmpiricalManuscriptIntegrationPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-manuscript-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("methods-data-availability")));
});

test("creates pilot empirical manuscript integration readiness gate", () => {
  const gate = createPilotEmpiricalManuscriptIntegrationPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalManuscriptIntegrationPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-manuscript-integration-package-executable");
});

test("creates pilot empirical manuscript integration API contract", () => {
  const contract = createPilotEmpiricalManuscriptIntegrationPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-manuscript-integration-package")));
});
