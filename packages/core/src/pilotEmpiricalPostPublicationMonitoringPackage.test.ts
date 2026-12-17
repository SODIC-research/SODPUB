import test from "node:test";
import assert from "node:assert/strict";
import { createPilotEmpiricalPostPublicationMonitoringPackageApiContract, createPilotEmpiricalPostPublicationMonitoringPackageCiContract, createPilotEmpiricalPostPublicationMonitoringPackageDecisionPolicy, createPilotEmpiricalPostPublicationMonitoringPackageDisseminationContract, createPilotEmpiricalPostPublicationMonitoringPackageErrataContract, createPilotEmpiricalPostPublicationMonitoringPackageExportContract, createPilotEmpiricalPostPublicationMonitoringPackageInputContract, createPilotEmpiricalPostPublicationMonitoringPackageMetricsContract, createPilotEmpiricalPostPublicationMonitoringPackageMonitoringPlanContract, createPilotEmpiricalPostPublicationMonitoringPackageReadinessGate, createPilotEmpiricalPostPublicationMonitoringPackageRuntimePlan } from "./pilotEmpiricalPostPublicationMonitoringPackage.js";

test("creates pilot empirical post-publication monitoring runtime plan", () => {
  const plan = createPilotEmpiricalPostPublicationMonitoringPackageRuntimePlan();
  assert.equal(plan.command, "npm run research -- pilot:empirical-post-publication-monitoring-package");
  assert.ok(plan.phases.some((phase) => phase.phase === "monitoring-plan"));
});

test("creates pilot empirical post-publication monitoring input contract", () => {
  const contract = createPilotEmpiricalPostPublicationMonitoringPackageInputContract();
  assert.ok(contract.requiredInputs.some((input) => input.includes("pilot-publication-identifier-register.csv")));
  assert.ok(contract.rule.includes("does not assert"));
});

test("creates pilot empirical post-publication monitoring plan contract", () => {
  const contract = createPilotEmpiricalPostPublicationMonitoringPackageMonitoringPlanContract();
  assert.ok(contract.targets.includes("artifact usage"));
  assert.ok(contract.rule.includes("manual verification"));
});

test("creates pilot empirical post-publication metrics contract", () => {
  const contract = createPilotEmpiricalPostPublicationMonitoringPackageMetricsContract();
  assert.ok(contract.metrics.includes("citationSignalCount"));
  assert.ok(contract.rule.includes("named source"));
});

test("creates pilot empirical post-publication dissemination contract", () => {
  const contract = createPilotEmpiricalPostPublicationMonitoringPackageDisseminationContract();
  assert.ok(contract.channels.includes("institutional profile"));
  assert.ok(contract.wordingRule.includes("before observation"));
});

test("creates pilot empirical post-publication errata contract", () => {
  const contract = createPilotEmpiricalPostPublicationMonitoringPackageErrataContract();
  assert.ok(contract.triggers.some((trigger) => trigger.includes("substantive empirical result error")));
  assert.ok(contract.rule.includes("manual review"));
});

test("creates pilot empirical post-publication export contract", () => {
  const contract = createPilotEmpiricalPostPublicationMonitoringPackageExportContract();
  assert.ok(contract.outputs.some((output) => output.endsWith("pilot-post-publication-monitoring-overview.md")));
  assert.ok(contract.csvFiles.includes("pilot-post-publication-metrics-schema.csv"));
});

test("creates pilot empirical post-publication decision policy", () => {
  const policy = createPilotEmpiricalPostPublicationMonitoringPackageDecisionPolicy();
  assert.ok(policy.decisionValues.includes("pilot-empirical-post-publication-monitoring-package-ready"));
  assert.ok(policy.manualWorkAllowed.includes("indexing and citation signal verification"));
});

test("creates pilot empirical post-publication CI contract", () => {
  const contract = createPilotEmpiricalPostPublicationMonitoringPackageCiContract();
  assert.equal(contract.combinedCommand, "npm run research -- pilot:empirical-post-publication-monitoring-ready");
  assert.ok(contract.outputArtifacts.some((artifact) => artifact.includes("errata-correction-gate")));
});

test("creates pilot empirical post-publication readiness gate", () => {
  const gate = createPilotEmpiricalPostPublicationMonitoringPackageReadinessGate();
  assert.equal(gate.readyForPilotEmpiricalPostPublicationMonitoringPackageUse, true);
  assert.equal(gate.decision, "pilot-empirical-post-publication-monitoring-package-executable");
});

test("creates pilot empirical post-publication API contract", () => {
  const contract = createPilotEmpiricalPostPublicationMonitoringPackageApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("pilot-empirical-post-publication-monitoring-package")));
});
