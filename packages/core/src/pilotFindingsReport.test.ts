import test from "node:test";
import assert from "node:assert/strict";
import { createPilotFindingsReportApiContract, createPilotFindingsReportCiContract, createPilotFindingsReportClaimCatalog, createPilotFindingsReportDecisionPolicy, createPilotFindingsReportExportContract, createPilotFindingsReportInputContract, createPilotFindingsReportLimitationContract, createPilotFindingsReportReadinessGate, createPilotFindingsReportRuntimePlan } from "./pilotFindingsReport.js";

test("creates pilot findings report runtime plan", () => {
  const plan = createPilotFindingsReportRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:findings-report");
  assert.ok(plan.phases.some((phase) => phase.phase === "claim-extraction"));
});

test("creates pilot findings report input contract", () => {
  const contract = createPilotFindingsReportInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-empirical-synthesis")));
  assert.ok(contract.rule.includes("accepted"));
});

test("creates pilot findings report claim catalog", () => {
  const catalog = createPilotFindingsReportClaimCatalog();
  assert.ok(catalog.claimTypes.some((claim) => claim.type === "technical-readiness"));
  assert.ok(catalog.statusValues.includes("supported"));
});

test("creates pilot findings report limitation contract", () => {
  const contract = createPilotFindingsReportLimitationContract();
  assert.ok(contract.requiredLimitations.some((limitation) => limitation.includes("prototype thresholds")));
  assert.ok(contract.requiredLimitations.some((limitation) => limitation.includes("participant feedback")));
});

test("creates pilot findings report export contract", () => {
  const contract = createPilotFindingsReportExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith(".md")));
  assert.ok(contract.csvColumns.includes("claim"));
});

test("creates pilot findings report decision policy", () => {
  const policy = createPilotFindingsReportDecisionPolicy();
  assert.ok(policy.passCriteria.includes("acceptedForPilotLearning is true"));
  assert.ok(policy.decisionValues.includes("pilot-findings-report-blocked"));
});

test("creates pilot findings report CI contract", () => {
  const contract = createPilotFindingsReportCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:findings-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("pilot-findings-report.md")));
});

test("creates pilot findings report readiness gate", () => {
  const gate = createPilotFindingsReportReadinessGate();
  assert.equal(gate.readyForPilotFindingsReportUse, true);
  assert.equal(gate.decision, "pilot-findings-report-executable");
});

test("creates pilot findings report API contract", () => {
  const contract = createPilotFindingsReportApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-findings-report")));
});
