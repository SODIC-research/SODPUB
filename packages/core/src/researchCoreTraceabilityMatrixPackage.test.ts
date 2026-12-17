import test from "node:test";
import assert from "node:assert/strict";
import { createResearchCoreTraceabilityMatrixPackageApiContract, createResearchCoreTraceabilityMatrixPackageAuditContract, createResearchCoreTraceabilityMatrixPackageCiContract, createResearchCoreTraceabilityMatrixPackageClaimContract, createResearchCoreTraceabilityMatrixPackageCommandContract, createResearchCoreTraceabilityMatrixPackageDecisionPolicy, createResearchCoreTraceabilityMatrixPackageExportContract, createResearchCoreTraceabilityMatrixPackageInputContract, createResearchCoreTraceabilityMatrixPackageProvenanceContract, createResearchCoreTraceabilityMatrixPackageReadinessGate, createResearchCoreTraceabilityMatrixPackageRuntimePlan } from "./researchCoreTraceabilityMatrixPackage.js";

test("creates research core traceability runtime plan", () => {
  const plan = createResearchCoreTraceabilityMatrixPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- system:research-core-traceability-matrix-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "claim-traceability"));
});

test("creates research core traceability input contract", () => {
  const contract = createResearchCoreTraceabilityMatrixPackageInputContract();
  assert.ok(contract.requiredInputs.includes("data/research-core-release-capsule-package/research-core-release-capsule-package.json"));
  assert.ok(contract.rule.includes("impact claims"));
});

test("creates research core traceability claim contract", () => {
  const contract = createResearchCoreTraceabilityMatrixPackageClaimContract();
  assert.ok(contract.claimTypes.includes("Research Core scope"));
  assert.ok(contract.rule.includes("evidence file"));
});

test("creates research core traceability command contract", () => {
  const contract = createResearchCoreTraceabilityMatrixPackageCommandContract();
  assert.ok(contract.commands.includes("npm run doctor"));
  assert.ok(contract.rule.includes("reviewer use"));
});

test("creates research core traceability provenance contract", () => {
  const contract = createResearchCoreTraceabilityMatrixPackageProvenanceContract();
  assert.ok(contract.stages.includes("Release capsule package"));
  assert.ok(contract.rule.includes("input and output"));
});

test("creates research core traceability audit contract", () => {
  const contract = createResearchCoreTraceabilityMatrixPackageAuditContract();
  assert.ok(contract.outputs.some((output) => output.includes("audit-summary")));
  assert.ok(contract.rule.includes("real-world publication"));
});

test("creates research core traceability export contract", () => {
  const contract = createResearchCoreTraceabilityMatrixPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("research-core-claim-traceability-matrix.csv")));
  assert.ok(contract.csvFiles.includes("research-core-command-evidence-traceability.csv"));
});

test("creates research core traceability decision policy", () => {
  const policy = createResearchCoreTraceabilityMatrixPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("research-core-traceability-matrix-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("final traceability interpretation review"));
});

test("creates research core traceability CI contract", () => {
  const contract = createResearchCoreTraceabilityMatrixPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- system:research-core-traceability-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("command-evidence")));
});

test("creates research core traceability readiness gate", () => {
  const gate = createResearchCoreTraceabilityMatrixPackageReadinessGate();
  assert.equal(gate.readyForResearchCoreTraceabilityMatrixPackageUse, true);
  assert.equal(gate.decision, "research-core-traceability-matrix-package-executable");
});

test("creates research core traceability API contract", () => {
  const contract = createResearchCoreTraceabilityMatrixPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("research-core-traceability-matrix-package")));
});
