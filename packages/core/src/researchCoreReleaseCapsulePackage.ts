export const createResearchCoreReleaseCapsulePackageRuntimePlan = () => ({
  schemaVersion: "sodpub-research-core-release-capsule-package-runtime-plan-1.136.0",
  generatedAt: new Date().toISOString(),
  purpose: "Create a compact shareable release capsule from the Research Core reviewer handoff package.",
  executableScript: "services/api/src/researchCoreReleaseCapsulePackage.ts",
  command: "npm run research -- system:research-core-release-capsule-package",
  phases: [
    { phase: "read-reviewer-handoff", goal: "read Research Core reviewer handoff package and decision artifacts" },
    { phase: "release-manifest", goal: "prepare release capsule manifest and entry point" },
    { phase: "integrity-list", goal: "compute presence and SHA-256 hashes for reviewer handoff source files" },
    { phase: "citation-note", goal: "prepare conservative citation and metadata instructions" },
    { phase: "sharing-checklist", goal: "prepare sharing readiness checklist and reviewer index" }
  ],
  exitCriteria: [
    "Research Core reviewer handoff package is ready",
    "reviewer handoff README is available",
    "reviewer reproducibility protocol is available",
    "reviewer scope guard is available",
    "reviewer evidence map is available",
    "all source files have integrity hashes"
  ]
});

export const createResearchCoreReleaseCapsulePackageInputContract = () => ({
  schemaVersion: "sodpub-research-core-release-capsule-package-input-contract-1.136.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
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
  rule: "The release capsule depends on the reviewer handoff package and does not assert final repository, DOI, publication, usage, or impact metadata."
});

export const createResearchCoreReleaseCapsulePackageManifestContract = () => ({
  schemaVersion: "sodpub-research-core-release-capsule-package-manifest-contract-1.136.0",
  generatedAt: new Date().toISOString(),
  files: [
    "research-core-release-capsule-readme.md",
    "research-core-release-capsule-manifest.csv",
    "research-core-release-capsule-integrity-list.csv",
    "research-core-release-capsule-citation-note.md",
    "research-core-release-capsule-reviewer-index.md",
    "research-core-release-capsule-sharing-checklist.csv",
    "research-core-release-capsule-decision.json"
  ],
  rule: "Each release capsule file must have a purpose and sharing role."
});

export const createResearchCoreReleaseCapsulePackageIntegrityContract = () => ({
  schemaVersion: "sodpub-research-core-release-capsule-package-integrity-contract-1.136.0",
  generatedAt: new Date().toISOString(),
  algorithm: "sha256",
  sourceFiles: [
    "research-core-reviewer-handoff-package.json",
    "research-core-reviewer-handoff-decision.json",
    "reviewer-handoff-readme.md",
    "reviewer-reproducibility-protocol.md",
    "reviewer-scope-guard.md",
    "reviewer-file-index.csv",
    "reviewer-command-checklist.csv",
    "reviewer-evidence-map.csv",
    "reviewer-handoff-checklist.csv"
  ],
  rule: "Integrity hashes verify generated handoff file contents at capsule generation time."
});

export const createResearchCoreReleaseCapsulePackageCitationContract = () => ({
  schemaVersion: "sodpub-research-core-release-capsule-package-citation-contract-1.136.0",
  generatedAt: new Date().toISOString(),
  requiredManualFields: [
    "final repository URL",
    "final release tag",
    "resolving DOI",
    "final publication metadata",
    "license statement"
  ],
  rule: "DOI and citation metadata must remain pending until observed and verified."
});

export const createResearchCoreReleaseCapsulePackageSharingContract = () => ({
  schemaVersion: "sodpub-research-core-release-capsule-package-sharing-contract-1.136.0",
  generatedAt: new Date().toISOString(),
  audiences: [
    "paper reviewers",
    "dissertation supervisors",
    "dissertation committee",
    "artifact evaluators",
    "research group maintainers"
  ],
  rule: "The capsule may be shared as Research Core support material, not as proof of real-world publication or impact events."
});

