import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalImpactEvidencePackageApiContract, createPilotEmpiricalImpactEvidencePackageCiContract, createPilotEmpiricalImpactEvidencePackageClassContract, createPilotEmpiricalImpactEvidencePackageDecisionPolicy, createPilotEmpiricalImpactEvidencePackageExportContract, createPilotEmpiricalImpactEvidencePackageInputContract, createPilotEmpiricalImpactEvidencePackageNarrativeGuardContract, createPilotEmpiricalImpactEvidencePackageObservationContract, createPilotEmpiricalImpactEvidencePackageReadinessGate, createPilotEmpiricalImpactEvidencePackageRuntimePlan } from "./pilotEmpiricalImpactEvidencePackage.js";

test("creates pilot empirical impact evidence runtime plan", () => {
  const plan = createPilotEmpiricalImpactEvidencePackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-impact-evidence-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "impact-classes"));
});

test("creates pilot empirical impact evidence input contract", () => {
  const contract = createPilotEmpiricalImpactEvidencePackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-post-publication-metrics-schema.csv")));
  assert.ok(contract.rule.includes("pending until manually verified"));
});

test("creates pilot empirical impact evidence class contract", () => {
  const contract = createPilotEmpiricalImpactEvidencePackageClassContract();
  assert.ok(contract.classes.includes("artifact-usage"));
  assert.ok(contract.rule.includes("named source evidence"));
});

test("creates pilot empirical impact evidence observation contract", () => {
  const contract = createPilotEmpiricalImpactEvidencePackageObservationContract();
  assert.ok(contract.columns.includes("evidenceUrlOrNote"));
  assert.ok(contract.rule.includes("manually recorded"));
});

test("creates pilot empirical impact evidence narrative guard contract", () => {
  const contract = createPilotEmpiricalImpactEvidencePackageNarrativeGuardContract();
  assert.ok(contract.guards.some((guard) => guard.includes("DOI resolution")));
});

test("creates pilot empirical impact evidence export contract", () => {
  const contract = createPilotEmpiricalImpactEvidencePackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-impact-evidence-overview.md")));
  assert.ok(contract.csvFiles.includes("pilot-impact-observation-register-template.csv"));
});

test("creates pilot empirical impact evidence decision policy", () => {
  const policy = createPilotEmpiricalImpactEvidencePackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-impact-evidence-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("impact narrative verification"));
});

test("creates pilot empirical impact evidence CI contract", () => {
  const contract = createPilotEmpiricalImpactEvidencePackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-impact-evidence-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("narrative-guard")));
});

test("creates pilot empirical impact evidence readiness gate", () => {
  const gate = createPilotEmpiricalImpactEvidencePackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalImpactEvidencePackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-impact-evidence-package-executable");
});

test("creates pilot empirical impact evidence API contract", () => {
  const contract = createPilotEmpiricalImpactEvidencePackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-impact-evidence-package")));
});
