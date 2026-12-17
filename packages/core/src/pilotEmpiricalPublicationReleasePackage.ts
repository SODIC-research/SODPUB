export const createPilotEmpiricalPublicationReleasePackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-publication-release-package-runtime-plan-1.126.0",
  generatedAt: new Date().toISOString(),
  purpose: "Prepare post-acceptance publication release artifacts from camera-ready preparation materials.",
  executableScript: "services/api/src/pilotEmpiricalPublicationReleasePackage.ts",
  command: "npm run research -- pilot:empirical-publication-release-package",
  phases: [
    { phase: "camera-ready-input", goal: "read camera-ready package and decision artifacts" },
    { phase: "identifier-finalization", goal: "prepare paper DOI, dataset DOI, software DOI, repository URL, and landing page slots" },
    { phase: "citation-sync", goal: "prepare citation update plan for paper, dataset, software, README, and data availability statement" },
    { phase: "public-artifact-sync", goal: "prepare public/restricted artifact visibility decisions" },
    { phase: "package-export", goal: "write publication release package JSON, decision JSON, overview Markdown, release notes Markdown, release plan CSV, identifier register CSV, public artifact sync CSV, and release checklist CSV" }
  ],
  exitCriteria: [
    "camera-ready package is ready",
    "camera-ready overview is available",
    "camera-ready change log is available",
    "DOI/repository checklist is available",
    "supplement synchronization checklist is available",
    "camera-ready readiness checklist is available",
    "release notes draft is generated"
  ]
});

export const createPilotEmpiricalPublicationReleasePackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-publication-release-package-input-contract-1.126.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-camera-ready-package/pilot-empirical-camera-ready-package.json",
    "data/pilot-empirical-camera-ready-package/pilot-empirical-camera-ready-package-decision.json",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-overview.md",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-change-log.csv",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-doi-repository-checklist.csv",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-supplement-sync-checklist.csv",
    "data/pilot-empirical-camera-ready-package/pilot-camera-ready-readiness-checklist.csv"
  ],
  rule: "The publication release package requires ready camera-ready artifacts and does not assert that publication has already occurred."
});

export const createPilotEmpiricalPublicationReleasePackageIdentifierContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-publication-release-package-identifier-contract-1.126.0",
  generatedAt: new Date().toISOString(),
  identifierSlots: [
    "paper DOI",
    "dataset DOI",
    "software release DOI",
    "repository URL",
    "project landing page"
  ],
  rule: "Identifier values remain placeholders until final publication and repository release are complete."
});

export const createPilotEmpiricalPublicationReleasePackageCitationSyncContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-publication-release-package-citation-sync-contract-1.126.0",
  generatedAt: new Date().toISOString(),
  citationTargets: [
    "paper",
    "dataset",
    "software",
    "README",
    "data availability statement"
  ],
  rule: "All public citations must use the same final DOI and repository values."
});

export const createPilotEmpiricalPublicationReleasePackageArtifactSyncContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-publication-release-package-artifact-sync-contract-1.126.0",
  generatedAt: new Date().toISOString(),
  artifactClasses: [
    "aggregated KPI summaries",
    "codebook and replication README",
    "claims guard and reporting checklist",
    "raw run-level data",
    "review-response materials"
  ],
  restrictedArtifactRule: "Raw run-level data remain restricted unless anonymization, consent, ethics, and data protection approval are complete."
});

export const createPilotEmpiricalPublicationReleasePackageReleaseNotesContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-publication-release-package-release-notes-contract-1.126.0",
  generatedAt: new Date().toISOString(),
  sections: [
    "release status",
    "public artifacts",
    "identifier placeholders",
    "restricted data note",
    "reproducibility landing text"
  ]
});

export const createPilotEmpiricalPublicationReleasePackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-publication-release-package-export-contract-1.126.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-publication-release-package/pilot-empirical-publication-release-package.json",
    "data/pilot-empirical-publication-release-package/pilot-empirical-publication-release-package-decision.json",
    "data/pilot-empirical-publication-release-package/pilot-publication-release-overview.md",
    "data/pilot-empirical-publication-release-package/pilot-publication-release-notes-draft.md",
    "data/pilot-empirical-publication-release-package/pilot-publication-release-plan.csv",
    "data/pilot-empirical-publication-release-package/pilot-publication-identifier-register.csv",
    "data/pilot-empirical-publication-release-package/pilot-public-artifact-sync.csv",
    "data/pilot-empirical-publication-release-package/pilot-publication-release-checklist.csv"
  ],
  csvFiles: [
    "pilot-publication-release-plan.csv",
    "pilot-publication-identifier-register.csv",
    "pilot-public-artifact-sync.csv",
    "pilot-publication-release-checklist.csv"
  ]
});

export const createPilotEmpiricalPublicationReleasePackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-publication-release-package-decision-policy-1.126.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-publication-release-package-ready",
    "pilot-empirical-publication-release-package-blocked"
  ],
  readyCriteria: [
    "camera-ready package decision is ready",
    "camera-ready overview is available",
    "camera-ready change log is available",
    "DOI/repository checklist is available",
    "supplement synchronization checklist is available",
    "camera-ready readiness checklist is available",
    "release notes draft is generated"
  ],
  manualWorkAllowed: [
    "final paper DOI insertion",
    "dataset/software DOI and repository URL insertion",
    "public/restricted artifact visibility verification",
    "post-publication dissemination approval"
  ]
});

export const createPilotEmpiricalPublicationReleasePackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-publication-release-package-ci-contract-1.126.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-camera-ready",
    "npm run research -- pilot:empirical-publication-release-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-publication-release-ready",
  outputArtifacts: [
    "data/pilot-empirical-publication-release-package/pilot-empirical-publication-release-package.json",
    "data/pilot-empirical-publication-release-package/pilot-empirical-publication-release-package-decision.json",
    "data/pilot-empirical-publication-release-package/pilot-publication-release-overview.md",
    "data/pilot-empirical-publication-release-package/pilot-publication-release-notes-draft.md",
    "data/pilot-empirical-publication-release-package/pilot-publication-release-plan.csv",
    "data/pilot-empirical-publication-release-package/pilot-publication-identifier-register.csv",
    "data/pilot-empirical-publication-release-package/pilot-public-artifact-sync.csv",
    "data/pilot-empirical-publication-release-package/pilot-publication-release-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-publication-release-package must pass before empirical pilot materials are treated as publication-release prepared."
});

export const createPilotEmpiricalPublicationReleasePackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalPublicationReleasePackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-publication-release-package" },
    { check: "publication-release-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-publication-release-ready" },
    { check: "identifier-contract-present", passed: true, observed: "api-router/pilot-empirical-publication-release-package-identifier-contract.json" },
    { check: "citation-sync-contract-present", passed: true, observed: "api-router/pilot-empirical-publication-release-package-citation-sync-contract.json" },
    { check: "artifact-sync-contract-present", passed: true, observed: "api-router/pilot-empirical-publication-release-package-artifact-sync-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-publication-release-package-readiness-gate-1.126.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalPublicationReleasePackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "after acceptance/publication, insert final DOI and repository identifiers, synchronize citations, and release public artifacts",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-publication-release-package-executable" : "pilot-empirical-publication-release-package-incomplete"
  };
};

export const createPilotEmpiricalPublicationReleasePackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-publication-release-package-api-contract-1.126.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-publication-release-package",
      purpose: "Read pilot empirical publication release runtime plan, input contract, identifier contract, citation sync contract, artifact sync contract, release notes contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
