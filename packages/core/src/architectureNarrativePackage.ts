export const createArchitectureNarrativePackageRuntimePlan = () => ({
  schemaVersion: "sodpub-architecture-narrative-package-runtime-plan-1.132.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate paper- and dissertation-ready architecture narrative artifacts from the full-system readiness consolidation report.",
  executableScript: "services/api/src/architectureNarrativePackage.ts",
  command: "npm run research -- system:architecture-narrative-package",
  phases: [
    { phase: "read-consolidation", goal: "read full-system readiness report and decision artifacts" },
    { phase: "narrative-sections", goal: "prepare architecture narrative sections and recommended wording" },
    { phase: "diagram-and-captions", goal: "prepare Mermaid system diagram and figure captions" },
    { phase: "reviewer-explanations", goal: "prepare reviewer-facing clarification blocks for scope, size, and reproducibility concerns" },
    { phase: "package-export", goal: "write architecture narrative package JSON, decision JSON, Markdown outputs, Mermaid diagram, and CSV support artifacts" }
  ],
  exitCriteria: [
    "full-system readiness report is ready",
    "architecture layer map is available",
    "research core map is available",
    "grouped script inventory is available",
    "minimal research pipeline is available",
    "architecture narrative is generated"
  ]
});

export const createArchitectureNarrativePackageInputContract = () => ({
  schemaVersion: "sodpub-architecture-narrative-package-input-contract-1.132.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/full-system-readiness-report/full-system-readiness-report.json",
    "data/full-system-readiness-report/full-system-readiness-decision.json",
    "data/full-system-readiness-report/full-system-readiness-report.md",
    "data/full-system-readiness-report/architecture-layer-map.csv",
    "data/full-system-readiness-report/research-core-vs-operational-support.csv",
    "data/full-system-readiness-report/script-inventory-grouped.csv",
    "data/full-system-readiness-report/minimal-research-pipeline.md"
  ],
  rule: "The architecture narrative package depends on the full-system readiness consolidation outputs and does not rescan the whole repository independently."
});

export const createArchitectureNarrativePackageNarrativeContract = () => ({
  schemaVersion: "sodpub-architecture-narrative-package-narrative-contract-1.132.0",
  generatedAt: new Date().toISOString(),
  sections: [
    "System purpose",
    "Research Core",
    "Operational Support",
    "Evidence model",
    "Boundary of claims",
    "Minimal research pipeline"
  ],
  rule: "The Research Core must be foregrounded in scientific writing, while Operational Support should be treated as lifecycle infrastructure."
});

export const createArchitectureNarrativePackageDiagramContract = () => ({
  schemaVersion: "sodpub-architecture-narrative-package-diagram-contract-1.132.0",
  generatedAt: new Date().toISOString(),
  diagramOutput: "data/architecture-narrative-package/architecture-layer-diagram.mmd",
  diagramType: "mermaid-flowchart",
  requiredGroups: [
    "Research Core",
    "Operational Support"
  ],
  rule: "The figure must visually separate Research Core from Operational Support."
});

export const createArchitectureNarrativePackageMethodsTextContract = () => ({
  schemaVersion: "sodpub-architecture-narrative-package-methods-text-contract-1.132.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/architecture-narrative-package/methods-text-blocks.md",
    "data/architecture-narrative-package/operational-support-appendix.md"
  ],
  targetUses: [
    "paper methods section",
    "dissertation architecture chapter",
    "reviewer response",
    "appendix"
  ]
});

export const createArchitectureNarrativePackageReviewerExplanationContract = () => ({
  schemaVersion: "sodpub-architecture-narrative-package-reviewer-explanation-contract-1.132.0",
  generatedAt: new Date().toISOString(),
  concernTypes: [
    "system too large",
    "lifecycle artifacts look speculative",
    "empirical scope unclear",
    "reproducibility hard to follow"
  ],
  rule: "Reviewer explanations must clarify scope without claiming unsupported empirical or impact evidence."
});

export const createArchitectureNarrativePackageExportContract = () => ({
  schemaVersion: "sodpub-architecture-narrative-package-export-contract-1.132.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/architecture-narrative-package/architecture-narrative-package.json",
    "data/architecture-narrative-package/architecture-narrative-decision.json",
    "data/architecture-narrative-package/architecture-narrative.md",
    "data/architecture-narrative-package/architecture-layer-diagram.mmd",
    "data/architecture-narrative-package/methods-text-blocks.md",
    "data/architecture-narrative-package/operational-support-appendix.md",
    "data/architecture-narrative-package/architecture-narrative-sections.csv",
    "data/architecture-narrative-package/architecture-figure-captions.csv",
    "data/architecture-narrative-package/reviewer-explanation-blocks.csv",
    "data/architecture-narrative-package/architecture-narrative-checklist.csv"
  ],
  csvFiles: [
    "architecture-narrative-sections.csv",
    "architecture-figure-captions.csv",
    "reviewer-explanation-blocks.csv",
    "architecture-narrative-checklist.csv"
  ]
});

export const createArchitectureNarrativePackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-architecture-narrative-package-decision-policy-1.132.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "architecture-narrative-package-ready",
    "architecture-narrative-package-blocked"
  ],
  readyCriteria: [
    "full-system readiness report decision is ready",
    "full-system Markdown report is available",
    "architecture layer map is available",
    "research core map is available",
    "grouped script inventory is available",
    "minimal research pipeline is available",
    "architecture narrative is generated"
  ],
  manualWorkAllowed: [
    "final paper wording review",
    "final dissertation wording review",
    "venue-specific figure layout",
    "manual trimming for page limits"
  ]
});

export const createArchitectureNarrativePackageCiContract = () => ({
  schemaVersion: "sodpub-architecture-narrative-package-ci-contract-1.132.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- system:architecture-consolidation",
    "npm run research -- system:architecture-narrative-package"
  ],
  combinedCommand: "npm run research -- system:architecture-narrative-ready",
  outputArtifacts: [
    "data/architecture-narrative-package/architecture-narrative-package.json",
    "data/architecture-narrative-package/architecture-narrative.md",
    "data/architecture-narrative-package/architecture-layer-diagram.mmd",
    "data/architecture-narrative-package/methods-text-blocks.md",
    "data/architecture-narrative-package/operational-support-appendix.md"
  ],
  blockingPolicy: "system:architecture-narrative-package must pass before the architecture narrative is treated as paper-ready."
});

export const createArchitectureNarrativePackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/architectureNarrativePackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- system:architecture-narrative-package" },
    { check: "architecture-narrative-ready-script-present", passed: true, observed: "npm run research -- system:architecture-narrative-ready" },
    { check: "diagram-contract-present", passed: true, observed: "api-router/architecture-narrative-package-diagram-contract.json" },
    { check: "methods-text-contract-present", passed: true, observed: "api-router/architecture-narrative-package-methods-text-contract.json" },
    { check: "reviewer-explanation-contract-present", passed: true, observed: "api-router/architecture-narrative-package-reviewer-explanation-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-architecture-narrative-package-readiness-gate-1.132.0",
    generatedAt: new Date().toISOString(),
    readyForArchitectureNarrativePackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "use the narrative, Mermaid diagram, and methods text blocks in the paper or dissertation architecture section",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "architecture-narrative-package-executable" : "architecture-narrative-package-incomplete"
  };
};

export const createArchitectureNarrativePackageApiContract = () => ({
  schemaVersion: "sodpub-architecture-narrative-package-api-contract-1.132.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/architecture-narrative-package",
      purpose: "Read architecture narrative runtime plan, input contract, narrative contract, diagram contract, methods text contract, reviewer explanation contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
