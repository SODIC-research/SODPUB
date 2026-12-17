import test from "node:test";
import assert from "node:assert/strict";
import { createArtifactAccessApiContract, createArtifactAccessPolicy, createArtifactBundleCatalog, createArtifactCitationIndex, createArtifactDownloadIndex, createSafeArtifactPathPolicy } from "./artifactAccess.js";

test("creates artifact access policy", () => {
  const policy = createArtifactAccessPolicy();
  assert.equal(policy.accessModel.defaultVisibility, "operator-only");
  assert.ok(policy.artifactClasses.some((item) => item.class === "public-after-release"));
});

test("creates artifact download index", () => {
  const index = createArtifactDownloadIndex();
  assert.ok(index.downloads.some((download) => download.id === "improved-csv"));
  assert.ok(index.downloads.some((download) => download.id === "full-package"));
});

test("creates safe artifact path policy", () => {
  const policy = createSafeArtifactPathPolicy();
  assert.equal(policy.allowedPackageArchiveReference, "../sodpub-output.zip");
  assert.ok(policy.rules.some((rule) => rule.rule === "no-traversal"));
});

test("creates artifact bundle catalog", () => {
  const catalog = createArtifactBundleCatalog();
  assert.ok(catalog.bundles.some((bundle) => bundle.id === "complete-package"));
});

test("creates artifact citation index and API contract", () => {
  const citation = createArtifactCitationIndex();
  const contract = createArtifactAccessApiContract();
  assert.ok(citation.citationTargets.some((target) => target.artifact === "CITATION.cff"));
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("artifacts/file")));
});
