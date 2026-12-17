import test from "node:test";
import assert from "node:assert/strict";
import { createResearchCoreArchitectureFreezePackageApiContract, createResearchCoreArchitectureFreezePackageCiContract, createResearchCoreArchitectureFreezePackageCleanupContract, createResearchCoreArchitectureFreezePackageDecisionContract, createResearchCoreArchitectureFreezePackageDecisionPolicy, createResearchCoreArchitectureFreezePackageEmpiricalNextStepsContract, createResearchCoreArchitectureFreezePackageExportContract, createResearchCoreArchitectureFreezePackageInputContract, createResearchCoreArchitectureFreezePackagePaperScopeContract, createResearchCoreArchitectureFreezePackageReadinessGate, createResearchCoreArchitectureFreezePackageRuntimePlan } from "./researchCoreArchitectureFreezePackage.js";

test("creates architecture freeze runtime plan", () => {
  const plan = createResearchCoreArchitectureFreezePackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- system:research-core-architecture-freeze-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "empirical-next-steps"));
});

test("creates architecture freeze input contract", () => {
  const contract = createResearchCoreArchitectureFreezePackageInputContract();
  assert.ok(contract.requiredInputs.includes("data/research-core-final-review-package/research-core-final-review-package.json"));
  assert.ok(contract.rule.includes("must not delete artifacts automatically"));
});

test("creates architecture freeze decision contract", () => {
  const contract = createResearchCoreArchitectureFreezePackageDecisionContract();
  assert.ok(contract.freezeDecisions.includes("No new meta-layer should be added before real pilot data are available"));
  assert.ok(contract.rule.includes("empirical pilot evidence"));
});

test("creates architecture freeze cleanup contract", () => {
  const contract = createResearchCoreArchitectureFreezePackageCleanupContract();
  assert.ok(contract.cleanupActions.includes("manual-review"));
  assert.ok(contract.rule.includes("advisory"));
});

test("creates architecture freeze paper scope contract", () => {
  const contract = createResearchCoreArchitectureFreezePackagePaperScopeContract();
  assert.ok(contract.scopeRules.includes("Do not explain all generated layers in the paper main text"));
  assert.ok(contract.rule.includes("empirical evaluation"));
});

test("creates architecture freeze empirical next steps contract", () => {
  const contract = createResearchCoreArchitectureFreezePackageEmpiricalNextStepsContract();
  assert.ok(contract.nextSteps.includes("Run SODPUB publishing workflow"));
  assert.ok(contract.rule.includes("Real pilot runs"));
});

test("creates architecture freeze export contract", () => {
  const contract = createResearchCoreArchitectureFreezePackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("REVIEWER_START_HERE.md")));
  assert.ok(contract.csvFiles.includes("research-core-cleanup-plan.csv"));
});

test("creates architecture freeze decision policy", () => {
  const policy = createResearchCoreArchitectureFreezePackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("research-core-architecture-freeze-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("real empirical evaluation"));
});

test("creates architecture freeze CI contract", () => {
  const contract = createResearchCoreArchitectureFreezePackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- system:research-core-architecture-freeze-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("empirical-next-steps")));
});

test("creates architecture freeze readiness gate", () => {
  const gate = createResearchCoreArchitectureFreezePackageReadinessGate();
  assert.equal(gate.readyForResearchCoreArchitectureFreezePackageUse, true);
  assert.equal(gate.decision, "research-core-architecture-freeze-package-executable");
});

test("creates architecture freeze API contract", () => {
  const contract = createResearchCoreArchitectureFreezePackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("research-core-architecture-freeze-package")));
});
