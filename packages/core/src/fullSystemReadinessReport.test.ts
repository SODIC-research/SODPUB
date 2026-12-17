import test from "node:test";
import assert from "node:assert/strict";
import { createFullSystemReadinessReportApiContract, createFullSystemReadinessReportArtifactReviewContract, createFullSystemReadinessReportCiContract, createFullSystemReadinessReportDecisionPolicy, createFullSystemReadinessReportExportContract, createFullSystemReadinessReportInputContract, createFullSystemReadinessReportLayerMapContract, createFullSystemReadinessReportMinimalPipelineContract, createFullSystemReadinessReportReadinessGate, createFullSystemReadinessReportResearchCoreContract, createFullSystemReadinessReportRuntimePlan, createFullSystemReadinessReportScriptInventoryContract } from "./fullSystemReadinessReport.js";

test("creates full-system readiness runtime plan", () => {
  const plan = createFullSystemReadinessReportRuntimePlan();
  assert.equal(plan.command, "npm run research -- system:full-readiness-report");
  assert.ok(plan.phases.some((phase) => phase.phase === "research-core-separation"));
});

test("creates full-system readiness input contract", () => {
  const contract = createFullSystemReadinessReportInputContract();
  assert.ok(contract.requiredInputs.includes("package.json"));
  assert.ok(contract.rule.includes("repository structure"));
});

test("creates full-system readiness layer map contract", () => {
  const contract = createFullSystemReadinessReportLayerMapContract();
  assert.ok(contract.layers.includes("Empirical Evaluation Core"));
  assert.ok(contract.rule.includes("minimal Research Core"));
});

test("creates full-system readiness research core contract", () => {
  const contract = createFullSystemReadinessReportResearchCoreContract();
  assert.ok(contract.researchCoreComponents.includes("Evidence package and validator"));
  assert.ok(contract.operationalSupportComponents.includes("Long-term stewardship support"));
});

test("creates full-system readiness script inventory contract", () => {
  const contract = createFullSystemReadinessReportScriptInventoryContract();
  assert.ok(contract.groups.includes("publication-lifecycle-support"));
  assert.ok(contract.output.includes("script-inventory-grouped.csv"));
});

test("creates full-system readiness artifact review contract", () => {
  const contract = createFullSystemReadinessReportArtifactReviewContract();
  assert.ok(contract.classifications.includes("review-needed"));
  assert.ok(contract.rule.includes("manual review"));
});

test("creates full-system readiness minimal pipeline contract", () => {
  const contract = createFullSystemReadinessReportMinimalPipelineContract();
  assert.ok(contract.steps.includes("Run system doctor"));
  assert.ok(contract.output.includes("minimal-research-pipeline.md"));
});

test("creates full-system readiness export contract", () => {
  const contract = createFullSystemReadinessReportExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("full-system-readiness-report.md")));
  assert.ok(contract.csvFiles.includes("architecture-layer-map.csv"));
});

test("creates full-system readiness decision policy", () => {
  const policy = createFullSystemReadinessReportDecisionPolicy();
  assert.ok(policy.decisionValues.includes("full-system-readiness-report-ready"));
  assert.ok(policy.manualWorkAllowed.includes("final keep/merge/archive/remove decisions"));
});

test("creates full-system readiness CI contract", () => {
  const contract = createFullSystemReadinessReportCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- system:architecture-consolidation");
  assert.ok(contract.commands.includes("npm run doctor"));
});

test("creates full-system readiness gate", () => {
  const gate = createFullSystemReadinessReportReadinessGate();
  assert.equal(gate.readyForFullSystemReadinessReportUse, true);
  assert.equal(gate.decision, "full-system-readiness-report-executable");
});

test("creates full-system readiness API contract", () => {
  const contract = createFullSystemReadinessReportApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("full-system-readiness-report")));
});
