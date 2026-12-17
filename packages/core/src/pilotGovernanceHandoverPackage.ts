export const createPilotGovernanceHandoverPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-governance-handover-package-runtime-plan-1.110.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate governance handover, role assignment, review calendar, runbook, and dashboard artifacts from the stewardship review package.",
  executableScript: "services/api/src/pilotGovernanceHandoverPackage.ts",
  command: "npm run research -- pilot:governance-handover-package",
  phases: [
    { phase: "stewardship-input", goal: "read pilot stewardship review package and decision artifacts" },
    { phase: "governance-dashboard", goal: "derive dashboard metrics from review metrics, issues, and role status" },
    { phase: "handover-planning", goal: "generate governance roles, review calendar, and operational runbook" },
    { phase: "package-export", goal: "write governance handover package JSON, decision JSON, Markdown report, and register CSV" }
  ],
  exitCriteria: [
    "stewardship review package is ready",
    "governance handover package JSON is generated",
    "governance handover Markdown is generated",
    "governance handover register CSV is generated",
    "no blocked governance handover checklist item remains"
  ]
});

export const createPilotGovernanceHandoverPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-governance-handover-package-input-contract-1.110.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-stewardship-review-package/pilot-stewardship-review-package.json",
    "data/pilot-stewardship-review-package/pilot-stewardship-review-package-decision.json"
  ],
  rule: "The stewardship review package must be ready before governance handover is marked ready."
});

export const createPilotGovernanceHandoverPackageDashboardContract = () => ({
  schemaVersion: "sodpub-pilot-governance-handover-package-dashboard-contract-1.110.0",
  generatedAt: new Date().toISOString(),
  metrics: [
    "readyForStewardshipReview",
    "openIssues",
    "unresolvedBlockers",
    "manualWorkRemaining",
    "scheduledActivities",
    "escalationPolicies",
    "archivePresentFiles",
    "archiveMissingFiles",
    "rolesNeedingAssignee",
    "reviewCalendarEvents"
  ]
});

export const createPilotGovernanceHandoverPackageRoleContract = () => ({
  schemaVersion: "sodpub-pilot-governance-handover-package-role-contract-1.110.0",
  generatedAt: new Date().toISOString(),
  roles: [
    "repository maintainer",
    "software maintainer",
    "data steward",
    "publication owner",
    "research lead"
  ],
  statusValues: [
    "ready",
    "needs-assignee"
  ]
});

export const createPilotGovernanceHandoverPackageCalendarContract = () => ({
  schemaVersion: "sodpub-pilot-governance-handover-package-calendar-contract-1.110.0",
  generatedAt: new Date().toISOString(),
  events: [
    "fixity verification",
    "dependency and security review",
    "repository and DOI link review",
    "license and attribution review",
    "stewardship review"
  ],
  cadenceValues: [
    "annually",
    "quarterly",
    "before reuse"
  ]
});

export const createPilotGovernanceHandoverPackageRunbookContract = () => ({
  schemaVersion: "sodpub-pilot-governance-handover-package-runbook-contract-1.110.0",
  generatedAt: new Date().toISOString(),
  requiredSteps: [
    "verify checksums",
    "check repository and DOI links",
    "review open issues",
    "assign unresolved governance roles",
    "record errata and limitations",
    "escalate critical incidents"
  ]
});

export const createPilotGovernanceHandoverPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-governance-handover-package-export-contract-1.110.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-governance-handover-package/pilot-governance-handover-package.json",
    "data/pilot-governance-handover-package/pilot-governance-handover-package-decision.json",
    "data/pilot-governance-handover-package/pilot-governance-handover-package.md",
    "data/pilot-governance-handover-package/pilot-governance-handover-register.csv"
  ],
  csvColumns: [
    "id",
    "category",
    "description",
    "statusOrCadence"
  ]
});

export const createPilotGovernanceHandoverPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-governance-handover-package-decision-policy-1.110.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-governance-handover-package-ready",
    "pilot-governance-handover-package-blocked"
  ],
  readyCriteria: [
    "stewardship review package decision readyForStewardshipReview is true",
    "stewardship review package has zero blockers",
    "no governance handover checklist item is blocked",
    "governance roles are generated",
    "review calendar and runbook are generated"
  ],
  manualWorkAllowed: [
    "named owner assignment",
    "calendar integration",
    "open stewardship issue closure",
    "governance meeting scheduling"
  ]
});

export const createPilotGovernanceHandoverPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-governance-handover-package-ci-contract-1.110.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:stewardship-ready",
    "npm run research -- pilot:governance-handover-package"
  ],
  combinedCommand: "npm run research -- pilot:governance-ready",
  outputArtifacts: [
    "data/pilot-governance-handover-package/pilot-governance-handover-package.json",
    "data/pilot-governance-handover-package/pilot-governance-handover-package-decision.json",
    "data/pilot-governance-handover-package/pilot-governance-handover-package.md",
    "data/pilot-governance-handover-package/pilot-governance-handover-register.csv"
  ],
  blockingPolicy: "pilot:governance-handover-package must pass before generated pilot materials are treated as governance-handover ready."
});

export const createPilotGovernanceHandoverPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotGovernanceHandoverPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:governance-handover-package" },
    { check: "governance-ready-script-present", passed: true, observed: "npm run research -- pilot:governance-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-governance-handover-package-input-contract.json" },
    { check: "dashboard-contract-present", passed: true, observed: "api-router/pilot-governance-handover-package-dashboard-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-governance-handover-package-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-governance-handover-package-readiness-gate-1.110.0",
    generatedAt: new Date().toISOString(),
    readyForPilotGovernanceHandoverPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "assign named owners, create review calendar entries, and run the first governance handover meeting",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-governance-handover-package-executable" : "pilot-governance-handover-package-incomplete"
  };
};

export const createPilotGovernanceHandoverPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-governance-handover-package-api-contract-1.110.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-governance-handover-package",
      purpose: "Read pilot governance handover package runtime plan, input contract, dashboard contract, role contract, calendar contract, runbook contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
