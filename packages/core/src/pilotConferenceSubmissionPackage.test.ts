import test from "node:test";
import assert from "node:assert/strict";
import { createPilotConferenceSubmissionPackageApiContract, createPilotConferenceSubmissionPackageCiContract, createPilotConferenceSubmissionPackageContributionCatalog, createPilotConferenceSubmissionPackageDecisionPolicy, createPilotConferenceSubmissionPackageExportContract, createPilotConferenceSubmissionPackageInputContract, createPilotConferenceSubmissionPackageReadinessGate, createPilotConferenceSubmissionPackageReviewerChecklistContract, createPilotConferenceSubmissionPackageRuntimePlan, createPilotConferenceSubmissionPackageTitleContract } from "./pilotConferenceSubmissionPackage.js";

test("creates pilot conference submission package runtime plan", () => {
  const plan = createPilotConferenceSubmissionPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:conference-submission-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "submission-scaffolding"));
});

test("creates pilot conference submission package input contract", () => {
  const contract = createPilotConferenceSubmissionPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-manuscript-package")));
  assert.ok(contract.rule.includes("conference drafting"));
});

test("creates pilot conference submission package title contract", () => {
  const contract = createPilotConferenceSubmissionPackageTitleContract();
  assert.equal(contract.titleCandidateCount, 3);
  assert.ok(contract.requiredConcepts.includes("open data"));
});

test("creates pilot conference submission package contribution catalog", () => {
  const catalog = createPilotConferenceSubmissionPackageContributionCatalog();
  assert.ok(catalog.contributions.some((contribution) => contribution.type === "prototype"));
  assert.ok(catalog.contributions.some((contribution) => contribution.mappedClaim === "CLAIM-003"));
});

test("creates pilot conference submission package reviewer checklist contract", () => {
  const contract = createPilotConferenceSubmissionPackageReviewerChecklistContract();
  assert.ok(contract.checklistItems.some((item) => item.includes("limitations")));
  assert.ok(contract.statusValues.includes("needs-attention"));
});

test("creates pilot conference submission package export contract", () => {
  const contract = createPilotConferenceSubmissionPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".md")));
  assert.ok(contract.csvColumns.includes("status"));
});

test("creates pilot conference submission package decision policy", () => {
  const policy = createPilotConferenceSubmissionPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-conference-submission-package-ready"));
  assert.ok(policy.readyCriteria.some((criterion) => criterion.includes("abstract")));
});

test("creates pilot conference submission package CI contract", () => {
  const contract = createPilotConferenceSubmissionPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:conference-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("reviewer-checklist")));
});

test("creates pilot conference submission package readiness gate", () => {
  const gate = createPilotConferenceSubmissionPackageReadinessGate();
  assert.equal(gate.readyForPilotConferenceSubmissionPackageUse, true);
  assert.equal(gate.decision, "pilot-conference-submission-package-executable");
});

test("creates pilot conference submission package API contract", () => {
  const contract = createPilotConferenceSubmissionPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-conference-submission-package")));
});
