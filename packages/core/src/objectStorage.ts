export const createObjectStorageExportPlan = (jobId: string, manifest: { artifacts?: Record<string, string> }) => {
  const artifacts = Object.entries(manifest.artifacts ?? {});
  return {
    schemaVersion: "sodpub-object-storage-export-plan-1.4.0",
    generatedAt: new Date().toISOString(),
    jobId,
    target: "S3-compatible object storage",
    defaultBucket: "sodpub-evidence",
    keyPrefix: `sodpub/${jobId}/`,
    objectCount: artifacts.length,
    objects: artifacts.map(([artifactKey, relativePath]) => ({
      artifactKey,
      relativePath,
      objectKey: `sodpub/${jobId}/${relativePath}`,
      contentDisposition: relativePath.endsWith(".pdf") || relativePath.endsWith(".zip") ? "attachment" : "inline"
    })),
    nonDestructive: true,
    note: "This plan mirrors the evidence package into object storage. The local evidence package remains the canonical scientific artifact."
  };
};

export const createObjectStorageRetentionPolicy = () => ({
  schemaVersion: "sodpub-object-storage-retention-policy-1.4.0",
  generatedAt: new Date().toISOString(),
  rules: [
    {
      scope: "original",
      prefix: "original/",
      retention: "permanent",
      mutability: "immutable",
      rationale: "Original data are required for reproducibility."
    },
    {
      scope: "improved",
      prefix: "improved/",
      retention: "permanent",
      mutability: "immutable-after-review",
      rationale: "Improved data are the publication candidate."
    },
    {
      scope: "metadata",
      prefix: "metadata/",
      retention: "permanent",
      mutability: "immutable-after-package-generation",
      rationale: "Metadata artifacts are required for interoperability and reuse."
    },
    {
      scope: "logs-and-reports",
      prefix: "provenance/ validation/ report/",
      retention: "operator-defined",
      mutability: "append-only-before-package-finalization",
      rationale: "Execution evidence supports auditability."
    }
  ],
  recommendedBucketSettings: {
    versioning: true,
    serverSideEncryption: true,
    publicAccess: false,
    lifecycleDeletion: "disabled-by-default"
  }
});

export const createObjectStorageIndex = (jobId: string, manifest: { artifacts?: Record<string, string> }) => ({
  schemaVersion: "sodpub-object-storage-index-1.4.0",
  generatedAt: new Date().toISOString(),
  jobId,
  bucket: "sodpub-evidence",
  prefix: `sodpub/${jobId}/`,
  objects: Object.entries(manifest.artifacts ?? {}).map(([artifactKey, relativePath]) => ({
    artifactKey,
    relativePath,
    objectKey: `sodpub/${jobId}/${relativePath}`,
    canonicalLocalPath: relativePath
  }))
});

export const createBackupRestorePlan = (jobId: string) => ({
  schemaVersion: "sodpub-backup-restore-plan-1.4.0",
  generatedAt: new Date().toISOString(),
  jobId,
  backupSources: [
    {
      source: "sodpub-output.zip",
      role: "canonical evidence package archive",
      restorePriority: 1
    },
    {
      source: "object-storage mirror",
      role: "operational artifact mirror for deployed systems",
      restorePriority: 2
    },
    {
      source: "PostgreSQL audit database",
      role: "operational job index and event history",
      restorePriority: 3
    }
  ],
  restoreProcedure: [
    "Restore the zipped evidence package first.",
    "Validate the restored package with npm run validate-package or the validation API.",
    "If object storage was used, mirror restored artifacts back to the configured bucket.",
    "If PostgreSQL was used, rebuild operational indexes from manifest.json and audit-event-export.json."
  ],
  scientificNote: "A restored package is scientifically reusable only if checksum validation succeeds."
});
