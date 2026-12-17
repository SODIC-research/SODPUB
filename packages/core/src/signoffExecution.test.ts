import test from "node:test";
import assert from "node:assert/strict";
import { createApprovalAuditPolicy, createFinalPublicationDecision, createSignoffApiContract, createSignoffLedger, createSignoffValidationReport } from "./signoffExecution.js";

const input = {
  jobId: "job-1",
  privacyRisk: "low",
  approvalState: "awaiting-final-signoff",
  productionState: "not-production-ready"
};

test("creates signoff ledger", () => {
  const ledger = createSignoffLedger(input);
  assert.equal(ledger.records.length, 1);
  assert.equal(ledger.records[0].role, "data-steward");
});

test("adds privacy reviewer for high privacy risk", () => {
  const ledger = createSignoffLedger({ ...input, privacyRisk: "high" });
  assert.ok(ledger.requiredRoles.includes("privacy-reviewer"));
});

test("creates signoff API contract", () => {
  const contract = createSignoffApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("signoff")));
});

test("creates approval audit policy", () => {
  const policy = createApprovalAuditPolicy();
  assert.ok(policy.auditEvents.some((event) => event.eventType === "approval.signoff.recorded"));
});

test("validates pending signoff ledger", () => {
  const ledger = createSignoffLedger(input);
  const report = createSignoffValidationReport(ledger);
  assert.equal(report.valid, false);
  assert.ok(report.missingRoles.includes("data-steward"));
});

test("creates final publication decision", () => {
  const ledger = createSignoffLedger(input);
  ledger.records[0].decision = "approved";
  ledger.records[0].actor = "steward@example.org";
  ledger.records[0].rationale = "Ready for controlled publication.";
  ledger.records[0].timestamp = "2026-01-01T00:00:00.000Z";
  const decision = createFinalPublicationDecision(input, ledger);
  assert.equal(decision.readyForPublication, true);
  assert.equal(decision.publicationMode, "research-controlled");
});
