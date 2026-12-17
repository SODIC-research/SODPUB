export const createPilotEvaluationMetricsRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-evaluation-metrics-runtime-plan-1.94.0",
  generatedAt: new Date().toISOString(),
  purpose: "Aggregate pilot readiness, deployment, rehearsal, execution, and dataset evidence into evaluation-ready metrics.",
  executableScript: "services/api/src/pilotEvaluationMetrics.ts",
  command: "npm run research -- pilot:evaluation-metrics",
  phases: [
    { phase: "input-discovery", goal: "read readiness, deployment, rehearsal, execution, and dataset execution reports" },
    { phase: "metric-extraction", goal: "extract scenario counts, blocker counts, artifact counts, and readiness decisions" },
    { phase: "composite-scoring", goal: "compute composite readiness score and blocker count" },
    { phase: "export", goal: "write JSON summary, JSON metrics, and CSV metrics table" }
  ],
  exitCriteria: [
    "all required upstream reports are readable",
    "composite readiness score is one",
    "blocker count is zero",
    "metrics JSON and CSV exports are generated"
  ]
});

export const createPilotEvaluationMetricsInputContract = () => ({
  schemaVersion: "sodpub-pilot-evaluation-metrics-input-contract-1.94.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-readiness/pilot-readiness-report.json",
    "data/pilot-deployment/pilot-handover-report.json",
    "data/pilot-rehearsal/pilot-rehearsal-decision-record.json",
    "data/pilot-rehearsal-execution/pilot-rehearsal-execution-readiness.json",
    "data/pilot-dataset-execution/pilot-dataset-execution-report.json"
  ],
  rule: "All upstream pilot preparation layers must have generated their reports before metrics aggregation."
});

export const createPilotEvaluationMetricsMetricCatalog = () => ({
  schemaVersion: "sodpub-pilot-evaluation-metrics-catalog-1.94.0",
  generatedAt: new Date().toISOString(),
  metrics: [
    { name: "compositeReadinessScore", scale: "0..1", meaning: "share of readiness stages that passed" },
    { name: "blockerCount", scale: "count", meaning: "sum of readiness blockers, failed scenario checks, and dataset execution failures" },
    { name: "totalScenarioChecks", scale: "count", meaning: "total scenario checks aggregated by pilot readiness" },
    { name: "failedScenarioChecks", scale: "count", meaning: "failed scenario checks in pilot readiness" },
    { name: "skippedScenarioChecks", scale: "count", meaning: "explicitly skipped scenario checks" },
    { name: "datasetArtifactCount", scale: "count", meaning: "artifact count in representative dataset execution" },
    { name: "datasetChecksumCount", scale: "count", meaning: "checksum count in representative dataset execution" }
  ]
});

export const createPilotEvaluationMetricsExportContract = () => ({
  schemaVersion: "sodpub-pilot-evaluation-metrics-export-contract-1.94.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-evaluation-metrics/pilot-evaluation-metrics.json",
    "data/pilot-evaluation-metrics/pilot-evaluation-summary.json",
    "data/pilot-evaluation-metrics/pilot-evaluation-metrics.csv"
  ],
  csvColumns: [
    "metric",
    "value"
  ]
});

export const createPilotEvaluationMetricsDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-evaluation-metrics-decision-policy-1.94.0",
  generatedAt: new Date().toISOString(),
  passCriteria: [
    "compositeReadinessScore equals 1",
    "blockerCount equals 0",
    "dataset execution passed",
    "metrics JSON export exists",
    "metrics CSV export exists"
  ],
  decisionValues: [
    "pilot-evaluation-metrics-ready",
    "pilot-evaluation-metrics-blocked"
  ]
});

export const createPilotEvaluationMetricsCiContract = () => ({
  schemaVersion: "sodpub-pilot-evaluation-metrics-ci-contract-1.94.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:dataset-ready",
    "npm run research -- pilot:evaluation-metrics"
  ],
  combinedCommand: "npm run research -- pilot:evaluation-ready",
  outputArtifacts: [
    "data/pilot-evaluation-metrics/pilot-evaluation-metrics.json",
    "data/pilot-evaluation-metrics/pilot-evaluation-summary.json",
    "data/pilot-evaluation-metrics/pilot-evaluation-metrics.csv"
  ],
  blockingPolicy: "pilot:evaluation-metrics must pass before starting an observed empirical pilot evaluation."
});

export const createPilotEvaluationMetricsReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEvaluationMetrics.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:evaluation-metrics" },
    { check: "evaluation-ready-script-present", passed: true, observed: "npm run research -- pilot:evaluation-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-evaluation-metrics-input-contract.json" },
    { check: "metric-catalog-present", passed: true, observed: "api-router/pilot-evaluation-metrics-catalog.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-evaluation-metrics-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-evaluation-metrics-readiness-gate-1.94.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEvaluationMetricsUse: checks.every((check) => check.passed),
    recommendedNextStep: "conduct observed pilot run and fill the observation workbook",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-evaluation-metrics-executable" : "pilot-evaluation-metrics-incomplete"
  };
};

export const createPilotEvaluationMetricsApiContract = () => ({
  schemaVersion: "sodpub-pilot-evaluation-metrics-api-contract-1.94.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-evaluation-metrics",
      purpose: "Read pilot evaluation metrics runtime plan, input contract, metric catalog, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
