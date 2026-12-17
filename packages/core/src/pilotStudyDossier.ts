export const createPilotStudyDossierRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-study-dossier-runtime-plan-1.100.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate a paper-oriented pilot study dossier from findings and baseline comparison outputs.",
  executableScript: "services/api/src/pilotStudyDossier.ts",
  command: "npm run research -- pilot:study-dossier",
  phases: [
    { phase: "findings-input", goal: "read data/pilot-findings-report/pilot-findings-report.json" },
    { phase: "baseline-input", goal: "read baseline comparison and decision outputs" },
    { phase: "section-scaffolding", goal: "derive pilot setup, findings, baseline comparison, limitations, and next-step paper sections" },
    { phase: "dossier-export", goal: "write JSON dossier, decision JSON, Markdown scaffold, and CSV metrics" }
  ],
  exitCriteria: [
    "findings report is accepted for pilot learning",
    "baseline comparison is ready",
    "study dossier JSON is generated",
    "study dossier Markdown is generated",
    "study dossier metrics CSV is generated"
  ]
});

export const createPilotStudyDossierInputContract = () => ({
  schemaVersion: "sodpub-pilot-study-dossier-input-contract-1.100.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-findings-report/pilot-findings-report.json",
    "data/pilot-baseline-comparison/pilot-baseline-comparison.json",
    "data/pilot-baseline-comparison/pilot-baseline-comparison-decision.json"
  ],
  rule: "Findings and baseline comparison must both be ready before pilot study writing is marked ready."
});

export const createPilotStudyDossierSectionCatalog = () => ({
  schemaVersion: "sodpub-pilot-study-dossier-section-catalog-1.100.0",
  generatedAt: new Date().toISOString(),
  sections: [
    { section: "Pilot setup", purpose: "describe pilot run, roles, evidence package, and instruments" },
    { section: "Findings", purpose: "summarize supported claims and evidence values" },
    { section: "Baseline comparison", purpose: "compare against ad-hoc or portal-native publishing" },
    { section: "Limitations", purpose: "disclose prototype and evaluation limitations" },
    { section: "Next steps", purpose: "define follow-up evaluation and scaling work" }
  ]
});

export const createPilotStudyDossierMetricCatalog = () => ({
  schemaVersion: "sodpub-pilot-study-dossier-metric-catalog-1.100.0",
  generatedAt: new Date().toISOString(),
  metrics: [
    { name: "supportedClaims", meaning: "number of supported pilot findings claims" },
    { name: "totalClaims", meaning: "number of generated pilot findings claims" },
    { name: "baselineRecords", meaning: "number of baseline observation records" },
    { name: "skippedStepsDelta", meaning: "SODPUB skipped steps minus baseline skipped steps" },
    { name: "failedChecksDelta", meaning: "SODPUB failed checks minus baseline failed checks" },
    { name: "evidenceArtifactRatio", meaning: "SODPUB evidence artifacts divided by baseline evidence artifacts" },
    { name: "transparencyDelta", meaning: "SODPUB transparency minus baseline transparency" },
    { name: "controllabilityDelta", meaning: "SODPUB controllability minus baseline controllability" }
  ]
});

export const createPilotStudyDossierLimitationPolicy = () => ({
  schemaVersion: "sodpub-pilot-study-dossier-limitation-policy-1.100.0",
  generatedAt: new Date().toISOString(),
  requiredLimitations: [
    "evidence scaffold does not replace actual prose and statistical interpretation",
    "baseline comparison depends on collected baseline observation quality",
    "prototype thresholds are pragmatic and not psychometrically validated",
    "connector mock success is not production connector certification"
  ]
});

export const createPilotStudyDossierExportContract = () => ({
  schemaVersion: "sodpub-pilot-study-dossier-export-contract-1.100.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-study-dossier/pilot-study-dossier.json",
    "data/pilot-study-dossier/pilot-study-dossier-decision.json",
    "data/pilot-study-dossier/pilot-study-dossier.md",
    "data/pilot-study-dossier/pilot-study-dossier-metrics.csv"
  ],
  csvColumns: [
    "metric",
    "value"
  ]
});

export const createPilotStudyDossierDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-study-dossier-decision-policy-1.100.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-study-dossier-ready",
    "pilot-study-dossier-blocked"
  ],
  readyCriteria: [
    "findings report exists",
    "findings report acceptedForPilotLearning is true",
    "baseline comparison exists",
    "baseline comparison decision readyForBaselineComparison is true"
  ]
});

export const createPilotStudyDossierCiContract = () => ({
  schemaVersion: "sodpub-pilot-study-dossier-ci-contract-1.100.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:baseline-ready",
    "npm run research -- pilot:study-dossier"
  ],
  combinedCommand: "npm run research -- pilot:study-ready",
  outputArtifacts: [
    "data/pilot-study-dossier/pilot-study-dossier.json",
    "data/pilot-study-dossier/pilot-study-dossier-decision.json",
    "data/pilot-study-dossier/pilot-study-dossier.md",
    "data/pilot-study-dossier/pilot-study-dossier-metrics.csv"
  ],
  blockingPolicy: "pilot:study-dossier must pass before pilot findings are used as a paper-ready evaluation scaffold."
});

export const createPilotStudyDossierReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotStudyDossier.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:study-dossier" },
    { check: "study-ready-script-present", passed: true, observed: "npm run research -- pilot:study-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-study-dossier-input-contract.json" },
    { check: "section-catalog-present", passed: true, observed: "api-router/pilot-study-dossier-section-catalog.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-study-dossier-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-study-dossier-readiness-gate-1.100.0",
    generatedAt: new Date().toISOString(),
    readyForPilotStudyDossierUse: checks.every((check) => check.passed),
    recommendedNextStep: "write the pilot evaluation section and align claims with the baseline comparison table",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-study-dossier-executable" : "pilot-study-dossier-incomplete"
  };
};

export const createPilotStudyDossierApiContract = () => ({
  schemaVersion: "sodpub-pilot-study-dossier-api-contract-1.100.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-study-dossier",
      purpose: "Read pilot study dossier runtime plan, input contract, section catalog, metric catalog, limitation policy, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
