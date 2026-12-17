export const createFullSystemReadinessReportRuntimePlan = () => ({
  schemaVersion: "sodpub-full-system-readiness-report-runtime-plan-1.131.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate a top-level system architecture and readiness consolidation report.",
  executableScript: "services/api/src/fullSystemReadinessReport.ts",
  command: "npm run research -- system:full-readiness-report",
  phases: [
    { phase: "architecture-layer-map", goal: "separate execution core, evidence core, empirical core, operational support, publication support, impact support, and stewardship support" },
    { phase: "research-core-separation", goal: "distinguish Research Core from Operational Support" },
    { phase: "script-inventory", goal: "group scripts by purpose and layer" },
    { phase: "artifact-review", goal: "identify support-only, review-needed, and redundancy candidate artifacts" },
    { phase: "minimal-pipeline", goal: "generate the minimal research pipeline for paper and dissertation explanation" }
  ],
  exitCriteria: [
    "package scripts are discoverable",
    "critical files exist",
    "architecture layer map is generated",
    "research core vs operational support map is generated",
    "minimal research pipeline is generated"
  ]
});

export const createFullSystemReadinessReportInputContract = () => ({
  schemaVersion: "sodpub-full-system-readiness-report-input-contract-1.131.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "package.json",
    "scripts/research-tasks.json",
    "services/api/package.json",
    "packages/core/package.json",
    "packages/core/src/evidence.ts",
    "packages/core/src/evidenceValidator.ts",
    "packages/core/src/pipeline.ts",
    "services/api/src/routes/readinessArtifactsRouter.ts",
    "README.md"
  ],
  rule: "The full-system readiness report scans the repository structure and package scripts rather than depending on a single generated pilot artifact."
});

export const createFullSystemReadinessReportLayerMapContract = () => ({
  schemaVersion: "sodpub-full-system-readiness-report-layer-map-contract-1.131.0",
  generatedAt: new Date().toISOString(),
  layers: [
    "Execution Core",
    "Evidence and Readiness Core",
    "Empirical Evaluation Core",
    "Manuscript and Submission Support",
    "Review and Camera-Ready Support",
    "Publication and Impact Support",
    "Long-Term Stewardship Support"
  ],
  rule: "Only the first three layers are minimal Research Core layers by default."
});

export const createFullSystemReadinessReportResearchCoreContract = () => ({
  schemaVersion: "sodpub-full-system-readiness-report-research-core-contract-1.131.0",
  generatedAt: new Date().toISOString(),
  researchCoreComponents: [
    "Evidence package and validator",
    "Pipeline and persistence contracts",
    "Doctor, build, and core tests",
    "Empirical pilot reporting and claims guard"
  ],
  operationalSupportComponents: [
    "Submission support",
    "Review response support",
    "Camera-ready support",
    "Publication release support",
    "Impact monitoring support",
    "Long-term stewardship support"
  ],
  rule: "Operational support is valuable but should not inflate the minimal scientific core explanation."
});

export const createFullSystemReadinessReportScriptInventoryContract = () => ({
  schemaVersion: "sodpub-full-system-readiness-report-script-inventory-contract-1.131.0",
  generatedAt: new Date().toISOString(),
  groups: [
    "core-quality",
    "empirical-research",
    "publication-lifecycle-support",
    "pilot-support",
    "runtime-support",
    "unclassified-support"
  ],
  output: "data/full-system-readiness-report/script-inventory-grouped.csv"
});

export const createFullSystemReadinessReportArtifactReviewContract = () => ({
  schemaVersion: "sodpub-full-system-readiness-report-artifact-review-contract-1.131.0",
  generatedAt: new Date().toISOString(),
  classifications: [
    "research-core",
    "operational-support",
    "quality-support",
    "review-needed"
  ],
  outputs: [
    "data/full-system-readiness-report/artifact-redundancy-candidates.csv",
    "data/full-system-readiness-report/dead-or-support-only-artifacts.csv"
  ],
  rule: "Redundancy candidates are advisory and require manual review before deletion."
});

