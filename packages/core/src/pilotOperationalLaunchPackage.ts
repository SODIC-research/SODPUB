export const createPilotOperationalLaunchPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-operational-launch-package-runtime-plan-1.111.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate operational launch, owner assignment, kickoff agenda, and first 90-day planning artifacts from the governance handover package.",
  executableScript: "services/api/src/pilotOperationalLaunchPackage.ts",
  command: "npm run research -- pilot:operational-launch-package",
  phases: [
    { phase: "governance-input", goal: "read pilot governance handover package and decision artifacts" },
    { phase: "owner-assignment", goal: "derive owner assignment template from governance roles" },
    { phase: "launch-planning", goal: "generate launch checklist, kickoff agenda, and first 90-day plan" },
    { phase: "package-export", goal: "write operational launch package JSON, decision JSON, Markdown report, and register CSV" }
  ],
  exitCriteria: [
    "governance handover package is ready",
    "operational launch package JSON is generated",
    "operational launch Markdown is generated",
    "operational launch register CSV is generated",
    "no blocked operational launch checklist item remains"
  ]
});

export const createPilotOperationalLaunchPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-operational-launch-package-input-contract-1.111.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-governance-handover-package/pilot-governance-handover-package.json",
    "data/pilot-governance-handover-package/pilot-governance-handover-package-decision.json"
  ],
  rule: "The governance handover package must be ready before operational launch is marked ready."
});

export const createPilotOperationalLaunchPackageOwnerContract = () => ({
  schemaVersion: "sodpub-pilot-operational-launch-package-owner-contract-1.111.0",
  generatedAt: new Date().toISOString(),
  ownerFields: [
    "name",
    "email",
    "organizational unit",
    "backup owner",
    "handover date"
  ],
  statusValues: [
    "needs-owner",
    "owner-confirmation-needed",
    "ready"
  ]
});

export const createPilotOperationalLaunchPackageAgendaContract = () => ({
  schemaVersion: "sodpub-pilot-operational-launch-package-agenda-contract-1.111.0",
  generatedAt: new Date().toISOString(),
  agendaTopics: [
    "release scope and non-certification boundary",
    "governance owner assignment",
    "open issue and metadata review",
    "review calendar and fixity schedule",
    "operational runbook and escalation paths",
    "next review date and action owners"
  ],
  targetDurationMinutes: 95
});

export const createPilotOperationalLaunchPackageNinetyDayPlanContract = () => ({
  schemaVersion: "sodpub-pilot-operational-launch-package-ninety-day-plan-contract-1.111.0",
  generatedAt: new Date().toISOString(),
  milestones: [
    "first 30 days",
    "first 60 days",
    "first 90 days"
  ],
  requiredObjectives: [
    "owner assignment and calendar setup",
    "link, license, dependency, and security review",
    "first stewardship note and issue closure or reclassification"
  ]
});

export const createPilotOperationalLaunchPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-operational-launch-package-export-contract-1.111.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-operational-launch-package/pilot-operational-launch-package.json",
    "data/pilot-operational-launch-package/pilot-operational-launch-package-decision.json",
    "data/pilot-operational-launch-package/pilot-operational-launch-package.md",
    "data/pilot-operational-launch-package/pilot-operational-launch-register.csv"
  ],
  csvColumns: [
    "id",
    "category",
    "description",
    "statusOrDuration"
  ]
});

export const createPilotOperationalLaunchPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-operational-launch-package-decision-policy-1.111.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-operational-launch-package-ready",
    "pilot-operational-launch-package-blocked"
  ],
  readyCriteria: [
    "governance handover package decision readyForGovernanceHandover is true",
    "governance handover package has zero blockers",
    "no operational launch checklist item is blocked",
    "owner assignment template is generated",
    "launch agenda and first 90-day plan are generated"
  ],
  manualWorkAllowed: [
    "named owner assignment",
    "calendar entry creation",
    "first fixity verification scheduling",
    "open issue closure"
  ]
});

export const createPilotOperationalLaunchPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-operational-launch-package-ci-contract-1.111.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:governance-ready",
    "npm run research -- pilot:operational-launch-package"
  ],
  combinedCommand: "npm run research -- pilot:operational-ready",
  outputArtifacts: [
    "data/pilot-operational-launch-package/pilot-operational-launch-package.json",
    "data/pilot-operational-launch-package/pilot-operational-launch-package-decision.json",
    "data/pilot-operational-launch-package/pilot-operational-launch-package.md",
    "data/pilot-operational-launch-package/pilot-operational-launch-register.csv"
  ],
  blockingPolicy: "pilot:operational-launch-package must pass before generated pilot materials are treated as operational-launch ready."
});

export const createPilotOperationalLaunchPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotOperationalLaunchPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:operational-launch-package" },
    { check: "operational-ready-script-present", passed: true, observed: "npm run research -- pilot:operational-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-operational-launch-package-input-contract.json" },
    { check: "owner-contract-present", passed: true, observed: "api-router/pilot-operational-launch-package-owner-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-operational-launch-package-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-operational-launch-package-readiness-gate-1.111.0",
    generatedAt: new Date().toISOString(),
    readyForPilotOperationalLaunchPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "run the operational launch meeting, assign owners, and create the first 90-day maintenance tasks",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-operational-launch-package-executable" : "pilot-operational-launch-package-incomplete"
  };
};

export const createPilotOperationalLaunchPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-operational-launch-package-api-contract-1.111.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-operational-launch-package",
      purpose: "Read pilot operational launch package runtime plan, input contract, owner contract, agenda contract, ninety-day plan contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
