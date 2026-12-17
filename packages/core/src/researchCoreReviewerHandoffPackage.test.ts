import test from "node:test";
import assert from "node:assert/strict";
import { createResearchCoreReviewerHandoffPackageApiContract, createResearchCoreReviewerHandoffPackageCiContract, createResearchCoreReviewerHandoffPackageCommandContract, createResearchCoreReviewerHandoffPackageDecisionPolicy, createResearchCoreReviewerHandoffPackageEvidenceMapContract, createResearchCoreReviewerHandoffPackageExportContract, createResearchCoreReviewerHandoffPackageFileIndexContract, createResearchCoreReviewerHandoffPackageInputContract, createResearchCoreReviewerHandoffPackageReadinessGate, createResearchCoreReviewerHandoffPackageRuntimePlan, createResearchCoreReviewerHandoffPackageScopeGuardContract } from "./researchCoreReviewerHandoffPackage.js";

test("creates research core reviewer handoff runtime plan", () => {
  const plan = createResearchCoreReviewerHandoffPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- system:research-core-reviewer-handoff-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "evidence-map"));
});

test("creates research core reviewer handoff input contract", () => {
  const contract = createResearchCoreReviewerHandoffPackageInputContract();
  assert.ok(contract.requiredInputs.includes("data/research-core-distribution-package/research-core-distribution-package.json"));
  assert.ok(contract.rule.includes("scientific claims"));
});

test("creates research core reviewer handoff file index contract", () => {
  const contract = createResearchCoreReviewerHandoffPackageFileIndexContract();
  assert.ok(contract.files.includes("reviewer-handoff-readme.md"));
  assert.ok(contract.rule.includes("role and priority"));
});

test("creates research core reviewer handoff command contract", () => {
  const contract = createResearchCoreReviewerHandoffPackageCommandContract();
  assert.ok(contract.commands.includes("npm run doctor"));
  assert.ok(contract.rule.includes("expected evidence"));
});

test("creates research core reviewer handoff evidence map contract", () => {
  const contract = createResearchCoreReviewerHandoffPackageEvidenceMapContract();
  assert.ok(contract.questionTypes.includes("claim limitation"));
  assert.ok(contract.rule.includes("answer boundary"));
});

test("creates research core reviewer handoff scope guard contract", () => {
  const contract = createResearchCoreReviewerHandoffPackageScopeGuardContract();
  assert.ok(contract.prohibitedInterpretations.some((item) => item.includes("pending values")));
  assert.ok(contract.rule.includes("real-world evidence"));
});

test("creates research core reviewer handoff export contract", () => {
  const contract = createResearchCoreReviewerHandoffPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("reviewer-scope-guard.md")));
  assert.ok(contract.csvFiles.includes("reviewer-evidence-map.csv"));
});

test("creates research core reviewer handoff decision policy", () => {
  const policy = createResearchCoreReviewerHandoffPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("research-core-reviewer-handoff-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("final reviewer wording review"));
});

test("creates research core reviewer handoff CI contract", () => {
  const contract = createResearchCoreReviewerHandoffPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- system:research-core-reviewer-handoff-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("reviewer-reproducibility-protocol")));
});

test("creates research core reviewer handoff readiness gate", () => {
  const gate = createResearchCoreReviewerHandoffPackageReadinessGate();
  assert.equal(gate.readyForResearchCoreReviewerHandoffPackageUse, true);
  assert.equal(gate.decision, "research-core-reviewer-handoff-package-executable");
});

test("creates research core reviewer handoff API contract", () => {
  const contract = createResearchCoreReviewerHandoffPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("research-core-reviewer-handoff-package")));
});
