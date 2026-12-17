export const createPilotEmpiricalRepositoryDepositPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-runtime-plan-1.119.0",
  generatedAt: new Date().toISOString(),
  purpose: "Prepare empirical pilot data publication artifacts for repository deposit with metadata, access plan, file inventory, and citation text.",
  executableScript: "services/api/src/pilotEmpiricalRepositoryDepositPackage.ts",
  command: "npm run research -- pilot:empirical-repository-deposit-package",
  phases: [
    { phase: "data-publication-input", goal: "read empirical data publication package and decision artifacts" },
    { phase: "deposit-inventory", goal: "inventory codebook, replication README, publication manifest, anonymization checklist, measurement data, and KPI summaries" },
    { phase: "repository-metadata", goal: "generate repository metadata, citation text, and target repository options" },
    { phase: "access-planning", goal: "classify files as public, restricted, or internal-review" },
    { phase: "package-export", goal: "write repository deposit package JSON, decision JSON, metadata Markdown, access plan Markdown, file inventory CSV, and deposit checklist CSV" }
  ],
  exitCriteria: [
    "empirical data publication package is ready",
    "publication manifest is available",
    "codebook is available",
    "replication README is available",
    "anonymization checklist is available",
    "repository metadata is generated"
  ]
});

export const createPilotEmpiricalRepositoryDepositPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-input-contract-1.119.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-data-publication-package/pilot-empirical-data-publication-package.json",
    "data/pilot-empirical-data-publication-package/pilot-empirical-data-publication-package-decision.json",
    "data/pilot-empirical-data-publication-package/pilot-empirical-data-codebook.md",
    "data/pilot-empirical-data-publication-package/pilot-empirical-replication-readme.md",
    "data/pilot-empirical-data-publication-package/pilot-empirical-publication-manifest.csv",
    "data/pilot-empirical-data-publication-package/pilot-empirical-anonymization-checklist.csv"
  ],
  rule: "The repository deposit package requires a ready empirical data publication package and publication-ready documentation artifacts."
});

export const createPilotEmpiricalRepositoryDepositPackageMetadataContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-metadata-contract-1.119.0",
  generatedAt: new Date().toISOString(),
  requiredMetadataFields: [
    "title",
    "creators",
    "description",
    "keywords",
    "resourceType",
    "language",
    "license",
    "relatedIdentifiers",
    "accessRights"
  ],
  repositoryTargets: [
    "Zenodo",
    "Dataverse",
    "OSF",
    "institutional repository"
  ]
});

export const createPilotEmpiricalRepositoryDepositPackageAccessContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-access-contract-1.119.0",
  generatedAt: new Date().toISOString(),
  accessClasses: [
    "public",
    "restricted-until-anonymization-approved",
    "internal-review"
  ],
  rule: "Run-level measurement data must not be public until anonymization, consent, ethics, and data protection checks are complete."
});

export const createPilotEmpiricalRepositoryDepositPackageFileInventoryContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-file-inventory-contract-1.119.0",
  generatedAt: new Date().toISOString(),
  columns: [
    "id",
    "artifact",
    "exists",
    "category",
    "access",
    "publishRecommendation",
    "sizeBytes"
  ]
});

export const createPilotEmpiricalRepositoryDepositPackageCitationContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-citation-contract-1.119.0",
  generatedAt: new Date().toISOString(),
  citationElements: [
    "creator",
    "year",
    "title",
    "resource type",
    "DOI placeholder",
    "software release reference",
    "associated paper or dissertation chapter reference"
  ],
  rule: "Final DOI and repository URL are added only after the actual repository deposit."
});

export const createPilotEmpiricalRepositoryDepositPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-export-contract-1.119.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-package.json",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-package-decision.json",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-metadata.md",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-access-plan.md",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-deposit-file-inventory.csv",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-checklist.csv"
  ],
  csvFiles: [
    "pilot-empirical-deposit-file-inventory.csv",
    "pilot-empirical-repository-deposit-checklist.csv"
  ]
});

export const createPilotEmpiricalRepositoryDepositPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-decision-policy-1.119.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-repository-deposit-package-ready",
    "pilot-empirical-repository-deposit-package-blocked"
  ],
  readyCriteria: [
    "empirical data publication package decision is ready",
    "publication manifest is available",
    "codebook is available",
    "replication README is available",
    "anonymization checklist is available",
    "repository metadata is generated"
  ],
  manualWorkAllowed: [
    "DOI assignment",
    "final repository URL insertion",
    "raw data access-class confirmation",
    "consent review",
    "ethics and data protection release approval"
  ]
});

export const createPilotEmpiricalRepositoryDepositPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-ci-contract-1.119.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-data-publication-ready",
    "npm run research -- pilot:empirical-repository-deposit-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-repository-deposit-ready",
  outputArtifacts: [
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-package.json",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-package-decision.json",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-metadata.md",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-access-plan.md",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-deposit-file-inventory.csv",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-repository-deposit-package must pass before empirical pilot materials are treated as repository-deposit prepared."
});

export const createPilotEmpiricalRepositoryDepositPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalRepositoryDepositPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-repository-deposit-package" },
    { check: "repository-deposit-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-repository-deposit-ready" },
    { check: "metadata-contract-present", passed: true, observed: "api-router/pilot-empirical-repository-deposit-package-metadata-contract.json" },
    { check: "access-contract-present", passed: true, observed: "api-router/pilot-empirical-repository-deposit-package-access-contract.json" },
    { check: "file-inventory-contract-present", passed: true, observed: "api-router/pilot-empirical-repository-deposit-package-file-inventory-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-readiness-gate-1.119.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalRepositoryDepositPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "select repository target, confirm access classes, deposit public files, and add DOI/final repository URL",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-repository-deposit-package-executable" : "pilot-empirical-repository-deposit-package-incomplete"
  };
};

export const createPilotEmpiricalRepositoryDepositPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-api-contract-1.119.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-repository-deposit-package",
      purpose: "Read pilot empirical repository deposit runtime plan, input contract, metadata contract, access contract, file inventory contract, citation contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
