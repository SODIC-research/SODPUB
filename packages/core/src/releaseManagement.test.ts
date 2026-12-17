import test from "node:test";
import assert from "node:assert/strict";
import { createDatasetVersionDiff, createDatasetVersionManifest, createLandingPageMetadata, createPublicationDecisionRecord, createReleaseNotesMarkdown } from "./releaseManagement.js";

const profileBefore = {
  rowCount: 2,
  columnCount: 2,
  duplicateRowCount: 0,
  columns: [
    { name: "id", normalizedName: "id", datatype: "integer" as const, missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["1", "2"] },
    { name: "date", normalizedName: "date", datatype: "string" as const, missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["01.01.2026"] }
  ]
};

const profileAfter = {
  rowCount: 2,
  columnCount: 2,
  duplicateRowCount: 0,
  columns: [
    { name: "id", normalizedName: "id", datatype: "integer" as const, missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["1", "2"] },
    { name: "date", normalizedName: "date", datatype: "date" as const, missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["2026-01-01"] }
  ]
};

const qualityBefore = { technical: 1, completeness: 1, consistency: 0.5, metadata: 0.5, overall: 0.75, metrics: {} };
const qualityAfter = { technical: 1, completeness: 1, consistency: 1, metadata: 0.9, overall: 0.975, metrics: {} };
const validationAfter = { csvwConformant: true, shaclConformant: true, issues: [] };
const reviewedSuggestions = [
  { id: "s1", rowIndex: 0, column: "date", oldValue: "01.01.2026", newValue: "2026-01-01", rule: "value.normalize_iso_date", confidence: 0.9, accepted: true, rationale: "ok" }
];

const input = {
  jobId: "job-1",
  title: "Dataset",
  description: "Description",
  profileBefore,
  profileAfter,
  qualityBefore,
  qualityAfter,
  validationAfter,
  reviewedSuggestions
};

test("creates dataset version manifest", () => {
  const manifest = createDatasetVersionManifest(input);
  assert.equal(manifest.dataset.releaseCandidate, true);
  assert.equal(manifest.quality.delta, 0.225);
});

test("creates dataset version diff", () => {
  const diff = createDatasetVersionDiff(input);
  assert.equal(diff.changedDatatypes.length, 1);
  assert.equal(diff.compatibility.breakingSchemaChange, true);
  assert.equal(diff.acceptedChanges.length, 1);
});

test("creates publication decision record", () => {
  const record = createPublicationDecisionRecord(input);
  assert.equal(record.decision, "release-candidate");
  assert.ok(record.gates.every((gate) => gate.passed));
});

test("creates release notes markdown", () => {
  const markdown = createReleaseNotesMarkdown(input);
  assert.ok(markdown.includes("# Release Notes"));
  assert.ok(markdown.includes("value.normalize_iso_date"));
});

test("creates landing page metadata", () => {
  const metadata = createLandingPageMetadata(input);
  assert.equal(metadata.summary.acceptedChanges, 1);
  assert.ok(metadata.recommendedLinks.some((link) => link.path === "manifest.json"));
});
