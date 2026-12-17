import test from "node:test";
import assert from "node:assert/strict";
import { createConnectorCapabilityMatrix, createConnectorFallbackPlan, createConnectorHealthChecklist, createConnectorIntegrationTestPlan, createConnectorPublicationSafetyMatrix } from "./connectorHealth.js";

test("creates connector capability matrix", () => {
  const matrix = createConnectorCapabilityMatrix();
  assert.ok(matrix.connectors.some((connector) => connector.connector === "ckan"));
  assert.ok(matrix.connectors.some((connector) => connector.connector === "camunda"));
});

test("creates connector health checklist", () => {
  const checklist = createConnectorHealthChecklist();
  assert.ok(checklist.checklist.every((entry) => entry.checks.length >= 5));
  assert.ok(checklist.checklist.some((entry) => entry.connector === "object-storage"));
});

test("creates connector fallback plan", () => {
  const plan = createConnectorFallbackPlan();
  assert.ok(plan.fallbacks.some((fallback) => fallback.connector === "postgres"));
  assert.ok(plan.fallbackPrinciple.includes("canonical"));
});

test("creates connector publication safety matrix", () => {
  const matrix = createConnectorPublicationSafetyMatrix();
  assert.ok(matrix.matrix.some((entry) => entry.connector === "ckan" && entry.safetyDecision === "dry-run-by-default"));
  assert.ok(matrix.matrix.every((entry) => entry.destructiveActions === false));
});

test("creates connector integration test plan", () => {
  const plan = createConnectorIntegrationTestPlan();
  assert.ok(plan.tests.some((entry) => entry.connector === "rdf-store"));
  assert.ok(plan.tests.some((entry) => entry.command.includes("worker")));
});
