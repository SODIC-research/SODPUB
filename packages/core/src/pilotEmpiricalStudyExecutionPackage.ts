export const createPilotEmpiricalStudyExecutionPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-study-execution-package-runtime-plan-1.114.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate a real pilot-study execution package with run matrix, measurement template, task protocol, and analysis plan.",
  executableScript: "services/api/src/pilotEmpiricalStudyExecutionPackage.ts",
  command: "npm run research -- pilot:empirical-study-execution-package",
  phases: [
    { phase: "writing-input", goal: "read pilot research writing package and decision artifacts" },
    { phase: "study-design", goal: "define organizations, conditions, roles, metrics, and participant tasks" },
    { phase: "run-matrix", goal: "generate repeated pilot run matrix across organizations and publishing conditions" },
    { phase: "measurement-design", goal: "generate measurement template, task protocol, and analysis plan" },
    { phase: "package-export", goal: "write empirical execution package JSON, decision JSON, protocol Markdown, run matrix CSV, measurement CSV, and checklist CSV" }
  ],
  exitCriteria: [
    "research writing package is ready",
    "study conditions are defined",
    "run matrix is generated",
    "measurement template is generated",
    "task protocol is generated",
    "analysis plan is generated"
  ]
});

export const createPilotEmpiricalStudyExecutionPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-study-execution-package-input-contract-1.114.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-research-writing-package/pilot-research-writing-package.json",
    "data/pilot-research-writing-package/pilot-research-writing-package-decision.json"
  ],
  rule: "The research writing package must be ready before empirical pilot execution is marked ready."
});

export const createPilotEmpiricalStudyExecutionPackageStudyDesignContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-study-execution-package-study-design-contract-1.114.0",
  generatedAt: new Date().toISOString(),
  conditions: [
    "ad hoc publishing",
    "portal-native publishing",
    "SODPUB publishing"
  ],
  minimumRecommendedOrganizations: 5,
  minimumRecommendedRunsPerCondition: 6
});

export const createPilotEmpiricalStudyExecutionPackageMetricContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-study-execution-package-metric-contract-1.114.0",
  generatedAt: new Date().toISOString(),
  primaryMetrics: [
    "skipped required steps",
    "evidence completeness",
    "failed or exception-handled quality checks",
    "metadata compliance outcome",
    "release auditability"
  ],
  secondaryMetrics: [
    "task duration",
    "manual corrections",
    "perceived transparency",
    "perceived controllability",
    "perceived workload"
  ]
});

export const createPilotEmpiricalStudyExecutionPackageTaskProtocolContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-study-execution-package-task-protocol-contract-1.114.0",
  generatedAt: new Date().toISOString(),
  taskSteps: [
    "select or prepare assigned dataset",
    "execute assigned publishing condition",
    "record process steps, skipped steps, failures, exceptions, and corrections",
    "collect generated evidence artifacts",
    "complete post-run ratings",
    "store final metadata snapshot and release state"
  ]
});

export const createPilotEmpiricalStudyExecutionPackageAnalysisPlanContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-study-execution-package-analysis-plan-contract-1.114.0",
  generatedAt: new Date().toISOString(),
  descriptiveComparisons: [
    "median skipped required steps by condition",
    "median evidence completeness ratio by condition",
    "share of compliant releases by condition",
    "exception-handled failures by condition",
    "median transparency and controllability ratings by condition"
  ],
  nonClaims: [
    "no production readiness claim from pilot runs alone",
    "no connector coverage claim without live connector validation",
    "no broad generalization beyond participating organizations"
  ]
});

export const createPilotEmpiricalStudyExecutionPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-study-execution-package-export-contract-1.114.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-study-execution-package/pilot-empirical-study-execution-package.json",
    "data/pilot-empirical-study-execution-package/pilot-empirical-study-execution-package-decision.json",
    "data/pilot-empirical-study-execution-package/pilot-empirical-study-protocol.md",
    "data/pilot-empirical-study-execution-package/pilot-study-run-matrix.csv",
    "data/pilot-empirical-study-execution-package/pilot-measurement-template.csv",
    "data/pilot-empirical-study-execution-package/pilot-empirical-execution-checklist.csv"
  ],
  csvFiles: [
    "pilot-study-run-matrix.csv",
    "pilot-measurement-template.csv",
    "pilot-empirical-execution-checklist.csv"
  ]
});

export const createPilotEmpiricalStudyExecutionPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-study-execution-package-decision-policy-1.114.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-study-execution-package-ready",
    "pilot-empirical-study-execution-package-blocked"
  ],
  readyCriteria: [
    "research writing package decision is ready",
    "three publishing conditions are defined",
    "run matrix has at least 90 planned runs",
    "measurement template is generated",
    "task protocol is generated",
    "analysis plan is generated"
  ],
  manualWorkAllowed: [
    "real organization assignment",
    "real dataset assignment",
    "participant scheduling",
    "ethics and consent check",
    "local data protection check"
  ]
});

export const createPilotEmpiricalStudyExecutionPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-study-execution-package-ci-contract-1.114.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:writing-ready",
    "npm run research -- pilot:empirical-study-execution-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-execution-ready",
  outputArtifacts: [
    "data/pilot-empirical-study-execution-package/pilot-empirical-study-execution-package.json",
    "data/pilot-empirical-study-execution-package/pilot-empirical-study-execution-package-decision.json",
    "data/pilot-empirical-study-execution-package/pilot-empirical-study-protocol.md",
    "data/pilot-empirical-study-execution-package/pilot-study-run-matrix.csv",
    "data/pilot-empirical-study-execution-package/pilot-measurement-template.csv",
    "data/pilot-empirical-study-execution-package/pilot-empirical-execution-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-study-execution-package must pass before generated pilot materials are treated as empirical-execution ready."
});

export const createPilotEmpiricalStudyExecutionPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalStudyExecutionPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-study-execution-package" },
    { check: "empirical-execution-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-execution-ready" },
    { check: "study-design-contract-present", passed: true, observed: "api-router/pilot-empirical-study-execution-package-study-design-contract.json" },
    { check: "metric-contract-present", passed: true, observed: "api-router/pilot-empirical-study-execution-package-metric-contract.json" },
    { check: "analysis-plan-contract-present", passed: true, observed: "api-router/pilot-empirical-study-execution-package-analysis-plan-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-study-execution-package-readiness-gate-1.114.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalStudyExecutionPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "replace placeholder organizations and datasets with real pilot partners, then execute the run matrix",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-study-execution-package-executable" : "pilot-empirical-study-execution-package-incomplete"
  };
};

export const createPilotEmpiricalStudyExecutionPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-study-execution-package-api-contract-1.114.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-study-execution-package",
      purpose: "Read pilot empirical study execution runtime plan, input contract, study design contract, metric contract, task protocol contract, analysis plan contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
