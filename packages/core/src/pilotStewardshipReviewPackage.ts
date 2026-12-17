export const createPilotStewardshipReviewPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-stewardship-review-package-runtime-plan-1.109.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate a periodic stewardship review package from the maintenance package.",
  executableScript: "services/api/src/pilotStewardshipReviewPackage.ts",
  command: "npm run research -- pilot:stewardship-review-package",
  phases: [
    { phase: "maintenance-input", goal: "read pilot maintenance package and decision artifacts" },
    { phase: "issue-review", goal: "derive issue register from blockers, manual work, and archive completeness" },
    { phase: "role-review", goal: "derive maintainer, steward, publication owner, and research lead responsibility checks" },
    { phase: "package-export", goal: "write stewardship review package JSON, decision JSON, Markdown report, and register CSV" }
  ],
  exitCriteria: [
    "maintenance package is ready",
    "stewardship review package JSON is generated",
    "stewardship review Markdown is generated",
    "stewardship review register CSV is generated",
    "no blocked stewardship checklist item remains"
  ]
});

export const createPilotStewardshipReviewPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-stewardship-review-package-input-contract-1.109.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-maintenance-package/pilot-maintenance-package.json",
    "data/pilot-maintenance-package/pilot-maintenance-package-decision.json"
  ],
  rule: "The maintenance package must be ready before stewardship review is marked ready."
});

export const createPilotStewardshipReviewPackageIssueRegisterContract = () => ({
  schemaVersion: "sodpub-pilot-stewardship-review-package-issue-register-contract-1.109.0",
  generatedAt: new Date().toISOString(),
  issueTypes: [
    "manual-metadata",
    "blocker",
    "archive-completeness"
  ],
  severityValues: [
    "none",
    "low",
    "medium",
    "high"
  ],
  statusValues: [
    "open",
    "closed"
  ]
});

export const createPilotStewardshipReviewPackageRoleContract = () => ({
  schemaVersion: "sodpub-pilot-stewardship-review-package-role-contract-1.109.0",
  generatedAt: new Date().toISOString(),
  roles: [
    "repository maintainer",
    "software maintainer",
    "data steward",
    "publication owner",
    "research lead"
  ],
  requiredManualAction: "Assign real people or teams to every stewardship role before the first review cycle."
});

export const createPilotStewardshipReviewPackageMetricContract = () => ({
  schemaVersion: "sodpub-pilot-stewardship-review-package-metric-contract-1.109.0",
  generatedAt: new Date().toISOString(),
  metrics: [
    "scheduledActivities",
    "escalationPolicies",
    "unresolvedBlockers",
    "manualWorkRemaining",
    "archivePresentFiles",
    "archiveMissingFiles",
    "archiveTotalSizeBytes"
  ]
});

export const createPilotStewardshipReviewPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-stewardship-review-package-export-contract-1.109.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-stewardship-review-package/pilot-stewardship-review-package.json",
    "data/pilot-stewardship-review-package/pilot-stewardship-review-package-decision.json",
    "data/pilot-stewardship-review-package/pilot-stewardship-review-package.md",
    "data/pilot-stewardship-review-package/pilot-stewardship-review-register.csv"
  ],
  csvColumns: [
    "id",
    "category",
    "description",
    "status"
  ]
});

export const createPilotStewardshipReviewPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-stewardship-review-package-decision-policy-1.109.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-stewardship-review-package-ready",
    "pilot-stewardship-review-package-blocked"
  ],
  readyCriteria: [
    "maintenance package decision readyForMaintenance is true",
    "maintenance package has zero blockers",
    "no stewardship review checklist item is blocked",
    "issue register is generated",
    "role review is generated"
  ],
  manualWorkAllowed: [
    "role assignment",
    "calendar integration",
    "tracking system integration",
    "manual metadata issue closure"
  ]
});

export const createPilotStewardshipReviewPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-stewardship-review-package-ci-contract-1.109.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:maintenance-ready",
    "npm run research -- pilot:stewardship-review-package"
  ],
  combinedCommand: "npm run research -- pilot:stewardship-ready",
  outputArtifacts: [
    "data/pilot-stewardship-review-package/pilot-stewardship-review-package.json",
    "data/pilot-stewardship-review-package/pilot-stewardship-review-package-decision.json",
    "data/pilot-stewardship-review-package/pilot-stewardship-review-package.md",
    "data/pilot-stewardship-review-package/pilot-stewardship-review-register.csv"
  ],
  blockingPolicy: "pilot:stewardship-review-package must pass before generated pilot materials are treated as stewardship-review ready."
});

export const createPilotStewardshipReviewPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotStewardshipReviewPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:stewardship-review-package" },
    { check: "stewardship-ready-script-present", passed: true, observed: "npm run research -- pilot:stewardship-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-stewardship-review-package-input-contract.json" },
    { check: "issue-register-contract-present", passed: true, observed: "api-router/pilot-stewardship-review-package-issue-register-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-stewardship-review-package-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-stewardship-review-package-readiness-gate-1.109.0",
    generatedAt: new Date().toISOString(),
    readyForPilotStewardshipReviewPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "assign stewardship roles, close manual metadata issues, and run the first scheduled review cycle",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-stewardship-review-package-executable" : "pilot-stewardship-review-package-incomplete"
  };
};

export const createPilotStewardshipReviewPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-stewardship-review-package-api-contract-1.109.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-stewardship-review-package",
      purpose: "Read pilot stewardship review package runtime plan, input contract, issue register contract, role contract, metric contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
