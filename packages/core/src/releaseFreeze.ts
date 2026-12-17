export type ReleaseFreezeInput = {
  jobId: string;
  title: string;
  packageRefreshStatus?: { stale?: boolean; refreshedAt?: string | null };
  finalPublicationDecision?: { readyForPublication?: boolean; publicationMode?: string; blockingReasons?: string[] };
  metadataSyncStatus?: { synchronized?: boolean };
  metadataApprovalState?: { readyForHarvesting?: boolean };
  dataDictionaryApprovalState?: { state?: string };
  validationState?: { valid?: boolean | null; verifiedChecksums?: number; checkedArtifacts?: number; issueCount?: number };
};

export const createReleaseFreezePolicy = () => ({
  schemaVersion: "sodpub-release-freeze-policy-1.35.0",
  generatedAt: new Date().toISOString(),
  purpose: "Record intended freeze readiness after publication gates pass. Retain actual file bytes through the versioned /releases endpoints.",
  freezeRequirements: [
    "package-refresh-status.stale=false",
    "package-integrity-validation-state.valid=true",
    "final-publication-decision.readyForPublication=true",
    "metadata-sync-status.synchronized=true",
    "metadata-approval-state.readyForHarvesting=true",
    "data-dictionary-approval-state approved or explicitly documented as not publication-critical"
  ],
  immutableAfterFreeze: [
    "original/dataset.csv",
    "improved/dataset_improved.csv",
    "metadata/dcat.ttl",
    "metadata/dcat-ap-de.ttl",
    "checksums-sha256.txt",
    "manifest.json",
    "sodpub-output.zip"
  ],
  rule: "This legacy descriptor does not make working files immutable. Use a versioned archival release to retain separate bytes; later working edits do not replace that version."
});

export const createReleaseFreezeReadiness = (input: ReleaseFreezeInput) => {
  const checks = [
    {
      check: "package-not-stale",
      passed: input.packageRefreshStatus?.stale === false,
      observed: input.packageRefreshStatus?.stale ?? null
    },
    {
      check: "package-integrity-valid",
      passed: input.validationState?.valid === true,
      observed: input.validationState?.valid ?? null
    },
    {
      check: "publication-approved",
      passed: input.finalPublicationDecision?.readyForPublication === true,
      observed: input.finalPublicationDecision?.readyForPublication ?? null
    },
    {
      check: "metadata-synchronized",
      passed: input.metadataSyncStatus?.synchronized === true,
      observed: input.metadataSyncStatus?.synchronized ?? null
    },
    {
      check: "metadata-approved-for-harvesting",
      passed: input.metadataApprovalState?.readyForHarvesting === true,
      observed: input.metadataApprovalState?.readyForHarvesting ?? null
    },
    {
      check: "data-dictionary-reviewed",
      passed: input.dataDictionaryApprovalState?.state === "approved-for-publication-metadata",
      observed: input.dataDictionaryApprovalState?.state ?? null
    }
  ];

  return {
    schemaVersion: "sodpub-release-freeze-readiness-1.35.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    readyToFreeze: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check)
  };
};

export const createImmutableReleaseSnapshot = (input: ReleaseFreezeInput, options?: { frozen?: boolean; actor?: string | null; rationale?: string | null }) => ({
  schemaVersion: "sodpub-immutable-release-snapshot-1.35.0",
  storageSemantics: "descriptor-only",
  retainedFiles: false,
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  title: input.title,
  frozen: options?.frozen === true,
  actor: options?.actor ?? null,
  rationale: options?.rationale ?? null,
  packageRefreshedAt: input.packageRefreshStatus?.refreshedAt ?? null,
  publicationMode: input.finalPublicationDecision?.publicationMode ?? "unknown",
  verifiedChecksums: input.validationState?.verifiedChecksums ?? 0,
  checkedArtifacts: input.validationState?.checkedArtifacts ?? 0,
  immutableArtifacts: [
    "manifest.json",
    "checksums-sha256.txt",
    "sodpub-output.zip",
    "original/dataset.csv",
    "improved/dataset_improved.csv",
    "metadata/dcat.ttl",
    "metadata/dcat-ap-de.ttl",
    "provenance/prov-o.ttl",
    "report/report.html",
    "report/report.pdf"
  ],
  note: options?.frozen === true
    ? "This descriptor records intended release state. It does not retain immutable file bytes; use the versioned /releases endpoints for a retained archive."
    : "This is a planned snapshot and is not yet frozen."
});

export const createReleaseFreezeChecklist = () => ({
  schemaVersion: "sodpub-release-freeze-checklist-1.35.0",
  generatedAt: new Date().toISOString(),
  checklist: [
    {
      item: "Refresh package after all post-completion edits",
      evidence: "package-refresh/package-refresh-status.json",
      required: true
    },
    {
      item: "Verify checksum and evidence package validation",
      evidence: "package-refresh/package-integrity-validation-state.json",
      required: true
    },
    {
      item: "Verify final publication decision",
      evidence: "approval/final-publication-decision.json",
      required: true
    },
    {
      item: "Verify metadata synchronization",
      evidence: "metadata-stewardship/metadata-sync-status.json",
      required: true
    },
    {
      item: "Verify publication metadata approval",
      evidence: "metadata-stewardship/metadata-approval-state.json",
      required: true
    },
    {
      item: "Verify data dictionary approval or document exception",
      evidence: "dictionary/data-dictionary-approval-state.json",
      required: true
    }
  ]
});

export const createArchivePublicationGate = (input: ReleaseFreezeInput) => {
  const readiness = createReleaseFreezeReadiness(input);
  return {
    schemaVersion: "sodpub-archive-publication-gate-1.35.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    passed: readiness.readyToFreeze,
    gate: "archive-publication-freeze",
    blockingChecks: readiness.blockingChecks,
    recommendation: readiness.readyToFreeze
      ? "Evidence package can be frozen for archival publication."
      : "Resolve blocking checks before claiming an immutable archival release."
  };
};

export const createReleaseFreezeApiContract = () => ({
  schemaVersion: "sodpub-release-freeze-api-contract-1.35.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/release-freeze",
      purpose: "Read release freeze policy, readiness, planned immutable snapshot, checklist, archive publication gate, and API contract."
    },
    {
      method: "POST",
      path: "/api/jobs/:jobId/release-freeze/run",
      purpose: "Create an immutable release snapshot after all release gates pass."
    }
  ],
  security: "Release freeze requires data-steward or admin role when role enforcement is enabled."
});
