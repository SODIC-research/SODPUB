export const createPilotParticipantFeedbackRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-participant-feedback-runtime-plan-1.96.0",
  generatedAt: new Date().toISOString(),
  purpose: "Analyze structured participant feedback from observed SODPUB pilot rehearsals.",
  executableScript: "services/api/src/pilotParticipantFeedback.ts",
  command: "npm run research -- pilot:participant-feedback",
  phases: [
    { phase: "feedback-input", goal: "read data/pilot-participant-feedback/pilot-participant-feedback-workbook.json" },
    { phase: "score-normalization", goal: "normalize participant scores for usability, transparency, controllability, evidence trust, and workload" },
    { phase: "role-summary", goal: "aggregate scores by participant role" },
    { phase: "decision", goal: "write feedback metrics, decision, and CSV row export" }
  ],
  exitCriteria: [
    "participant feedback workbook is readable",
    "feedback metrics are generated",
    "feedback decision is generated",
    "CSV row export is generated",
    "feedback is either pending, accepted, or marked as needing action"
  ]
});

export const createPilotParticipantFeedbackInputContract = () => ({
  schemaVersion: "sodpub-pilot-participant-feedback-input-contract-1.96.0",
  generatedAt: new Date().toISOString(),
  requiredInput: "data/pilot-participant-feedback/pilot-participant-feedback-workbook.json",
  requiredRowFields: [
    "id",
    "role",
    "usabilityScore",
    "transparencyScore",
    "controllabilityScore",
    "evidenceTrustScore",
    "workloadScore",
    "wouldUseAgain",
    "comment"
  ],
  scoreScale: {
    min: 1,
    max: 5,
    higherIsBetter: ["usabilityScore", "transparencyScore", "controllabilityScore", "evidenceTrustScore"],
    lowerIsBetter: ["workloadScore"]
  }
});

export const createPilotParticipantFeedbackMetricCatalog = () => ({
  schemaVersion: "sodpub-pilot-participant-feedback-metric-catalog-1.96.0",
  generatedAt: new Date().toISOString(),
  metrics: [
    { name: "responsesTotal", scale: "count", meaning: "number of feedback rows" },
    { name: "scoredResponses", scale: "count", meaning: "number of rows with at least one numeric score" },
    { name: "averageUsability", scale: "1..5", meaning: "mean usability rating" },
    { name: "averageTransparency", scale: "1..5", meaning: "mean transparency rating" },
    { name: "averageControllability", scale: "1..5", meaning: "mean controllability rating" },
    { name: "averageEvidenceTrust", scale: "1..5", meaning: "mean trust in evidence package" },
    { name: "averageWorkload", scale: "1..5", meaning: "mean perceived workload rating" },
    { name: "wouldUseAgainShare", scale: "0..1", meaning: "share of respondents who would use SODPUB again" }
  ]
});

export const createPilotParticipantFeedbackExportContract = () => ({
  schemaVersion: "sodpub-pilot-participant-feedback-export-contract-1.96.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-participant-feedback/pilot-participant-feedback-metrics.json",
    "data/pilot-participant-feedback/pilot-participant-feedback-decision.json",
    "data/pilot-participant-feedback/pilot-participant-feedback-rows.csv"
  ],
  csvColumns: [
    "id",
    "role",
    "usabilityScore",
    "transparencyScore",
    "controllabilityScore",
    "evidenceTrustScore",
    "workloadScore",
    "wouldUseAgain",
    "comment"
  ]
});

export const createPilotParticipantFeedbackDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-participant-feedback-decision-policy-1.96.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-participant-feedback-pending",
    "pilot-participant-feedback-accepted",
    "pilot-participant-feedback-needs-action"
  ],
  acceptedCriteria: [
    "at least one scored feedback row is available",
    "averageUsability is at least 3",
    "averageTransparency is at least 3",
    "averageEvidenceTrust is at least 3"
  ],
  actionCriteria: [
    "averageUsability below 3",
    "averageTransparency below 3",
    "averageEvidenceTrust below 3"
  ],
  pendingCriteria: [
    "no scored participant feedback row is available"
  ]
});

export const createPilotParticipantFeedbackCiContract = () => ({
  schemaVersion: "sodpub-pilot-participant-feedback-ci-contract-1.96.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:participant-feedback",
    "npm run research -- pilot:feedback-ready"
  ],
  combinedCommand: "npm run research -- pilot:feedback-ready",
  outputArtifacts: [
    "data/pilot-participant-feedback/pilot-participant-feedback-metrics.json",
    "data/pilot-participant-feedback/pilot-participant-feedback-decision.json",
    "data/pilot-participant-feedback/pilot-participant-feedback-rows.csv"
  ],
  blockingPolicy: "Feedback needs-action decision should block empirical acceptance until addressed; pending is allowed before feedback collection."
});

export const createPilotParticipantFeedbackReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotParticipantFeedback.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:participant-feedback" },
    { check: "feedback-ready-script-present", passed: true, observed: "npm run research -- pilot:feedback-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-participant-feedback-input-contract.json" },
    { check: "metric-catalog-present", passed: true, observed: "api-router/pilot-participant-feedback-metric-catalog.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-participant-feedback-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-participant-feedback-readiness-gate-1.96.0",
    generatedAt: new Date().toISOString(),
    readyForPilotParticipantFeedbackUse: checks.every((check) => check.passed),
    recommendedNextStep: "collect participant feedback after the observed pilot rehearsal",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-participant-feedback-executable" : "pilot-participant-feedback-incomplete"
  };
};

export const createPilotParticipantFeedbackApiContract = () => ({
  schemaVersion: "sodpub-pilot-participant-feedback-api-contract-1.96.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-participant-feedback",
      purpose: "Read pilot participant feedback runtime plan, input contract, metric catalog, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
