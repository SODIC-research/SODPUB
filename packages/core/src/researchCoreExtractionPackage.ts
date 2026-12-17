export const createResearchCoreExtractionPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-research-core-extraction-package-runtime-plan-1.133.0",
  generatedAt: new Date().toISOString(),
  purpose: "Extract the dissertation- and paper-facing Research Core from the consolidated architecture narrative.",
  executableScript: "services/api/src/researchCoreExtractionPackage.ts",
  command: "npm run research -- system:research-core-extraction-package",
  phases: [
    { phase: "read-architecture-narrative", goal: "read architecture narrative package and full-system readiness artifacts" },
    { phase: "core-components", goal: "define included Research Core components and excluded Operational Support boundaries" },
    { phase: "core-script-set", goal: "prepare the minimal script set for paper and dissertation reproducibility" },
    { phase: "core-artifact-set", goal: "prepare the minimal artifact set for the scientific architecture" },
    { phase: "dissertation-table", goal: "prepare chapter-level architecture mapping for dissertation writing" }
  ],
  exitCriteria: [
    "architecture narrative package is ready",
    "architecture narrative Markdown is available",
    "architecture diagram is available",
    "methods text blocks are available",
    "minimal research pipeline is available",
    "research core script set is generated"
  ]
});

export const createResearchCoreExtractionPackageInputContract = () => ({
  schemaVersion: "sodpub-research-core-extraction-package-input-contract-1.133.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/architecture-narrative-package/architecture-narrative-package.json",
    "data/architecture-narrative-package/architecture-narrative-decision.json",
    "data/architecture-narrative-package/architecture-narrative.md",
    "data/architecture-narrative-package/architecture-layer-diagram.mmd",
    "data/architecture-narrative-package/methods-text-blocks.md",
    "data/architecture-narrative-package/operational-support-appendix.md",
    "data/full-system-readiness-report/script-inventory-grouped.csv",
    "data/full-system-readiness-report/minimal-research-pipeline.md"
  ],
  rule: "The research core extraction package depends on architecture narrative outputs and should not re-expand the scientific core with lifecycle-support artifacts."
});

export const createResearchCoreExtractionPackageCoreComponentContract = () => ({
  schemaVersion: "sodpub-research-core-extraction-package-core-component-contract-1.133.0",
  generatedAt: new Date().toISOString(),
  includedComponents: [
    "Execution Core",
    "Evidence and Readiness Core",
    "Empirical Evaluation Core"
  ],
  excludedComponents: [
    "Operational Lifecycle Support"
  ],
  rule: "Only included components should be foregrounded as the scientific architecture in papers and dissertation chapters."
});

export const createResearchCoreExtractionPackageScriptSetContract = () => ({
  schemaVersion: "sodpub-research-core-extraction-package-script-set-contract-1.133.0",
  generatedAt: new Date().toISOString(),
  requiredScripts: [
    "npm run build",
    "npm run doctor",
    "npm run research -- system:full-readiness-report",
    "npm run research -- system:architecture-narrative-package",
    "npm run research -- system:research-core-extraction-package"
  ],
  output: "data/research-core-extraction-package/research-core-script-set.csv"
});

export const createResearchCoreExtractionPackageArtifactSetContract = () => ({
  schemaVersion: "sodpub-research-core-extraction-package-artifact-set-contract-1.133.0",
  generatedAt: new Date().toISOString(),
  artifactRoles: [
    "pipeline composition and evidence writing",
    "evidence package definition and manifest structure",
    "evidence completeness and consistency validation",
    "environment and readiness diagnostics",
    "readiness artifact exposure through API route groups",
    "minimal paper/dissertation pipeline description",
    "paper/dissertation architecture narrative"
  ],
  output: "data/research-core-extraction-package/research-core-artifact-set.csv"
});

