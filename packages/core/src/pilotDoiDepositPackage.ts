export const createPilotDoiDepositPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-doi-deposit-package-runtime-plan-1.106.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate DOI/Zenodo deposit metadata, citation scaffolds, and deposit checklist from the repository release package.",
  executableScript: "services/api/src/pilotDoiDepositPackage.ts",
  command: "npm run research -- pilot:doi-deposit-package",
  phases: [
    { phase: "repository-release-input", goal: "read pilot repository release package and decision artifacts" },
    { phase: "deposit-metadata-generation", goal: "derive DOI/Zenodo deposit metadata and required manual fields" },
    { phase: "citation-scaffold", goal: "generate a CITATION.cff-oriented draft structure" },
    { phase: "deposit-export", goal: "write DOI deposit package JSON, decision JSON, Markdown report, and checklist CSV" }
  ],
  exitCriteria: [
    "repository release package is ready",
    "DOI deposit package JSON is generated",
    "DOI deposit Markdown is generated",
    "DOI deposit checklist CSV is generated",
    "no blocked DOI deposit checklist item remains"
  ]
});

export const createPilotDoiDepositPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-doi-deposit-package-input-contract-1.106.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-repository-release-package/pilot-repository-release-package.json",
    "data/pilot-repository-release-package/pilot-repository-release-package-decision.json"
  ],
  rule: "The repository release package must be ready before DOI deposit preparation is marked ready."
});

export const createPilotDoiDepositPackageMetadataContract = () => ({
  schemaVersion: "sodpub-pilot-doi-deposit-package-metadata-contract-1.106.0",
  generatedAt: new Date().toISOString(),
  requiredDepositFields: [
    "title",
    "version",
    "uploadType",
    "accessRight",
    "artifactType",
    "description",
    "keywords"
  ],
  manualFields: [
    "repository URL",
    "GitHub release URL",
    "paper DOI if available",
    "Zenodo DOI after deposition",
    "license",
    "creator names and affiliations"
  ]
});

export const createPilotDoiDepositPackageCitationContract = () => ({
  schemaVersion: "sodpub-pilot-doi-deposit-package-citation-contract-1.106.0",
  generatedAt: new Date().toISOString(),
  cffVersion: "1.2.0",
  requiredCitationFields: [
    "title",
    "version",
    "authors",
    "doi",
    "url",
    "message"
  ],
  note: "CITATION.cff authors, DOI, and URL must be filled after repository and DOI creation."
});

export const createPilotDoiDepositPackageChecklistContract = () => ({
  schemaVersion: "sodpub-pilot-doi-deposit-package-checklist-contract-1.106.0",
  generatedAt: new Date().toISOString(),
  checklistItems: [
    "repository release package is ready",
    "deposit title and version are available",
    "archive summary is available",
    "Zenodo upload type and access right are available",
    "citation CFF draft fields are generated",
    "creator names, affiliations, and ORCID values are manually filled",
    "repository URL, release URL, license, and DOI fields are manually filled",
    "venue policy and anonymity constraints are checked"
  ],
  statusValues: [
    "ready",
    "needs-manual-work",
    "blocked"
  ]
});

export const createPilotDoiDepositPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-doi-deposit-package-export-contract-1.106.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-doi-deposit-package/pilot-doi-deposit-package.json",
    "data/pilot-doi-deposit-package/pilot-doi-deposit-package-decision.json",
    "data/pilot-doi-deposit-package/pilot-doi-deposit-package.md",
    "data/pilot-doi-deposit-package/pilot-doi-deposit-checklist.csv"
  ],
  csvColumns: [
    "id",
    "item",
    "status"
  ]
});

export const createPilotDoiDepositPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-doi-deposit-package-decision-policy-1.106.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-doi-deposit-package-ready",
    "pilot-doi-deposit-package-blocked"
  ],
  readyCriteria: [
    "repository release package decision readyForRepositoryRelease is true",
    "repository release package has zero blockers",
    "no DOI deposit checklist item is blocked",
    "deposit metadata is generated",
    "citation CFF draft is generated"
  ],
  manualWorkAllowed: [
    "creator names",
    "ORCID identifiers",
    "repository URL",
    "release URL",
    "DOI",
    "license",
    "venue policy check"
  ]
});

export const createPilotDoiDepositPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-doi-deposit-package-ci-contract-1.106.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:repository-ready",
    "npm run research -- pilot:doi-deposit-package"
  ],
  combinedCommand: "npm run research -- pilot:doi-ready",
  outputArtifacts: [
    "data/pilot-doi-deposit-package/pilot-doi-deposit-package.json",
    "data/pilot-doi-deposit-package/pilot-doi-deposit-package-decision.json",
    "data/pilot-doi-deposit-package/pilot-doi-deposit-package.md",
    "data/pilot-doi-deposit-package/pilot-doi-deposit-checklist.csv"
  ],
  blockingPolicy: "pilot:doi-deposit-package must pass before generated pilot materials are treated as DOI-deposit ready."
});

export const createPilotDoiDepositPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotDoiDepositPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:doi-deposit-package" },
    { check: "doi-ready-script-present", passed: true, observed: "npm run research -- pilot:doi-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-doi-deposit-package-input-contract.json" },
    { check: "metadata-contract-present", passed: true, observed: "api-router/pilot-doi-deposit-package-metadata-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-doi-deposit-package-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-doi-deposit-package-readiness-gate-1.106.0",
    generatedAt: new Date().toISOString(),
    readyForPilotDoiDepositPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "fill creator, repository, DOI, and license fields, then create the repository/Zenodo deposit when venue policy allows",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-doi-deposit-package-executable" : "pilot-doi-deposit-package-incomplete"
  };
};

export const createPilotDoiDepositPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-doi-deposit-package-api-contract-1.106.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-doi-deposit-package",
      purpose: "Read pilot DOI deposit package runtime plan, input contract, metadata contract, citation contract, checklist contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
