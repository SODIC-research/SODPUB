import test from "node:test";
import assert from "node:assert/strict";
import { createPilotManuscriptPackageApiContract, createPilotManuscriptPackageAppendixContract, createPilotManuscriptPackageCiContract, createPilotManuscriptPackageClaimCatalog, createPilotManuscriptPackageDecisionPolicy, createPilotManuscriptPackageExportContract, createPilotManuscriptPackageInputContract, createPilotManuscriptPackageReadinessGate, createPilotManuscriptPackageRuntimePlan, createPilotManuscriptPackageSectionCatalog } from "./pilotManuscriptPackage.js";

test("creates pilot manuscript package runtime plan", () => {
  const plan = createPilotManuscriptPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:manuscript-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "section-drafting"));
});

test("creates pilot manuscript package input contract", () => {
  const contract = createPilotManuscriptPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-study-dossier")));
  assert.ok(contract.rule.includes("manuscript drafting"));
});

test("creates pilot manuscript package section catalog", () => {
  const catalog = createPilotManuscriptPackageSectionCatalog();
  assert.ok(catalog.sections.some((section) => section.section === "Evaluation design"));
  assert.ok(catalog.sections.some((section) => section.section === "Baseline comparison"));
});

test("creates pilot manuscript package claim catalog", () => {
  const catalog = createPilotManuscriptPackageClaimCatalog();
  assert.ok(catalog.claims.some((claim) => claim.type === "auditability"));
  assert.ok(catalog.statusValues.includes("draft-supported-with-limitation"));
});

test("creates pilot manuscript package appendix contract", () => {
  const contract = createPilotManuscriptPackageAppendixContract();
  assert.ok(contract.appendixArtifacts.includes("pilot-study-dossier.json"));
  assert.ok(contract.rule.includes("reproducibility"));
});

test("creates pilot manuscript package export contract", () => {
  const contract = createPilotManuscriptPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".md")));
  assert.ok(contract.csvColumns.includes("draft"));
});

test("creates pilot manuscript package decision policy", () => {
  const policy = createPilotManuscriptPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-manuscript-package-ready"));
  assert.ok(policy.readyCriteria.some((criterion) => criterion.includes("zero blockers")));
});

test("creates pilot manuscript package CI contract", () => {
  const contract = createPilotManuscriptPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:manuscript-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-manuscript-package.md")));
});

test("creates pilot manuscript package readiness gate", () => {
  const gate = createPilotManuscriptPackageReadinessGate();
  assert.equal(gate.readyForPilotManuscriptPackageUse, true);
  assert.equal(gate.decision, "pilot-manuscript-package-executable");
});

test("creates pilot manuscript package API contract", () => {
  const contract = createPilotManuscriptPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-manuscript-package")));
});
