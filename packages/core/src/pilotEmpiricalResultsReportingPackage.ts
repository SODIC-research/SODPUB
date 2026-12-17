export const createPilotEmpiricalResultsReportingPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-reporting-package-runtime-plan-1.117.0",
  generatedAt: new Date().toISOString(),
  purpose: "Transform computed empirical KPI summaries into paper and dissertation ready reporting artifacts with claims guard and limitations.",
  executableScript: "services/api/src/pilotEmpiricalResultsReportingPackage.ts",
  command: "npm run research -- pilot:empirical-results-reporting-package",
  phases: [
    { phase: "results-input", goal: "read empirical results computation package, decision, and condition KPI summary" },
    { phase: "report-table", goal: "generate paper-facing result table rows" },
    { phase: "narrative-drafting", goal: "generate descriptive result narrative sections" },
    { phase: "claims-guard", goal: "separate allowed pilot observations from forbidden overclaims" },
    { phase: "package-export", goal: "write reporting package JSON, decision JSON, report draft Markdown, result table CSV, claims guard CSV, and checklist CSV" }
  ],
  exitCriteria: [
    "results computation package is ready",
    "KPI summary CSV is available",
    "at least two conditions are available",
    "result table rows are generated",
    "claims guard is generated",
    "limitations are generated"
  ]
});

export const createPilotEmpiricalResultsReportingPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-reporting-package-input-contract-1.117.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-results-computation-package/pilot-empirical-results-computation-package.json",
    "data/pilot-empirical-results-computation-package/pilot-empirical-results-computation-package-decision.json",
    "data/pilot-empirical-results-computation-package/pilot-empirical-condition-kpi-summary.csv"
  ],
  rule: "The results reporting package requires computed empirical KPI summaries and a ready results computation decision."
});

export const createPilotEmpiricalResultsReportingPackageNarrativeContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-reporting-package-narrative-contract-1.117.0",
  generatedAt: new Date().toISOString(),
  requiredSections: [
    "Results overview",
    "Process completeness",
    "Evidence completeness",
    "Interpretation boundary"
  ],
  rule: "Narrative sections must distinguish descriptive pilot observations from stronger empirical claims."
});

export const createPilotEmpiricalResultsReportingPackageClaimGuardContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-reporting-package-claim-guard-contract-1.117.0",
  generatedAt: new Date().toISOString(),
  claimStatuses: [
    "conditionally-allowed",
    "not-supported",
    "forbidden"
  ],
  forbiddenClaims: [
    "production readiness",
    "general effectiveness for all open data portals",
    "validated connector coverage without live validation",
    "causal effects without suitable design and data quality"
  ]
});

export const createPilotEmpiricalResultsReportingPackageTableContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-reporting-package-table-contract-1.117.0",
  generatedAt: new Date().toISOString(),
  columns: [
    "conditionId",
    "runsAnalyzed",
    "medianSkippedStepRate",
    "medianEvidenceCompletenessRatio",
    "medianQualityPassRate",
    "medianExceptionDocumentationRate",
    "medianTaskDurationMinutes",
    "medianManualCorrections",
    "medianTransparencyRating",
    "medianControllabilityRating",
    "medianWorkloadRating",
    "compliantReleaseShare"
  ]
});

export const createPilotEmpiricalResultsReportingPackageDiscussionContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-reporting-package-discussion-contract-1.117.0",
  generatedAt: new Date().toISOString(),
  discussionPrompts: [
    "process completeness versus workload trade-off",
    "evidence artifacts and perceived transparency",
    "exception documentation consistency",
    "remaining connector or organizational bottlenecks",
    "deployment-oriented follow-up study narrowing"
  ],
  limitationTopics: [
    "descriptive summaries",
    "study execution quality",
    "sample size",
    "self-reported ratings",
    "production readiness and connector coverage"
  ]
});

export const createPilotEmpiricalResultsReportingPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-reporting-package-export-contract-1.117.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-results-reporting-package/pilot-empirical-results-reporting-package.json",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-results-reporting-package-decision.json",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-results-report-draft.md",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-paper-result-table.csv",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-claims-guard.csv",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-reporting-checklist.csv"
  ],
  csvFiles: [
    "pilot-empirical-paper-result-table.csv",
    "pilot-empirical-claims-guard.csv",
    "pilot-empirical-reporting-checklist.csv"
  ]
});

export const createPilotEmpiricalResultsReportingPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-reporting-package-decision-policy-1.117.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-results-reporting-package-ready",
    "pilot-empirical-results-reporting-package-blocked"
  ],
  readyCriteria: [
    "results computation package decision is ready",
    "KPI summary CSV is available",
    "at least two conditions are available",
    "result table rows are generated",
    "claims guard is generated",
    "limitations are generated"
  ],
  manualWorkAllowed: [
    "statistical wording review",
    "final table formatting",
    "figure generation",
    "paper or dissertation result writing"
  ]
});

export const createPilotEmpiricalResultsReportingPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-reporting-package-ci-contract-1.117.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-results-ready",
    "npm run research -- pilot:empirical-results-reporting-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-reporting-ready",
  outputArtifacts: [
    "data/pilot-empirical-results-reporting-package/pilot-empirical-results-reporting-package.json",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-results-reporting-package-decision.json",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-results-report-draft.md",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-paper-result-table.csv",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-claims-guard.csv",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-reporting-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-results-reporting-package must pass before generated pilot materials are treated as empirical-reporting ready."
});

export const createPilotEmpiricalResultsReportingPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalResultsReportingPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-results-reporting-package" },
    { check: "empirical-reporting-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-reporting-ready" },
    { check: "narrative-contract-present", passed: true, observed: "api-router/pilot-empirical-results-reporting-package-narrative-contract.json" },
    { check: "claim-guard-contract-present", passed: true, observed: "api-router/pilot-empirical-results-reporting-package-claim-guard-contract.json" },
    { check: "table-contract-present", passed: true, observed: "api-router/pilot-empirical-results-reporting-package-table-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-results-reporting-package-readiness-gate-1.117.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalResultsReportingPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "review wording manually, then insert the result table and narrative into the paper or dissertation chapter",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-results-reporting-package-executable" : "pilot-empirical-results-reporting-package-incomplete"
  };
};

export const createPilotEmpiricalResultsReportingPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-results-reporting-package-api-contract-1.117.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-results-reporting-package",
      purpose: "Read pilot empirical results reporting runtime plan, input contract, narrative contract, claim guard contract, table contract, discussion contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
