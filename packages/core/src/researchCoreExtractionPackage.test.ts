import test from "node:test";
import assert from "node:assert/strict";
import { createResearchCoreExtractionPackageApiContract, createResearchCoreExtractionPackageArtifactSetContract, createResearchCoreExtractionPackageBoundaryContract, createResearchCoreExtractionPackageCiContract, createResearchCoreExtractionPackageCoreComponentContract, createResearchCoreExtractionPackageDecisionPolicy, createResearchCoreExtractionPackageExportContract, createResearchCoreExtractionPackageInputContract, createResearchCoreExtractionPackageReadinessGate, createResearchCoreExtractionPackageRuntimePlan, createResearchCoreExtractionPackageScriptSetContract } from "./researchCoreExtractionPackage.js";

test("creates research core extraction runtime plan", () => {
  const plan = createResearchCoreExtractionPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- system:research-core-extraction-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "core-components"));
});

test("creates research core extraction input contract", () => {
  const contract = createResearchCoreExtractionPackageInputContract();
  assert.ok(contract.requiredInputs.includes("data/architecture-narrative-package/architecture-narrative.md"));
  assert.ok(contract.rule.includes("lifecycle-support"));
});

test("creates research core component contract", () => {
  const contract = createResearchCoreExtractionPackageCoreComponentContract();
  assert.ok(contract.includedComponents.includes("Evidence and Readiness Core"));
  assert.ok(contract.excludedComponents.includes("Operational Lifecycle Support"));
});

test("creates research core script set contract", () => {
  const contract = createResearchCoreExtractionPackageScriptSetContract();
  assert.ok(contract.requiredScripts.includes("npm run doctor"));
  assert.ok(contract.output.includes("research-core-script-set.csv"));
});

test("creates research core artifact set contract", () => {
  const contract = createResearchCoreExtractionPackageArtifactSetContract();
  assert.ok(contract.artifactRoles.some((role) => role.includes("evidence package")));
  assert.ok(contract.output.includes("research-core-artifact-set.csv"));
});

test("creates research core boundary contract", () => {
  const contract = createResearchCoreExtractionPackageBoundaryContract();
  assert.ok(contract.operationalSupportAreas.includes("Publication and impact support"));
  assert.ok(contract.rule.includes("minimal scientific core"));
});

test("creates research core export contract", () => {
  const contract = createResearchCoreExtractionPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("research-core-extraction.md")));
  assert.ok(contract.csvFiles.includes("dissertation-architecture-table.csv"));
});

test("creates research core decision policy", () => {
  const policy = createResearchCoreExtractionPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("research-core-extraction-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("final dissertation wording review"));
});

test("creates research core CI contract", () => {
  const contract = createResearchCoreExtractionPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- system:research-core-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("operational-support-boundary")));
});

test("creates research core readiness gate", () => {
  const gate = createResearchCoreExtractionPackageReadinessGate();
  assert.equal(gate.readyForResearchCoreExtractionPackageUse, true);
  assert.equal(gate.decision, "research-core-extraction-package-executable");
});

test("creates research core API contract", () => {
  const contract = createResearchCoreExtractionPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("research-core-extraction-package")));
});
