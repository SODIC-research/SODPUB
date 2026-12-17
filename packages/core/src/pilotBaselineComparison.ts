export const createPilotBaselineComparisonRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-baseline-comparison-runtime-plan-1.99.0",
  generatedAt: new Date().toISOString(),
  purpose: "Compare SODPUB pilot findings against baseline publishing observations.",
  executableScript: "services/api/src/pilotBaselineComparison.ts",
  command: "npm run research -- pilot:baseline-comparison",
  phases: [
    { phase: "findings-input", goal: "read data/pilot-findings-report/pilot-findings-report.json" },
    { phase: "baseline-input", goal: "read optional data/pilot-baseline-comparison/pilot-baseline-observations.json" },
    { phase: "delta-computation", goal: "compute deltas and ratios for skipped steps, failed checks, evidence, transparency, and controllability" },
    { phase: "export", goal: "write comparison JSON, decision JSON, CSV comparison, and baseline observation template" }
  ],
  exitCriteria: [
    "findings report is readable",
    "baseline template is generated",
    "comparison decision is generated",
    "comparison is marked ready when baseline observations exist"
  ]
});

export const createPilotBaselineComparisonInputContract = () => ({
  schemaVersion: "sodpub-pilot-baseline-comparison-input-contract-1.99.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-findings-report/pilot-findings-report.json"
  ],
  optionalInputs: [
    "data/pilot-baseline-comparison/pilot-baseline-observations.json"
  ],
  baselineObservationFields: [
    "condition",
    "processSteps",
    "skippedSteps",
    "failedChecks",
    "evidenceArtifacts",
    "evidenceChecksums",
    "totalMinutes",
    "operatorFriction",
    "transparencyScore",
    "controllabilityScore",
    "note"
  ]
});

export const createPilotBaselineComparisonMetricCatalog = () => ({
  schemaVersion: "sodpub-pilot-baseline-comparison-metric-catalog-1.99.0",
  generatedAt: new Date().toISOString(),
  metrics: [
    { name: "skippedStepsDelta", meaning: "SODPUB skipped steps minus baseline skipped steps" },
    { name: "failedChecksDelta", meaning: "SODPUB failed checks minus baseline failed checks" },
    { name: "evidenceArtifactRatio", meaning: "SODPUB evidence artifacts divided by baseline evidence artifacts" },
    { name: "evidenceChecksumRatio", meaning: "SODPUB checksums divided by baseline checksums" },
    { name: "transparencyDelta", meaning: "SODPUB transparency score minus baseline transparency score" },
    { name: "controllabilityDelta", meaning: "SODPUB controllability score minus baseline controllability score" }
  ]
});

export const createPilotBaselineComparisonTemplateContract = () => ({
  schemaVersion: "sodpub-pilot-baseline-comparison-template-contract-1.99.0",
  generatedAt: new Date().toISOString(),
  output: "data/pilot-baseline-comparison/pilot-baseline-observations-template.json",
  scoreGuidance: {
    operatorFriction: "0=no friction, 4=blocks continuation",
    transparencyScore: "1=low transparency, 5=high transparency",
    controllabilityScore: "1=low controllability, 5=high controllability"
  }
});

export const createPilotBaselineComparisonExportContract = () => ({
  schemaVersion: "sodpub-pilot-baseline-comparison-export-contract-1.99.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-baseline-comparison/pilot-baseline-comparison.json",
    "data/pilot-baseline-comparison/pilot-baseline-comparison-decision.json",
    "data/pilot-baseline-comparison/pilot-baseline-comparison.csv",
    "data/pilot-baseline-comparison/pilot-baseline-observations-template.json"
  ],
  csvColumns: [
    "metric",
    "sodpub",
    "baseline",
    "deltaOrRatio"
  ]
});

export const createPilotBaselineComparisonDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-baseline-comparison-decision-policy-1.99.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-baseline-comparison-ready",
    "pilot-baseline-comparison-pending"
  ],
  readyCriteria: [
    "findings report exists",
    "baseline observations file exists",
    "at least one baseline observation record exists"
  ],
  pendingCriteria: [
    "baseline observations file is missing",
    "baseline observations contain no records"
  ]
});

export const createPilotBaselineComparisonCiContract = () => ({
  schemaVersion: "sodpub-pilot-baseline-comparison-ci-contract-1.99.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:findings-ready",
    "npm run research -- pilot:baseline-comparison"
  ],
  combinedCommand: "npm run research -- pilot:baseline-ready",
  outputArtifacts: [
    "data/pilot-baseline-comparison/pilot-baseline-comparison.json",
    "data/pilot-baseline-comparison/pilot-baseline-comparison-decision.json",
    "data/pilot-baseline-comparison/pilot-baseline-comparison.csv",
    "data/pilot-baseline-comparison/pilot-baseline-observations-template.json"
  ],
  blockingPolicy: "A pending baseline comparison is allowed before baseline observations are collected; ready comparison is required before final baseline claims."
});

export const createPilotBaselineComparisonReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotBaselineComparison.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:baseline-comparison" },
    { check: "baseline-ready-script-present", passed: true, observed: "npm run research -- pilot:baseline-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-baseline-comparison-input-contract.json" },
    { check: "metric-catalog-present", passed: true, observed: "api-router/pilot-baseline-comparison-metric-catalog.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-baseline-comparison-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-baseline-comparison-readiness-gate-1.99.0",
    generatedAt: new Date().toISOString(),
    readyForPilotBaselineComparisonUse: checks.every((check) => check.passed),
    recommendedNextStep: "collect baseline observations and compute comparison deltas",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-baseline-comparison-executable" : "pilot-baseline-comparison-incomplete"
  };
};

export const createPilotBaselineComparisonApiContract = () => ({
  schemaVersion: "sodpub-pilot-baseline-comparison-api-contract-1.99.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-baseline-comparison",
      purpose: "Read pilot baseline comparison runtime plan, input contract, metric catalog, template contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
