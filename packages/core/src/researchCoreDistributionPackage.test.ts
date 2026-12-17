import test from "node:test";
import assert from "node:assert/strict";
import { createResearchCoreDistributionPackageApiContract, createResearchCoreDistributionPackageArchitectureTableContract, createResearchCoreDistributionPackageBoundaryContract, createResearchCoreDistributionPackageCiContract, createResearchCoreDistributionPackageDecisionPolicy, createResearchCoreDistributionPackageExportContract, createResearchCoreDistributionPackageInputContract, createResearchCoreDistributionPackageManifestContract, createResearchCoreDistributionPackageReadinessGate, createResearchCoreDistributionPackageReproducibilityContract, createResearchCoreDistributionPackageRuntimePlan } from "./researchCoreDistributionPackage.js";

test("creates research core distribution runtime plan", () => {
  const plan = createResearchCoreDistributionPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- system:research-core-distribution-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "distribution-manifest"));
});

test("creates research core distribution input contract", () => {
  const contract = createResearchCoreDistributionPackageInputContract();
  assert.ok(contract.requiredInputs.includes("data/research-core-extraction-package/research-core-extraction-package.json"));
  assert.ok(contract.rule.includes("Operational Support"));
});

test("creates research core distribution manifest contract", () => {
  const contract = createResearchCoreDistributionPackageManifestContract();
  assert.ok(contract.files.includes("research-core-bundle-readme.md"));
  assert.ok(contract.rule.includes("purpose and audience"));
});

test("creates research core architecture table contract", () => {
  const contract = createResearchCoreDistributionPackageArchitectureTableContract();
  assert.ok(contract.rows.includes("Operational Lifecycle Support"));
  assert.ok(contract.rule.includes("not included"));
});

test("creates research core reproducibility contract", () => {
  const contract = createResearchCoreDistributionPackageReproducibilityContract();
  assert.ok(contract.commands.includes("npm run doctor"));
  assert.ok(contract.rule.includes("expected outcome"));
});

test("creates research core boundary contract", () => {
  const contract = createResearchCoreDistributionPackageBoundaryContract();
  assert.ok(contract.excludedAreas.includes("publication and impact support"));
  assert.ok(contract.rule.includes("appendix"));
});

test("creates research core distribution export contract", () => {
  const contract = createResearchCoreDistributionPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("research-core-bundle-readme.md")));
  assert.ok(contract.csvFiles.includes("research-core-reproducibility-commands.csv"));
});

test("creates research core distribution decision policy", () => {
  const policy = createResearchCoreDistributionPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("research-core-distribution-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("final bundle wording review"));
});

test("creates research core distribution CI contract", () => {
  const contract = createResearchCoreDistributionPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- system:research-core-distribution-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("research-core-architecture-table")));
});

test("creates research core distribution readiness gate", () => {
  const gate = createResearchCoreDistributionPackageReadinessGate();
  assert.equal(gate.readyForResearchCoreDistributionPackageUse, true);
  assert.equal(gate.decision, "research-core-distribution-package-executable");
});

test("creates research core distribution API contract", () => {
  const contract = createResearchCoreDistributionPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("research-core-distribution-package")));
});
