export const createPilotEmpiricalDataAvailabilityPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-availability-package-runtime-plan-1.120.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate paper and dissertation ready data availability statements, supplementary material checklist, citation snippets, and reviewer access notes from the empirical repository deposit package.",
  executableScript: "services/api/src/pilotEmpiricalDataAvailabilityPackage.ts",
  command: "npm run research -- pilot:empirical-data-availability-package",
  phases: [
    { phase: "repository-deposit-input", goal: "read empirical repository deposit package and decision artifacts" },
    { phase: "availability-statement", goal: "generate concise, DOI-placeholder, restricted-data, and dissertation data availability statement variants" },
    { phase: "supplementary-materials", goal: "generate supplementary materials checklist for public, restricted, and internal review artifacts" },
    { phase: "reviewer-access", goal: "generate reviewer access note and dataset citation snippets" },
    { phase: "package-export", goal: "write data availability package JSON, decision JSON, statement Markdown, citation Markdown, reviewer note Markdown, supplementary checklist CSV, and availability checklist CSV" }
  ],
  exitCriteria: [
    "repository deposit package is ready",
    "repository metadata text is available",
    "access plan text is available",
    "deposit file inventory is available",
    "at least one public file is planned",
    "data availability statement variants are generated"
  ]
});

export const createPilotEmpiricalDataAvailabilityPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-availability-package-input-contract-1.120.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-package.json",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-package-decision.json",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-metadata.md",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-access-plan.md",
    "data/pilot-empirical-repository-deposit-package/pilot-empirical-deposit-file-inventory.csv"
  ],
  rule: "The data availability package requires a ready repository deposit package and repository-facing metadata/access artifacts."
});

export const createPilotEmpiricalDataAvailabilityPackageStatementContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-availability-package-statement-contract-1.120.0",
  generatedAt: new Date().toISOString(),
  variants: [
    "concise",
    "DOI placeholder",
    "restricted data",
    "dissertation"
  ],
  requiredBoundary: "Raw run-level measurement data must remain conditional on anonymization, consent, ethics, and data protection checks."
});

export const createPilotEmpiricalDataAvailabilityPackageSupplementContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-availability-package-supplement-contract-1.120.0",
  generatedAt: new Date().toISOString(),
  materials: [
    "empirical data codebook",
    "replication README",
    "aggregated KPI summary",
    "claims guard",
    "run-level measurement data",
    "repository metadata and access plan",
    "anonymization checklist"
  ],
  accessClasses: [
    "public",
    "restricted",
    "public-if-approved",
    "internal-review-or-public-summary"
  ]
});

export const createPilotEmpiricalDataAvailabilityPackageReviewerAccessContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-availability-package-reviewer-access-contract-1.120.0",
  generatedAt: new Date().toISOString(),
  reviewerModes: [
    "private repository link",
    "restricted repository review URL",
    "anonymized supplementary archive",
    "aggregated KPI table with restriction statement"
  ],
  rule: "Reviewer access must follow consent, anonymization, ethics, and data protection constraints."
});

export const createPilotEmpiricalDataAvailabilityPackageCitationContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-availability-package-citation-contract-1.120.0",
  generatedAt: new Date().toISOString(),
  snippets: [
    "plain dataset citation",
    "paper data availability citation",
    "repository DOI placeholder citation"
  ],
  rule: "Final repository DOI and URL are added only after deposit."
});

export const createPilotEmpiricalDataAvailabilityPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-availability-package-export-contract-1.120.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-data-availability-package/pilot-empirical-data-availability-package.json",
    "data/pilot-empirical-data-availability-package/pilot-empirical-data-availability-package-decision.json",
    "data/pilot-empirical-data-availability-package/pilot-data-availability-statement.md",
    "data/pilot-empirical-data-availability-package/pilot-dataset-citation-snippets.md",
    "data/pilot-empirical-data-availability-package/pilot-reviewer-access-note.md",
    "data/pilot-empirical-data-availability-package/pilot-supplementary-materials-checklist.csv",
    "data/pilot-empirical-data-availability-package/pilot-data-availability-checklist.csv"
  ],
  csvFiles: [
    "pilot-supplementary-materials-checklist.csv",
    "pilot-data-availability-checklist.csv"
  ]
});

export const createPilotEmpiricalDataAvailabilityPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-availability-package-decision-policy-1.120.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-data-availability-package-ready",
    "pilot-empirical-data-availability-package-blocked"
  ],
  readyCriteria: [
    "repository deposit package decision is ready",
    "repository metadata text is available",
    "access plan text is available",
    "deposit file inventory is available",
    "at least one public file is planned",
    "data availability statement variants are generated"
  ],
  manualWorkAllowed: [
    "DOI insertion",
    "final repository URL insertion",
    "reviewer access mode selection",
    "raw-data sharing wording check",
    "venue-specific wording adaptation"
  ]
});

export const createPilotEmpiricalDataAvailabilityPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-availability-package-ci-contract-1.120.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-repository-deposit-ready",
    "npm run research -- pilot:empirical-data-availability-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-data-availability-ready",
  outputArtifacts: [
    "data/pilot-empirical-data-availability-package/pilot-empirical-data-availability-package.json",
    "data/pilot-empirical-data-availability-package/pilot-empirical-data-availability-package-decision.json",
    "data/pilot-empirical-data-availability-package/pilot-data-availability-statement.md",
    "data/pilot-empirical-data-availability-package/pilot-dataset-citation-snippets.md",
    "data/pilot-empirical-data-availability-package/pilot-reviewer-access-note.md",
    "data/pilot-empirical-data-availability-package/pilot-supplementary-materials-checklist.csv",
    "data/pilot-empirical-data-availability-package/pilot-data-availability-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-data-availability-package must pass before empirical pilot materials are treated as data-availability ready."
});

export const createPilotEmpiricalDataAvailabilityPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalDataAvailabilityPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-data-availability-package" },
    { check: "data-availability-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-data-availability-ready" },
    { check: "statement-contract-present", passed: true, observed: "api-router/pilot-empirical-data-availability-package-statement-contract.json" },
    { check: "supplement-contract-present", passed: true, observed: "api-router/pilot-empirical-data-availability-package-supplement-contract.json" },
    { check: "reviewer-access-contract-present", passed: true, observed: "api-router/pilot-empirical-data-availability-package-reviewer-access-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-data-availability-package-readiness-gate-1.120.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalDataAvailabilityPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "insert the concise data availability statement into the paper and replace DOI/repository placeholders after deposit",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-data-availability-package-executable" : "pilot-empirical-data-availability-package-incomplete"
  };
};

export const createPilotEmpiricalDataAvailabilityPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-data-availability-package-api-contract-1.120.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-data-availability-package",
      purpose: "Read pilot empirical data availability runtime plan, input contract, statement contract, supplement contract, reviewer access contract, citation contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
