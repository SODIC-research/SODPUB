import test from "node:test";
import assert from "node:assert/strict";
import { createPublicReleaseApiContract, createPublicReleaseBundleManifest, createPublicReleaseCitationNote, createPublicReleaseFileIndex, createPublicReleaseLicenseNote, createPublicReleaseReadinessGate, createPublicReleaseReadme, createPublicReleaseReuseGuide } from "./publicReleaseBundle.js";

const input = {
  jobId: "job-1",
  title: "Dataset",
  description: "A test dataset",
  selector: {
    selectedDataset: "release-candidate/dataset_for_publication.csv",
    releaseMode: "improved",
    requiresHumanPrivacyDecision: false,
    privacyGateState: "passed"
  },
  readinessGate: {
    ready: true,
    blockingChecks: []
  },
  license: "CC-BY-4.0",
  publisher: "Example Publisher"
};

test("creates public release bundle manifest", () => {
  const manifest = createPublicReleaseBundleManifest(input);
  assert.equal(manifest.bundlePath, "release/public-release.zip");
  assert.ok(manifest.files.some((file) => file.path === "public-release/dataset.csv"));
  assert.equal(manifest.readiness, "ready");
});

test("creates public release readme", () => {
  const readme = createPublicReleaseReadme(input);
  assert.ok(readme.includes("# Dataset"));
  assert.ok(readme.includes("Release mode"));
});

test("creates public release license note and file index", () => {
  const license = createPublicReleaseLicenseNote(input);
  const index = createPublicReleaseFileIndex(input);
  assert.equal(license.license, "CC-BY-4.0");
  assert.ok(index.files.some((file) => file.path === "datapackage.json"));
});

test("creates public release reuse guide and citation note", () => {
  const guide = createPublicReleaseReuseGuide(input);
  const citation = createPublicReleaseCitationNote(input);
  assert.ok(guide.consumerGuidance.some((item) => item.includes("dataset.csv")));
  assert.ok(citation.citationArtifacts.includes("CITATION.cff"));
});

test("creates public release readiness gate", () => {
  const ready = createPublicReleaseReadinessGate(input);
  const blocked = createPublicReleaseReadinessGate({ ...input, license: null });
  assert.equal(ready.ready, true);
  assert.equal(blocked.ready, false);
  assert.ok(blocked.blockingChecks.includes("license-present"));
});

test("creates public release API contract", () => {
  const contract = createPublicReleaseApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("public-release")));
});
