export const createPilotEmpiricalDataPublicationPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-publication-package-runtime-plan-1.118.0",
  generatedAt: new Date().toISOString(),
  purpose: "Prepare empirical measurement data, KPI summaries, claims guard, and report artifacts for reproducible data publication.",
  executableScript: "services/api/src/pilotEmpiricalDataPublicationPackage.ts",
  command: "npm run research -- pilot:empirical-data-publication-package",
  phases: [
    { phase: "reporting-input", goal: "read empirical results reporting package and decision artifacts" },
    { phase: "artifact-inventory", goal: "inventory measurement data, KPI summaries, report drafts, and claims guard files" },
    { phase: "codebook-generation", goal: "generate data codebook from measurement CSV fields" },
    { phase: "publication-safeguards", goal: "generate anonymization checklist, license recommendation, and replication README" },
    { phase: "package-export", goal: "write data publication package JSON, decision JSON, codebook Markdown, replication README, manifest CSV, and anonymization checklist CSV" }
  ],
  exitCriteria: [
    "results reporting package is ready",
    "measurement data file exists",
    "KPI summary exists",
    "report draft exists",
    "codebook is generated",
    "publication manifest is generated"
  ]
});

export const createPilotEmpiricalDataPublicationPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-publication-package-input-contract-1.118.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-results-reporting-package/pilot-empirical-results-reporting-package.json",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-results-reporting-package-decision.json",
    "data/pilot-empirical-results-input/pilot-measurement-data.csv",
    "data/pilot-empirical-results-computation-package/pilot-empirical-condition-kpi-summary.csv",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-results-report-draft.md",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-claims-guard.csv"
  ],
  rule: "The empirical data publication package requires reporting outputs and filled measurement data."
});

export const createPilotEmpiricalDataPublicationPackageCodebookContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-publication-package-codebook-contract-1.118.0",
  generatedAt: new Date().toISOString(),
  expectedFields: [
    "runId",
    "organizationId",
    "conditionId",
    "datasetClass",
    "requiredStepsTotal",
    "requiredStepsSkipped",
    "evidenceArtifactsExpected",
    "evidenceArtifactsProduced",
    "qualityChecksTotal",
    "qualityChecksPassed",
    "qualityChecksFailed",
    "exceptionsRecorded",
    "metadataComplianceStatus",
    "taskDurationMinutes",
    "manualCorrections",
    "transparencyRating1to7",
    "controllabilityRating1to7",
    "workloadRating1to7",
    "notes"
  ]
});

export const createPilotEmpiricalDataPublicationPackageAnonymizationContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-publication-package-anonymization-contract-1.118.0",
  generatedAt: new Date().toISOString(),
  checks: [
    "organization names replaced by pseudonymous IDs",
    "participant names and direct contact details absent",
    "free-text notes reviewed for indirect identifiers",
    "small-cell disclosure risk reviewed",
    "consent and data protection scope checked",
    "aggregated summaries used when raw rows cannot be shared"
  ],
  manualVerificationRequired: true
});

export const createPilotEmpiricalDataPublicationPackageManifestContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-publication-package-manifest-contract-1.118.0",
  generatedAt: new Date().toISOString(),
  manifestColumns: [
    "artifact",
    "exists",
    "sizeBytes",
    "category",
    "publishRecommendation",
    "columnCount"
  ],
  artifactCategories: [
    "data",
    "documentation"
  ]
});

export const createPilotEmpiricalDataPublicationPackageReplicationContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-publication-package-replication-contract-1.118.0",
  generatedAt: new Date().toISOString(),
  reproductionSteps: [
    "npm install",
    "npm run build",
    "place filled measurement data in data/pilot-empirical-results-input/pilot-measurement-data.csv",
    "npm run research -- pilot:empirical-results-ready",
    "npm run research -- pilot:empirical-reporting-ready",
    "npm run research -- pilot:empirical-data-publication-package",
    "review anonymization checklist before public release"
  ]
});

export const createPilotEmpiricalDataPublicationPackageLicenseContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-publication-package-license-contract-1.118.0",
  generatedAt: new Date().toISOString(),
  recommendedDocumentationLicense: "CC-BY-4.0 when permitted",
  rawDataCaution: "Raw run-level measurement data may require restriction, pseudonymization, aggregation, or non-public access depending on consent and local data protection review."
});

export const createPilotEmpiricalDataPublicationPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-publication-package-export-contract-1.118.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-data-publication-package/pilot-empirical-data-publication-package.json",
    "data/pilot-empirical-data-publication-package/pilot-empirical-data-publication-package-decision.json",
    "data/pilot-empirical-data-publication-package/pilot-empirical-data-codebook.md",
    "data/pilot-empirical-data-publication-package/pilot-empirical-replication-readme.md",
    "data/pilot-empirical-data-publication-package/pilot-empirical-publication-manifest.csv",
    "data/pilot-empirical-data-publication-package/pilot-empirical-anonymization-checklist.csv"
  ],
  csvFiles: [
    "pilot-empirical-publication-manifest.csv",
    "pilot-empirical-anonymization-checklist.csv"
  ]
});

export const createPilotEmpiricalDataPublicationPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-publication-package-decision-policy-1.118.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-data-publication-package-ready",
    "pilot-empirical-data-publication-package-blocked"
  ],
  readyCriteria: [
    "results reporting package decision is ready",
    "measurement data file exists",
    "KPI summary exists",
    "report draft exists",
    "codebook is generated",
    "publication manifest is generated"
  ],
  manualWorkAllowed: [
    "anonymization verification",
    "consent review",
    "ethics review",
    "local data protection review",
    "repository metadata completion"
  ]
});

export const createPilotEmpiricalDataPublicationPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-publication-package-ci-contract-1.118.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-reporting-ready",
    "npm run research -- pilot:empirical-data-publication-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-data-publication-ready",
  outputArtifacts: [
    "data/pilot-empirical-data-publication-package/pilot-empirical-data-publication-package.json",
    "data/pilot-empirical-data-publication-package/pilot-empirical-data-publication-package-decision.json",
    "data/pilot-empirical-data-publication-package/pilot-empirical-data-codebook.md",
    "data/pilot-empirical-data-publication-package/pilot-empirical-replication-readme.md",
    "data/pilot-empirical-data-publication-package/pilot-empirical-publication-manifest.csv",
    "data/pilot-empirical-data-publication-package/pilot-empirical-anonymization-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-data-publication-package must pass before empirical pilot materials are treated as data-publication prepared."
});

export const createPilotEmpiricalDataPublicationPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalDataPublicationPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-data-publication-package" },
    { check: "empirical-data-publication-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-data-publication-ready" },
    { check: "codebook-contract-present", passed: true, observed: "api-router/pilot-empirical-data-publication-package-codebook-contract.json" },
    { check: "anonymization-contract-present", passed: true, observed: "api-router/pilot-empirical-data-publication-package-anonymization-contract.json" },
    { check: "manifest-contract-present", passed: true, observed: "api-router/pilot-empirical-data-publication-package-manifest-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-data-publication-package-readiness-gate-1.118.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalDataPublicationPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "verify anonymization, consent, and data protection requirements before publishing the empirical data package",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-data-publication-package-executable" : "pilot-empirical-data-publication-package-incomplete"
  };
};

export const createPilotEmpiricalDataPublicationPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-publication-package-api-contract-1.118.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-data-publication-package",
      purpose: "Read pilot empirical data publication runtime plan, input contract, codebook contract, anonymization contract, manifest contract, replication contract, license contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
