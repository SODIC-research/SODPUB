export const createPackageRefreshPolicy = () => ({
  schemaVersion: "sodpub-package-refresh-policy-1.34.0",
  generatedAt: new Date().toISOString(),
  purpose: "Keep manifest, checksums, zip archive, and validation state consistent after post-completion mutable API operations.",
  mutableOperations: [
    "data_dictionary.entry.updated",
    "publication_metadata.updated",
    "semantic_mappings.reviewed",
    "ckan.publish.executed",
    "metadata.materialized",
    "approval.signoff.recorded",
    "validators.external.executed"
  ],
  refreshRule: "After any mutable operation, the evidence package should be marked stale until checksums and the package archive are refreshed.",
  integrityRule: "The checksum file must be regenerated after all mutable artifacts are written and before the zip archive is rebuilt."
});

export const createPackageRefreshStatus = (input?: { stale?: boolean; reason?: string; refreshedAt?: string | null; lastMutationAt?: string | null }) => ({
  schemaVersion: "sodpub-package-refresh-status-1.34.0",
  generatedAt: new Date().toISOString(),
  stale: input?.stale ?? false,
  reason: input?.reason ?? "initial-package-generation",
  refreshedAt: input?.refreshedAt ?? null,
  lastMutationAt: input?.lastMutationAt ?? null,
  requiredAction: input?.stale ? "Run package refresh before external publication or archival release." : "No package refresh required."
});

export const createPackageRefreshApiContract = () => ({
  schemaVersion: "sodpub-package-refresh-api-contract-1.34.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/package-refresh",
      purpose: "Read package refresh policy, status, repackaging plan, mutation registry, validation state, and API contract."
    },
    {
      method: "POST",
      path: "/api/jobs/:jobId/package-refresh/run",
      purpose: "Regenerate checksums, rebuild the evidence package archive, and validate the refreshed package."
    }
  ],
  security: "Package refresh requires data-steward or admin role when role enforcement is enabled."
});

export const createRepackagingPlan = () => ({
  schemaVersion: "sodpub-repackaging-plan-1.34.0",
  generatedAt: new Date().toISOString(),
  steps: [
    {
      step: "detect-mutable-artifacts",
      action: "Inspect status and mutation registry."
    },
    {
      step: "write-refresh-status",
      action: "Record that refresh is running."
    },
    {
      step: "regenerate-checksums",
      action: "Delete stale checksum file, recalculate SHA-256 checksums for current evidence artifacts, and write checksums-sha256.txt."
    },
    {
      step: "rebuild-archive",
      action: "Recreate sodpub-output.zip from the current sodpub-output directory."
    },
    {
      step: "validate-package",
      action: "Run the evidence package validator against the refreshed directory."
    },
    {
      step: "record-refresh-report",
      action: "Write refresh report, validation summary, and package freshness status."
    }
  ],
  safetyRules: [
    "Never modify original/dataset.csv.",
    "Never refresh while a pipeline completion run is active.",
    "Do not publish if package validation fails.",
    "Record refresh actor and rationale in the audit trail when available."
  ]
});

export const createPostCompletionMutationRegistry = () => ({
  schemaVersion: "sodpub-post-completion-mutation-registry-1.34.0",
  generatedAt: new Date().toISOString(),
  mutations: [
    {
      mutation: 'ckan-publication-attempt', eventType: 'ckan.publish.executed',
      affectedArtifacts: ['connectors/ckan-publications/'], requiresPackageRefresh: true
    },
    {
      mutation: 'semantic-mapping-review', eventType: 'semantic_mappings.reviewed',
      affectedArtifacts: ['metadata/csvw-metadata.json', 'metadata/semantic-mapping-suggestions.json', 'metadata/semantic-mapping-review.json', 'metadata-stewardship/publication-metadata-draft.json', 'connectors/ckan-action-payload.json', 'connectors/ckan-package-preview.json', 'connectors/ckan-publication-dry-run.json', 'connectors/ckan-upload-plan.json'],
      requiresPackageRefresh: true
    },
    {
      mutation: "data-dictionary-update",
      eventType: "data_dictionary.entry.updated",
      affectedArtifacts: [
        "preview/data-dictionary-draft.json",
        "dictionary/data-dictionary-completeness-report.json",
        "dictionary/data-dictionary-approval-state.json",
        "dictionary/data-dictionary-change-log.json"
      ],
      requiresPackageRefresh: true
    },
    {
      mutation: "publication-metadata-update",
      eventType: "publication_metadata.updated",
      affectedArtifacts: [
        "metadata-stewardship/publication-metadata-draft.json",
        "metadata-stewardship/metadata-completeness-report.json",
        "metadata-stewardship/metadata-approval-state.json",
        "metadata-stewardship/metadata-change-log.json",
        'connectors/ckan-action-payload.json', 'connectors/ckan-package-preview.json', 'connectors/ckan-publication-dry-run.json', 'connectors/ckan-upload-plan.json'
      ],
      requiresPackageRefresh: true
    },
    {
      mutation: "metadata-materialization",
      eventType: "metadata.materialized",
      affectedArtifacts: [
        "metadata/dcat.ttl",
        "metadata/dcat-ap-de.ttl",
        "metadata-stewardship/metadata-materialization-report.json",
        "metadata-stewardship/metadata-sync-status.json",
        'connectors/ckan-action-payload.json', 'connectors/ckan-package-preview.json', 'connectors/ckan-publication-dry-run.json', 'connectors/ckan-upload-plan.json'
      ],
      requiresPackageRefresh: true
    },
    {
      mutation: "signoff-update",
      eventType: "approval.signoff.recorded",
      affectedArtifacts: [
        "approval/signoff-ledger.json",
        "approval/signoff-validation-report.json",
        "approval/final-publication-decision.json"
      ],
      requiresPackageRefresh: true
    },
    {
      mutation: "external-validator-run",
      eventType: "validators.external.executed",
      affectedArtifacts: [
        "validation/external-validator-results.json",
        "validation/external-validator-raw/"
      ],
      requiresPackageRefresh: true
    }
  ]
});

export const createPackageIntegrityValidationState = (input?: { valid?: boolean | null; checkedArtifacts?: number; verifiedChecksums?: number; issueCount?: number }) => ({
  schemaVersion: "sodpub-package-integrity-validation-state-1.34.0",
  generatedAt: new Date().toISOString(),
  valid: input?.valid ?? null,
  checkedArtifacts: input?.checkedArtifacts ?? 0,
  verifiedChecksums: input?.verifiedChecksums ?? 0,
  issueCount: input?.issueCount ?? 0,
  state: input?.valid === true ? "valid" : input?.valid === false ? "invalid" : "not-yet-refreshed"
});

export const createPackageRefreshReport = (input: {
  startedAt: string;
  finishedAt: string;
  actor?: string | null;
  rationale?: string | null;
  packagePath: string;
  validation: { valid: boolean; checkedArtifacts: number; verifiedChecksums: number; issues?: unknown[] };
}) => ({
  schemaVersion: "sodpub-package-refresh-report-1.34.0",
  generatedAt: new Date().toISOString(),
  startedAt: input.startedAt,
  finishedAt: input.finishedAt,
  actor: input.actor ?? null,
  rationale: input.rationale ?? null,
  packagePath: input.packagePath,
  validation: {
    valid: input.validation.valid,
    checkedArtifacts: input.validation.checkedArtifacts,
    verifiedChecksums: input.validation.verifiedChecksums,
    issueCount: input.validation.issues?.length ?? 0
  },
  refreshed: input.validation.valid
});
