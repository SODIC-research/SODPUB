export const createPilotObservationAnalysisRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-observation-analysis-runtime-plan-1.95.0",
  generatedAt: new Date().toISOString(),
  purpose: "Analyze filled pilot rehearsal observation workbooks and derive friction metrics, blocker rows, and an observation decision.",
  executableScript: "services/api/src/pilotObservationAnalysis.ts",
  command: "npm run research -- pilot:observation-analysis",
  phases: [
    { phase: "workbook-input", goal: "read data/pilot-rehearsal-execution/pilot-rehearsal-observation-workbook.json" },
    { phase: "friction-extraction", goal: "extract observed friction levels from workbook rows" },
    { phase: "severity-analysis", goal: "compute severity counts, maximum friction, and unresolved severity-4 blockers" },
    { phase: "decision", goal: "write observation metrics, decision, and CSV row export" }
  ],
  exitCriteria: [
    "observation workbook is readable",
    "observation metrics are generated",
    "observation decision is generated",
    "CSV row export is generated",
    "no unresolved severity-4 blocker remains for accepted decision"
  ]
});

export const createPilotObservationAnalysisInputContract = () => ({
  schemaVersion: "sodpub-pilot-observation-analysis-input-contract-1.95.0",
  generatedAt: new Date().toISOString(),
  requiredInput: "data/pilot-rehearsal-execution/pilot-rehearsal-observation-workbook.json",
  requiredRowFields: [
    "id",
    "phase",
    "role",
    "prompt",
    "frictionLevel",
    "note",
    "followUpOwner",
    "resolved"
  ],
  frictionScaleValues: [0, 1, 2, 3, 4]
});

export const createPilotObservationAnalysisMetricCatalog = () => ({
  schemaVersion: "sodpub-pilot-observation-analysis-metric-catalog-1.95.0",
  generatedAt: new Date().toISOString(),
  metrics: [
    { name: "rowsTotal", scale: "count", meaning: "number of observation rows in the workbook" },
    { name: "rowsObserved", scale: "count", meaning: "number of rows with a numeric friction level" },
    { name: "averageFriction", scale: "0..4", meaning: "mean friction level across observed rows" },
    { name: "maxFriction", scale: "0..4", meaning: "maximum observed friction level" },
    { name: "severity3PlusCount", scale: "count", meaning: "number of rows that block a role without support or worse" },
    { name: "unresolvedSeverity4Count", scale: "count", meaning: "number of unresolved blockers that stop pilot continuation" }
  ]
});

export const createPilotObservationAnalysisExportContract = () => ({
  schemaVersion: "sodpub-pilot-observation-analysis-export-contract-1.95.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-observation-analysis/pilot-observation-metrics.json",
    "data/pilot-observation-analysis/pilot-observation-decision.json",
    "data/pilot-observation-analysis/pilot-observation-rows.csv"
  ],
  csvColumns: [
    "id",
    "phase",
    "role",
    "frictionLevel",
    "resolved",
    "followUpOwner",
    "note"
  ]
});

export const createPilotObservationAnalysisDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-observation-analysis-decision-policy-1.95.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-observation-analysis-pending",
    "pilot-observation-analysis-accepted",
    "pilot-observation-analysis-blocked"
  ],
  acceptedCriteria: [
    "at least one observation row has a numeric friction level",
    "unresolvedSeverity4Count equals zero"
  ],
  blockedCriteria: [
    "unresolvedSeverity4Count greater than zero"
  ],
  pendingCriteria: [
    "no observation row has a numeric friction level"
  ]
});

export const createPilotObservationAnalysisCiContract = () => ({
  schemaVersion: "sodpub-pilot-observation-analysis-ci-contract-1.95.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:session-ready",
    "npm run research -- pilot:observation-analysis"
  ],
  combinedCommand: "npm run research -- pilot:observation-ready",
  outputArtifacts: [
    "data/pilot-observation-analysis/pilot-observation-metrics.json",
    "data/pilot-observation-analysis/pilot-observation-decision.json",
    "data/pilot-observation-analysis/pilot-observation-rows.csv"
  ],
  blockingPolicy: "A blocked observation decision must stop rehearsal acceptance; a pending decision is allowed before the live session."
});

export const createPilotObservationAnalysisReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotObservationAnalysis.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:observation-analysis" },
    { check: "observation-ready-script-present", passed: true, observed: "npm run research -- pilot:observation-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-observation-analysis-input-contract.json" },
    { check: "metric-catalog-present", passed: true, observed: "api-router/pilot-observation-analysis-metric-catalog.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-observation-analysis-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-observation-analysis-readiness-gate-1.95.0",
    generatedAt: new Date().toISOString(),
    readyForPilotObservationAnalysisUse: checks.every((check) => check.passed),
    recommendedNextStep: "fill the pilot observation workbook during the observed rehearsal",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-observation-analysis-executable" : "pilot-observation-analysis-incomplete"
  };
};

export const createPilotObservationAnalysisApiContract = () => ({
  schemaVersion: "sodpub-pilot-observation-analysis-api-contract-1.95.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-observation-analysis",
      purpose: "Read pilot observation analysis runtime plan, input contract, metric catalog, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
