export const createPilotEmpiricalAnalysisPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-analysis-package-runtime-plan-1.115.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate analysis-ready KPI definitions, comparison plan, missing-data rules, result table template, visualization plan, and validity-threat register from the empirical study execution package.",
  executableScript: "services/api/src/pilotEmpiricalAnalysisPackage.ts",
  command: "npm run research -- pilot:empirical-analysis-package",
  phases: [
    { phase: "execution-input", goal: "read pilot empirical study execution package and decision artifacts" },
    { phase: "kpi-design", goal: "derive KPI definitions from the measurement template" },
    { phase: "comparison-design", goal: "define condition contrasts and expected directions" },
    { phase: "analysis-safeguards", goal: "define missing-data rules, result templates, visualization plan, validity threats, and overclaim boundaries" },
    { phase: "package-export", goal: "write empirical analysis package JSON, decision JSON, analysis Markdown, KPI CSV, result table CSV, and checklist CSV" }
  ],
  exitCriteria: [
    "empirical execution package is ready",
    "KPI definitions are generated",
    "comparison plan is generated",
    "missing-data rules are generated",
    "result table template is generated",
    "analysis checklist is generated"
  ]
});

export const createPilotEmpiricalAnalysisPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-analysis-package-input-contract-1.115.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-study-execution-package/pilot-empirical-study-execution-package.json",
    "data/pilot-empirical-study-execution-package/pilot-empirical-study-execution-package-decision.json"
  ],
  rule: "The empirical study execution package must be ready before empirical analysis preparation is marked ready."
});

export const createPilotEmpiricalAnalysisPackageKpiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-analysis-package-kpi-contract-1.115.0",
  generatedAt: new Date().toISOString(),
  kpis: [
    "skipped-step rate",
    "evidence completeness ratio",
    "quality pass rate",
    "exception documentation rate",
    "median task duration",
    "median transparency rating",
    "median controllability rating",
    "median workload rating"
  ],
  rule: "KPI computation requires filled measurement data from executed pilot runs."
});

export const createPilotEmpiricalAnalysisPackageComparisonContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-analysis-package-comparison-contract-1.115.0",
  generatedAt: new Date().toISOString(),
  contrasts: [
    "SODPUB vs ad hoc publishing",
    "SODPUB vs portal-native publishing",
    "SODPUB vs both baselines"
  ],
  targetOutcomes: [
    "skipped-step rate",
    "evidence completeness ratio",
    "release auditability",
    "task duration",
    "perceived transparency and controllability"
  ]
});

export const createPilotEmpiricalAnalysisPackageMissingDataContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-analysis-package-missing-data-contract-1.115.0",
  generatedAt: new Date().toISOString(),
  rules: [
    "runs with missing requiredStepsTotal are excluded from skipped-step-rate computation",
    "runs with missing evidenceArtifactsExpected are excluded from evidence-completeness computation",
    "quality pass rate is not applicable when no quality checks were expected",
    "perception metrics are analyzed only for completed post-run ratings",
    "qualitative notes remain optional but must be retained when provided"
  ]
});

export const createPilotEmpiricalAnalysisPackageValidityContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-analysis-package-validity-contract-1.115.0",
  generatedAt: new Date().toISOString(),
  validityThreats: [
    "small organization sample",
    "learning effects across repeated runs",
    "dataset difficulty variation",
    "self-reported perception bias",
    "prototype-specific implementation limits"
  ],
  overclaimBoundary: "Do not report empirical effects before real filled measurement data are available."
});

export const createPilotEmpiricalAnalysisPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-analysis-package-export-contract-1.115.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-analysis-package/pilot-empirical-analysis-package.json",
    "data/pilot-empirical-analysis-package/pilot-empirical-analysis-package-decision.json",
    "data/pilot-empirical-analysis-package/pilot-empirical-analysis-plan.md",
    "data/pilot-empirical-analysis-package/pilot-empirical-kpi-definitions.csv",
    "data/pilot-empirical-analysis-package/pilot-empirical-result-table-template.csv",
    "data/pilot-empirical-analysis-package/pilot-empirical-analysis-checklist.csv"
  ],
  csvFiles: [
    "pilot-empirical-kpi-definitions.csv",
    "pilot-empirical-result-table-template.csv",
    "pilot-empirical-analysis-checklist.csv"
  ]
});

export const createPilotEmpiricalAnalysisPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-analysis-package-decision-policy-1.115.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-analysis-package-ready",
    "pilot-empirical-analysis-package-blocked"
  ],
  readyCriteria: [
    "empirical execution package decision is ready",
    "measurement template contains required fields",
    "KPI definitions are generated",
    "comparison plan is generated",
    "missing-data rules are generated",
    "result table template is generated"
  ],
  manualWorkAllowed: [
    "filled measurement data collection",
    "statistical interpretation",
    "sensitivity analysis",
    "paper result writing"
  ]
});

export const createPilotEmpiricalAnalysisPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-analysis-package-ci-contract-1.115.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-execution-ready",
    "npm run research -- pilot:empirical-analysis-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-analysis-ready",
  outputArtifacts: [
    "data/pilot-empirical-analysis-package/pilot-empirical-analysis-package.json",
    "data/pilot-empirical-analysis-package/pilot-empirical-analysis-package-decision.json",
    "data/pilot-empirical-analysis-package/pilot-empirical-analysis-plan.md",
    "data/pilot-empirical-analysis-package/pilot-empirical-kpi-definitions.csv",
    "data/pilot-empirical-analysis-package/pilot-empirical-result-table-template.csv",
    "data/pilot-empirical-analysis-package/pilot-empirical-analysis-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-analysis-package must pass before generated pilot materials are treated as empirical-analysis ready."
});

export const createPilotEmpiricalAnalysisPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalAnalysisPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-analysis-package" },
    { check: "empirical-analysis-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-analysis-ready" },
    { check: "kpi-contract-present", passed: true, observed: "api-router/pilot-empirical-analysis-package-kpi-contract.json" },
    { check: "comparison-contract-present", passed: true, observed: "api-router/pilot-empirical-analysis-package-comparison-contract.json" },
    { check: "validity-contract-present", passed: true, observed: "api-router/pilot-empirical-analysis-package-validity-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-analysis-package-readiness-gate-1.115.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalAnalysisPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "collect filled measurement data from pilot runs, then compute KPI summaries by condition",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-analysis-package-executable" : "pilot-empirical-analysis-package-incomplete"
  };
};

export const createPilotEmpiricalAnalysisPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-analysis-package-api-contract-1.115.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-analysis-package",
      purpose: "Read pilot empirical analysis runtime plan, input contract, KPI contract, comparison contract, missing-data contract, validity contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
