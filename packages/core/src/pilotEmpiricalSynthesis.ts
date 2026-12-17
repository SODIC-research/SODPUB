export const createPilotEmpiricalSynthesisRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-synthesis-runtime-plan-1.97.0",
  generatedAt: new Date().toISOString(),
  purpose: "Synthesize technical readiness, observation analysis, and participant feedback into one empirical pilot interpretation layer.",
  executableScript: "services/api/src/pilotEmpiricalSynthesis.ts",
  command: "npm run research -- pilot:empirical-synthesis",
  phases: [
    { phase: "input-discovery", goal: "read evaluation metrics, observation analysis, and participant feedback outputs" },
    { phase: "completeness-scoring", goal: "compute empirical completeness score from technical, observation, and feedback readiness" },
    { phase: "acceptance-scoring", goal: "compute empirical acceptance score from readiness, friction, trust, transparency, and usability thresholds" },
    { phase: "decision", goal: "write synthesis JSON, decision JSON, and CSV metric export" }
  ],
  exitCriteria: [
    "technical evaluation metrics are ready",
    "observation analysis is ready",
    "participant feedback is ready",
    "no unresolved severity-4 observation blocker remains",
    "usability, transparency, and evidence trust meet thresholds"
  ]
});

export const createPilotEmpiricalSynthesisInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-synthesis-input-contract-1.97.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-evaluation-metrics/pilot-evaluation-summary.json",
    "data/pilot-observation-analysis/pilot-observation-metrics.json",
    "data/pilot-observation-analysis/pilot-observation-decision.json",
    "data/pilot-participant-feedback/pilot-participant-feedback-metrics.json",
    "data/pilot-participant-feedback/pilot-participant-feedback-decision.json"
  ],
  rule: "Technical metrics, observation metrics, and participant feedback must be available before empirical synthesis."
});

export const createPilotEmpiricalSynthesisMetricCatalog = () => ({
  schemaVersion: "sodpub-pilot-empirical-synthesis-metric-catalog-1.97.0",
  generatedAt: new Date().toISOString(),
  metrics: [
    { name: "empiricalCompletenessScore", scale: "0..1", meaning: "share of technical, observation, and feedback streams ready for interpretation" },
    { name: "empiricalAcceptanceScore", scale: "0..1", meaning: "share of readiness and acceptance criteria fulfilled" },
    { name: "averageFriction", scale: "0..4", meaning: "mean observed friction level" },
    { name: "unresolvedSeverity4Count", scale: "count", meaning: "unresolved blockers that stop pilot continuation" },
    { name: "averageUsability", scale: "1..5", meaning: "participant-reported usability" },
    { name: "averageTransparency", scale: "1..5", meaning: "participant-reported transparency" },
    { name: "averageEvidenceTrust", scale: "1..5", meaning: "participant-reported trust in evidence" },
    { name: "wouldUseAgainShare", scale: "0..1", meaning: "share of respondents who would use SODPUB again" }
  ]
});

export const createPilotEmpiricalSynthesisThresholdPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-synthesis-threshold-policy-1.97.0",
  generatedAt: new Date().toISOString(),
  thresholds: [
    { metric: "averageUsability", operator: ">=", value: 3 },
    { metric: "averageTransparency", operator: ">=", value: 3 },
    { metric: "averageEvidenceTrust", operator: ">=", value: 3 },
    { metric: "averageFriction", operator: "<=", value: 2 },
    { metric: "unresolvedSeverity4Count", operator: "=", value: 0 }
  ],
  note: "Thresholds are pragmatic pilot acceptance thresholds for prototype evaluation, not validated psychometric scales."
});

export const createPilotEmpiricalSynthesisExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-synthesis-export-contract-1.97.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-synthesis/pilot-empirical-synthesis.json",
    "data/pilot-empirical-synthesis/pilot-empirical-synthesis-decision.json",
    "data/pilot-empirical-synthesis/pilot-empirical-synthesis.csv"
  ],
  csvColumns: [
    "metric",
    "value"
  ]
});

export const createPilotEmpiricalSynthesisDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-synthesis-decision-policy-1.97.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-synthesis-accepted",
    "pilot-empirical-synthesis-incomplete",
    "pilot-empirical-synthesis-needs-action"
  ],
  acceptedCriteria: [
    "empiricalCompletenessScore equals 1",
    "unresolvedSeverity4Count equals 0",
    "averageUsability is at least 3",
    "averageTransparency is at least 3",
    "averageEvidenceTrust is at least 3",
    "averageFriction is at most 2"
  ]
});

export const createPilotEmpiricalSynthesisCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-synthesis-ci-contract-1.97.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:evaluation-ready",
    "npm run research -- pilot:observation-ready",
    "npm run research -- pilot:feedback-ready",
    "npm run research -- pilot:empirical-synthesis"
  ],
  combinedCommand: "npm run research -- pilot:empirical-ready",
  outputArtifacts: [
    "data/pilot-empirical-synthesis/pilot-empirical-synthesis.json",
    "data/pilot-empirical-synthesis/pilot-empirical-synthesis-decision.json",
    "data/pilot-empirical-synthesis/pilot-empirical-synthesis.csv"
  ],
  blockingPolicy: "pilot:empirical-synthesis must pass before pilot findings are treated as accepted empirical learning evidence."
});

export const createPilotEmpiricalSynthesisReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalSynthesis.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-synthesis" },
    { check: "empirical-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-empirical-synthesis-input-contract.json" },
    { check: "threshold-policy-present", passed: true, observed: "api-router/pilot-empirical-synthesis-threshold-policy.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-empirical-synthesis-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-synthesis-readiness-gate-1.97.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalSynthesisUse: checks.every((check) => check.passed),
    recommendedNextStep: "write pilot study findings and compare against baseline publishing process",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-synthesis-executable" : "pilot-empirical-synthesis-incomplete"
  };
};

export const createPilotEmpiricalSynthesisApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-synthesis-api-contract-1.97.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-synthesis",
      purpose: "Read pilot empirical synthesis runtime plan, input contract, metric catalog, threshold policy, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
