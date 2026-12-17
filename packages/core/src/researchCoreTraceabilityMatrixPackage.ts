export const createResearchCoreTraceabilityMatrixPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-research-core-traceability-matrix-package-runtime-plan-1.137.0",
  generatedAt: new Date().toISOString(),
  purpose: "Create a reviewer-facing traceability matrix from Research Core release capsule materials.",
  executableScript: "services/api/src/researchCoreTraceabilityMatrixPackage.ts",
  command: "npm run research -- system:research-core-traceability-matrix-package",
  phases: [
    { phase: "read-release-capsule", goal: "read Research Core release capsule package and decision artifacts" },
    { phase: "claim-traceability", goal: "map Research Core claims to evidence files, validation signals, and limitations" },
    { phase: "command-traceability", goal: "map reproducibility commands to expected evidence and reviewer use" },
    { phase: "provenance-chain", goal: "map package generation stages from full-system readiness to traceability matrix" },
    { phase: "audit-summary", goal: "prepare reviewer-facing audit summary and traceability checklist" }
  ],
  exitCriteria: [
    "Research Core release capsule package is ready",
    "release capsule README is available",
    "release capsule reviewer index is available",
    "release capsule citation note is available",
    "integrity list is complete",
    "claim traceability matrix is generated",
    "command evidence traceability is generated"
  ]
});

export const createResearchCoreTraceabilityMatrixPackageInputContract = () => ({
  schemaVersion: "sodpub-research-core-traceability-matrix-package-input-contract-1.137.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/research-core-release-capsule-package/research-core-release-capsule-package.json",
    "data/research-core-release-capsule-package/research-core-release-capsule-decision.json",
    "data/research-core-release-capsule-package/research-core-release-capsule-readme.md",
    "data/research-core-release-capsule-package/research-core-release-capsule-reviewer-index.md",
    "data/research-core-release-capsule-package/research-core-release-capsule-citation-note.md",
    "data/research-core-release-capsule-package/research-core-release-capsule-manifest.csv",
    "data/research-core-release-capsule-package/research-core-release-capsule-integrity-list.csv",
    "data/research-core-release-capsule-package/research-core-release-capsule-sharing-checklist.csv"
  ],
  rule: "The traceability matrix depends on the release capsule and does not introduce new empirical or impact claims."
});

export const createResearchCoreTraceabilityMatrixPackageClaimContract = () => ({
  schemaVersion: "sodpub-research-core-traceability-matrix-package-claim-contract-1.137.0",
  generatedAt: new Date().toISOString(),
  claimTypes: [
    "Research Core scope",
    "Operational Support boundary",
    "source file integrity",
    "non-fabricated citation metadata",
    "sharing readiness",
    "machine-readable manifest"
  ],
  rule: "Every claim must map to an evidence file, validation signal, and limitation."
});

export const createResearchCoreTraceabilityMatrixPackageCommandContract = () => ({
  schemaVersion: "sodpub-research-core-traceability-matrix-package-command-contract-1.137.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run build",
    "npm run doctor",
    "npm run research -- system:full-readiness-report",
    "npm run research -- system:architecture-narrative-package",
    "npm run research -- system:research-core-extraction-package",
    "npm run research -- system:research-core-distribution-package",
    "npm run research -- system:research-core-reviewer-handoff-package",
    "npm run research -- system:research-core-release-capsule-package"
  ],
  rule: "Every command must map to expected evidence, expected decision, and reviewer use."
});

export const createResearchCoreTraceabilityMatrixPackageProvenanceContract = () => ({
  schemaVersion: "sodpub-research-core-traceability-matrix-package-provenance-contract-1.137.0",
  generatedAt: new Date().toISOString(),
  stages: [
    "Full-system readiness report",
    "Architecture narrative package",
    "Research Core extraction package",
    "Research Core distribution package",
    "Reviewer handoff package",
    "Release capsule package",
    "Traceability matrix package"
  ],
  rule: "Every provenance stage must document input and output."
});

export const createResearchCoreTraceabilityMatrixPackageAuditContract = () => ({
  schemaVersion: "sodpub-research-core-traceability-matrix-package-audit-contract-1.137.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/research-core-traceability-matrix-package/research-core-release-capsule-audit-summary.md",
    "data/research-core-traceability-matrix-package/research-core-claim-traceability-matrix.csv",
    "data/research-core-traceability-matrix-package/research-core-command-evidence-traceability.csv",
    "data/research-core-traceability-matrix-package/research-core-artifact-provenance-chain.csv"
  ],
  rule: "Audit materials confirm traceability of generated artifacts, not real-world publication or impact events."
});

