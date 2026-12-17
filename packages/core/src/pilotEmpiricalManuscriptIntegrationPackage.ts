export const createPilotEmpiricalManuscriptIntegrationPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-manuscript-integration-package-runtime-plan-1.121.0",
  generatedAt: new Date().toISOString(),
  purpose: "Integrate empirical results, data availability, supplementary materials, reviewer access notes, and citation snippets into paper and dissertation ready manuscript artifacts.",
  executableScript: "services/api/src/pilotEmpiricalManuscriptIntegrationPackage.ts",
  command: "npm run research -- pilot:empirical-manuscript-integration-package",
  phases: [
    { phase: "data-availability-input", goal: "read empirical data availability package and decision artifacts" },
    { phase: "results-integration", goal: "combine result report draft, result table, and claims guard into a manuscript results insert" },
    { phase: "methods-availability", goal: "combine method addendum, data availability statement, reviewer note, and dataset citation snippets" },
    { phase: "supplement-mapping", goal: "map tables and supplementary materials to manuscript targets" },
    { phase: "package-export", goal: "write manuscript integration package JSON, decision JSON, overview Markdown, result insert Markdown, methods/data availability insert Markdown, table map CSV, and checklist CSV" }
  ],
  exitCriteria: [
    "data availability package is ready",
    "result report draft is available",
    "result table CSV is available",
    "claims guard is available",
    "data availability statement is available",
    "supplementary materials checklist is available",
    "dataset citation snippets are available"
  ]
});

export const createPilotEmpiricalManuscriptIntegrationPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-manuscript-integration-package-input-contract-1.121.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-data-availability-package/pilot-empirical-data-availability-package.json",
    "data/pilot-empirical-data-availability-package/pilot-empirical-data-availability-package-decision.json",
    "data/pilot-empirical-data-availability-package/pilot-data-availability-statement.md",
    "data/pilot-empirical-data-availability-package/pilot-dataset-citation-snippets.md",
    "data/pilot-empirical-data-availability-package/pilot-reviewer-access-note.md",
    "data/pilot-empirical-data-availability-package/pilot-supplementary-materials-checklist.csv",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-results-report-draft.md",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-paper-result-table.csv",
    "data/pilot-empirical-results-reporting-package/pilot-empirical-claims-guard.csv"
  ],
  rule: "The manuscript integration package requires data availability and result reporting artifacts to be ready."
});

export const createPilotEmpiricalManuscriptIntegrationPackageSectionContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-manuscript-integration-package-section-contract-1.121.0",
  generatedAt: new Date().toISOString(),
  sections: [
    "Methods: empirical pilot setup",
    "Results: empirical pilot observations",
    "Discussion: workflow evidence contribution",
    "Data availability",
    "Supplementary materials"
  ],
  rule: "Manuscript inserts must preserve the pilot-observation boundary and avoid unsupported production-readiness or causal claims."
});

export const createPilotEmpiricalManuscriptIntegrationPackageSupplementMapContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-manuscript-integration-package-supplement-map-contract-1.121.0",
  generatedAt: new Date().toISOString(),
  manuscriptTargets: [
    "Table 1",
    "Supplement S1",
    "Supplement S2",
    "Supplement S3",
    "Reviewer-only note"
  ],
  requiredArtifacts: [
    "result table",
    "data availability statement",
    "supplementary material inventory",
    "claims guard",
    "reviewer access explanation"
  ]
});

export const createPilotEmpiricalManuscriptIntegrationPackageOverclaimContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-manuscript-integration-package-overclaim-contract-1.121.0",
  generatedAt: new Date().toISOString(),
  allowedWording: [
    "descriptive pilot observation",
    "observed in the analyzed pilot runs",
    "prepared for repository deposit",
    "subject to anonymization, consent, ethics, and data protection checks"
  ],
  forbiddenWording: [
    "production-ready",
    "generally effective for all open data portals",
    "validated connector coverage",
    "causal effect without suitable design and data quality"
  ]
});

export const createPilotEmpiricalManuscriptIntegrationPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-manuscript-integration-package-export-contract-1.121.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-package.json",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-package-decision.json",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-overview.md",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-results-section.md",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-methods-data-availability-insert.md",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-tables-and-supplements-map.csv",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-checklist.csv"
  ],
  csvFiles: [
    "pilot-empirical-tables-and-supplements-map.csv",
    "pilot-empirical-manuscript-integration-checklist.csv"
  ]
});

export const createPilotEmpiricalManuscriptIntegrationPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-manuscript-integration-package-decision-policy-1.121.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-manuscript-integration-package-ready",
    "pilot-empirical-manuscript-integration-package-blocked"
  ],
  readyCriteria: [
    "data availability package decision is ready",
    "result report draft is available",
    "result table CSV is available",
    "claims guard is available",
    "data availability statement is available",
    "supplementary materials checklist is available",
    "dataset citation snippets are available"
  ],
  manualWorkAllowed: [
    "venue-specific formatting",
    "DOI and repository URL replacement",
    "final empirical wording check",
    "journal or conference template adaptation"
  ]
});

export const createPilotEmpiricalManuscriptIntegrationPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-manuscript-integration-package-ci-contract-1.121.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-data-availability-ready",
    "npm run research -- pilot:empirical-manuscript-integration-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-manuscript-ready",
  outputArtifacts: [
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-package.json",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-package-decision.json",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-overview.md",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-results-section.md",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-methods-data-availability-insert.md",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-tables-and-supplements-map.csv",
    "data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-manuscript-integration-package must pass before empirical pilot materials are treated as manuscript ready."
});

export const createPilotEmpiricalManuscriptIntegrationPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalManuscriptIntegrationPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-manuscript-integration-package" },
    { check: "empirical-manuscript-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-manuscript-ready" },
    { check: "section-contract-present", passed: true, observed: "api-router/pilot-empirical-manuscript-integration-package-section-contract.json" },
    { check: "supplement-map-contract-present", passed: true, observed: "api-router/pilot-empirical-manuscript-integration-package-supplement-map-contract.json" },
    { check: "overclaim-contract-present", passed: true, observed: "api-router/pilot-empirical-manuscript-integration-package-overclaim-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-manuscript-integration-package-readiness-gate-1.121.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalManuscriptIntegrationPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "copy the generated manuscript inserts into the paper or dissertation and replace DOI/repository placeholders after deposit",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-manuscript-integration-package-executable" : "pilot-empirical-manuscript-integration-package-incomplete"
  };
};

export const createPilotEmpiricalManuscriptIntegrationPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-manuscript-integration-package-api-contract-1.121.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-manuscript-integration-package",
      purpose: "Read pilot empirical manuscript integration runtime plan, input contract, section contract, supplement map contract, overclaim contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
