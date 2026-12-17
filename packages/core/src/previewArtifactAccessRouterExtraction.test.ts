import test from "node:test";
import assert from "node:assert/strict";
import { createPreviewArtifactAccessRouterAuditParityRecord, createPreviewArtifactAccessRouterExtractionApiContract, createPreviewArtifactAccessRouterExtractionReadinessGate, createPreviewArtifactAccessRouterResponseShapeContract, createPreviewArtifactAccessRouterRuntimeExtractionRecord, createPreviewArtifactAccessRouterSafetyContract, createPreviewArtifactAccessRouterSmokeTestPlan } from "./previewArtifactAccessRouterExtraction.js";

test("creates preview artifact access router runtime extraction record", () => {
  const record = createPreviewArtifactAccessRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/preview"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/artifacts/download/:downloadId"));
});

test("creates preview artifact access router safety contract", () => {
  const contract = createPreviewArtifactAccessRouterSafetyContract();
  assert.ok(contract.downloadRoutes.some((route) => route.auditEvent === "artifact.downloaded"));
  assert.ok(contract.rule.includes("path safety"));
});

test("creates preview artifact access router response shape contract", () => {
  const contract = createPreviewArtifactAccessRouterResponseShapeContract();
  assert.ok(contract.routes.some((route) => route.route === "GET /api/jobs/:jobId/artifacts/access"));
  assert.ok(contract.routes.some((route) => route.badRequest?.error.includes("download")));
});

test("creates preview artifact access router audit parity record", () => {
  const record = createPreviewArtifactAccessRouterAuditParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.auditedRoutes.every((route) => route.eventAfterExtraction === "artifact.downloaded"));
});

test("creates preview artifact access router smoke test plan", () => {
  const plan = createPreviewArtifactAccessRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "PAR-005"));
});

test("creates preview artifact access router extraction readiness gate", () => {
  const gate = createPreviewArtifactAccessRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "domain artifact summary router");
});

test("creates preview artifact access router extraction API contract", () => {
  const contract = createPreviewArtifactAccessRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("preview-artifact-access-router-extraction")));
});
