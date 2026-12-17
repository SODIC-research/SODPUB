import test from "node:test";
import assert from "node:assert/strict";
import { createResearchCoreAuditReportPackageApiContract, createResearchCoreAuditReportPackageCiContract, createResearchCoreAuditReportPackageDecisionPolicy, createResearchCoreAuditReportPackageExportContract, createResearchCoreAuditReportPackageFindingContract, createResearchCoreAuditReportPackageGapContract, createResearchCoreAuditReportPackageInputContract, createResearchCoreAuditReportPackageReadinessGate, createResearchCoreAuditReportPackageReviewerQuestionContract, createResearchCoreAuditReportPackageRuntimePlan } from "./researchCoreAuditReportPackage.js";

test("creates research core audit report runtime plan", () => {
  const plan = createResearchCoreAuditReportPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- system:research-core-audit-report-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "evidence-gaps"));
});

test("creates research core audit report input contract", () => {
  const contract = createResearchCoreAuditReportPackageInputContract();
  assert.ok(contract.requiredInputs.includes("data/research-core-traceability-matrix-package/research-core-traceability-matrix-package.json"));
  assert.ok(contract.rule.includes("external metadata"));
});

test("creates research core audit finding contract", () => {
  const contract = createResearchCoreAuditReportPackageFindingContract();
  assert.ok(contract.findings.includes("Research Core scope is traceable"));
  assert.ok(contract.rule.includes("evidence and status"));
});

test("creates research core audit gap contract", () => {
  const contract = createResearchCoreAuditReportPackageGapContract();
  assert.ok(contract.gapTypes.includes("resolvable DOI"));
  assert.ok(contract.rule.includes("manual fields"));
});

test("creates research core audit reviewer question contract", () => {
  const contract = createResearchCoreAuditReportPackageReviewerQuestionContract();
  assert.ok(contract.questions.includes("Can I reproduce the Research Core checks?"));
  assert.ok(contract.rule.includes("evidence files"));
});

test("creates research core audit export contract", () => {
  const contract = createResearchCoreAuditReportPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("research-core-audit-report.md")));
  assert.ok(contract.csvFiles.includes("research-core-evidence-gap-register.csv"));
});

test("creates research core audit decision policy", () => {
  const policy = createResearchCoreAuditReportPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("research-core-audit-report-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("final evidence gap resolution"));
});

test("creates research core audit CI contract", () => {
  const contract = createResearchCoreAuditReportPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- system:research-core-audit-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("audit-one-pager")));
});

test("creates research core audit readiness gate", () => {
  const gate = createResearchCoreAuditReportPackageReadinessGate();
  assert.equal(gate.readyForResearchCoreAuditReportPackageUse, true);
  assert.equal(gate.decision, "research-core-audit-report-package-executable");
});

test("creates research core audit API contract", () => {
  const contract = createResearchCoreAuditReportPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("research-core-audit-report-package")));
});