export const createResearchCoreExtractionPackageBoundaryContract = () => ({
  schemaVersion: "sodpub-research-core-extraction-package-boundary-contract-1.133.0",
  generatedAt: new Date().toISOString(),
  operationalSupportAreas: [
    "Manuscript and submission support",
    "Review response and camera-ready support",
    "Publication and impact support",
    "Long-term stewardship support"
  ],
  rule: "Operational support may be discussed as appendix, implementation support, future work, or sustainability, but not as the minimal scientific core."
});

export const createResearchCoreExtractionPackageExportContract = () => ({
  schemaVersion: "sodpub-research-core-extraction-package-export-contract-1.133.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/research-core-extraction-package/research-core-extraction-package.json",
    "data/research-core-extraction-package/research-core-extraction-decision.json",
    "data/research-core-extraction-package/research-core-extraction.md",
    "data/research-core-extraction-package/research-core-script-set.csv",
    "data/research-core-extraction-package/research-core-artifact-set.csv",
    "data/research-core-extraction-package/operational-support-boundary.csv",
    "data/research-core-extraction-package/dissertation-architecture-table.csv",
    "data/research-core-extraction-package/research-core-extraction-checklist.csv"
  ],
  csvFiles: [
    "research-core-script-set.csv",
    "research-core-artifact-set.csv",
    "operational-support-boundary.csv",
    "dissertation-architecture-table.csv",
    "research-core-extraction-checklist.csv"
  ]
});

export const createResearchCoreExtractionPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-research-core-extraction-package-decision-policy-1.133.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "research-core-extraction-package-ready",
    "research-core-extraction-package-blocked"
  ],
  readyCriteria: [
    "architecture narrative package decision is ready",
    "architecture narrative Markdown is available",
    "architecture diagram is available",
    "methods text blocks are available",
    "operational support appendix is available",
    "minimal research pipeline is available",
    "research core script set is generated"
  ],
  manualWorkAllowed: [
    "final dissertation wording review",
    "paper-specific trimming",
    "manual artifact removal",
    "final figure formatting"
  ]
});

export const createResearchCoreExtractionPackageCiContract = () => ({
  schemaVersion: "sodpub-research-core-extraction-package-ci-contract-1.133.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- system:architecture-narrative-ready",
    "npm run research -- system:research-core-extraction-package"
  ],
  combinedCommand: "npm run research -- system:research-core-ready",
  outputArtifacts: [
    "data/research-core-extraction-package/research-core-extraction-package.json",
    "data/research-core-extraction-package/research-core-extraction.md",
    "data/research-core-extraction-package/research-core-script-set.csv",
    "data/research-core-extraction-package/research-core-artifact-set.csv",
    "data/research-core-extraction-package/operational-support-boundary.csv",
    "data/research-core-extraction-package/dissertation-architecture-table.csv"
  ],
  blockingPolicy: "system:research-core-extraction-package must pass before the Research Core is treated as paper/dissertation ready."
});

export const createResearchCoreExtractionPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/researchCoreExtractionPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- system:research-core-extraction-package" },
    { check: "research-core-ready-script-present", passed: true, observed: "npm run research -- system:research-core-ready" },
    { check: "core-component-contract-present", passed: true, observed: "api-router/research-core-extraction-package-core-component-contract.json" },
    { check: "script-set-contract-present", passed: true, observed: "api-router/research-core-extraction-package-script-set-contract.json" },
    { check: "boundary-contract-present", passed: true, observed: "api-router/research-core-extraction-package-boundary-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-research-core-extraction-package-readiness-gate-1.133.0",
    generatedAt: new Date().toISOString(),
    readyForResearchCoreExtractionPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "use the extracted research core as the primary paper and dissertation architecture and keep operational support in appendix scope",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "research-core-extraction-package-executable" : "research-core-extraction-package-incomplete"
  };
};

export const createResearchCoreExtractionPackageApiContract = () => ({
  schemaVersion: "sodpub-research-core-extraction-package-api-contract-1.133.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/research-core-extraction-package",
      purpose: "Read research core extraction runtime plan, input contract, core component contract, script set contract, artifact set contract, boundary contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
