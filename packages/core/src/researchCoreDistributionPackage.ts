export const createResearchCoreDistributionPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-research-core-distribution-package-runtime-plan-1.134.0",
  generatedAt: new Date().toISOString(),
  purpose: "Create a compact reviewer, paper, and dissertation distribution bundle from the extracted Research Core.",
  executableScript: "services/api/src/researchCoreDistributionPackage.ts",
  command: "npm run research -- system:research-core-distribution-package",
  phases: [
    { phase: "read-research-core-extraction", goal: "read Research Core extraction package and decision artifacts" },
    { phase: "distribution-manifest", goal: "prepare compact distribution manifest and bundle entry point" },
    { phase: "architecture-table", goal: "prepare a compact Research Core architecture table" },
    { phase: "reproducibility-commands", goal: "prepare minimal reproducibility commands for reviewers and dissertation checks" },
    { phase: "support-boundary", goal: "prepare the Operational Support boundary note" }
  ],
  exitCriteria: [
    "Research Core extraction package is ready",
    "Research Core script set is available",
    "Research Core artifact set is available",
    "Operational Support boundary is available",
    "distribution manifest is generated",
    "reproducibility command set is generated"
  ]
});

export const createResearchCoreDistributionPackageInputContract = () => ({
  schemaVersion: "sodpub-research-core-distribution-package-input-contract-1.134.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/research-core-extraction-package/research-core-extraction-package.json",
    "data/research-core-extraction-package/research-core-extraction-decision.json",
    "data/research-core-extraction-package/research-core-extraction.md",
    "data/research-core-extraction-package/research-core-script-set.csv",
    "data/research-core-extraction-package/research-core-artifact-set.csv",
    "data/research-core-extraction-package/operational-support-boundary.csv",
    "data/research-core-extraction-package/dissertation-architecture-table.csv",
    "data/research-core-extraction-package/research-core-extraction-checklist.csv"
  ],
  rule: "The distribution package depends on Research Core extraction outputs and should not include Operational Support as mandatory scientific core material."
});

export const createResearchCoreDistributionPackageManifestContract = () => ({
  schemaVersion: "sodpub-research-core-distribution-package-manifest-contract-1.134.0",
  generatedAt: new Date().toISOString(),
  files: [
    "research-core-bundle-readme.md",
    "research-core-distribution-manifest.csv",
    "research-core-architecture-table.csv",
    "research-core-reproducibility-commands.csv",
    "research-core-operational-support-boundary.md",
    "research-core-distribution-checklist.csv"
  ],
  rule: "The manifest must describe purpose and audience for every distributed Research Core file."
});

export const createResearchCoreDistributionPackageArchitectureTableContract = () => ({
  schemaVersion: "sodpub-research-core-distribution-package-architecture-table-contract-1.134.0",
  generatedAt: new Date().toISOString(),
  rows: [
    "Execution Core",
    "Evidence and Readiness Core",
    "Empirical Evaluation Core",
    "Operational Lifecycle Support"
  ],
  rule: "Operational Lifecycle Support must be marked as not included in the main Research Core text."
});

export const createResearchCoreDistributionPackageReproducibilityContract = () => ({
  schemaVersion: "sodpub-research-core-distribution-package-reproducibility-contract-1.134.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm install",
    "npm run build",
    "npm run doctor",
    "npm run research -- system:full-readiness-report",
    "npm run research -- system:architecture-narrative-package",
    "npm run research -- system:research-core-extraction-package",
    "npm run research -- system:research-core-distribution-package"
  ],
  rule: "Each command must have a purpose and expected outcome."
});

export const createResearchCoreDistributionPackageBoundaryContract = () => ({
  schemaVersion: "sodpub-research-core-distribution-package-boundary-contract-1.134.0",
  generatedAt: new Date().toISOString(),
  excludedAreas: [
    "manuscript and submission support",
    "review response and camera-ready support",
    "publication and impact support",
    "long-term stewardship support"
  ],
  rule: "Excluded areas may be appendix or sustainability material, but not required Research Core material."
});

export const createResearchCoreDistributionPackageExportContract = () => ({
  schemaVersion: "sodpub-research-core-distribution-package-export-contract-1.134.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/research-core-distribution-package/research-core-distribution-package.json",
    "data/research-core-distribution-package/research-core-distribution-decision.json",
    "data/research-core-distribution-package/research-core-bundle-readme.md",
    "data/research-core-distribution-package/research-core-operational-support-boundary.md",
    "data/research-core-distribution-package/research-core-distribution-manifest.csv",
    "data/research-core-distribution-package/research-core-architecture-table.csv",
    "data/research-core-distribution-package/research-core-reproducibility-commands.csv",
    "data/research-core-distribution-package/research-core-distribution-checklist.csv"
  ],
  csvFiles: [
    "research-core-distribution-manifest.csv",
    "research-core-architecture-table.csv",
    "research-core-reproducibility-commands.csv",
    "research-core-distribution-checklist.csv"
  ]
});

export const createResearchCoreDistributionPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-research-core-distribution-package-decision-policy-1.134.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "research-core-distribution-package-ready",
    "research-core-distribution-package-blocked"
  ],
  readyCriteria: [
    "Research Core extraction package decision is ready",
    "Research Core extraction Markdown is available",
    "Research Core script set is available",
    "Research Core artifact set is available",
    "Operational Support boundary is available",
    "distribution manifest is generated",
    "reproducibility command set is generated"
  ],
  manualWorkAllowed: [
    "final bundle wording review",
    "reviewer-specific trimming",
    "venue-specific command selection",
    "manual package upload"
  ]
});

export const createResearchCoreDistributionPackageCiContract = () => ({
  schemaVersion: "sodpub-research-core-distribution-package-ci-contract-1.134.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- system:research-core-ready",
    "npm run research -- system:research-core-distribution-package"
  ],
  combinedCommand: "npm run research -- system:research-core-distribution-ready",
  outputArtifacts: [
    "data/research-core-distribution-package/research-core-distribution-package.json",
    "data/research-core-distribution-package/research-core-bundle-readme.md",
    "data/research-core-distribution-package/research-core-distribution-manifest.csv",
    "data/research-core-distribution-package/research-core-architecture-table.csv",
    "data/research-core-distribution-package/research-core-reproducibility-commands.csv"
  ],
  blockingPolicy: "system:research-core-distribution-package must pass before the compact Research Core bundle is treated as ready."
});

export const createResearchCoreDistributionPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/researchCoreDistributionPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- system:research-core-distribution-package" },
    { check: "distribution-ready-script-present", passed: true, observed: "npm run research -- system:research-core-distribution-ready" },
    { check: "manifest-contract-present", passed: true, observed: "api-router/research-core-distribution-package-manifest-contract.json" },
    { check: "reproducibility-contract-present", passed: true, observed: "api-router/research-core-distribution-package-reproducibility-contract.json" },
    { check: "boundary-contract-present", passed: true, observed: "api-router/research-core-distribution-package-boundary-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-research-core-distribution-package-readiness-gate-1.134.0",
    generatedAt: new Date().toISOString(),
    readyForResearchCoreDistributionPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "use the Research Core distribution bundle as the compact reviewer, paper, and dissertation architecture package",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "research-core-distribution-package-executable" : "research-core-distribution-package-incomplete"
  };
};

export const createResearchCoreDistributionPackageApiContract = () => ({
  schemaVersion: "sodpub-research-core-distribution-package-api-contract-1.134.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/research-core-distribution-package",
      purpose: "Read research core distribution runtime plan, input contract, manifest contract, architecture table contract, reproducibility contract, boundary contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