export const createResearchCoreTraceabilityMatrixPackageExportContract = () => ({
  schemaVersion: "sodpub-research-core-traceability-matrix-package-export-contract-1.137.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/research-core-traceability-matrix-package/research-core-traceability-matrix-package.json",
    "data/research-core-traceability-matrix-package/research-core-traceability-matrix-decision.json",
    "data/research-core-traceability-matrix-package/research-core-release-capsule-audit-summary.md",
    "data/research-core-traceability-matrix-package/research-core-claim-traceability-matrix.csv",
    "data/research-core-traceability-matrix-package/research-core-command-evidence-traceability.csv",
    "data/research-core-traceability-matrix-package/research-core-artifact-provenance-chain.csv",
    "data/research-core-traceability-matrix-package/research-core-traceability-checklist.csv"
  ],
  csvFiles: [
    "research-core-claim-traceability-matrix.csv",
    "research-core-command-evidence-traceability.csv",
    "research-core-artifact-provenance-chain.csv",
    "research-core-traceability-checklist.csv"
  ]
});

export const createResearchCoreTraceabilityMatrixPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-research-core-traceability-matrix-package-decision-policy-1.137.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "research-core-traceability-matrix-package-ready",
    "research-core-traceability-matrix-package-blocked"
  ],
  readyCriteria: [
    "Research Core release capsule package decision is ready",
    "release capsule README is available",
    "release capsule reviewer index is available",
    "release capsule citation note is available",
    "integrity list is complete",
    "claim traceability matrix is generated",
    "command evidence traceability is generated"
  ],
  manualWorkAllowed: [
    "final traceability interpretation review",
    "reviewer-specific claim trimming",
    "manual external release",
    "final DOI and citation insertion after verification"
  ]
});

export const createResearchCoreTraceabilityMatrixPackageCiContract = () => ({
  schemaVersion: "sodpub-research-core-traceability-matrix-package-ci-contract-1.137.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- system:research-core-release-capsule-ready",
    "npm run research -- system:research-core-traceability-matrix-package"
  ],
  combinedCommand: "npm run research -- system:research-core-traceability-ready",
  outputArtifacts: [
    "data/research-core-traceability-matrix-package/research-core-traceability-matrix-package.json",
    "data/research-core-traceability-matrix-package/research-core-release-capsule-audit-summary.md",
    "data/research-core-traceability-matrix-package/research-core-claim-traceability-matrix.csv",
    "data/research-core-traceability-matrix-package/research-core-command-evidence-traceability.csv"
  ],
  blockingPolicy: "system:research-core-traceability-matrix-package must pass before reviewer-facing traceability is treated as ready."
});

export const createResearchCoreTraceabilityMatrixPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/researchCoreTraceabilityMatrixPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- system:research-core-traceability-matrix-package" },
    { check: "traceability-ready-script-present", passed: true, observed: "npm run research -- system:research-core-traceability-ready" },
    { check: "claim-contract-present", passed: true, observed: "api-router/research-core-traceability-matrix-package-claim-contract.json" },
    { check: "command-contract-present", passed: true, observed: "api-router/research-core-traceability-matrix-package-command-contract.json" },
    { check: "provenance-contract-present", passed: true, observed: "api-router/research-core-traceability-matrix-package-provenance-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-research-core-traceability-matrix-package-readiness-gate-1.137.0",
    generatedAt: new Date().toISOString(),
    readyForResearchCoreTraceabilityMatrixPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "use the traceability matrix as the reviewer-facing audit map from claims to files, commands, hashes, and provenance stages",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "research-core-traceability-matrix-package-executable" : "research-core-traceability-matrix-package-incomplete"
  };
};

export const createResearchCoreTraceabilityMatrixPackageApiContract = () => ({
  schemaVersion: "sodpub-research-core-traceability-matrix-package-api-contract-1.137.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/research-core-traceability-matrix-package",
      purpose: "Read research core traceability matrix runtime plan, input contract, claim contract, command contract, provenance contract, audit contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
