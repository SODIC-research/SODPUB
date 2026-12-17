import test from "node:test";
import assert from "node:assert/strict";
import { createPilotStudyDossierApiContract, createPilotStudyDossierCiContract, createPilotStudyDossierDecisionPolicy, createPilotStudyDossierExportContract, createPilotStudyDossierInputContract, createPilotStudyDossierLimitationPolicy, createPilotStudyDossierMetricCatalog, createPilotStudyDossierReadinessGate, createPilotStudyDossierRuntimePlan, createPilotStudyDossierSectionCatalog } from "./pilotStudyDossier.js";

test("creates pilot study dossier runtime plan", () => {
  const plan = createPilotStudyDossierRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:study-dossier");
  assert.ok(plan.phases.some((phase) => phase.phase === "section-scaffolding"));
});

test("creates pilot study dossier input contract", () => {
  const contract = createPilotStudyDossierInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-findings-report")));
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-baseline-comparison")));
});

test("creates pilot study dossier section catalog", () => {
  const catalog = createPilotStudyDossierSectionCatalog();
  assert.ok(catalog.sections.some((section) => section.section === "Findings"));
  assert.ok(catalog.sections.some((section) => section.section === "Baseline comparison"));
});

test("creates pilot study dossier metric catalog", () => {
  const catalog = createPilotStudyDossierMetricCatalog();
  assert.ok(catalog.metrics.some((metric) => metric.name === "supportedClaims"));
  assert.ok(catalog.metrics.some((metric) => metric.name === "evidenceArtifactRatio"));
});

test("creates pilot study dossier limitation policy", () => {
  const policy = createPilotStudyDossierLimitationPolicy();
  assert.ok(policy.requiredLimitations.some((limitation) => limitation.includes("psychometrically")));
  assert.ok(policy.requiredLimitations.some((limitation) => limitation.includes("connector mock")));
});

test("creates pilot study dossier export contract", () => {
  const contract = createPilotStudyDossierExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".md")));
  assert.ok(contract.outputs.some((output) => output.endsWith(".csv")));
});

test("creates pilot study dossier decision policy", () => {
  const policy = createPilotStudyDossierDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-study-dossier-ready"));
  assert.ok(policy.readyCriteria.some((criterion) => criterion.includes("readyForBaselineComparison")));
});

test("creates pilot study dossier CI contract", () => {
  const contract = createPilotStudyDossierCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:study-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-study-dossier.json")));
});

test("creates pilot study dossier readiness gate", () => {
  const gate = createPilotStudyDossierReadinessGate();
  assert.equal(gate.readyForPilotStudyDossierUse, true);
  assert.equal(gate.decision, "pilot-study-dossier-executable");
});

test("creates pilot study dossier API contract", () => {
  const contract = createPilotStudyDossierApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-study-dossier")));
});
