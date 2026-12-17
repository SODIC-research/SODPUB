import test from "node:test";
import assert from "node:assert/strict";
import { createConnectorRouterAuditParityRecord, createConnectorRouterExtractionApiContract, createConnectorRouterExtractionReadinessGate, createConnectorRouterResponseShapeContract, createConnectorRouterRuntimeExtractionRecord, createConnectorRouterSideEffectSafetyContract, createConnectorRouterSmokeTestPlan } from "./connectorRouterExtraction.js";

test("creates connector router runtime extraction record", () => {
  const record = createConnectorRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("POST /api/jobs/:jobId/ckan/publish"));
  assert.ok(record.extractedRoutes.includes("POST /api/jobs/:jobId/object-storage/export"));
});

test("creates connector side-effect safety contract", () => {
  const contract = createConnectorRouterSideEffectSafetyContract();
  assert.ok(contract.routes.some((route) => route.externalSystem === "CKAN" && route.dryRunDefault === true));
  assert.ok(contract.rule.includes("fail closed"));
});

test("creates connector response shape contract", () => {
  const contract = createConnectorRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/jobs/:jobId/neo4j"));
  assert.ok(contract.routes.some((route) => route.conflict?.error.includes("CKAN")));
});

test("creates connector audit parity record", () => {
  const record = createConnectorRouterAuditParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.auditedRoutes.some((route) => route.eventAfterExtraction.includes("rdf_store.export")));
});

test("creates connector smoke test plan", () => {
  const plan = createConnectorRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "CON-006"));
});

test("creates connector router extraction readiness gate", () => {
  const gate = createConnectorRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "privacy, redaction, and validation router");
});

test("creates connector router extraction API contract", () => {
  const contract = createConnectorRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("connector-router-extraction")));
});
