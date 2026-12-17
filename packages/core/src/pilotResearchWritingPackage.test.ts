import test from "node:test";
import assert from "node:assert/strict";
import { createPilotResearchWritingPackageApiContract, createPilotResearchWritingPackageBoundaryContract, createPilotResearchWritingPackageCiContract, createPilotResearchWritingPackageDecisionPolicy, createPilotResearchWritingPackageExportContract, createPilotResearchWritingPackageInputContract, createPilotResearchWritingPackageNarrativeContract, createPilotResearchWritingPackageReadinessGate, createPilotResearchWritingPackageRuntimePlan, createPilotResearchWritingPackageSectionContract, createPilotResearchWritingPackageSupportLayerContract } from "./pilotResearchWritingPackage.js";

test("creates pilot research writing runtime plan", () => {
  const plan = createPilotResearchWritingPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:research-writing-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "narrative-generation"));
});

test("creates pilot research writing input contract", () => {
  const contract = createPilotResearchWritingPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-system-consolidation-package")));
  assert.ok(contract.rule.includes("architecture writing"));
});

test("creates pilot research writing narrative contract", () => {
  const contract = createPilotResearchWritingPackageNarrativeContract();
  assert.ok(contract.requiredNarrativeElements.includes("oneSentenceContribution"));
  assert.ok(contract.rule.includes("workflow-evidence"));
});

test("creates pilot research writing section contract", () => {
  const contract = createPilotResearchWritingPackageSectionContract();
  assert.ok(contract.requiredSections.includes("Limitations"));
  assert.ok(contract.requiredSections.includes("Evaluation focus"));
});

test("creates pilot research writing boundary contract", () => {
  const contract = createPilotResearchWritingPackageBoundaryContract();
  assert.ok(contract.layers.includes("Research Core"));
  assert.ok(contract.recommendation.includes("Operational Support"));
});

test("creates pilot research writing support layer contract", () => {
  const contract = createPilotResearchWritingPackageSupportLayerContract();
  assert.ok(contract.supportLayerTreatment.some((item) => item.includes("Preservation")));
  assert.ok(contract.overclaimWarning.includes("production validation"));
});

test("creates pilot research writing export contract", () => {
  const contract = createPilotResearchWritingPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-paper-section-drafts.md")));
  assert.ok(contract.csvFiles.includes("pilot-contribution-boundary.csv"));
});

test("creates pilot research writing decision policy", () => {
  const policy = createPilotResearchWritingPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-research-writing-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("real pilot result insertion"));
});

test("creates pilot research writing CI contract", () => {
  const contract = createPilotResearchWritingPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:writing-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-research-architecture-narrative")));
});

test("creates pilot research writing readiness gate", () => {
  const gate = createPilotResearchWritingPackageReadinessGate();
  assert.equal(gate.readyForPilotResearchWritingPackageUse, true);
  assert.equal(gate.decision, "pilot-research-writing-package-executable");
});

test("creates pilot research writing API contract", () => {
  const contract = createPilotResearchWritingPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-research-writing-package")));
});
