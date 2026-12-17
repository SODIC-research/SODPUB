import test from "node:test";
import assert from "node:assert/strict";
import { createBackupRestorePlan, createObjectStorageExportPlan, createObjectStorageIndex, createObjectStorageRetentionPolicy } from "./objectStorage.js";

const manifest = {
  artifacts: {
    originalCsv: "original/dataset.csv",
    improvedCsv: "improved/dataset_improved.csv",
    reportPdf: "report/report.pdf"
  }
};

test("creates object storage export plan", () => {
  const plan = createObjectStorageExportPlan("job-1", manifest);
  assert.equal(plan.objectCount, 3);
  assert.ok(plan.objects[0].objectKey.startsWith("sodpub/job-1/"));
});

test("creates object storage retention policy", () => {
  const policy = createObjectStorageRetentionPolicy();
  assert.equal(policy.recommendedBucketSettings.versioning, true);
  assert.ok(policy.rules.some((rule) => rule.scope === "original"));
});

test("creates object storage index", () => {
  const index = createObjectStorageIndex("job-1", manifest);
  assert.equal(index.objects.length, 3);
  assert.equal(index.bucket, "sodpub-evidence");
});

test("creates backup restore plan", () => {
  const plan = createBackupRestorePlan("job-1");
  assert.equal(plan.backupSources[0].restorePriority, 1);
  assert.ok(plan.restoreProcedure.length >= 3);
});
