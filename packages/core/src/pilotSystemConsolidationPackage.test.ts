import test from "node:test";
import assert from "node:assert/strict";
import { createPilotSystemConsolidationPackageApiContract, createPilotSystemConsolidationPackageArchitectureContract, createPilotSystemConsolidationPackageArtifactAuditContract, createPilotSystemConsolidationPackageCiContract, createPilotSystemConsolidationPackageCoreBoundaryContract, createPilotSystemConsolidationPackageDecisionPolicy, createPilotSystemConsolidationPackageExportContract, createPilotSystemConsolidationPackageInputContract, createPilotSystemConsolidationPackageReadinessContract, createPilotSystemConsolidationPackageReadinessGate, createPilotSystemConsolidationPackageRuntimePlan, createPilotSystemConsolidationPackageScriptGroupingContract } from "./pilotSystemConsolidationPackage.js";

test("creates pilot system consolidation runtime plan", () => {
  const plan = createPilotSystemConsolidationPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:system-consolidation-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "architecture-simplification"));
});

test("creates pilot system consolidation input contract", () => {
  const contract = createPilotSystemConsolidationPackageInputContract();
  assert.ok(contract.requiredInputs.includes("package.json"));
  assert.ok(contract.rule.includes("repository structure"));
});

test("creates pilot system architecture contract", () => {
  const contract = createPilotSystemConsolidationPackageArchitectureContract();
  assert.ok(contract.canonicalStages.includes("pilot-readiness"));
  assert.ok(contract.principle.includes("scientific contribution"));
});

test("creates pilot system script grouping contract", () => {
  const contract = createPilotSystemConsolidationPackageScriptGroupingContract();
  assert.ok(contract.scriptGroups.includes("research-core"));
  assert.ok(contract.scriptGroups.includes("operational-support"));
});

test("creates pilot system core boundary contract", () => {
  const contract = createPilotSystemConsolidationPackageCoreBoundaryContract();
  assert.ok(contract.researchCoreIncludes.includes("baseline comparison"));
  assert.ok(contract.operationalSupportIncludes.includes("governance handover"));
});

test("creates pilot system readiness contract", () => {
  const contract = createPilotSystemConsolidationPackageReadinessContract();
  assert.ok(contract.checks.some((check) => check.includes("artifact audit")));
  assert.ok(contract.checks.some((check) => check.includes("research core")));
});

test("creates pilot system artifact audit contract", () => {
  const contract = createPilotSystemConsolidationPackageArtifactAuditContract();
  assert.ok(contract.auditStatuses.includes("active-generated-layer"));
  assert.ok(contract.redundancyRiskValues.includes("review-for-consolidation"));
});

test("creates pilot system export contract", () => {
  const contract = createPilotSystemConsolidationPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-system-full-readiness-report.md")));
  assert.ok(contract.csvFiles.includes("pilot-system-artifact-audit.csv"));
});

test("creates pilot system decision policy", () => {
  const policy = createPilotSystemConsolidationPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-system-consolidation-package-ready"));
  assert.ok(policy.manualReviewAllowed.includes("dead artifact candidate review"));
});

test("creates pilot system CI contract", () => {
  const contract = createPilotSystemConsolidationPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:system-consolidated");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("simplified-architecture")));
});

test("creates pilot system readiness gate", () => {
  const gate = createPilotSystemConsolidationPackageReadinessGate();
  assert.equal(gate.readyForPilotSystemConsolidationPackageUse, true);
  assert.equal(gate.decision, "pilot-system-consolidation-package-executable");
});

test("creates pilot system API contract", () => {
  const contract = createPilotSystemConsolidationPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-system-consolidation-package")));
});
