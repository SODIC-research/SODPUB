import test from "node:test";
import assert from "node:assert/strict";
import { createOperatorActionApiContract, createOperatorActionAuditTemplate, createOperatorActionExecutionPolicy, createOperatorActionHistoryPlaceholder, createOperatorActionSafetyMatrix, createOperatorCommandPalette, createQuickActionRegistry } from "./operatorActionCommandPalette.js";

const context = {
  jobId: "job-1",
  status: "completed",
  packageStale: true,
  metadataReady: true,
  dictionaryReady: false,
  releaseFrozen: false,
  neo4jConfigured: true,
  rdfStoreConfigured: true,
  ckanConfigured: false
};

test("creates operator action execution policy", () => {
  const policy = createOperatorActionExecutionPolicy();
  assert.equal(policy.defaultMode, "safe-dry-run-first");
  assert.ok(policy.rules.some((rule) => rule.includes("explicit")));
});

test("creates quick action registry", () => {
  const registry = createQuickActionRegistry(context);
  assert.ok(registry.actions.some((action) => action.id === "refresh-package" && action.recommended));
  assert.ok(registry.actions.some((action) => action.id === "neo4j-smoke" && action.enabled));
});

test("creates operator action safety matrix", () => {
  const matrix = createOperatorActionSafetyMatrix();
  assert.ok(matrix.matrix.some((entry) => entry.actionId === "release-freeze" && entry.risk === "high"));
});

test("creates operator command palette", () => {
  const palette = createOperatorCommandPalette(context);
  assert.ok(palette.groups.some((group) => group.group === "Required next steps"));
  assert.ok(palette.groups.some((group) => group.actions.includes("neo4j-smoke")));
});

test("creates action history and audit template", () => {
  const history = createOperatorActionHistoryPlaceholder();
  const audit = createOperatorActionAuditTemplate();
  assert.equal(history.actions.length, 0);
  assert.equal(audit.eventFields.actionId, "string");
});

test("creates operator action API contract", () => {
  const contract = createOperatorActionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("operator-actions")));
});
