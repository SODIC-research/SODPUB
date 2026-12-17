import test from "node:test";
import assert from "node:assert/strict";
import { createArtifactCitationBundle, createGitHubReleasePlan, createOpenScienceReadiness, createReplicationPackageManifest, createZenodoMetadataDraft } from "./publication.js";

const input = {
  jobId: "job-1",
  title: "Dataset",
  description: "Description",
  qualityBefore: { technical: 1, completeness: 0.8, consistency: 0.6, metadata: 0.6, overall: 0.75, metrics: {} },
  qualityAfter: { technical: 1, completeness: 0.9, consistency: 0.9, metadata: 0.9, overall: 0.925, metrics: {} },
  validationAfter: { csvwConformant: true, shaclConformant: true, issues: [] },
  reviewedSuggestions: [
    { id: "s1", rowIndex: 0, column: "date", oldValue: "01.01.2026", newValue: "2026-01-01", rule: "value.normalize_iso_date", confidence: 0.9, accepted: true, rationale: "ok" },
    { id: "s2", rowIndex: null, column: "header", oldValue: "Date", newValue: "date", rule: "header.normalized_snake_case", confidence: 0.98, accepted: false, rationale: "keep original" }
  ]
};

test("creates replication package manifest", () => {
  const manifest = createReplicationPackageManifest(input);
  assert.ok(manifest.requiredForReplication.some((artifact) => artifact.artifact === "checksums-sha256.txt"));
  assert.equal(manifest.qualitySummary.delta, 0.175);
});

test("creates Zenodo metadata draft", () => {
  const metadata = createZenodoMetadataDraft(input);
  assert.equal(metadata.metadata.upload_type, "dataset");
  assert.equal(metadata.depositionReadiness.readyForDirectUpload, false);
});

test("creates GitHub release plan", () => {
  const plan = createGitHubReleasePlan(input);
  assert.equal(plan.release.draft, true);
  assert.ok(plan.assets.some((asset) => asset.path === "sodpub-output.zip"));
});

test("creates artifact citation bundle", () => {
  const bundle = createArtifactCitationBundle(input);
  assert.ok(bundle.citationTargets.some((target) => target.artifact === "CITATION.cff"));
  assert.ok(bundle.recommendedCitationText.includes("job-1"));
});

test("creates open science readiness", () => {
  const readiness = createOpenScienceReadiness(input);
  assert.equal(readiness.ready, true);
  assert.ok(readiness.checks.some((check) => check.check === "citation-metadata-present"));
});
