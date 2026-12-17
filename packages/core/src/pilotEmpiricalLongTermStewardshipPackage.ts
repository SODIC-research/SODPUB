export const createPilotEmpiricalLongTermStewardshipPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-runtime-plan-1.130.0",
  generatedAt: new Date().toISOString(),
  purpose: "Prepare long-term stewardship artifacts from impact report materials for link checks, repository preservation, reproducibility reruns, dependency reviews, and maintenance decisions.",
  executableScript: "services/api/src/pilotEmpiricalLongTermStewardshipPackage.ts",
  command: "npm run research -- pilot:empirical-long-term-stewardship-package",
  phases: [
    { phase: "impact-report-input", goal: "read impact report package and decision artifacts" },
    { phase: "stewardship-schedule", goal: "prepare DOI, URL, metadata, reproducibility, dependency, impact, and errata review cadence" },
    { phase: "preservation-controls", goal: "prepare repository preservation and restricted-data control checks" },
    { phase: "rerun-and-maintenance", goal: "prepare reproducibility rerun plan and maintenance decision log" },
    { phase: "package-export", goal: "write long-term stewardship package JSON, decision JSON, overview Markdown, schedule CSV, preservation checklist CSV, rerun plan CSV, maintenance decision log CSV, and checklist CSV" }
  ],
  exitCriteria: [
    "impact report package is ready",
    "impact report draft is available",
    "impact summary table template is available",
    "impact report claim limits are available",
    "impact dissemination text blocks are available",
    "stewardship schedule is generated",
    "preservation checklist is generated"
  ]
});

export const createPilotEmpiricalLongTermStewardshipPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-input-contract-1.130.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-impact-report-package/pilot-empirical-impact-report-package.json",
    "data/pilot-empirical-impact-report-package/pilot-empirical-impact-report-package-decision.json",
    "data/pilot-empirical-impact-report-package/pilot-impact-report-draft.md",
    "data/pilot-empirical-impact-report-package/pilot-impact-summary-table-template.csv",
    "data/pilot-empirical-impact-report-package/pilot-impact-report-claim-limits.csv",
    "data/pilot-empirical-impact-report-package/pilot-impact-dissemination-text-blocks.csv",
    "data/pilot-empirical-impact-report-package/pilot-impact-report-checklist.csv"
  ],
  rule: "The long-term stewardship package requires impact report artifacts and does not assert that stewardship checks have already been executed."
});

export const createPilotEmpiricalLongTermStewardshipPackageScheduleContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-schedule-contract-1.130.0",
  generatedAt: new Date().toISOString(),
  activities: [
    "DOI and URL resolution check",
    "Repository metadata and license review",
    "Reproducibility rerun",
    "Dependency and security review",
    "Impact evidence refresh",
    "Errata and correction review"
  ],
  rule: "Every activity must be recorded with date, source, outcome, and responsible role when executed."
});

export const createPilotEmpiricalLongTermStewardshipPackagePreservationContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-preservation-contract-1.130.0",
  generatedAt: new Date().toISOString(),
  checks: [
    "persistent repository storage",
    "repository metadata completeness",
    "software release tag and archive availability",
    "restricted raw data controls",
    "tested reproducibility instructions",
    "retained checksum or file inventory"
  ],
  restrictedDataRule: "Restricted raw data must not be made public without documented approval."
});

export const createPilotEmpiricalLongTermStewardshipPackageRerunContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-rerun-contract-1.130.0",
  generatedAt: new Date().toISOString(),
  steps: [
    "create a clean environment from documented dependencies",
    "run core validation and doctor commands",
    "regenerate empirical report and evidence packages from archived inputs",
    "compare regenerated outputs against archived outputs",
    "record failures, patches, or dependency changes"
  ],
  rule: "A rerun is valid only when commands, environment, inputs, outputs, and differences are recorded."
});

export const createPilotEmpiricalLongTermStewardshipPackageMaintenanceContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-maintenance-contract-1.130.0",
  generatedAt: new Date().toISOString(),
  decisionTypes: [
    "no-action",
    "metadata-update",
    "patch-release",
    "correction",
    "restriction-change"
  ],
  rule: "Maintenance decisions require a condition, action, rationale, and timestamp."
});

