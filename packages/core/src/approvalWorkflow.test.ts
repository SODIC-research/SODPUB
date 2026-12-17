import test from "node:test";
import assert from "node:assert/strict";
import { createApprovalWorkflowState, createExceptionRequestTemplate, createPublicationApprovalRecord, createRolePermissionMatrix, createSignOffChecklist } from "./approvalWorkflow.js";

const input = {
  jobId: "job-1",
  title: "Dataset",
  qualityBefore: { technical: 1, completeness: 0.8, consistency: 0.6, metadata: 0.6, overall: 0.75, metrics: {} },
  qualityAfter: { technical: 1, completeness: 0.9, consistency: 0.9, metadata: 0.9, overall: 0.925, metrics: {} },
  validationAfter: { csvwConformant: true, shaclConformant: true, issues: [] },
  privacyRisk: "low",
  securityGatePassed: true,
  federationReady: true,
  strictValidationProductionPassed: false
};

test("creates role permission matrix", () => {
  const matrix = createRolePermissionMatrix();
  assert.ok(matrix.roles.some((role) => role.role === "data-steward"));
  assert.equal(matrix.enforcement.roleHeader, "x-sodpub-role");
});

test("creates approval workflow state", () => {
  const state = createApprovalWorkflowState(input);
  assert.equal(state.state, "awaiting-final-signoff");
  assert.equal(state.productionState, "not-production-ready");
  assert.ok(state.productionOnlyFailedGates.includes("strict-production-validation"));
});

test("creates publication approval record", () => {
  const record = createPublicationApprovalRecord(input);
  assert.equal(record.decision, "manual-signoff-required");
  assert.ok(record.requiredSignoffs.includes("data-steward"));
});

test("creates exception request template", () => {
  const exception = createExceptionRequestTemplate({ ...input, privacyRisk: "high" });
  assert.ok(exception.failedGates.includes("privacy-risk-reviewed"));
  assert.equal(exception.template.approvalDecision, "pending");
});

test("creates signoff checklist", () => {
  const checklist = createSignOffChecklist(input);
  assert.ok(checklist.checklist.some((item) => item.requiredRole === "data-steward"));
  assert.ok(checklist.checklist.some((item) => item.evidence === "checksums-sha256.txt"));
});
