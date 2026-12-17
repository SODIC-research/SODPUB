import test from "node:test";
import assert from "node:assert/strict";
import { createArchivePublicationGate, createImmutableReleaseSnapshot, createReleaseFreezeApiContract, createReleaseFreezeChecklist, createReleaseFreezePolicy, createReleaseFreezeReadiness } from "./releaseFreeze.js";

const blockedInput = {
  jobId: "job-1",
  title: "Dataset",
  packageRefreshStatus: { stale: true, refreshedAt: null },
  finalPublicationDecision: { readyForPublication: false, publicationMode: "research-controlled", blockingReasons: ["missing-signoff:data-steward"] },
  metadataSyncStatus: { synchronized: false },
  metadataApprovalState: { readyForHarvesting: false },
  dataDictionaryApprovalState: { state: "steward-review-required" },
  validationState: { valid: false, checkedArtifacts: 0, verifiedChecksums: 0, issueCount: 1 }
};

const readyInput = {
  jobId: "job-1",
  title: "Dataset",
  packageRefreshStatus: { stale: false, refreshedAt: "2026-01-01T00:00:00.000Z" },
  finalPublicationDecision: { readyForPublication: true, publicationMode: "research-controlled", blockingReasons: [] },
  metadataSyncStatus: { synchronized: true },
  metadataApprovalState: { readyForHarvesting: true },
  dataDictionaryApprovalState: { state: "approved-for-publication-metadata" },
  validationState: { valid: true, checkedArtifacts: 233, verifiedChecksums: 241, issueCount: 0 }
};

test("creates release freeze policy", () => {
  const policy = createReleaseFreezePolicy();
  assert.ok(policy.freezeRequirements.includes("package-refresh-status.stale=false"));
  assert.ok(policy.immutableAfterFreeze.includes("sodpub-output.zip"));
});

test("creates blocked and ready release freeze readiness", () => {
  const blocked = createReleaseFreezeReadiness(blockedInput);
  const ready = createReleaseFreezeReadiness(readyInput);
  assert.equal(blocked.readyToFreeze, false);
  assert.ok(blocked.blockingChecks.includes("package-not-stale"));
  assert.equal(ready.readyToFreeze, true);
});

test("creates immutable release snapshot", () => {
  const snapshot = createImmutableReleaseSnapshot(readyInput, { frozen: true, actor: "steward@example.org", rationale: "Release accepted." });
  assert.equal(snapshot.frozen, true);
  assert.equal(snapshot.actor, "steward@example.org");
  assert.ok(snapshot.immutableArtifacts.includes("checksums-sha256.txt"));
});

test("creates checklist and archive publication gate", () => {
  const checklist = createReleaseFreezeChecklist();
  const gate = createArchivePublicationGate(readyInput);
  assert.ok(checklist.checklist.some((item) => item.evidence === "package-refresh/package-refresh-status.json"));
  assert.equal(gate.passed, true);
});

test("creates release freeze API contract", () => {
  const contract = createReleaseFreezeApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("release-freeze/run")));
});
