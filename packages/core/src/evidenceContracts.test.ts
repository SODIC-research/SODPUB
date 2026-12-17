import test from "node:test";
import assert from "node:assert/strict";
import { createArtifactIndex, createCkanUploadPlan, createCompletenessMatrix, createEvidenceManifestSchema, createOperatorActionList } from "./evidenceContracts.js";

test("creates artifact index with mime types", () => {
  const index = createArtifactIndex({
    artifacts: {
      originalCsv: "original/dataset.csv",
      dcatTurtle: "metadata/dcat.ttl"
    }
  });
  assert.equal(index.artifactCount, 2);
  assert.equal(index.artifacts[0].mimeType, "text/csv");
  assert.equal(index.artifacts[1].mimeType, "text/turtle");
});

test("creates completeness matrix dimensions", () => {
  const matrix = createCompletenessMatrix({
    artifacts: {
      originalCsv: "original/dataset.csv",
      improvedCsv: "improved/dataset_improved.csv",
      datasetFingerprint: "evaluation/dataset-fingerprint.json"
    }
  });
  assert.ok(matrix.dimensions.length >= 5);
  assert.equal(matrix.dimensions[0].completeness, 1);
});

test("creates JSON schema contracts", () => {
  const schema = createEvidenceManifestSchema();
  assert.equal(schema.type, "object");
  assert.ok(schema.required.includes("artifacts"));
});

test("creates operator action list and CKAN upload plan", () => {
  const actions = createOperatorActionList([], {
    technical: 0.5,
    completeness: 0.5,
    consistency: 0.5,
    metadata: 0.4,
    overall: 0.5,
    metrics: {}
  }, {
    technical: 0.8,
    completeness: 0.8,
    consistency: 0.8,
    metadata: 0.7,
    overall: 0.78,
    metrics: {}
  });
  const plan = createCkanUploadPlan("job-1", "Municipal Budget", "Budget data");
  assert.ok(actions.actionCount >= 1);
  assert.equal(plan.steps.length, 8);
  assert.equal(plan.deletesRemoteDatasets, false);
  assert.equal(plan.dataset.name, 'sodpub-job-1');
});
