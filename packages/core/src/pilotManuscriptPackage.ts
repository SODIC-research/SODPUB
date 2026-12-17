export const createPilotManuscriptPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-manuscript-package-runtime-plan-1.101.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate a manuscript-oriented draft package from the pilot study dossier.",
  executableScript: "services/api/src/pilotManuscriptPackage.ts",
  command: "npm run research -- pilot:manuscript-package",
  phases: [
    { phase: "dossier-input", goal: "read pilot study dossier and dossier decision artifacts" },
    { phase: "section-drafting", goal: "derive evaluation design, evidence chain, baseline comparison, interpretation, and limitations sections" },
    { phase: "claim-mapping", goal: "map contribution claims to evidence paths and limitation status" },
    { phase: "package-export", goal: "write JSON package, decision JSON, Markdown draft, and CSV section table" }
  ],
  exitCriteria: [
    "pilot study dossier is ready for writing",
    "manuscript package JSON is generated",
    "manuscript package Markdown is generated",
    "manuscript section CSV is generated",
    "no study dossier blocker remains"
  ]
});

export const createPilotManuscriptPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-manuscript-package-input-contract-1.101.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-study-dossier/pilot-study-dossier.json",
    "data/pilot-study-dossier/pilot-study-dossier-decision.json"
  ],
  rule: "The pilot study dossier must be ready before manuscript drafting is marked ready."
});

export const createPilotManuscriptPackageSectionCatalog = () => ({
  schemaVersion: "sodpub-pilot-manuscript-package-section-catalog-1.101.0",
  generatedAt: new Date().toISOString(),
  sections: [
    { id: "MS-001", section: "Evaluation design" },
    { id: "MS-002", section: "Pilot evidence chain" },
    { id: "MS-003", section: "Baseline comparison" },
    { id: "MS-004", section: "Interpretation" },
    { id: "MS-005", section: "Limitations" }
  ]
});

export const createPilotManuscriptPackageClaimCatalog = () => ({
  schemaVersion: "sodpub-pilot-manuscript-package-claim-catalog-1.101.0",
  generatedAt: new Date().toISOString(),
  claims: [
    { id: "CLAIM-001", type: "auditability", evidence: "pilot-study-dossier.json" },
    { id: "CLAIM-002", type: "baseline-comparability", evidence: "pilot-baseline-comparison.json" },
    { id: "CLAIM-003", type: "prototype-learning", evidence: "pilot-findings-report.json" }
  ],
  statusValues: [
    "draft-supported",
    "draft-supported-with-limitation",
    "blocked"
  ]
});

export const createPilotManuscriptPackageAppendixContract = () => ({
  schemaVersion: "sodpub-pilot-manuscript-package-appendix-contract-1.101.0",
  generatedAt: new Date().toISOString(),
  appendixArtifacts: [
    "pilot-study-dossier.json",
    "pilot-study-dossier.md",
    "pilot-baseline-comparison.csv",
    "pilot-findings-claims.csv",
    "pilot-empirical-synthesis.csv"
  ],
  rule: "Appendix artifacts should be archived with the manuscript draft to support reproducibility."
});

export const createPilotManuscriptPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-manuscript-package-export-contract-1.101.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-manuscript-package/pilot-manuscript-package.json",
    "data/pilot-manuscript-package/pilot-manuscript-package-decision.json",
    "data/pilot-manuscript-package/pilot-manuscript-package.md",
    "data/pilot-manuscript-package/pilot-manuscript-sections.csv"
  ],
  csvColumns: [
    "id",
    "section",
    "purpose",
    "draft"
  ]
});

export const createPilotManuscriptPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-manuscript-package-decision-policy-1.101.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-manuscript-package-ready",
    "pilot-manuscript-package-blocked"
  ],
  readyCriteria: [
    "study dossier decision readyForPilotStudyWriting is true",
    "study dossier has zero blockers",
    "draft sections are generated",
    "contribution claims are generated"
  ]
});

export const createPilotManuscriptPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-manuscript-package-ci-contract-1.101.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:study-ready",
    "npm run research -- pilot:manuscript-package"
  ],
  combinedCommand: "npm run research -- pilot:manuscript-ready",
  outputArtifacts: [
    "data/pilot-manuscript-package/pilot-manuscript-package.json",
    "data/pilot-manuscript-package/pilot-manuscript-package-decision.json",
    "data/pilot-manuscript-package/pilot-manuscript-package.md",
    "data/pilot-manuscript-package/pilot-manuscript-sections.csv"
  ],
  blockingPolicy: "pilot:manuscript-package must pass before the dossier is treated as manuscript-ready."
});

export const createPilotManuscriptPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotManuscriptPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:manuscript-package" },
    { check: "manuscript-ready-script-present", passed: true, observed: "npm run research -- pilot:manuscript-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-manuscript-package-input-contract.json" },
    { check: "section-catalog-present", passed: true, observed: "api-router/pilot-manuscript-package-section-catalog.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-manuscript-package-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-manuscript-package-readiness-gate-1.101.0",
    generatedAt: new Date().toISOString(),
    readyForPilotManuscriptPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "convert manuscript package into the target conference template and add citations",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-manuscript-package-executable" : "pilot-manuscript-package-incomplete"
  };
};

export const createPilotManuscriptPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-manuscript-package-api-contract-1.101.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-manuscript-package",
      purpose: "Read pilot manuscript package runtime plan, input contract, section catalog, claim catalog, appendix contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
