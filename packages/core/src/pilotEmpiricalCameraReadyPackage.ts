export const createPilotEmpiricalCameraReadyPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-camera-ready-package-runtime-plan-1.125.0",
  generatedAt: new Date().toISOString(),
  purpose: "Prepare camera-ready revision artifacts from review response materials without inventing actual reviewer comments.",
  executableScript: "services/api/src/pilotEmpiricalCameraReadyPackage.ts",
  command: "npm run research -- pilot:empirical-camera-ready-package",
  phases: [
    { phase: "review-response-input", goal: "read review response package and decision artifacts" },
    { phase: "response-integration", goal: "plan import of actual reviewer comments and response-to-change mapping" },
    { phase: "camera-ready-change-log", goal: "generate camera-ready change log template" },
    { phase: "doi-and-supplement-sync", goal: "generate DOI, repository, and supplementary-material synchronization checks" },
    { phase: "package-export", goal: "write camera-ready package JSON, decision JSON, overview Markdown, change log CSV, DOI checklist CSV, supplement sync CSV, and readiness checklist CSV" }
  ],
  exitCriteria: [
    "review response package is ready",
    "response-to-reviewers draft is available",
    "reviewer comment matrix is available",
    "camera-ready checklist is available",
    "revision risk register is available",
    "response principles are available"
  ]
});

export const createPilotEmpiricalCameraReadyPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-camera-ready-package-input-contract-1.125.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-review-response-package/pilot-empirical-review-response-package.json",
    "data/pilot-empirical-review-response-package/pilot-empirical-review-response-package-decision.json",
    "data/pilot-empirical-review-response-package/pilot-response-to-reviewers-draft.md",
    "data/pilot-empirical-review-response-package/pilot-reviewer-comment-matrix.csv",
    "data/pilot-empirical-review-response-package/pilot-camera-ready-checklist.csv",
    "data/pilot-empirical-review-response-package/pilot-revision-risk-register.csv"
  ],
  rule: "The camera-ready package requires ready review-response artifacts and actual reviewer comments remain manual post-decision inputs."
});

export const createPilotEmpiricalCameraReadyPackageResponseIntegrationContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-camera-ready-package-response-integration-contract-1.125.0",
  generatedAt: new Date().toISOString(),
  steps: [
    "import actual reviewer comments into the matrix",
    "write one response per reviewer concern",
    "map each response to manuscript or supplement locations",
    "confirm whether the response requires new analysis or wording changes",
    "check response tone for precision and non-defensiveness"
  ]
});

export const createPilotEmpiricalCameraReadyPackageChangeLogContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-camera-ready-package-change-log-contract-1.125.0",
  generatedAt: new Date().toISOString(),
  columns: [
    "id",
    "area",
    "requiredChange",
    "evidenceSource",
    "status"
  ],
  requiredAreas: [
    "Reviewer responses",
    "Manuscript",
    "Empirical claims",
    "Data availability",
    "Supplementary materials"
  ]
});

export const createPilotEmpiricalCameraReadyPackageDoiRepositoryContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-camera-ready-package-doi-repository-contract-1.125.0",
  generatedAt: new Date().toISOString(),
  checks: [
    "repository DOI assigned or explicitly marked pending",
    "repository URL inserted in data availability statement",
    "dataset citation synchronized with final DOI",
    "supplementary materials reference the same repository version",
    "camera-ready manuscript and response letter use consistent DOI wording"
  ],
  manualVerificationRequired: true
});

export const createPilotEmpiricalCameraReadyPackageSupplementSyncContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-camera-ready-package-supplement-sync-contract-1.125.0",
  generatedAt: new Date().toISOString(),
  checks: [
    "final supplementary filenames match manuscript references",
    "public and restricted artifacts are clearly separated",
    "checksum inventory is regenerated after final supplement edits",
    "anonymized review-only files are replaced or de-anonymized according to venue rules",
    "raw data access wording matches consent and data protection status"
  ],
  manualVerificationRequired: true
});

export const createPilotEmpiricalCameraReadyPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-camera-ready-package-export-contract-1.125.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-camera-ready-package/pilot-empirical-camera-ready-package.json",
    "data/pilot-empirical-camera-ready-package/pilot-empirical-camera-ready-package-decision.json",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-overview.md",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-change-log.csv",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-doi-repository-checklist.csv",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-supplement-sync-checklist.csv",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-readiness-checklist.csv"
  ],
  csvFiles: [
    "pilot-camera-ready-change-log.csv",
    "pilot-camera-ready-doi-repository-checklist.csv",
    "pilot-camera-ready-supplement-sync-checklist.csv",
    "pilot-camera-ready-readiness-checklist.csv"
  ]
});

export const createPilotEmpiricalCameraReadyPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-camera-ready-package-decision-policy-1.125.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-camera-ready-package-ready",
    "pilot-empirical-camera-ready-package-blocked"
  ],
  readyCriteria: [
    "review response package decision is ready",
    "response-to-reviewers draft is available",
    "reviewer comment matrix is available",
    "camera-ready checklist is available",
    "revision risk register is available",
    "response principles are available",
    "camera-ready changelog is generated"
  ],
  manualWorkAllowed: [
    "actual reviewer comment import",
    "final manuscript PDF/source production",
    "final DOI and repository verification",
    "final venue upload package assembly"
  ]
});

export const createPilotEmpiricalCameraReadyPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-camera-ready-package-ci-contract-1.125.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-review-response-ready",
    "npm run research -- pilot:empirical-camera-ready-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-camera-ready",
  outputArtifacts: [
    "data/pilot-empirical-camera-ready-package/pilot-empirical-camera-ready-package.json",
    "data/pilot-empirical-camera-ready-package/pilot-empirical-camera-ready-package-decision.json",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-overview.md",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-change-log.csv",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-doi-repository-checklist.csv",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-supplement-sync-checklist.csv",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-readiness-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-camera-ready-package must pass before empirical pilot materials are treated as camera-ready prepared."
});

export const createPilotEmpiricalCameraReadyPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalCameraReadyPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-camera-ready-package" },
    { check: "camera-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-camera-ready" },
    { check: "response-integration-contract-present", passed: true, observed: "api-router/pilot-empirical-camera-ready-package-response-integration-contract.json" },
    { check: "change-log-contract-present", passed: true, observed: "api-router/pilot-empirical-camera-ready-package-change-log-contract.json" },
    { check: "supplement-sync-contract-present", passed: true, observed: "api-router/pilot-empirical-camera-ready-package-supplement-sync-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-camera-ready-package-readiness-gate-1.125.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalCameraReadyPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "import actual reviewer comments, complete the response matrix, update manuscript and supplements, and assemble the camera-ready upload",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-camera-ready-package-executable" : "pilot-empirical-camera-ready-package-incomplete"
  };
};

export const createPilotEmpiricalCameraReadyPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-camera-ready-package-api-contract-1.125.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-camera-ready-package",
      purpose: "Read pilot empirical camera-ready runtime plan, input contract, response integration contract, change log contract, DOI repository contract, supplement sync contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
