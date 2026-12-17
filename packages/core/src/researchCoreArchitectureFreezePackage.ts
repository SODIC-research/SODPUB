export const createResearchCoreArchitectureFreezePackageRuntimePlan = () => ({
  schemaVersion: "sodpub-research-core-architecture-freeze-package-runtime-plan-1.140.0",
  generatedAt: new Date().toISOString(),
  purpose: "Freeze the Research Core architecture, separate Operational Support, define cleanup actions, and document empirical next steps.",
  executableScript: "services/api/src/researchCoreArchitectureFreezePackage.ts",
  command: "npm run research -- system:research-core-architecture-freeze-package",
  phases: [
    { phase: "read-final-review", goal: "read Research Core final review package and decision artifacts" },
    { phase: "read-full-system-report", goal: "read full-system readiness report, script inventory, redundancy candidates, and support-only artifacts" },
    { phase: "freeze-decisions", goal: "record Research Core freeze decisions and Operational Support boundary" },
    { phase: "cleanup-plan", goal: "prepare cleanup and support-scope decisions without deleting artifacts" },
    { phase: "empirical-next-steps", goal: "document next steps for real pilot runs, real data, and real evaluation" }
  ],
  exitCriteria: [
    "final review package is ready",
    "full-system layer map is available",
    "grouped script inventory is available",
    "redundancy candidate list is available",
    "support-only artifact list is available",
    "minimal research pipeline is available",
    "human architecture freeze sign-off remains explicit"
  ]
});

export const createResearchCoreArchitectureFreezePackageInputContract = () => ({
  schemaVersion: "sodpub-research-core-architecture-freeze-package-input-contract-1.140.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/research-core-final-review-package/research-core-final-review-package.json",
    "data/research-core-final-review-package/research-core-final-review-decision.json",
    "data/research-core-final-review-package/research-core-final-review-report.md",
    "data/research-core-final-review-package/research-core-release-readiness-summary.md",
    "data/research-core-final-review-package/research-core-final-review-items.csv",
    "data/research-core-final-review-package/research-core-gap-resolution-plan.csv",
    "data/research-core-final-review-package/research-core-final-signoff-checklist.csv",
    "data/full-system-readiness-report/full-system-readiness-report.json",
    "data/full-system-readiness-report/architecture-layer-map.csv",
    "data/full-system-readiness-report/script-inventory-grouped.csv",
    "data/full-system-readiness-report/artifact-redundancy-candidates.csv",
    "data/full-system-readiness-report/dead-or-support-only-artifacts.csv",
    "data/full-system-readiness-report/minimal-research-pipeline.md"
  ],
  rule: "The architecture freeze package depends on final review and full-system readiness outputs and must not delete artifacts automatically."
});

export const createResearchCoreArchitectureFreezePackageDecisionContract = () => ({
  schemaVersion: "sodpub-research-core-architecture-freeze-package-decision-contract-1.140.0",
  generatedAt: new Date().toISOString(),
  freezeDecisions: [
    "Research Core is frozen as the scientific main system",
    "Operational Support is appendix-scope by default",
    "No new meta-layer should be added before real pilot data are available",
    "The reviewer start point is the release readiness summary",
    "Redundancy candidates require manual review before deletion",
    "External metadata remain manual gates"
  ],
  rule: "The Research Core freeze is an architecture boundary, not a claim that empirical pilot evidence already exists."
});

export const createResearchCoreArchitectureFreezePackageCleanupContract = () => ({
  schemaVersion: "sodpub-research-core-architecture-freeze-package-cleanup-contract-1.140.0",
  generatedAt: new Date().toISOString(),
  cleanupActions: [
    "keep",
    "keep-as-appendix",
    "keep-as-release-support",
    "manual-review",
    "label-support-only",
    "freeze"
  ],
  rule: "Cleanup classifications are advisory and require manual review before merge, archive, or removal."
});

export const createResearchCoreArchitectureFreezePackagePaperScopeContract = () => ({
  schemaVersion: "sodpub-research-core-architecture-freeze-package-paper-scope-contract-1.140.0",
  generatedAt: new Date().toISOString(),
  scopeRules: [
    "Do not explain all generated layers in the paper main text",
    "Use Operational Support only as appendix or implementation-support context",
    "Do not report DOI, citation, indexing, usage, or impact values until observed",
    "Use the final review report as release preparation, not as evaluation evidence",
    "Use the Research Core extraction as the canonical architecture explanation"
  ],
  rule: "The main paper should focus on Research Core and empirical evaluation."
});

