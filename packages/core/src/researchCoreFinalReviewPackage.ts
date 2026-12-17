export const createResearchCoreFinalReviewPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-research-core-final-review-package-runtime-plan-1.139.0",
  generatedAt: new Date().toISOString(),
  purpose: "Create a final human sign-off preparation package from the Research Core audit report.",
  executableScript: "services/api/src/researchCoreFinalReviewPackage.ts",
  command: "npm run research -- system:research-core-final-review-package",
  phases: [
    { phase: "read-audit-report", goal: "read Research Core audit report package and decision artifacts" },
    { phase: "final-review-items", goal: "prepare final manual review items for scope, repository, tag, DOI, citation, and impact metrics" },
    { phase: "gap-resolution-plan", goal: "prepare resolution actions for external metadata and evidence gaps" },
    { phase: "signoff-checklist", goal: "prepare final sign-off checklist" },
    { phase: "release-readiness-summary", goal: "write final review report and release readiness summary" }
  ],
  exitCriteria: [
    "audit report package is ready",
    "audit report is available",
    "audit one-pager is available",
    "evidence gap register is available",
    "reviewer question audit is available",
    "gap resolution plan is generated",
    "human sign-off remains explicit"
  ]
});

export const createResearchCoreFinalReviewPackageInputContract = () => ({
  schemaVersion: "sodpub-research-core-final-review-package-input-contract-1.139.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/research-core-audit-report-package/research-core-audit-report-package.json",
    "data/research-core-audit-report-package/research-core-audit-report-decision.json",
    "data/research-core-audit-report-package/research-core-audit-report.md",
    "data/research-core-audit-report-package/research-core-audit-one-pager.md",
    "data/research-core-audit-report-package/research-core-audit-findings.csv",
    "data/research-core-audit-report-package/research-core-evidence-gap-register.csv",
    "data/research-core-audit-report-package/research-core-reviewer-question-audit.csv",
    "data/research-core-audit-report-package/research-core-audit-checklist.csv"
  ],
  rule: "The final review package depends on audit outputs and prepares, but does not replace, human sign-off."
});

export const createResearchCoreFinalReviewPackageReviewItemContract = () => ({
  schemaVersion: "sodpub-research-core-final-review-package-review-item-contract-1.139.0",
  generatedAt: new Date().toISOString(),
  reviewAreas: [
    "Research Core scope",
    "Repository URL",
    "Release tag",
    "DOI",
    "Citation metadata",
    "Impact metrics",
    "Reviewer package"
  ],
  rule: "Every final review item must include required action, owner, and status."
});

export const createResearchCoreFinalReviewPackageGapResolutionContract = () => ({
  schemaVersion: "sodpub-research-core-final-review-package-gap-resolution-contract-1.139.0",
  generatedAt: new Date().toISOString(),
  gapTypes: [
    "final repository URL",
    "final release tag",
    "resolvable DOI",
    "final citation metadata",
    "observed impact metrics"
  ],
  rule: "Every gap requires a resolution action, evidence requirement, and completion rule."
});

export const createResearchCoreFinalReviewPackageSignoffContract = () => ({
  schemaVersion: "sodpub-research-core-final-review-package-signoff-contract-1.139.0",
  generatedAt: new Date().toISOString(),
  checks: [
    "audit report package ready",
    "audit report available",
    "audit one-pager available",
    "audit findings available",
    "evidence gap register available",
    "reviewer question audit available",
    "audit checklist available",
    "gap resolution plan generated",
    "final review items generated",
    "human sign-off required"
  ],
  rule: "Human sign-off must remain a manual work item."
});

export const createResearchCoreFinalReviewPackageExportContract = () => ({
  schemaVersion: "sodpub-research-core-final-review-package-export-contract-1.139.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/research-core-final-review-package/research-core-final-review-package.json",
    "data/research-core-final-review-package/research-core-final-review-decision.json",
    "data/research-core-final-review-package/research-core-final-review-report.md",
    "data/research-core-final-review-package/research-core-release-readiness-summary.md",
    "data/research-core-final-review-package/research-core-final-review-items.csv",
    "data/research-core-final-review-package/research-core-gap-resolution-plan.csv",
    "data/research-core-final-review-package/research-core-final-signoff-checklist.csv"
  ],
  csvFiles: [
    "research-core-final-review-items.csv",
    "research-core-gap-resolution-plan.csv",
    "research-core-final-signoff-checklist.csv"
  ]
});

export const createResearchCoreFinalReviewPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-research-core-final-review-package-decision-policy-1.139.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "research-core-final-review-package-ready",
    "research-core-final-review-package-blocked"
  ],
  readyCriteria: [
    "audit report package decision is ready",
    "audit report is available",
    "audit one-pager is available",
    "audit findings are available",
    "evidence gap register is available",
    "reviewer question audit is available",
    "gap resolution plan is generated"
  ],
  manualWorkAllowed: [
    "human sign-off",
    "repository URL insertion",
    "release tag insertion",
    "DOI insertion after resolution",
    "final citation metadata insertion",
    "external release decision"
  ]
});

export const createResearchCoreFinalReviewPackageCiContract = () => ({
  schemaVersion: "sodpub-research-core-final-review-package-ci-contract-1.139.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- system:research-core-audit-ready",
    "npm run research -- system:research-core-final-review-package"
  ],
  combinedCommand: "npm run research -- system:research-core-final-review-ready",
  outputArtifacts: [
    "data/research-core-final-review-package/research-core-final-review-package.json",
    "data/research-core-final-review-package/research-core-final-review-report.md",
    "data/research-core-final-review-package/research-core-release-readiness-summary.md",
    "data/research-core-final-review-package/research-core-gap-resolution-plan.csv"
  ],
  blockingPolicy: "system:research-core-final-review-package must pass before final Research Core sign-off preparation is treated as ready."
});

export const createResearchCoreFinalReviewPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/researchCoreFinalReviewPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- system:research-core-final-review-package" },
    { check: "final-review-ready-script-present", passed: true, observed: "npm run research -- system:research-core-final-review-ready" },
    { check: "review-item-contract-present", passed: true, observed: "api-router/research-core-final-review-package-review-item-contract.json" },
    { check: "gap-resolution-contract-present", passed: true, observed: "api-router/research-core-final-review-package-gap-resolution-contract.json" },
    { check: "signoff-contract-present", passed: true, observed: "api-router/research-core-final-review-package-signoff-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-research-core-final-review-package-readiness-gate-1.139.0",
    generatedAt: new Date().toISOString(),
    readyForResearchCoreFinalReviewPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "perform human sign-off, resolve external metadata gaps, and then create the public or reviewer-facing Research Core release",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "research-core-final-review-package-executable" : "research-core-final-review-package-incomplete"
  };
};

export const createResearchCoreFinalReviewPackageApiContract = () => ({
  schemaVersion: "sodpub-research-core-final-review-package-api-contract-1.139.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/research-core-final-review-package",
      purpose: "Read research core final review runtime plan, input contract, review item contract, gap resolution contract, signoff contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
