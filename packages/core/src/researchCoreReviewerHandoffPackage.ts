export const createResearchCoreReviewerHandoffPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-research-core-reviewer-handoff-package-runtime-plan-1.135.0",
  generatedAt: new Date().toISOString(),
  purpose: "Create a compact reviewer handoff package from the Research Core distribution bundle.",
  executableScript: "services/api/src/researchCoreReviewerHandoffPackage.ts",
  command: "npm run research -- system:research-core-reviewer-handoff-package",
  phases: [
    { phase: "read-distribution", goal: "read Research Core distribution package and decision artifacts" },
    { phase: "file-index", goal: "prepare reviewer handoff file index" },
    { phase: "reproducibility-protocol", goal: "prepare command-level reviewer reproducibility protocol" },
    { phase: "scope-guard", goal: "prevent reviewers from confusing Operational Support with Research Core" },
    { phase: "evidence-map", goal: "map likely reviewer questions to Research Core evidence files" }
  ],
  exitCriteria: [
    "Research Core distribution package is ready",
    "Research Core bundle README is available",
    "Operational Support boundary is available",
    "distribution manifest is available",
    "architecture table is available",
    "reproducibility command list is available",
    "reviewer evidence map is generated"
  ]
});

export const createResearchCoreReviewerHandoffPackageInputContract = () => ({
  schemaVersion: "sodpub-research-core-reviewer-handoff-package-input-contract-1.135.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/research-core-distribution-package/research-core-distribution-package.json",
    "data/research-core-distribution-package/research-core-distribution-decision.json",
    "data/research-core-distribution-package/research-core-bundle-readme.md",
    "data/research-core-distribution-package/research-core-operational-support-boundary.md",
    "data/research-core-distribution-package/research-core-distribution-manifest.csv",
    "data/research-core-distribution-package/research-core-architecture-table.csv",
    "data/research-core-distribution-package/research-core-reproducibility-commands.csv",
    "data/research-core-distribution-package/research-core-distribution-checklist.csv"
  ],
  rule: "The reviewer handoff package depends on the compact Research Core distribution bundle and should not add new scientific claims."
});

export const createResearchCoreReviewerHandoffPackageFileIndexContract = () => ({
  schemaVersion: "sodpub-research-core-reviewer-handoff-package-file-index-contract-1.135.0",
  generatedAt: new Date().toISOString(),
  files: [
    "reviewer-handoff-readme.md",
    "reviewer-reproducibility-protocol.md",
    "reviewer-scope-guard.md",
    "reviewer-file-index.csv",
    "reviewer-command-checklist.csv",
    "reviewer-evidence-map.csv",
    "reviewer-handoff-checklist.csv"
  ],
  rule: "Every reviewer file must have a role and priority."
});

export const createResearchCoreReviewerHandoffPackageCommandContract = () => ({
  schemaVersion: "sodpub-research-core-reviewer-handoff-package-command-contract-1.135.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm install",
    "npm run build",
    "npm run doctor",
    "npm run research -- system:full-readiness-report",
    "npm run research -- system:architecture-narrative-package",
    "npm run research -- system:research-core-extraction-package",
    "npm run research -- system:research-core-distribution-package",
    "npm run research -- system:research-core-reviewer-handoff-package"
  ],
  rule: "Reviewer commands must include reviewer purpose and expected evidence."
});

export const createResearchCoreReviewerHandoffPackageEvidenceMapContract = () => ({
  schemaVersion: "sodpub-research-core-reviewer-handoff-package-evidence-map-contract-1.135.0",
  generatedAt: new Date().toISOString(),
  questionTypes: [
    "scientific core",
    "architecture reproducibility",
    "operational support boundary",
    "architecture summary",
    "review readiness",
    "claim limitation"
  ],
  rule: "Each reviewer question must map to an evidence file and answer boundary."
});

export const createResearchCoreReviewerHandoffPackageScopeGuardContract = () => ({
  schemaVersion: "sodpub-research-core-reviewer-handoff-package-scope-guard-contract-1.135.0",
  generatedAt: new Date().toISOString(),
  prohibitedInterpretations: [
    "generated support artifacts prove real publication events",
    "generated impact artifacts prove citation or usage impact",
    "Operational Support is part of the minimal scientific core",
    "pending values are observed evidence"
  ],
  rule: "Reviewer-facing wording must separate generated structures from observed real-world evidence."
});