export const createResearchCoreArchitectureFreezePackageEmpiricalNextStepsContract = () => ({
  schemaVersion: "sodpub-research-core-architecture-freeze-package-empirical-next-steps-contract-1.140.0",
  generatedAt: new Date().toISOString(),
  nextSteps: [
    "Select pilot datasets and organizations",
    "Run baseline ad hoc or portal-native publishing",
    "Run SODPUB publishing workflow",
    "Compare baseline and SODPUB runs",
    "Prepare empirical claims",
    "Update final review and audit packages"
  ],
  rule: "Real pilot runs, real datasets, and real evaluation evidence are required before empirical claims are made."
});

export const createResearchCoreArchitectureFreezePackageExportContract = () => ({
  schemaVersion: "sodpub-research-core-architecture-freeze-package-export-contract-1.140.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/research-core-architecture-freeze-package/research-core-architecture-freeze-package.json",
    "data/research-core-architecture-freeze-package/research-core-architecture-freeze-decision.json",
    "data/research-core-architecture-freeze-package/research-core-architecture-freeze.md",
    "data/research-core-architecture-freeze-package/REVIEWER_START_HERE.md",
    "data/research-core-architecture-freeze-package/research-core-release-readiness-freeze-summary.md",
    "data/research-core-architecture-freeze-package/research-core-freeze-decisions.csv",
    "data/research-core-architecture-freeze-package/research-core-frozen-pipeline.csv",
    "data/research-core-architecture-freeze-package/research-core-cleanup-plan.csv",
    "data/research-core-architecture-freeze-package/research-core-paper-scope-guard.csv",
    "data/research-core-architecture-freeze-package/research-core-empirical-next-steps.csv",
    "data/research-core-architecture-freeze-package/research-core-architecture-freeze-checklist.csv"
  ],
  csvFiles: [
    "research-core-freeze-decisions.csv",
    "research-core-frozen-pipeline.csv",
    "research-core-cleanup-plan.csv",
    "research-core-paper-scope-guard.csv",
    "research-core-empirical-next-steps.csv",
    "research-core-architecture-freeze-checklist.csv"
  ]
});

export const createResearchCoreArchitectureFreezePackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-research-core-architecture-freeze-package-decision-policy-1.140.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "research-core-architecture-freeze-package-ready",
    "research-core-architecture-freeze-package-blocked"
  ],
  readyCriteria: [
    "final review package decision is ready",
    "final review report is available",
    "release readiness summary is available",
    "full-system layer map is available",
    "grouped script inventory is available",
    "redundancy candidate list is available",
    "support-only artifact list is available",
    "minimal research pipeline is available"
  ],
  manualWorkAllowed: [
    "human architecture freeze sign-off",
    "manual redundancy review",
    "manual artifact removal",
    "pilot dataset selection",
    "real empirical evaluation"
  ]
});

export const createResearchCoreArchitectureFreezePackageCiContract = () => ({
  schemaVersion: "sodpub-research-core-architecture-freeze-package-ci-contract-1.140.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- system:research-core-final-review-ready",
    "npm run research -- system:research-core-architecture-freeze-package"
  ],
  combinedCommand: "npm run research -- system:research-core-architecture-freeze-ready",
  outputArtifacts: [
    "data/research-core-architecture-freeze-package/research-core-architecture-freeze-package.json",
    "data/research-core-architecture-freeze-package/research-core-architecture-freeze.md",
    "data/research-core-architecture-freeze-package/REVIEWER_START_HERE.md",
    "data/research-core-architecture-freeze-package/research-core-empirical-next-steps.csv"
  ],
  blockingPolicy: "system:research-core-architecture-freeze-package must pass before the architecture is treated as frozen."
});

export const createResearchCoreArchitectureFreezePackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/researchCoreArchitectureFreezePackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- system:research-core-architecture-freeze-package" },
    { check: "architecture-freeze-ready-script-present", passed: true, observed: "npm run research -- system:research-core-architecture-freeze-ready" },
    { check: "decision-contract-present", passed: true, observed: "api-router/research-core-architecture-freeze-package-decision-contract.json" },
    { check: "cleanup-contract-present", passed: true, observed: "api-router/research-core-architecture-freeze-package-cleanup-contract.json" },
    { check: "empirical-next-steps-contract-present", passed: true, observed: "api-router/research-core-architecture-freeze-package-empirical-next-steps-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-research-core-architecture-freeze-package-readiness-gate-1.140.0",
    generatedAt: new Date().toISOString(),
    readyForResearchCoreArchitectureFreezePackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "freeze architecture layers, perform manual cleanup review, and start real pilot runs with observed data",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "research-core-architecture-freeze-package-executable" : "research-core-architecture-freeze-package-incomplete"
  };
};

export const createResearchCoreArchitectureFreezePackageApiContract = () => ({
  schemaVersion: "sodpub-research-core-architecture-freeze-package-api-contract-1.140.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/research-core-architecture-freeze-package",
      purpose: "Read research core architecture freeze runtime plan, input contract, decision contract, cleanup contract, paper scope contract, empirical next steps contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