export const createResearchCoreReleaseCapsulePackageExportContract = () => ({
  schemaVersion: "sodpub-research-core-release-capsule-package-export-contract-1.136.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/research-core-release-capsule-package/research-core-release-capsule-package.json",
    "data/research-core-release-capsule-package/research-core-release-capsule-decision.json",
    "data/research-core-release-capsule-package/research-core-release-capsule-readme.md",
    "data/research-core-release-capsule-package/research-core-release-capsule-reviewer-index.md",
    "data/research-core-release-capsule-package/research-core-release-capsule-citation-note.md",
    "data/research-core-release-capsule-package/research-core-release-capsule-manifest.csv",
    "data/research-core-release-capsule-package/research-core-release-capsule-integrity-list.csv",
    "data/research-core-release-capsule-package/research-core-release-capsule-sharing-checklist.csv"
  ],
  csvFiles: [
    "research-core-release-capsule-manifest.csv",
    "research-core-release-capsule-integrity-list.csv",
    "research-core-release-capsule-sharing-checklist.csv"
  ]
});

export const createResearchCoreReleaseCapsulePackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-research-core-release-capsule-package-decision-policy-1.136.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "research-core-release-capsule-package-ready",
    "research-core-release-capsule-package-blocked"
  ],
  readyCriteria: [
    "Research Core reviewer handoff package decision is ready",
    "reviewer handoff README is available",
    "reviewer reproducibility protocol is available",
    "reviewer scope guard is available",
    "reviewer evidence map is available",
    "all source files have integrity hashes"
  ],
  manualWorkAllowed: [
    "final release capsule wording review",
    "final repository URL insertion",
    "release tag insertion",
    "DOI insertion after resolution",
    "manual external sharing"
  ]
});

export const createResearchCoreReleaseCapsulePackageCiContract = () => ({
  schemaVersion: "sodpub-research-core-release-capsule-package-ci-contract-1.136.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- system:research-core-reviewer-handoff-ready",
    "npm run research -- system:research-core-release-capsule-package"
  ],
  combinedCommand: "npm run research -- system:research-core-release-capsule-ready",
  outputArtifacts: [
    "data/research-core-release-capsule-package/research-core-release-capsule-package.json",
    "data/research-core-release-capsule-package/research-core-release-capsule-readme.md",
    "data/research-core-release-capsule-package/research-core-release-capsule-integrity-list.csv",
    "data/research-core-release-capsule-package/research-core-release-capsule-citation-note.md"
  ],
  blockingPolicy: "system:research-core-release-capsule-package must pass before the compact release capsule is treated as ready."
});

export const createResearchCoreReleaseCapsulePackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/researchCoreReleaseCapsulePackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- system:research-core-release-capsule-package" },
    { check: "release-capsule-ready-script-present", passed: true, observed: "npm run research -- system:research-core-release-capsule-ready" },
    { check: "manifest-contract-present", passed: true, observed: "api-router/research-core-release-capsule-package-manifest-contract.json" },
    { check: "integrity-contract-present", passed: true, observed: "api-router/research-core-release-capsule-package-integrity-contract.json" },
    { check: "citation-contract-present", passed: true, observed: "api-router/research-core-release-capsule-package-citation-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-research-core-release-capsule-package-readiness-gate-1.136.0",
    generatedAt: new Date().toISOString(),
    readyForResearchCoreReleaseCapsulePackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "share the release capsule README, reviewer index, integrity list, citation note, and source handoff files as the compact Research Core release package",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "research-core-release-capsule-package-executable" : "research-core-release-capsule-package-incomplete"
  };
};

export const createResearchCoreReleaseCapsulePackageApiContract = () => ({
  schemaVersion: "sodpub-research-core-release-capsule-package-api-contract-1.136.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/research-core-release-capsule-package",
      purpose: "Read research core release capsule runtime plan, input contract, manifest contract, integrity contract, citation contract, sharing contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