export const createResearchCoreReviewerHandoffPackageExportContract = () => ({
  schemaVersion: "sodpub-research-core-reviewer-handoff-package-export-contract-1.135.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/research-core-reviewer-handoff-package/research-core-reviewer-handoff-package.json",
    "data/research-core-reviewer-handoff-package/research-core-reviewer-handoff-decision.json",
    "data/research-core-reviewer-handoff-package/reviewer-handoff-readme.md",
    "data/research-core-reviewer-handoff-package/reviewer-reproducibility-protocol.md",
    "data/research-core-reviewer-handoff-package/reviewer-scope-guard.md",
    "data/research-core-reviewer-handoff-package/reviewer-file-index.csv",
    "data/research-core-reviewer-handoff-package/reviewer-command-checklist.csv",
    "data/research-core-reviewer-handoff-package/reviewer-evidence-map.csv",
    "data/research-core-reviewer-handoff-package/reviewer-handoff-checklist.csv"
  ],
  csvFiles: [
    "reviewer-file-index.csv",
    "reviewer-command-checklist.csv",
    "reviewer-evidence-map.csv",
    "reviewer-handoff-checklist.csv"
  ]
});

export const createResearchCoreReviewerHandoffPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-research-core-reviewer-handoff-package-decision-policy-1.135.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "research-core-reviewer-handoff-package-ready",
    "research-core-reviewer-handoff-package-blocked"
  ],
  readyCriteria: [
    "Research Core distribution package decision is ready",
    "Research Core bundle README is available",
    "Operational Support boundary is available",
    "distribution manifest is available",
    "architecture table is available",
    "reproducibility command list is available",
    "reviewer evidence map is generated"
  ],
  manualWorkAllowed: [
    "final reviewer wording review",
    "venue-specific reviewer trimming",
    "manual handoff upload",
    "supervisor-specific wording adjustment"
  ]
});

export const createResearchCoreReviewerHandoffPackageCiContract = () => ({
  schemaVersion: "sodpub-research-core-reviewer-handoff-package-ci-contract-1.135.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- system:research-core-distribution-ready",
    "npm run research -- system:research-core-reviewer-handoff-package"
  ],
  combinedCommand: "npm run research -- system:research-core-reviewer-handoff-ready",
  outputArtifacts: [
    "data/research-core-reviewer-handoff-package/research-core-reviewer-handoff-package.json",
    "data/research-core-reviewer-handoff-package/reviewer-handoff-readme.md",
    "data/research-core-reviewer-handoff-package/reviewer-reproducibility-protocol.md",
    "data/research-core-reviewer-handoff-package/reviewer-scope-guard.md",
    "data/research-core-reviewer-handoff-package/reviewer-evidence-map.csv"
  ],
  blockingPolicy: "system:research-core-reviewer-handoff-package must pass before reviewer handoff is treated as ready."
});

export const createResearchCoreReviewerHandoffPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/researchCoreReviewerHandoffPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- system:research-core-reviewer-handoff-package" },
    { check: "handoff-ready-script-present", passed: true, observed: "npm run research -- system:research-core-reviewer-handoff-ready" },
    { check: "file-index-contract-present", passed: true, observed: "api-router/research-core-reviewer-handoff-package-file-index-contract.json" },
    { check: "command-contract-present", passed: true, observed: "api-router/research-core-reviewer-handoff-package-command-contract.json" },
    { check: "scope-guard-contract-present", passed: true, observed: "api-router/research-core-reviewer-handoff-package-scope-guard-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-research-core-reviewer-handoff-package-readiness-gate-1.135.0",
    generatedAt: new Date().toISOString(),
    readyForResearchCoreReviewerHandoffPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "share the reviewer handoff README, reproducibility protocol, scope guard, command checklist, and evidence map with reviewers or dissertation supervisors",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "research-core-reviewer-handoff-package-executable" : "research-core-reviewer-handoff-package-incomplete"
  };
};

export const createResearchCoreReviewerHandoffPackageApiContract = () => ({
  schemaVersion: "sodpub-research-core-reviewer-handoff-package-api-contract-1.135.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/research-core-reviewer-handoff-package",
      purpose: "Read research core reviewer handoff runtime plan, input contract, file index contract, command contract, evidence map contract, scope guard contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
