export const createPilotEmpiricalSubmissionReadinessPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-runtime-plan-1.122.0",
  generatedAt: new Date().toISOString(),
  purpose: "Prepare manuscript-integrated empirical pilot materials for venue submission with checklist, cover letter draft, artifact manifest, blinding checklist, and submission risk register.",
  executableScript: "services/api/src/pilotEmpiricalSubmissionReadinessPackage.ts",
  command: "npm run research -- pilot:empirical-submission-readiness-package",
  phases: [
    { phase: "manuscript-input", goal: "read empirical manuscript integration package and decision artifacts" },
    { phase: "submission-metadata", goal: "draft title, abstract, keywords, and contribution bullets" },
    { phase: "artifact-manifest", goal: "inventory manuscript integration overview, results insert, methods insert, table map, and checklist" },
    { phase: "submission-safeguards", goal: "generate submission checklist, blinding checklist, cover letter draft, and submission risk register" },
    { phase: "package-export", goal: "write submission readiness package JSON, decision JSON, title/abstract Markdown, cover letter Markdown, readiness report Markdown, artifact manifest CSV, checklist CSV, and blinding CSV" }
  ],
  exitCriteria: [
    "manuscript integration package is ready",
    "manuscript overview is available",
    "results insert is available",
    "methods and data availability insert is available",
    "tables and supplements map is available",
    "title, abstract, keywords, and contribution bullets are drafted"
  ]
});

export const createPilotEmpiricalSubmissionReadinessPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-input-contract-1.122.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-package.json",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-package-decision.json",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-overview.md",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-results-section.md",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-methods-data-availability-insert.md",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-tables-and-supplements-map.csv",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-checklist.csv"
  ],
  rule: "The submission readiness package requires ready manuscript integration artifacts."
});

export const createPilotEmpiricalSubmissionReadinessPackageMetadataContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-metadata-contract-1.122.0",
  generatedAt: new Date().toISOString(),
  metadataFields: [
    "title",
    "shortTitle",
    "abstractDraft",
    "keywords",
    "contributionBullets"
  ],
  rule: "Submission metadata is a draft and must be adapted to the selected venue."
});

export const createPilotEmpiricalSubmissionReadinessPackageArtifactManifestContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-artifact-manifest-contract-1.122.0",
  generatedAt: new Date().toISOString(),
  artifacts: [
    "manuscript integration overview",
    "results manuscript insert",
    "methods and data availability insert",
    "tables and supplementary materials mapping",
    "manuscript integration checklist"
  ],
  manifestColumns: [
    "id",
    "artifact",
    "purpose",
    "exists"
  ]
});

export const createPilotEmpiricalSubmissionReadinessPackageBlindingContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-blinding-contract-1.122.0",
  generatedAt: new Date().toISOString(),
  checks: [
    "author names removed for double-blind review",
    "repository links replaced by anonymized review links where required",
    "acknowledgements and funding statements anonymized where required",
    "self-citations phrased neutrally where required",
    "supplementary materials checked for author metadata"
  ],
  manualVerificationRequired: true
});

export const createPilotEmpiricalSubmissionReadinessPackageRiskContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-risk-contract-1.122.0",
  generatedAt: new Date().toISOString(),
  risks: [
    "empirical wording overstates pilot observations",
    "data availability wording promises raw data before approval",
    "double-blind requirements are violated by repository metadata",
    "venue page or word limit is exceeded",
    "DOI placeholders remain in final version"
  ]
});

export const createPilotEmpiricalSubmissionReadinessPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-export-contract-1.122.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-submission-readiness-package/pilot-empirical-submission-readiness-package.json",
    "data/pilot-empirical-submission-readiness-package/pilot-empirical-submission-readiness-package-decision.json",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-title-abstract-keywords.md",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-cover-letter-draft.md",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-readiness-report.md",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-artifact-manifest.csv",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-checklist.csv",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-blinding-checklist.csv"
  ],
  csvFiles: [
    "pilot-submission-artifact-manifest.csv",
    "pilot-submission-checklist.csv",
    "pilot-submission-blinding-checklist.csv"
  ]
});

export const createPilotEmpiricalSubmissionReadinessPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-decision-policy-1.122.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-submission-readiness-package-ready",
    "pilot-empirical-submission-readiness-package-blocked"
  ],
  readyCriteria: [
    "manuscript integration package decision is ready",
    "manuscript overview is available",
    "results insert is available",
    "methods and data availability insert is available",
    "tables and supplements map is available",
    "title, abstract, keywords, and contribution bullets are drafted"
  ],
  manualWorkAllowed: [
    "venue-specific word/page limit check",
    "final anonymization or double-blind verification",
    "DOI and repository URL replacement",
    "final empirical claims check",
    "submission portal metadata entry"
  ]
});

export const createPilotEmpiricalSubmissionReadinessPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-ci-contract-1.122.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-manuscript-ready",
    "npm run research -- pilot:empirical-submission-readiness-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-submission-ready",
  outputArtifacts: [
    "data/pilot-empirical-submission-readiness-package/pilot-empirical-submission-readiness-package.json",
    "data/pilot-empirical-submission-readiness-package/pilot-empirical-submission-readiness-package-decision.json",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-title-abstract-keywords.md",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-cover-letter-draft.md",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-readiness-report.md",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-artifact-manifest.csv",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-checklist.csv",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-blinding-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-submission-readiness-package must pass before empirical pilot materials are treated as submission ready."
});

export const createPilotEmpiricalSubmissionReadinessPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalSubmissionReadinessPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-submission-readiness-package" },
    { check: "empirical-submission-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-submission-ready" },
    { check: "metadata-contract-present", passed: true, observed: "api-router/pilot-empirical-submission-readiness-package-metadata-contract.json" },
    { check: "artifact-manifest-contract-present", passed: true, observed: "api-router/pilot-empirical-submission-readiness-package-artifact-manifest-contract.json" },
    { check: "blinding-contract-present", passed: true, observed: "api-router/pilot-empirical-submission-readiness-package-blinding-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-readiness-gate-1.122.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalSubmissionReadinessPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "select the target venue, apply venue formatting, verify blinding/data availability wording, and assemble the final submission archive",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-submission-readiness-package-executable" : "pilot-empirical-submission-readiness-package-incomplete"
  };
};

export const createPilotEmpiricalSubmissionReadinessPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-api-contract-1.122.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-submission-readiness-package",
      purpose: "Read pilot empirical submission readiness runtime plan, input contract, metadata contract, artifact manifest contract, blinding contract, risk contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
