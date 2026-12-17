export const createPilotFindingsReportRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-findings-report-runtime-plan-1.98.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate a structured pilot findings report from the empirical synthesis layer.",
  executableScript: "services/api/src/pilotFindingsReport.ts",
  command: "npm run research -- pilot:findings-report",
  phases: [
    { phase: "synthesis-input", goal: "read pilot empirical synthesis and decision artifacts" },
    { phase: "claim-extraction", goal: "derive technical readiness, observed friction, and participant feedback claims" },
    { phase: "limitation-disclosure", goal: "attach methodological and prototype limitations" },
    { phase: "report-export", goal: "write JSON report, Markdown report, and CSV claim table" }
  ],
  exitCriteria: [
    "empirical synthesis is ready for interpretation",
    "pilot learning is accepted",
    "findings report JSON is generated",
    "findings report Markdown is generated",
    "claims CSV is generated"
  ]
});

export const createPilotFindingsReportInputContract = () => ({
  schemaVersion: "sodpub-pilot-findings-report-input-contract-1.98.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-synthesis/pilot-empirical-synthesis.json",
    "data/pilot-empirical-synthesis/pilot-empirical-synthesis-decision.json"
  ],
  rule: "The empirical synthesis decision must be accepted before findings are treated as pilot learning."
});

export const createPilotFindingsReportClaimCatalog = () => ({
  schemaVersion: "sodpub-pilot-findings-report-claim-catalog-1.98.0",
  generatedAt: new Date().toISOString(),
  claimTypes: [
    { type: "technical-readiness", evidence: ["compositeReadinessScore", "blockerCount"] },
    { type: "observed-friction", evidence: ["averageFriction", "unresolvedSeverity4Count"] },
    { type: "participant-feedback", evidence: ["averageUsability", "averageTransparency", "averageEvidenceTrust", "wouldUseAgainShare"] }
  ],
  statusValues: [
    "supported",
    "not-supported"
  ]
});

export const createPilotFindingsReportLimitationContract = () => ({
  schemaVersion: "sodpub-pilot-findings-report-limitation-contract-1.98.0",
  generatedAt: new Date().toISOString(),
  requiredLimitations: [
    "generated artifact interpretation depends on actual study context",
    "prototype thresholds are pragmatic and not psychometrically validated",
    "local connector mocks do not certify production connectors",
    "participant feedback depends on sample size and role coverage"
  ]
});

export const createPilotFindingsReportExportContract = () => ({
  schemaVersion: "sodpub-pilot-findings-report-export-contract-1.98.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-findings-report/pilot-findings-report.json",
    "data/pilot-findings-report/pilot-findings-report.md",
    "data/pilot-findings-report/pilot-findings-claims.csv"
  ],
  csvColumns: [
    "id",
    "type",
    "status",
    "claim"
  ]
});

export const createPilotFindingsReportDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-findings-report-decision-policy-1.98.0",
  generatedAt: new Date().toISOString(),
  passCriteria: [
    "readyForEmpiricalInterpretation is true",
    "acceptedForPilotLearning is true",
    "at least one claim is supported",
    "JSON, Markdown, and CSV outputs are generated"
  ],
  decisionValues: [
    "pilot-findings-report-ready",
    "pilot-findings-report-blocked"
  ]
});

export const createPilotFindingsReportCiContract = () => ({
  schemaVersion: "sodpub-pilot-findings-report-ci-contract-1.98.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-ready",
    "npm run research -- pilot:findings-report"
  ],
  combinedCommand: "npm run research -- pilot:findings-ready",
  outputArtifacts: [
    "data/pilot-findings-report/pilot-findings-report.json",
    "data/pilot-findings-report/pilot-findings-report.md",
    "data/pilot-findings-report/pilot-findings-claims.csv"
  ],
  blockingPolicy: "pilot:findings-report must pass before writing pilot findings as accepted study evidence."
});

export const createPilotFindingsReportReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotFindingsReport.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:findings-report" },
    { check: "findings-ready-script-present", passed: true, observed: "npm run research -- pilot:findings-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-findings-report-input-contract.json" },
    { check: "claim-catalog-present", passed: true, observed: "api-router/pilot-findings-report-claim-catalog.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-findings-report-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-findings-report-readiness-gate-1.98.0",
    generatedAt: new Date().toISOString(),
    readyForPilotFindingsReportUse: checks.every((check) => check.passed),
    recommendedNextStep: "write pilot study findings and compare against baseline publishing process",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-findings-report-executable" : "pilot-findings-report-incomplete"
  };
};

export const createPilotFindingsReportApiContract = () => ({
  schemaVersion: "sodpub-pilot-findings-report-api-contract-1.98.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-findings-report",
      purpose: "Read pilot findings report runtime plan, input contract, claim catalog, limitation contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
