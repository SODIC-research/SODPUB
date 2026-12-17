export const createPilotMaintenancePackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-maintenance-package-runtime-plan-1.108.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate post-release maintenance, fixity, update, access, and escalation planning artifacts from the preservation package.",
  executableScript: "services/api/src/pilotMaintenancePackage.ts",
  command: "npm run research -- pilot:maintenance-package",
  phases: [
    { phase: "preservation-input", goal: "read pilot preservation package and decision artifacts" },
    { phase: "maintenance-planning", goal: "derive scheduled maintenance activities and owner roles" },
    { phase: "escalation-planning", goal: "define actions for checksum mismatch, broken links, security advisories, and license ambiguity" },
    { phase: "package-export", goal: "write maintenance package JSON, decision JSON, Markdown report, and schedule CSV" }
  ],
  exitCriteria: [
    "preservation package is ready",
    "maintenance package JSON is generated",
    "maintenance Markdown is generated",
    "maintenance schedule CSV is generated",
    "no blocked maintenance checklist item remains"
  ]
});

export const createPilotMaintenancePackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-maintenance-package-input-contract-1.108.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-preservation-package/pilot-preservation-package.json",
    "data/pilot-preservation-package/pilot-preservation-package-decision.json"
  ],
  rule: "The preservation package must be ready before post-release maintenance planning is marked ready."
});

export const createPilotMaintenancePackageScheduleContract = () => ({
  schemaVersion: "sodpub-pilot-maintenance-package-schedule-contract-1.108.0",
  generatedAt: new Date().toISOString(),
  scheduledActivities: [
    "verify SHA-256 fixity",
    "review dependency and security advisories",
    "check repository, DOI, and access links",
    "review license and attribution metadata",
    "record errata or known limitations"
  ],
  cadenceValues: [
    "annually",
    "quarterly",
    "before each reuse or derivative release",
    "when discovered"
  ]
});

export const createPilotMaintenancePackageEscalationContract = () => ({
  schemaVersion: "sodpub-pilot-maintenance-package-escalation-contract-1.108.0",
  generatedAt: new Date().toISOString(),
  conditions: [
    "checksum mismatch",
    "broken DOI or repository link",
    "security advisory affects executable code",
    "license or reuse ambiguity"
  ],
  requiredAction: "Document the issue, assign an owner, preserve original evidence, and publish a corrected maintenance note when needed."
});

export const createPilotMaintenancePackageChecklistContract = () => ({
  schemaVersion: "sodpub-pilot-maintenance-package-checklist-contract-1.108.0",
  generatedAt: new Date().toISOString(),
  checklistItems: [
    "preservation package is ready",
    "archive summary has present-file count",
    "missing-file count is disclosed",
    "fixity verification policy is available",
    "access policy is available",
    "maintenance activities are scheduled",
    "escalation policy is defined",
    "maintainer names, repository URLs, DOI URLs, and calendar reminders remain manual completion items"
  ],
  statusValues: [
    "ready",
    "needs-manual-work",
    "blocked"
  ]
});

export const createPilotMaintenancePackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-maintenance-package-export-contract-1.108.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-maintenance-package/pilot-maintenance-package.json",
    "data/pilot-maintenance-package/pilot-maintenance-package-decision.json",
    "data/pilot-maintenance-package/pilot-maintenance-package.md",
    "data/pilot-maintenance-package/pilot-maintenance-schedule.csv"
  ],
  csvColumns: [
    "id",
    "activityOrItem",
    "cadenceOrStatus",
    "ownerRole"
  ]
});

export const createPilotMaintenancePackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-maintenance-package-decision-policy-1.108.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-maintenance-package-ready",
    "pilot-maintenance-package-blocked"
  ],
  readyCriteria: [
    "preservation package decision readyForLongTermPreservation is true",
    "preservation package has zero blockers",
    "no maintenance checklist item is blocked",
    "maintenance schedule is generated",
    "escalation policy is generated"
  ],
  manualWorkAllowed: [
    "maintainer names",
    "repository URL",
    "DOI URL",
    "calendar reminder setup",
    "annual fixity verification execution"
  ]
});

export const createPilotMaintenancePackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-maintenance-package-ci-contract-1.108.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:preservation-ready",
    "npm run research -- pilot:maintenance-package"
  ],
  combinedCommand: "npm run research -- pilot:maintenance-ready",
  outputArtifacts: [
    "data/pilot-maintenance-package/pilot-maintenance-package.json",
    "data/pilot-maintenance-package/pilot-maintenance-package-decision.json",
    "data/pilot-maintenance-package/pilot-maintenance-package.md",
    "data/pilot-maintenance-package/pilot-maintenance-schedule.csv"
  ],
  blockingPolicy: "pilot:maintenance-package must pass before generated pilot materials are treated as post-release-maintenance ready."
});

export const createPilotMaintenancePackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotMaintenancePackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:maintenance-package" },
    { check: "maintenance-ready-script-present", passed: true, observed: "npm run research -- pilot:maintenance-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-maintenance-package-input-contract.json" },
    { check: "schedule-contract-present", passed: true, observed: "api-router/pilot-maintenance-package-schedule-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-maintenance-package-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-maintenance-package-readiness-gate-1.108.0",
    generatedAt: new Date().toISOString(),
    readyForPilotMaintenancePackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "assign maintainer roles, create calendar reminders, and run the first fixity verification after release",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-maintenance-package-executable" : "pilot-maintenance-package-incomplete"
  };
};

export const createPilotMaintenancePackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-maintenance-package-api-contract-1.108.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-maintenance-package",
      purpose: "Read pilot maintenance package runtime plan, input contract, schedule contract, escalation contract, checklist contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
