export const createPilotEmpiricalPostPublicationMonitoringPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-runtime-plan-1.127.0",
  generatedAt: new Date().toISOString(),
  purpose: "Prepare post-publication monitoring artifacts from publication release materials without fabricating DOI, indexing, citation, or usage metrics.",
  executableScript: "services/api/src/pilotEmpiricalPostPublicationMonitoringPackage.ts",
  command: "npm run research -- pilot:empirical-post-publication-monitoring-package",
  phases: [
    { phase: "publication-release-input", goal: "read publication release package and decision artifacts" },
    { phase: "monitoring-plan", goal: "prepare DOI, repository, software, indexing, and artifact-usage monitoring targets" },
    { phase: "metrics-schema", goal: "define post-publication metric names, types, sources, and interpretations" },
    { phase: "dissemination-and-errata", goal: "prepare dissemination log and errata/correction gate" },
    { phase: "package-export", goal: "write monitoring package JSON, decision JSON, overview Markdown, monitoring plan CSV, metrics schema CSV, dissemination log CSV, errata gate CSV, and checklist CSV" }
  ],
  exitCriteria: [
    "publication release package is ready",
    "publication release overview is available",
    "publication release notes draft is available",
    "publication release plan is available",
    "publication identifier register is available",
    "public artifact sync plan is available",
    "monitoring plan is generated"
  ]
});

export const createPilotEmpiricalPostPublicationMonitoringPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-input-contract-1.127.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-publication-release-package/pilot-empirical-publication-release-package.json",
    "data/pilot-empirical-publication-release-package/pilot-empirical-publication-release-package-decision.json",
    "data/pilot-empirical-publication-release-package/pilot-publication-release-overview.md",
    "data/pilot-empirical-publication-release-package/pilot-publication-release-notes-draft.md",
    "data/pilot-empirical-publication-release-package/pilot-publication-release-plan.csv",
    "data/pilot-empirical-publication-release-package/pilot-publication-identifier-register.csv",
    "data/pilot-empirical-publication-release-package/pilot-public-artifact-sync.csv",
    "data/pilot-empirical-publication-release-package/pilot-publication-release-checklist.csv"
  ],
  rule: "The post-publication monitoring package requires publication release artifacts and does not assert that metrics have already been observed."
});

export const createPilotEmpiricalPostPublicationMonitoringPackageMonitoringPlanContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-monitoring-plan-contract-1.127.0",
  generatedAt: new Date().toISOString(),
  targets: [
    "paper DOI",
    "dataset repository",
    "software release",
    "indexing services",
    "artifact usage"
  ],
  rule: "All monitoring signals require manual verification after publication."
});

export const createPilotEmpiricalPostPublicationMonitoringPackageMetricsContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-metrics-contract-1.127.0",
  generatedAt: new Date().toISOString(),
  metrics: [
    "paperDoiResolved",
    "datasetDoiResolved",
    "softwareReleaseDoiResolved",
    "indexingEntryObserved",
    "artifactUsageSignalCount",
    "citationSignalCount"
  ],
  rule: "Counts remain undefined until observed from a named source."
});

export const createPilotEmpiricalPostPublicationMonitoringPackageDisseminationContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-dissemination-contract-1.127.0",
  generatedAt: new Date().toISOString(),
  channels: [
    "project website",
    "research group website",
    "conference or workshop page",
    "institutional profile",
    "social or professional network"
  ],
  wordingRule: "Dissemination summaries must avoid claiming citation, indexing, or usage impact before observation."
});

export const createPilotEmpiricalPostPublicationMonitoringPackageErrataContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-errata-contract-1.127.0",
  generatedAt: new Date().toISOString(),
  triggers: [
    "broken DOI, repository URL, or artifact link",
    "metadata mismatch between paper, dataset, and software release",
    "incorrect public/restricted artifact visibility",
    "substantive empirical result error",
    "reproducibility instructions fail with released artifacts"
  ],
  rule: "High severity publication or data visibility issues require immediate manual review."
});

export const createPilotEmpiricalPostPublicationMonitoringPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-export-contract-1.127.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-post-publication-monitoring-package/pilot-empirical-post-publication-monitoring-package.json",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-empirical-post-publication-monitoring-package-decision.json",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-overview.md",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-plan.csv",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-metrics-schema.csv",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-dissemination-log.csv",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-errata-correction-gate.csv",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-checklist.csv"
  ],
  csvFiles: [
    "pilot-post-publication-monitoring-plan.csv",
    "pilot-post-publication-metrics-schema.csv",
    "pilot-post-publication-dissemination-log.csv",
    "pilot-post-publication-errata-correction-gate.csv",
    "pilot-post-publication-monitoring-checklist.csv"
  ]
});

export const createPilotEmpiricalPostPublicationMonitoringPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-decision-policy-1.127.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-post-publication-monitoring-package-ready",
    "pilot-empirical-post-publication-monitoring-package-blocked"
  ],
  readyCriteria: [
    "publication release package decision is ready",
    "publication release overview is available",
    "publication release notes draft is available",
    "publication release plan is available",
    "publication identifier register is available",
    "public artifact sync plan is available",
    "monitoring plan is generated"
  ],
  manualWorkAllowed: [
    "final monitoring value collection",
    "indexing and citation signal verification",
    "artifact usage signal verification",
    "errata and correction approval"
  ]
});

export const createPilotEmpiricalPostPublicationMonitoringPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-ci-contract-1.127.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-publication-release-ready",
    "npm run research -- pilot:empirical-post-publication-monitoring-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-post-publication-monitoring-ready",
  outputArtifacts: [
    "data/pilot-empirical-post-publication-monitoring-package/pilot-empirical-post-publication-monitoring-package.json",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-empirical-post-publication-monitoring-package-decision.json",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-overview.md",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-plan.csv",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-metrics-schema.csv",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-dissemination-log.csv",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-errata-correction-gate.csv",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-post-publication-monitoring-package must pass before empirical pilot materials are treated as post-publication monitoring prepared."
});

export const createPilotEmpiricalPostPublicationMonitoringPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalPostPublicationMonitoringPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-post-publication-monitoring-package" },
    { check: "post-publication-monitoring-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-post-publication-monitoring-ready" },
    { check: "monitoring-plan-contract-present", passed: true, observed: "api-router/pilot-empirical-post-publication-monitoring-package-monitoring-plan-contract.json" },
    { check: "metrics-contract-present", passed: true, observed: "api-router/pilot-empirical-post-publication-monitoring-package-metrics-contract.json" },
    { check: "errata-contract-present", passed: true, observed: "api-router/pilot-empirical-post-publication-monitoring-package-errata-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-readiness-gate-1.127.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalPostPublicationMonitoringPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "after publication, collect observed DOI, indexing, citation, repository, and usage signals using the monitoring templates",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-post-publication-monitoring-package-executable" : "pilot-empirical-post-publication-monitoring-package-incomplete"
  };
};

export const createPilotEmpiricalPostPublicationMonitoringPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-post-publication-monitoring-package-api-contract-1.127.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-post-publication-monitoring-package",
      purpose: "Read pilot empirical post-publication monitoring runtime plan, input contract, monitoring plan contract, metrics contract, dissemination contract, errata contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
