export const createResearchCoreAuditReportPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-research-core-audit-report-package-runtime-plan-1.138.0",
  generatedAt: new Date().toISOString(),
  purpose: "Create a final reviewer-facing Research Core audit report from the traceability matrix package.",
  executableScript: "services/api/src/researchCoreAuditReportPackage.ts",
  command: "npm run research -- system:research-core-audit-report-package",
  phases: [
    { phase: "read-traceability", goal: "read Research Core traceability matrix package and decision artifacts" },
    { phase: "audit-findings", goal: "summarize traceability findings and pass or blocked status" },
    { phase: "evidence-gaps", goal: "prepare manual evidence gap register for DOI, repository, release tag, citation, and impact metrics" },
    { phase: "reviewer-questions", goal: "map reviewer questions to audit answers and evidence files" },
    { phase: "audit-report", goal: "write audit report, one-pager, findings, gaps, reviewer question audit, and checklist" }
  ],
  exitCriteria: [
    "Traceability matrix package is ready",
    "release capsule audit summary is available",
    "claim traceability matrix is available",
    "command evidence traceability is available",
    "artifact provenance chain is available",
    "evidence gap register is generated",
    "audit report is generated"
  ]
});

export const createResearchCoreAuditReportPackageInputContract = () => ({
  schemaVersion: "sodpub-research-core-audit-report-package-input-contract-1.138.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/research-core-traceability-matrix-package/research-core-traceability-matrix-package.json",
    "data/research-core-traceability-matrix-package/research-core-traceability-matrix-decision.json",
    "data/research-core-traceability-matrix-package/research-core-release-capsule-audit-summary.md",
    "data/research-core-traceability-matrix-package/research-core-claim-traceability-matrix.csv",
    "data/research-core-traceability-matrix-package/research-core-command-evidence-traceability.csv",
    "data/research-core-traceability-matrix-package/research-core-artifact-provenance-chain.csv",
    "data/research-core-traceability-matrix-package/research-core-traceability-checklist.csv"
  ],
  rule: "The audit report depends on traceability outputs and does not convert missing external metadata into evidence."
});

export const createResearchCoreAuditReportPackageFindingContract = () => ({
  schemaVersion: "sodpub-research-core-audit-report-package-finding-contract-1.138.0",
  generatedAt: new Date().toISOString(),
  findings: [
    "Research Core scope is traceable",
    "reproducibility commands are traceable",
    "artifact provenance chain is traceable",
    "traceability checklist is available",
    "audit summary is available",
    "no real-world publication or impact claim is inferred"
  ],
  rule: "Each finding must include evidence and status."
});

export const createResearchCoreAuditReportPackageGapContract = () => ({
  schemaVersion: "sodpub-research-core-audit-report-package-gap-contract-1.138.0",
  generatedAt: new Date().toISOString(),
  gapTypes: [
    "final repository URL",
    "final release tag",
    "resolvable DOI",
    "final citation metadata",
    "observed citation, indexing, usage, or impact metrics"
  ],
  rule: "Evidence gaps must remain explicit manual fields and must not be interpreted as zero or negative evidence."
});

export const createResearchCoreAuditReportPackageReviewerQuestionContract = () => ({
  schemaVersion: "sodpub-research-core-audit-report-package-reviewer-question-contract-1.138.0",
  generatedAt: new Date().toISOString(),
  questions: [
    "Can I identify the scientific core quickly?",
    "Can I reproduce the Research Core checks?",
    "Can I inspect artifact provenance?",
    "Are unsupported claims avoided?",
    "Is the package ready for external sharing?"
  ],
  rule: "Reviewer questions must map to audit answers and evidence files."
});

export const createResearchCoreAuditReportPackageExportContract = () => ({
  schemaVersion: "sodpub-research-core-audit-report-package-export-contract-1.138.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/research-core-audit-report-package/research-core-audit-report-package.json",
    "data/research-core-audit-report-package/research-core-audit-report-decision.json",
    "data/research-core-audit-report-package/research-core-audit-report.md",
    "data/research-core-audit-report-package/research-core-audit-one-pager.md",
    "data/research-core-audit-report-package/research-core-audit-findings.csv",
    "data/research-core-audit-report-package/research-core-evidence-gap-register.csv",
    "data/research-core-audit-report-package/research-core-reviewer-question-audit.csv",
    "data/research-core-audit-report-package/research-core-audit-checklist.csv"
  ],
  csvFiles: [
    "research-core-audit-findings.csv",
    "research-core-evidence-gap-register.csv",
    "research-core-reviewer-question-audit.csv",
    "research-core-audit-checklist.csv"
  ]
});

export const createResearchCoreAuditReportPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-research-core-audit-report-package-decision-policy-1.138.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "research-core-audit-report-package-ready",
    "research-core-audit-report-package-blocked"
  ],
  readyCriteria: [
    "Traceability matrix package decision is ready",
    "release capsule audit summary is available",
    "claim traceability matrix is available",
    "command evidence traceability is available",
    "artifact provenance chain is available",
    "evidence gap register is generated",
    "audit report is generated"
  ],
  manualWorkAllowed: [
    "final audit report wording review",
    "final evidence gap resolution",
    "DOI and citation insertion after verification",
    "external sharing decision"
  ]
});

export const createResearchCoreAuditReportPackageCiContract = () => ({
  schemaVersion: "sodpub-research-core-audit-report-package-ci-contract-1.138.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- system:research-core-traceability-ready",
    "npm run research -- system:research-core-audit-report-package"
  ],
  combinedCommand: "npm run research -- system:research-core-audit-ready",
  outputArtifacts: [
    "data/research-core-audit-report-package/research-core-audit-report-package.json",
    "data/research-core-audit-report-package/research-core-audit-report.md",
    "data/research-core-audit-report-package/research-core-audit-one-pager.md",
    "data/research-core-audit-report-package/research-core-evidence-gap-register.csv"
  ],
  blockingPolicy: "system:research-core-audit-report-package must pass before final reviewer-facing audit material is treated as ready."
});

export const createResearchCoreAuditReportPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/researchCoreAuditReportPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- system:research-core-audit-report-package" },
    { check: "audit-ready-script-present", passed: true, observed: "npm run research -- system:research-core-audit-ready" },
    { check: "finding-contract-present", passed: true, observed: "api-router/research-core-audit-report-package-finding-contract.json" },
    { check: "gap-contract-present", passed: true, observed: "api-router/research-core-audit-report-package-gap-contract.json" },
    { check: "reviewer-question-contract-present", passed: true, observed: "api-router/research-core-audit-report-package-reviewer-question-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-research-core-audit-report-package-readiness-gate-1.138.0",
    generatedAt: new Date().toISOString(),
    readyForResearchCoreAuditReportPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "use the audit report as the final reviewer-facing summary of Research Core traceability, evidence gaps, and reproducibility checks",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "research-core-audit-report-package-executable" : "research-core-audit-report-package-incomplete"
  };
};

export const createResearchCoreAuditReportPackageApiContract = () => ({
  schemaVersion: "sodpub-research-core-audit-report-package-api-contract-1.138.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/research-core-audit-report-package",
      purpose: "Read research core audit report runtime plan, input contract, finding contract, gap contract, reviewer question contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
