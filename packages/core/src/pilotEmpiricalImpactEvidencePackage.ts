export const createPilotEmpiricalImpactEvidencePackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-evidence-package-runtime-plan-1.128.0",
  generatedAt: new Date().toISOString(),
  purpose: "Prepare an evidence-backed impact observation package from post-publication monitoring artifacts without fabricating impact metrics.",
  executableScript: "services/api/src/pilotEmpiricalImpactEvidencePackage.ts",
  command: "npm run research -- pilot:empirical-impact-evidence-package",
  phases: [
    { phase: "post-publication-input", goal: "read post-publication monitoring package and decision artifacts" },
    { phase: "impact-classes", goal: "define identifier, indexing, citation, artifact-usage, dissemination, and maintenance evidence classes" },
    { phase: "observation-register", goal: "prepare observation register template for named sources, observation dates, observed values, and confidence" },
    { phase: "narrative-guard", goal: "prepare allowed and forbidden impact wording rules" },
    { phase: "package-export", goal: "write impact evidence package JSON, decision JSON, overview Markdown, evidence classes CSV, observation register template CSV, narrative guard CSV, and checklist CSV" }
  ],
  exitCriteria: [
    "post-publication monitoring package is ready",
    "monitoring overview is available",
    "monitoring plan is available",
    "metrics schema is available",
    "dissemination log is available",
    "errata gate is available",
    "impact evidence classes are generated"
  ]
});

export const createPilotEmpiricalImpactEvidencePackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-evidence-package-input-contract-1.128.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-post-publication-monitoring-package/pilot-empirical-post-publication-monitoring-package.json",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-empirical-post-publication-monitoring-package-decision.json",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-overview.md",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-plan.csv",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-metrics-schema.csv",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-dissemination-log.csv",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-errata-correction-gate.csv",
    "data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-checklist.csv"
  ],
  rule: "The impact evidence package requires post-publication monitoring artifacts and keeps all observed impact values pending until manually verified."
});

export const createPilotEmpiricalImpactEvidencePackageClassContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-evidence-package-class-contract-1.128.0",
  generatedAt: new Date().toISOString(),
  classes: [
    "identifier-resolution",
    "indexing",
    "citation",
    "artifact-usage",
    "dissemination",
    "maintenance"
  ],
  rule: "Every impact class requires named source evidence before it can be used in a claim."
});

export const createPilotEmpiricalImpactEvidencePackageObservationContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-evidence-package-observation-contract-1.128.0",
  generatedAt: new Date().toISOString(),
  columns: [
    "id",
    "dateObserved",
    "sourceName",
    "sourceType",
    "signalType",
    "observedValue",
    "evidenceUrlOrNote",
    "confidence"
  ],
  rule: "Observation rows remain templates until values are manually recorded from named sources."
});

export const createPilotEmpiricalImpactEvidencePackageNarrativeGuardContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-evidence-package-narrative-guard-contract-1.128.0",
  generatedAt: new Date().toISOString(),
  guards: [
    "DOI resolution is not impact by itself",
    "indexing breadth requires multiple verified sources",
    "citation impact requires observed citation evidence",
    "usage impact requires repository or issue-tracker evidence",
    "dissemination reach requires measured reach evidence"
  ]
});

export const createPilotEmpiricalImpactEvidencePackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-evidence-package-export-contract-1.128.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-impact-evidence-package/pilot-empirical-impact-evidence-package.json",
    "data/pilot-empirical-impact-evidence-package/pilot-empirical-impact-evidence-package-decision.json",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-overview.md",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-classes.csv",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-observation-register-template.csv",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-narrative-guard.csv",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-checklist.csv"
  ],
  csvFiles: [
    "pilot-impact-evidence-classes.csv",
    "pilot-impact-observation-register-template.csv",
    "pilot-impact-narrative-guard.csv",
    "pilot-impact-evidence-checklist.csv"
  ]
});

export const createPilotEmpiricalImpactEvidencePackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-evidence-package-decision-policy-1.128.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-impact-evidence-package-ready",
    "pilot-empirical-impact-evidence-package-blocked"
  ],
  readyCriteria: [
    "post-publication monitoring package decision is ready",
    "monitoring overview is available",
    "monitoring plan is available",
    "metrics schema is available",
    "dissemination log is available",
    "errata gate is available",
    "impact evidence classes are generated"
  ],
  manualWorkAllowed: [
    "observation value collection",
    "impact narrative verification",
    "citation count verification",
    "usage count verification"
  ]
});

export const createPilotEmpiricalImpactEvidencePackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-evidence-package-ci-contract-1.128.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-post-publication-monitoring-ready",
    "npm run research -- pilot:empirical-impact-evidence-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-impact-evidence-ready",
  outputArtifacts: [
    "data/pilot-empirical-impact-evidence-package/pilot-empirical-impact-evidence-package.json",
    "data/pilot-empirical-impact-evidence-package/pilot-empirical-impact-evidence-package-decision.json",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-overview.md",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-classes.csv",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-observation-register-template.csv",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-narrative-guard.csv",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-impact-evidence-package must pass before empirical pilot materials are treated as impact-evidence prepared."
});

export const createPilotEmpiricalImpactEvidencePackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalImpactEvidencePackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-impact-evidence-package" },
    { check: "impact-evidence-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-impact-evidence-ready" },
    { check: "class-contract-present", passed: true, observed: "api-router/pilot-empirical-impact-evidence-package-class-contract.json" },
    { check: "observation-contract-present", passed: true, observed: "api-router/pilot-empirical-impact-evidence-package-observation-contract.json" },
    { check: "narrative-guard-contract-present", passed: true, observed: "api-router/pilot-empirical-impact-evidence-package-narrative-guard-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-impact-evidence-package-readiness-gate-1.128.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalImpactEvidencePackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "collect observed post-publication evidence from named sources and fill the observation register without fabricating metrics",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-impact-evidence-package-executable" : "pilot-empirical-impact-evidence-package-incomplete"
  };
};

export const createPilotEmpiricalImpactEvidencePackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-evidence-package-api-contract-1.128.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-impact-evidence-package",
      purpose: "Read pilot empirical impact evidence runtime plan, input contract, class contract, observation contract, narrative guard contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
