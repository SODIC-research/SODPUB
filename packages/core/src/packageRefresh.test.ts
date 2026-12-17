import test from "node:test";
import assert from "node:assert/strict";
import { createPackageIntegrityValidationState, createPackageRefreshApiContract, createPackageRefreshPolicy, createPackageRefreshReport, createPackageRefreshStatus, createPostCompletionMutationRegistry, createRepackagingPlan } from "./packageRefresh.js";

test("creates package refresh policy", () => {
  const policy = createPackageRefreshPolicy();
  assert.ok(policy.mutableOperations.includes("publication_metadata.updated"));
  assert.ok(policy.integrityRule.includes("checksum"));
});

test("creates package refresh status", () => {
  const fresh = createPackageRefreshStatus();
  const stale = createPackageRefreshStatus({ stale: true, reason: "metadata update" });
  assert.equal(fresh.stale, false);
  assert.equal(stale.requiredAction, "Run package refresh before external publication or archival release.");
});

test("creates package refresh API contract and repackaging plan", () => {
  const contract = createPackageRefreshApiContract();
  const plan = createRepackagingPlan();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("package-refresh/run")));
  assert.ok(plan.steps.some((step) => step.step === "regenerate-checksums"));
});

test("creates post completion mutation registry", () => {
  const registry = createPostCompletionMutationRegistry();
  assert.ok(registry.mutations.some((mutation) => mutation.eventType === "metadata.materialized"));
  assert.ok(registry.mutations.every((mutation) => mutation.requiresPackageRefresh));
});

test("creates integrity validation state and refresh report", () => {
  const state = createPackageIntegrityValidationState({ valid: true, checkedArtifacts: 10, verifiedChecksums: 12, issueCount: 0 });
  const report = createPackageRefreshReport({
    startedAt: "2026-01-01T00:00:00.000Z",
    finishedAt: "2026-01-01T00:00:01.000Z",
    packagePath: "sodpub-output.zip",
    validation: { valid: true, checkedArtifacts: 10, verifiedChecksums: 12, issues: [] }
  });
  assert.equal(state.state, "valid");
  assert.equal(report.refreshed, true);
});