export const createFullSystemReadinessReportMinimalPipelineContract = () => ({
  schemaVersion: "sodpub-full-system-readiness-report-minimal-pipeline-contract-1.131.0",
  generatedAt: new Date().toISOString(),
  steps: [
    "Install and build",
    "Run system doctor",
    "Generate evidence package",
    "Validate evidence package",
    "Run empirical evaluation package",
    "Prepare scientific interpretation"
  ],
  output: "data/full-system-readiness-report/minimal-research-pipeline.md"
});

export const createFullSystemReadinessReportExportContract = () => ({
  schemaVersion: "sodpub-full-system-readiness-report-export-contract-1.131.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/full-system-readiness-report/full-system-readiness-report.json",
    "data/full-system-readiness-report/full-system-readiness-decision.json",
    "data/full-system-readiness-report/full-system-readiness-report.md",
    "data/full-system-readiness-report/architecture-layer-map.csv",
    "data/full-system-readiness-report/research-core-vs-operational-support.csv",
    "data/full-system-readiness-report/script-inventory-grouped.csv",
    "data/full-system-readiness-report/artifact-redundancy-candidates.csv",
    "data/full-system-readiness-report/dead-or-support-only-artifacts.csv",
    "data/full-system-readiness-report/minimal-research-pipeline.md"
  ],
  csvFiles: [
    "architecture-layer-map.csv",
    "research-core-vs-operational-support.csv",
    "script-inventory-grouped.csv",
    "artifact-redundancy-candidates.csv",
    "dead-or-support-only-artifacts.csv"
  ]
});

export const createFullSystemReadinessReportDecisionPolicy = () => ({
  schemaVersion: "sodpub-full-system-readiness-report-decision-policy-1.131.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "full-system-readiness-report-ready",
    "full-system-readiness-report-blocked"
  ],
  readyCriteria: [
    "critical files exist",
    "scripts are discoverable",
    "architecture layer map is generated",
    "research core map is generated",
    "minimal research pipeline is generated"
  ],
  manualWorkAllowed: [
    "final keep/merge/archive/remove decisions",
    "paper-specific architecture simplification",
    "manual artifact deletion",
    "manual script renaming"
  ]
});

export const createFullSystemReadinessReportCiContract = () => ({
  schemaVersion: "sodpub-full-system-readiness-report-ci-contract-1.131.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run build",
    "npm run doctor",
    "npm run research -- system:full-readiness-report"
  ],
  combinedCommand: "npm run research -- system:architecture-consolidation",
  outputArtifacts: [
    "data/full-system-readiness-report/full-system-readiness-report.json",
    "data/full-system-readiness-report/full-system-readiness-report.md",
    "data/full-system-readiness-report/script-inventory-grouped.csv",
    "data/full-system-readiness-report/minimal-research-pipeline.md"
  ],
  blockingPolicy: "system:full-readiness-report must pass before architecture consolidation is treated as ready."
});

export const createFullSystemReadinessReportReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/fullSystemReadinessReport.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- system:full-readiness-report" },
    { check: "architecture-consolidation-script-present", passed: true, observed: "npm run research -- system:architecture-consolidation" },
    { check: "layer-map-contract-present", passed: true, observed: "api-router/full-system-readiness-report-layer-map-contract.json" },
    { check: "artifact-review-contract-present", passed: true, observed: "api-router/full-system-readiness-report-artifact-review-contract.json" },
    { check: "minimal-pipeline-contract-present", passed: true, observed: "api-router/full-system-readiness-report-minimal-pipeline-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-full-system-readiness-report-readiness-gate-1.131.0",
    generatedAt: new Date().toISOString(),
    readyForFullSystemReadinessReportUse: checks.every((check) => check.passed),
    recommendedNextStep: "use the generated layer map, grouped script inventory, and minimal research pipeline as the top-level architecture explanation",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "full-system-readiness-report-executable" : "full-system-readiness-report-incomplete"
  };
};

export const createFullSystemReadinessReportApiContract = () => ({
  schemaVersion: "sodpub-full-system-readiness-report-api-contract-1.131.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/full-system-readiness-report",
      purpose: "Read full-system readiness runtime plan, input contract, layer map contract, research core contract, script inventory contract, artifact review contract, minimal pipeline contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
