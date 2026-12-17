import test from "node:test";
import assert from "node:assert/strict";
import { createArchitectureNarrativePackageApiContract, createArchitectureNarrativePackageCiContract, createArchitectureNarrativePackageDecisionPolicy, createArchitectureNarrativePackageDiagramContract, createArchitectureNarrativePackageExportContract, createArchitectureNarrativePackageInputContract, createArchitectureNarrativePackageMethodsTextContract, createArchitectureNarrativePackageNarrativeContract, createArchitectureNarrativePackageReadinessGate, createArchitectureNarrativePackageReviewerExplanationContract, createArchitectureNarrativePackageRuntimePlan } from "./architectureNarrativePackage.js";

test("creates architecture narrative runtime plan", () => {
  const plan = createArchitectureNarrativePackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- system:architecture-narrative-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "diagram-and-captions"));
});

test("creates architecture narrative input contract", () => {
  const contract = createArchitectureNarrativePackageInputContract();
  assert.ok(contract.requiredInputs.includes("data/full-system-readiness-report/full-system-readiness-report.json"));
  assert.ok(contract.rule.includes("full-system readiness"));
});

test("creates architecture narrative contract", () => {
  const contract = createArchitectureNarrativePackageNarrativeContract();
  assert.ok(contract.sections.includes("Research Core"));
  assert.ok(contract.rule.includes("Operational Support"));
});

test("creates architecture diagram contract", () => {
  const contract = createArchitectureNarrativePackageDiagramContract();
  assert.equal(contract.diagramType, "mermaid-flowchart");
  assert.ok(contract.requiredGroups.includes("Research Core"));
});

test("creates methods text contract", () => {
  const contract = createArchitectureNarrativePackageMethodsTextContract();
  assert.ok(contract.outputs.some((output) => output.includes("methods-text-blocks.md")));
  assert.ok(contract.targetUses.includes("paper methods section"));
});

test("creates reviewer explanation contract", () => {
  const contract = createArchitectureNarrativePackageReviewerExplanationContract();
  assert.ok(contract.concernTypes.includes("system too large"));
  assert.ok(contract.rule.includes("unsupported"));
});

test("creates architecture narrative export contract", () => {
  const contract = createArchitectureNarrativePackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("architecture-layer-diagram.mmd")));
  assert.ok(contract.csvFiles.includes("reviewer-explanation-blocks.csv"));
});

test("creates architecture narrative decision policy", () => {
  const policy = createArchitectureNarrativePackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("architecture-narrative-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("venue-specific figure layout"));
});

test("creates architecture narrative CI contract", () => {
  const contract = createArchitectureNarrativePackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- system:architecture-narrative-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("architecture-narrative.md")));
});

test("creates architecture narrative readiness gate", () => {
  const gate = createArchitectureNarrativePackageReadinessGate();
  assert.equal(gate.readyForArchitectureNarrativePackageUse, true);
  assert.equal(gate.decision, "architecture-narrative-package-executable");
});

test("creates architecture narrative API contract", () => {
  const contract = createArchitectureNarrativePackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("architecture-narrative-package")));
});
