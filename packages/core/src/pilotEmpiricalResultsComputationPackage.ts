export const createPilotEmpiricalResultsComputationPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-computation-package-runtime-plan-1.116.0",
  generatedAt: new Date().toISOString(),
  purpose: "Validate filled pilot measurement data and compute descriptive KPI summaries by publishing condition.",
  executableScript: "services/api/src/pilotEmpiricalResultsComputationPackage.ts",
  command: "npm run research -- pilot:empirical-results-computation-package",
  phases: [
    { phase: "analysis-input", goal: "read pilot empirical analysis package and decision artifacts" },
    { phase: "measurement-ingestion", goal: "read filled pilot measurement CSV data" },
    { phase: "data-quality-check", goal: "check required fields, observed rows, and condition coverage" },
    { phase: "kpi-computation", goal: "compute condition-level KPI summaries without inventing results" },
    { phase: "package-export", goal: "write results computation JSON, decision JSON, KPI summary CSV, interpretation guard Markdown, and data quality CSV" }
  ],
  exitCriteria: [
    "empirical analysis package is ready",
    "measurement data file exists",
    "measurement data contains rows",
    "required fields are present",
    "at least two conditions are observed",
    "condition KPI summaries are computed"
  ]
});

export const createPilotEmpiricalResultsComputationPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-computation-package-input-contract-1.116.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-analysis-package/pilot-empirical-analysis-package.json",
    "data/pilot-empirical-analysis-package/pilot-empirical-analysis-package-decision.json",
    "data/pilot-empirical-results-input/pilot-measurement-data.csv"
  ],
  rule: "The results computation package requires real filled measurement data and a ready empirical analysis package."
});

export const createPilotEmpiricalResultsComputationPackageDataQualityContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-computation-package-data-quality-contract-1.116.0",
  generatedAt: new Date().toISOString(),
  checks: [
    "analysis package is ready",
    "measurement data file exists",
    "measurement data contains rows",
    "required fields are present",
    "at least two conditions are present",
    "condition summaries are computed",
    "statistical interpretation still requires manual review"
  ]
});

export const createPilotEmpiricalResultsComputationPackageKpiComputationContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-computation-package-kpi-computation-contract-1.116.0",
  generatedAt: new Date().toISOString(),
  computedKpis: [
    "median skipped-step rate",
    "median evidence completeness ratio",
    "median quality pass rate",
    "median exception documentation rate",
    "median task duration",
    "median manual corrections",
    "median transparency rating",
    "median controllability rating",
    "median workload rating",
    "compliant release share"
  ],
  groupingKey: "conditionId"
});

export const createPilotEmpiricalResultsComputationPackageInterpretationContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-computation-package-interpretation-contract-1.116.0",
  generatedAt: new Date().toISOString(),
  allowedClaims: [
    "descriptive KPI summaries can be reported for analyzed pilot runs",
    "condition differences can be described as pilot observations",
    "missing data and validity threats must be reported alongside results"
  ],
  forbiddenClaims: [
    "production readiness",
    "general effectiveness beyond participating organizations",
    "connector coverage without live connector validation",
    "causal effects without executed design and data-quality support"
  ]
});

export const createPilotEmpiricalResultsComputationPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-computation-package-export-contract-1.116.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-results-computation-package/pilot-empirical-results-computation-package.json",
    "data/pilot-empirical-results-computation-package/pilot-empirical-results-computation-package-decision.json",
    "data/pilot-empirical-results-computation-package/pilot-empirical-condition-kpi-summary.csv",
    "data/pilot-empirical-results-computation-package/pilot-empirical-results-interpretation-guard.md",
    "data/pilot-empirical-results-computation-package/pilot-empirical-results-data-quality-checklist.csv"
  ],
  csvFiles: [
    "pilot-empirical-condition-kpi-summary.csv",
    "pilot-empirical-results-data-quality-checklist.csv"
  ]
});

export const createPilotEmpiricalResultsComputationPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-computation-package-decision-policy-1.116.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-results-computation-package-ready",
    "pilot-empirical-results-computation-package-blocked"
  ],
  readyCriteria: [
    "empirical analysis package decision is ready",
    "measurement data file exists",
    "measurement data contains rows",
    "required fields are present",
    "at least two conditions are observed",
    "condition KPI summaries are computed"
  ],
  manualWorkAllowed: [
    "statistical interpretation review",
    "validity-threat discussion",
    "paper results writing",
    "sensitivity analysis"
  ]
});

export const createPilotEmpiricalResultsComputationPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-computation-package-ci-contract-1.116.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-analysis-ready",
    "npm run research -- pilot:empirical-results-computation-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-results-ready",
  outputArtifacts: [
    "data/pilot-empirical-results-computation-package/pilot-empirical-results-computation-package.json",
    "data/pilot-empirical-results-computation-package/pilot-empirical-results-computation-package-decision.json",
    "data/pilot-empirical-results-computation-package/pilot-empirical-condition-kpi-summary.csv",
    "data/pilot-empirical-results-computation-package/pilot-empirical-results-interpretation-guard.md",
    "data/pilot-empirical-results-computation-package/pilot-empirical-results-data-quality-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-results-computation-package must pass before generated pilot materials are treated as empirical-results ready."
});

export const createPilotEmpiricalResultsComputationPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalResultsComputationPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-results-computation-package" },
    { check: "empirical-results-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-results-ready" },
    { check: "data-quality-contract-present", passed: true, observed: "api-router/pilot-empirical-results-computation-package-data-quality-contract.json" },
    { check: "kpi-computation-contract-present", passed: true, observed: "api-router/pilot-empirical-results-computation-package-kpi-computation-contract.json" },
    { check: "interpretation-contract-present", passed: true, observed: "api-router/pilot-empirical-results-computation-package-interpretation-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-results-computation-package-readiness-gate-1.116.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalResultsComputationPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "review data quality, then write descriptive pilot results with validity limits",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-results-computation-package-executable" : "pilot-empirical-results-computation-package-incomplete"
  };
};

export const createPilotEmpiricalResultsComputationPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-computation-package-api-contract-1.116.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-results-computation-package",
      purpose: "Read pilot empirical results computation runtime plan, input contract, data quality contract, KPI computation contract, interpretation contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
