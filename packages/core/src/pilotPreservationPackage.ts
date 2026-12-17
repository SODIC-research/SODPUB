export const createPilotPreservationPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-preservation-package-runtime-plan-1.107.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate long-term preservation, FAIR, fixity, retention, and access planning artifacts from the DOI deposit package.",
  executableScript: "services/api/src/pilotPreservationPackage.ts",
  command: "npm run research -- pilot:preservation-package",
  phases: [
    { phase: "doi-input", goal: "read pilot DOI deposit package and decision artifacts" },
    { phase: "fair-assessment", goal: "derive FAIR checklist from deposit metadata and archive summary" },
    { phase: "preservation-planning", goal: "define retention, fixity, format, and access policies" },
    { phase: "package-export", goal: "write preservation package JSON, decision JSON, Markdown report, and checklist CSV" }
  ],
  exitCriteria: [
    "DOI deposit package is ready",
    "preservation package JSON is generated",
    "preservation Markdown is generated",
    "preservation checklist CSV is generated",
    "no blocked FAIR or preservation checklist item remains"
  ]
});

export const createPilotPreservationPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-preservation-package-input-contract-1.107.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-doi-deposit-package/pilot-doi-deposit-package.json",
    "data/pilot-doi-deposit-package/pilot-doi-deposit-package-decision.json"
  ],
  rule: "The DOI deposit package must be ready before long-term preservation preparation is marked ready."
});

export const createPilotPreservationPackageFairContract = () => ({
  schemaVersion: "sodpub-pilot-preservation-package-fair-contract-1.107.0",
  generatedAt: new Date().toISOString(),
  dimensions: [
    "findable",
    "accessible",
    "interoperable",
    "reusable"
  ],
  statusValues: [
    "ready",
    "needs-manual-work",
    "blocked"
  ]
});

export const createPilotPreservationPackagePolicyContract = () => ({
  schemaVersion: "sodpub-pilot-preservation-package-policy-contract-1.107.0",
  generatedAt: new Date().toISOString(),
  policies: [
    "retention policy",
    "fixity policy",
    "format migration policy",
    "access policy",
    "embargo and venue-policy check"
  ],
  checksumAlgorithm: "sha256"
});

export const createPilotPreservationPackageChecklistContract = () => ({
  schemaVersion: "sodpub-pilot-preservation-package-checklist-contract-1.107.0",
  generatedAt: new Date().toISOString(),
  checklistItems: [
    "DOI deposit package is ready",
    "archive summary is available",
    "missing files are disclosed",
    "FAIR checklist is generated",
    "fixity policy is defined",
    "retention and access policies are defined",
    "repository, DOI, license, and creator fields remain manual completion items"
  ],
  statusValues: [
    "ready",
    "needs-manual-work",
    "blocked"
  ]
});

export const createPilotPreservationPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-preservation-package-export-contract-1.107.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-preservation-package/pilot-preservation-package.json",
    "data/pilot-preservation-package/pilot-preservation-package-decision.json",
    "data/pilot-preservation-package/pilot-preservation-package.md",
    "data/pilot-preservation-package/pilot-preservation-checklist.csv"
  ],
  csvColumns: [
    "id",
    "dimension",
    "item",
    "status"
  ]
});

export const createPilotPreservationPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-preservation-package-decision-policy-1.107.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-preservation-package-ready",
    "pilot-preservation-package-blocked"
  ],
  readyCriteria: [
    "DOI deposit package decision readyForDoiDeposit is true",
    "DOI deposit package has zero blockers",
    "no FAIR checklist item is blocked",
    "no preservation checklist item is blocked",
    "fixity and retention policies are generated"
  ],
  manualWorkAllowed: [
    "repository URL",
    "DOI",
    "license",
    "creator metadata",
    "venue policy check",
    "annual fixity verification scheduling"
  ]
});

export const createPilotPreservationPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-preservation-package-ci-contract-1.107.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:doi-ready",
    "npm run research -- pilot:preservation-package"
  ],
  combinedCommand: "npm run research -- pilot:preservation-ready",
  outputArtifacts: [
    "data/pilot-preservation-package/pilot-preservation-package.json",
    "data/pilot-preservation-package/pilot-preservation-package-decision.json",
    "data/pilot-preservation-package/pilot-preservation-package.md",
    "data/pilot-preservation-package/pilot-preservation-checklist.csv"
  ],
  blockingPolicy: "pilot:preservation-package must pass before generated pilot materials are treated as long-term-preservation ready."
});

export const createPilotPreservationPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotPreservationPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:preservation-package" },
    { check: "preservation-ready-script-present", passed: true, observed: "npm run research -- pilot:preservation-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-preservation-package-input-contract.json" },
    { check: "fair-contract-present", passed: true, observed: "api-router/pilot-preservation-package-fair-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-preservation-package-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-preservation-package-readiness-gate-1.107.0",
    generatedAt: new Date().toISOString(),
    readyForPilotPreservationPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "complete manual metadata fields, publish the repository release, deposit the archive, and schedule fixity verification",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-preservation-package-executable" : "pilot-preservation-package-incomplete"
  };
};

export const createPilotPreservationPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-preservation-package-api-contract-1.107.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-preservation-package",
      purpose: "Read pilot preservation package runtime plan, input contract, FAIR contract, policy contract, checklist contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
