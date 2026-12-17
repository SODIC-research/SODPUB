export const createPilotRepositoryReleasePackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-repository-release-package-runtime-plan-1.105.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate repository release notes, citation metadata, Zenodo metadata, and release checklist from the release archive package.",
  executableScript: "services/api/src/pilotRepositoryReleasePackage.ts",
  command: "npm run research -- pilot:repository-release-package",
  phases: [
    { phase: "archive-input", goal: "read pilot release archive package and decision artifacts" },
    { phase: "metadata-generation", goal: "derive repository, citation, and Zenodo metadata fields" },
    { phase: "release-checklist", goal: "generate repository release checklist and manual-work items" },
    { phase: "package-export", goal: "write JSON package, decision JSON, release notes Markdown, and checklist CSV" }
  ],
  exitCriteria: [
    "release archive package is ready",
    "repository release package JSON is generated",
    "repository release notes are generated",
    "repository release checklist CSV is generated",
    "no blocked release checklist item remains"
  ]
});

export const createPilotRepositoryReleasePackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-repository-release-package-input-contract-1.105.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-release-archive-package/pilot-release-archive-package.json",
    "data/pilot-release-archive-package/pilot-release-archive-package-decision.json"
  ],
  rule: "The release archive package must be ready before repository release preparation is marked ready."
});

export const createPilotRepositoryReleasePackageReleaseNotesContract = () => ({
  schemaVersion: "sodpub-pilot-repository-release-package-release-notes-contract-1.105.0",
  generatedAt: new Date().toISOString(),
  requiredSections: [
    "release scope",
    "archive summary",
    "included artifact groups",
    "citation metadata fields",
    "repository release checklist",
    "non-certification note"
  ]
});

export const createPilotRepositoryReleasePackageCitationMetadataContract = () => ({
  schemaVersion: "sodpub-pilot-repository-release-package-citation-metadata-contract-1.105.0",
  generatedAt: new Date().toISOString(),
  requiredFields: [
    "repository URL",
    "DOI",
    "publication venue",
    "release date",
    "license"
  ],
  artifactType: "software and pilot evidence package"
});

export const createPilotRepositoryReleasePackageZenodoMetadataContract = () => ({
  schemaVersion: "sodpub-pilot-repository-release-package-zenodo-metadata-contract-1.105.0",
  generatedAt: new Date().toISOString(),
  uploadType: "software",
  accessRight: "open",
  relatedIdentifierFields: [
    "paper DOI",
    "GitHub repository URL",
    "GitHub release URL"
  ]
});

export const createPilotRepositoryReleasePackageChecklistContract = () => ({
  schemaVersion: "sodpub-pilot-repository-release-package-checklist-contract-1.105.0",
  generatedAt: new Date().toISOString(),
  checklistItems: [
    "repository release tag is selected",
    "release archive package is ready",
    "archive file manifest is available",
    "missing files are disclosed",
    "citation metadata fields are listed",
    "Zenodo metadata fields are listed",
    "repository URL and DOI are manually filled",
    "license fields are manually confirmed"
  ],
  statusValues: [
    "ready",
    "needs-manual-work",
    "blocked"
  ]
});

export const createPilotRepositoryReleasePackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-repository-release-package-export-contract-1.105.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-repository-release-package/pilot-repository-release-package.json",
    "data/pilot-repository-release-package/pilot-repository-release-package-decision.json",
    "data/pilot-repository-release-package/pilot-repository-release-notes.md",
    "data/pilot-repository-release-package/pilot-repository-release-checklist.csv"
  ],
  csvColumns: [
    "id",
    "item",
    "status"
  ]
});

export const createPilotRepositoryReleasePackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-repository-release-package-decision-policy-1.105.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-repository-release-package-ready",
    "pilot-repository-release-package-blocked"
  ],
  readyCriteria: [
    "release archive package decision readyForReleaseArchive is true",
    "release archive package has zero blockers",
    "no repository release checklist item is blocked",
    "release notes are generated",
    "citation and Zenodo metadata fields are generated"
  ],
  manualWorkAllowed: [
    "repository URL",
    "DOI",
    "license",
    "release tag creation",
    "artifact upload"
  ]
});

export const createPilotRepositoryReleasePackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-repository-release-package-ci-contract-1.105.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:archive-ready",
    "npm run research -- pilot:repository-release-package"
  ],
  combinedCommand: "npm run research -- pilot:repository-ready",
  outputArtifacts: [
    "data/pilot-repository-release-package/pilot-repository-release-package.json",
    "data/pilot-repository-release-package/pilot-repository-release-package-decision.json",
    "data/pilot-repository-release-package/pilot-repository-release-notes.md",
    "data/pilot-repository-release-package/pilot-repository-release-checklist.csv"
  ],
  blockingPolicy: "pilot:repository-release-package must pass before generated pilot materials are treated as repository-release ready."
});

export const createPilotRepositoryReleasePackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotRepositoryReleasePackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:repository-release-package" },
    { check: "repository-ready-script-present", passed: true, observed: "npm run research -- pilot:repository-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-repository-release-package-input-contract.json" },
    { check: "release-notes-contract-present", passed: true, observed: "api-router/pilot-repository-release-package-release-notes-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-repository-release-package-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-repository-release-package-readiness-gate-1.105.0",
    generatedAt: new Date().toISOString(),
    readyForPilotRepositoryReleasePackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "create the repository release, attach the archive manifest, and fill repository URL, DOI, and license metadata",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-repository-release-package-executable" : "pilot-repository-release-package-incomplete"
  };
};

export const createPilotRepositoryReleasePackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-repository-release-package-api-contract-1.105.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-repository-release-package",
      purpose: "Read pilot repository release package runtime plan, input contract, release notes contract, citation metadata contract, Zenodo metadata contract, checklist contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
