import test from "node:test";
import assert from "node:assert/strict";
import { createApiEndpointContract, createAuditEventExport, createPostgresAuditContract, createStoragePolicy } from "./persistence.js";

const quality = {
  technical: 0.8,
  completeness: 0.8,
  consistency: 0.8,
  metadata: 0.8,
  overall: 0.8,
  metrics: {}
};

test("creates PostgreSQL audit contract", () => {
  const contract = createPostgresAuditContract();
  assert.ok(contract.tables.some((table) => table.table === "sodpub_jobs"));
  assert.ok(contract.tables.some((table) => table.table === "sodpub_audit_events"));
  assert.ok(contract.tables.some((table) => table.table === "sodpub_frontend_user_statistics"));
});

test("creates API endpoint contract", () => {
  const contract = createApiEndpointContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path === "/api/jobs/:jobId/review"));
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path === "/api/jobs/:jobId/audit-events"));
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path === "/api/user-statistics/events"));
});

test("creates storage policy", () => {
  const policy = createStoragePolicy();
  assert.equal(policy.policy.originalCsv.mutability, "immutable");
});

test("creates audit event export", () => {
  const exportData = createAuditEventExport("job-1", { title: "Dataset", originalFileName: "dataset.csv" }, quality, { ...quality, overall: 0.9 }, [
    { suggestionId: "s1", accepted: true, rationale: "ok" }
  ]);
  assert.equal(exportData.events.length, 3);
  assert.equal(exportData.events[2].payload.qualityDelta, 0.1);
});
