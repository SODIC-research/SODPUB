import test from "node:test";
import assert from "node:assert/strict";
import { createBackupRestoreDrillPlan, createDeploymentReadinessGate, createDockerComposeServiceMatrix, createIncidentResponseRunbook, createObservabilityMetricCatalog, createOpsApiContract, createProductionReadinessChecklist, createServiceHealthContract, createSmokeTestPlan } from "./productionOps.js";

test("creates production readiness checklist", () => {
  const checklist = createProductionReadinessChecklist();
  assert.ok(checklist.checklist.some((item) => item.item.includes("Authentication")));
  assert.ok(checklist.checklist.some((item) => item.evidence.includes("backup-restore")));
});

test("creates service health contract", () => {
  const contract = createServiceHealthContract();
  assert.equal(contract.endpoint, "GET /health");
  assert.ok(contract.expectedFields.includes("neo4jConfigured"));
});

test("creates Docker Compose service matrix", () => {
  const matrix = createDockerComposeServiceMatrix();
  assert.ok(matrix.services.some((service) => service.service === "api" && service.requiredForLocalDemo));
  assert.ok(matrix.recommendedCommands.some((command) => command.includes("docker compose")));
});

test("creates observability metric catalog", () => {
  const catalog = createObservabilityMetricCatalog();
  assert.ok(catalog.metrics.some((metric) => metric.id === "package_stale_jobs"));
});

test("creates smoke test and backup restore plans", () => {
  const smoke = createSmokeTestPlan();
  const backup = createBackupRestoreDrillPlan();
  assert.ok(smoke.tests.some((check) => check.id === "demo"));
  assert.ok(backup.successCriteria.some((criterion) => criterion.includes("validate")));
});

test("creates incident response runbook", () => {
  const runbook = createIncidentResponseRunbook();
  assert.ok(runbook.incidents.some((incident) => incident.severity === "critical"));
});

test("creates deployment readiness gate", () => {
  const failed = createDeploymentReadinessGate({ auditEnabled: false, authEnabled: false, externalValidatorsEnabled: false });
  const passed = createDeploymentReadinessGate({ auditEnabled: true, authEnabled: true, externalValidatorsEnabled: false });
  assert.equal(failed.passed, false);
  assert.equal(passed.passed, true);
});

test("creates ops API contract", () => {
  const contract = createOpsApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path === "/api/ops/readiness"));
});
