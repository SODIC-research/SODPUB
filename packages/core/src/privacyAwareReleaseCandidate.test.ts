import test from "node:test";
import assert from "node:assert/strict";
import { createConnectorDatasetRoutingPolicy, createPublicationPackageReadinessGate, createReleaseArtifactRoutingPlan, createReleaseCandidateApiContract, createReleaseCandidateDatasetSelector, createReleaseCandidateManifest, createReleaseCandidateProvenance, createReleaseDownloadIndex } from "./privacyAwareReleaseCandidate.js";

const passedGate = { state: "passed", mayPublishAutomatically: true, blockingReasons: [], warningReasons: [] };
const blockedGate = { state: "blocked", mayPublishAutomatically: false, blockingReasons: ["high-risk column"], warningReasons: [] };
const redactionReady = { state: "redaction-prepared", redactionPrepared: true, nextAction: "Review redacted dataset." };
const redactionMissing = { state: "manual-review-required", redactionPrepared: false };

test("selects improved dataset when privacy gate passed", () => {
  const selector = createReleaseCandidateDatasetSelector(passedGate, redactionReady);
  assert.equal(selector.selectedDataset, "improved/dataset_improved.csv");
  assert.equal(selector.releaseMode, "improved");
  assert.equal(selector.requiresHumanPrivacyDecision, false);
});

test("selects redacted dataset when privacy gate is blocked but redaction is prepared", () => {
  const selector = createReleaseCandidateDatasetSelector(blockedGate, redactionReady);
  assert.equal(selector.selectedDataset, "redacted/dataset_redacted.csv");
  assert.equal(selector.releaseMode, "redacted-review-candidate");
  assert.equal(selector.requiresHumanPrivacyDecision, true);
});

test("creates release candidate manifest and routing plan", () => {
  const selector = createReleaseCandidateDatasetSelector(blockedGate, redactionReady);
  const manifest = createReleaseCandidateManifest("job-1", "Dataset", selector, { affectedColumns: 2, affectedCells: 5, target: "redacted/dataset_redacted.csv" });
  const routing = createReleaseArtifactRoutingPlan(selector);
  assert.equal(manifest.dataset.selectedDataset, "redacted/dataset_redacted.csv");
  assert.ok(routing.routes.some((route) => route.consumer === "ckan-connector"));
});

test("creates connector policy and download index", () => {
  const selector = createReleaseCandidateDatasetSelector(blockedGate, redactionReady);
  const policy = createConnectorDatasetRoutingPolicy(selector);
  const downloads = createReleaseDownloadIndex(selector);
  assert.equal(policy.connectorPublicationAllowed, false);
  assert.ok(downloads.downloads.some((item) => item.id === "release-candidate-dataset"));
});

test("creates publication package readiness gate", () => {
  const blockedSelector = createReleaseCandidateDatasetSelector(blockedGate, redactionReady);
  const passedSelector = createReleaseCandidateDatasetSelector(passedGate, redactionMissing);
  const blocked = createPublicationPackageReadinessGate(blockedSelector, { packageValid: true, metadataReady: true, dictionaryReady: true });
  const passed = createPublicationPackageReadinessGate(passedSelector, { packageValid: true, metadataReady: true, dictionaryReady: true });
  assert.equal(blocked.ready, false);
  assert.equal(passed.ready, true);
});

test("creates release candidate provenance and API contract", () => {
  const selector = createReleaseCandidateDatasetSelector(passedGate, redactionMissing);
  const manifest = createReleaseCandidateManifest("job-1", "Dataset", selector, {});
  const provenance = createReleaseCandidateProvenance(selector, manifest);
  const contract = createReleaseCandidateApiContract();
  assert.equal(provenance.selectedDataset, "improved/dataset_improved.csv");
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("release-candidate")));
});
