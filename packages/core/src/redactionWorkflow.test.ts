import test from "node:test";
import assert from "node:assert/strict";
import { createAnonymizationPolicy, createRedactedDatasetPreview, createRedactedRecords, createRedactionApiContract, createRedactionExecutionPlan, createRedactionImpactSummary, createRedactionRuleCatalog, createRedactionWorkflowState, createReleaseSafeColumnSet } from "./redactionWorkflow.js";

const parsed = {
  delimiter: ",",
  header: ["email", "plz", "name", "value"],
  records: [
    { email: "a@example.org", plz: "09111", name: "Alice", value: "10" },
    { email: "b@example.org", plz: "09112", name: "Bob", value: "20" }
  ],
  rows: [],
  raw: "",
  hasBom: false
};

const gate = {
  state: "blocked" as const,
  blockingReasons: ["high-risk personal data indicator in email"],
  warningReasons: []
};

const template = {
  affectedColumns: ["email", "plz", "name"]
};

test("creates redaction rule catalog", () => {
  const catalog = createRedactionRuleCatalog();
  assert.ok(catalog.rules.some((rule) => rule.id === "remove-value"));
  assert.ok(catalog.rules.every((rule) => rule.reversible === false));
});

test("creates redaction execution plan", () => {
  const plan = createRedactionExecutionPlan(parsed, gate, template);
  assert.equal(plan.executable, true);
  assert.ok(plan.operations.some((operation) => operation.column === "email" && operation.strategy === "remove-value"));
});

test("creates redacted records", () => {
  const plan = createRedactionExecutionPlan(parsed, gate, template);
  const records = createRedactedRecords(parsed, plan);
  assert.equal(records[0].email, "");
  assert.equal(records[0].plz, "09***");
  assert.equal(records[0].value, "10");
});

test("creates redacted dataset preview and impact summary", () => {
  const plan = createRedactionExecutionPlan(parsed, gate, template);
  const preview = createRedactedDatasetPreview(parsed, plan);
  const impact = createRedactionImpactSummary(parsed, plan);
  assert.equal(preview.redactedColumnCount, 3);
  assert.equal(impact.affectedColumns, 3);
  assert.equal(impact.affectedCells, 6);
});

test("creates release-safe column set, anonymization policy, workflow state, and API contract", () => {
  const plan = createRedactionExecutionPlan(parsed, gate, template);
  const safeColumns = createReleaseSafeColumnSet(parsed, plan);
  const policy = createAnonymizationPolicy();
  const state = createRedactionWorkflowState(gate, plan);
  const contract = createRedactionApiContract();
  assert.ok(safeColumns.columns.some((column) => column.column === "email" && column.releaseMode === "redacted"));
  assert.ok(policy.policy.some((rule) => rule.includes("legal anonymization")));
  assert.equal(state.state, "redaction-prepared");
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("redaction")));
});