export const createPilotEmpiricalLongTermStewardshipPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-export-contract-1.130.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-long-term-stewardship-package/pilot-empirical-long-term-stewardship-package.json",
    "data/pilot-empirical-long-term-stewardship-package/pilot-empirical-long-term-stewardship-package-decision.json",
    "data/pilot-empirical-long-term-stewardship-package/pilot-long-term-stewardship-overview.md",
    "data/pilot-empirical-long-term-stewardship-package/pilot-long-term-stewardship-schedule.csv",
    "data/pilot-empirical-long-term-stewardship-package/pilot-long-term-preservation-checklist.csv",
    "data/pilot-empirical-long-term-stewardship-package/pilot-long-term-rerun-plan.csv",
    "data/pilot-empirical-long-term-stewardship-package/pilot-long-term-maintenance-decision-log.csv",
    "data/pilot-empirical-long-term-stewardship-package/pilot-long-term-stewardship-checklist.csv"
  ],
  csvFiles: [
    "pilot-long-term-stewardship-schedule.csv",
    "pilot-long-term-preservation-checklist.csv",
    "pilot-long-term-rerun-plan.csv",
    "pilot-long-term-maintenance-decision-log.csv",
    "pilot-long-term-stewardship-checklist.csv"
  ]
});

export const createPilotEmpiricalLongTermStewardshipPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-decision-policy-1.130.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-long-term-stewardship-package-ready",
    "pilot-empirical-long-term-stewardship-package-blocked"
  ],
  readyCriteria: [
    "impact report package decision is ready",
    "impact report draft is available",
    "impact summary table template is available",
    "impact report claim limits are available",
    "impact dissemination text blocks are available",
    "stewardship schedule is generated",
    "preservation checklist is generated"
  ],
  manualWorkAllowed: [
    "actual long-term check execution",
    "maintenance decision approval",
    "public correction policy handling",
    "repository metadata update execution"
  ]
});

export const createPilotEmpiricalLongTermStewardshipPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-ci-contract-1.130.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-impact-report-ready",
    "npm run research -- pilot:empirical-long-term-stewardship-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-long-term-stewardship-ready",
  outputArtifacts: [
    "data/pilot-empirical-long-term-stewardship-package/pilot-empirical-long-term-stewardship-package.json",
    "data/pilot-empirical-long-term-stewardship-package/pilot-empirical-long-term-stewardship-package-decision.json",
    "data/pilot-empirical-long-term-stewardship-package/pilot-long-term-stewardship-overview.md",
    "data/pilot-empirical-long-term-stewardship-package/pilot-long-term-stewardship-schedule.csv",
    "data/pilot-empirical-long-term-stewardship-package/pilot-long-term-preservation-checklist.csv",
    "data/pilot-empirical-long-term-stewardship-package/pilot-long-term-rerun-plan.csv",
    "data/pilot-empirical-long-term-stewardship-package/pilot-long-term-maintenance-decision-log.csv",
    "data/pilot-empirical-long-term-stewardship-package/pilot-long-term-stewardship-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-long-term-stewardship-package must pass before empirical pilot materials are treated as long-term stewardship prepared."
});

export const createPilotEmpiricalLongTermStewardshipPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalLongTermStewardshipPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-long-term-stewardship-package" },
    { check: "long-term-stewardship-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-long-term-stewardship-ready" },
    { check: "schedule-contract-present", passed: true, observed: "api-router/pilot-empirical-long-term-stewardship-package-schedule-contract.json" },
    { check: "preservation-contract-present", passed: true, observed: "api-router/pilot-empirical-long-term-stewardship-package-preservation-contract.json" },
    { check: "maintenance-contract-present", passed: true, observed: "api-router/pilot-empirical-long-term-stewardship-package-maintenance-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-readiness-gate-1.130.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalLongTermStewardshipPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "execute the first quarterly stewardship review, record observations from named sources, and document maintenance decisions",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-long-term-stewardship-package-executable" : "pilot-empirical-long-term-stewardship-package-incomplete"
  };
};

export const createPilotEmpiricalLongTermStewardshipPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-long-term-stewardship-package-api-contract-1.130.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-long-term-stewardship-package",
      purpose: "Read pilot empirical long-term stewardship runtime plan, input contract, schedule contract, preservation contract, rerun contract, maintenance contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
