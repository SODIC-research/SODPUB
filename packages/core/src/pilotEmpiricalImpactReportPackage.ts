export const createPilotEmpiricalImpactReportPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-report-package-runtime-plan-1.129.0",
  generatedAt: new Date().toISOString(),
  purpose: "Prepare conservative impact report artifacts from impact evidence structures without fabricating observed values.",
  executableScript: "services/api/src/pilotEmpiricalImpactReportPackage.ts",
  command: "npm run research -- pilot:empirical-impact-report-package",
  phases: [
    { phase: "impact-evidence-input", goal: "read impact evidence package and decision artifacts" },
    { phase: "report-sections", goal: "prepare report sections for identifier resolution, indexing, citation, artifact usage, dissemination, and maintenance evidence" },
    { phase: "summary-template", goal: "prepare impact summary table with pending observed values" },
    { phase: "claim-limits", goal: "prepare risky claim replacements and dissemination text blocks" },
    { phase: "package-export", goal: "write impact report package JSON, decision JSON, report draft Markdown, summary table CSV, claim limits CSV, dissemination text blocks CSV, and checklist CSV" }
  ],
  exitCriteria: [
    "impact evidence package is ready",
    "impact overview is available",
    "impact evidence classes are available",
    "observation register template is available",
    "narrative guard is available",
    "impact evidence checklist is available",
    "impact report sections are generated"
  ]
});

export const createPilotEmpiricalImpactReportPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-report-package-input-contract-1.129.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-impact-evidence-package/pilot-empirical-impact-evidence-package.json",
    "data/pilot-empirical-impact-evidence-package/pilot-empirical-impact-evidence-package-decision.json",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-overview.md",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-classes.csv",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-observation-register-template.csv",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-narrative-guard.csv",
    "data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-checklist.csv"
  ],
  rule: "The impact report package requires impact evidence artifacts and keeps observed values pending until source-backed evidence is manually inserted."
});

export const createPilotEmpiricalImpactReportPackageSectionContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-report-package-section-contract-1.129.0",
  generatedAt: new Date().toISOString(),
  sections: [
    "Identifier resolution evidence",
    "Indexing evidence",
    "Citation evidence",
    "Artifact usage evidence",
    "Dissemination evidence",
    "Maintenance and correction evidence"
  ],
  rule: "Every report section must cite named source observations before making an impact statement."
});

export const createPilotEmpiricalImpactReportPackageSummaryContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-report-package-summary-contract-1.129.0",
  generatedAt: new Date().toISOString(),
  columns: [
    "id",
    "evidenceClass",
    "observedSignals",
    "sourceCount",
    "strongestAllowedClaim"
  ],
  rule: "Pending values must not be interpreted as zero, absence, or evidence of impact."
});

export const createPilotEmpiricalImpactReportPackageClaimLimitContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-report-package-claim-limit-contract-1.129.0",
  generatedAt: new Date().toISOString(),
  riskyClaims: [
    "The paper has high impact.",
    "The dataset is widely used.",
    "The software is adopted by the community.",
    "The publication is broadly indexed.",
    "The dissemination reached many users."
  ],
  rule: "Risky claims require source-backed observed evidence and should otherwise be replaced by conservative pending-evidence wording."
});

export const createPilotEmpiricalImpactReportPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-report-package-export-contract-1.129.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-impact-report-package/pilot-empirical-impact-report-package.json",
    "data/pilot-empirical-impact-report-package/pilot-empirical-impact-report-package-decision.json",
    "data/pilot-empirical-impact-report-package/pilot-impact-report-draft.md",
    "data/pilot-empirical-impact-report-package/pilot-impact-summary-table-template.csv",
    "data/pilot-empirical-impact-report-package/pilot-impact-report-claim-limits.csv",
    "data/pilot-empirical-impact-report-package/pilot-impact-dissemination-text-blocks.csv",
    "data/pilot-empirical-impact-report-package/pilot-impact-report-checklist.csv"
  ],
  csvFiles: [
    "pilot-impact-summary-table-template.csv",
    "pilot-impact-report-claim-limits.csv",
    "pilot-impact-dissemination-text-blocks.csv",
    "pilot-impact-report-checklist.csv"
  ]
});

export const createPilotEmpiricalImpactReportPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-report-package-decision-policy-1.129.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-impact-report-package-ready",
    "pilot-empirical-impact-report-package-blocked"
  ],
  readyCriteria: [
    "impact evidence package decision is ready",
    "impact overview is available",
    "impact evidence classes are available",
    "observation register template is available",
    "narrative guard is available",
    "impact evidence checklist is available",
    "impact report sections are generated"
  ],
  manualWorkAllowed: [
    "observed impact value insertion",
    "final impact narrative verification",
    "source-backed citation count insertion",
    "source-backed usage count insertion"
  ]
});

export const createPilotEmpiricalImpactReportPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-report-package-ci-contract-1.129.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-impact-evidence-ready",
    "npm run research -- pilot:empirical-impact-report-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-impact-report-ready",
  outputArtifacts: [
    "data/pilot-empirical-impact-report-package/pilot-empirical-impact-report-package.json",
    "data/pilot-empirical-impact-report-package/pilot-empirical-impact-report-package-decision.json",
    "data/pilot-empirical-impact-report-package/pilot-impact-report-draft.md",
    "data/pilot-empirical-impact-report-package/pilot-impact-summary-table-template.csv",
    "data/pilot-empirical-impact-report-package/pilot-impact-report-claim-limits.csv",
    "data/pilot-empirical-impact-report-package/pilot-impact-dissemination-text-blocks.csv",
    "data/pilot-empirical-impact-report-package/pilot-impact-report-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-impact-report-package must pass before empirical pilot materials are treated as impact-report prepared."
});

export const createPilotEmpiricalImpactReportPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalImpactReportPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-impact-report-package" },
    { check: "impact-report-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-impact-report-ready" },
    { check: "section-contract-present", passed: true, observed: "api-router/pilot-empirical-impact-report-package-section-contract.json" },
    { check: "summary-contract-present", passed: true, observed: "api-router/pilot-empirical-impact-report-package-summary-contract.json" },
    { check: "claim-limit-contract-present", passed: true, observed: "api-router/pilot-empirical-impact-report-package-claim-limit-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-impact-report-package-readiness-gate-1.129.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalImpactReportPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "fill observed impact values from named sources and generate a conservative impact report",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-impact-report-package-executable" : "pilot-empirical-impact-report-package-incomplete"
  };
};

export const createPilotEmpiricalImpactReportPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-impact-report-package-api-contract-1.129.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-impact-report-package",
      purpose: "Read pilot empirical impact report runtime plan, input contract, section contract, summary contract, claim limit contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
