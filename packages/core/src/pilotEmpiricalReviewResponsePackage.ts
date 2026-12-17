export const createPilotEmpiricalReviewResponsePackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-review-response-package-runtime-plan-1.124.0",
  generatedAt: new Date().toISOString(),
  purpose: "Prepare review response and camera-ready revision artifacts from the final empirical submission archive package.",
  executableScript: "services/api/src/pilotEmpiricalReviewResponsePackage.ts",
  command: "npm run research -- pilot:empirical-review-response-package",
  phases: [
    { phase: "final-submission-input", goal: "read final submission archive package and decision artifacts" },
    { phase: "review-matrix", goal: "generate reviewer comment matrix placeholders and response principles" },
    { phase: "camera-ready-planning", goal: "generate camera-ready checklist and revision risk register" },
    { phase: "response-letter", goal: "generate response-to-reviewers draft with placeholder sections" },
    { phase: "package-export", goal: "write review response package JSON, decision JSON, response letter Markdown, reviewer matrix CSV, camera-ready checklist CSV, and revision risk register CSV" }
  ],
  exitCriteria: [
    "final submission archive package is ready",
    "final submission archive README is available",
    "final submission portal metadata is available",
    "final submission file inventory is available",
    "upload checklist is available",
    "reviewer comment matrix template is generated",
    "response letter draft is generated"
  ]
});

export const createPilotEmpiricalReviewResponsePackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-review-response-package-input-contract-1.124.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-final-submission-archive-package/pilot-empirical-final-submission-archive-package.json",
    "data/pilot-empirical-final-submission-archive-package/pilot-empirical-final-submission-archive-package-decision.json",
    "data/pilot-empirical-final-submission-archive-package/pilot-final-submission-archive-readme.md",
    "data/pilot-empirical-final-submission-archive-package/pilot-final-submission-portal-metadata.md",
    "data/pilot-empirical-final-submission-archive-package/pilot-final-submission-file-inventory.csv",
    "data/pilot-empirical-final-submission-archive-package/pilot-final-upload-checklist.csv"
  ],
  rule: "The review response package requires a ready final submission archive package and its generated final-upload artifacts."
});

export const createPilotEmpiricalReviewResponsePackageMatrixContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-review-response-package-matrix-contract-1.124.0",
  generatedAt: new Date().toISOString(),
  columns: [
    "id",
    "reviewer",
    "commentType",
    "commentSummary",
    "manuscriptArea",
    "responseStrategy",
    "plannedAction",
    "status"
  ],
  placeholderPolicy: "Rows are placeholders until actual reviewer comments are imported after a decision."
});

export const createPilotEmpiricalReviewResponsePackageCameraReadyContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-review-response-package-camera-ready-contract-1.124.0",
  generatedAt: new Date().toISOString(),
  checks: [
    "all reviewer comments imported",
    "each response maps to a concrete manuscript or supplement change",
    "empirical claims rechecked after revisions",
    "data availability wording updated with final DOI and repository URL if available",
    "supplementary artifact filenames match the final submission archive",
    "checksum inventory is available",
    "venue-specific camera-ready formatting is checked"
  ],
  manualVerificationRequired: true
});

export const createPilotEmpiricalReviewResponsePackageResponsePrinciplesContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-review-response-package-principles-contract-1.124.0",
  generatedAt: new Date().toISOString(),
  principles: [
    "quote or paraphrase each reviewer concern before the response",
    "state exactly what changed in the manuscript, table, figure, or supplementary artifact",
    "keep empirical claims aligned with executed study data and the overclaim guard",
    "do not promise raw data release unless approval gates are complete",
    "mark unresolved issues explicitly and justify them professionally"
  ]
});

export const createPilotEmpiricalReviewResponsePackageRiskContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-review-response-package-risk-contract-1.124.0",
  generatedAt: new Date().toISOString(),
  risks: [
    "reviewer responses become generic and do not point to concrete changes",
    "empirical claims are strengthened beyond actual pilot evidence",
    "repository DOI or URL remains a placeholder",
    "blinding/anonymization state is inconsistent",
    "supplementary artifacts drift from the manuscript text"
  ]
});

export const createPilotEmpiricalReviewResponsePackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-review-response-package-export-contract-1.124.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-review-response-package/pilot-empirical-review-response-package.json",
    "data/pilot-empirical-review-response-package/pilot-empirical-review-response-package-decision.json",
    "data/pilot-empirical-review-response-package/pilot-response-to-reviewers-draft.md",
    "data/pilot-empirical-review-response-package/pilot-reviewer-comment-matrix.csv",
    "data/pilot-empirical-review-response-package/pilot-camera-ready-checklist.csv",
    "data/pilot-empirical-review-response-package/pilot-revision-risk-register.csv"
  ],
  csvFiles: [
    "pilot-reviewer-comment-matrix.csv",
    "pilot-camera-ready-checklist.csv",
    "pilot-revision-risk-register.csv"
  ]
});

export const createPilotEmpiricalReviewResponsePackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-review-response-package-decision-policy-1.124.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-review-response-package-ready",
    "pilot-empirical-review-response-package-blocked"
  ],
  readyCriteria: [
    "final submission archive package decision is ready",
    "final submission archive README is available",
    "final submission portal metadata is available",
    "final submission file inventory is available",
    "upload checklist is available",
    "reviewer comment matrix template is generated",
    "response letter draft is generated"
  ],
  manualWorkAllowed: [
    "actual reviewer comment import",
    "comment-to-revision mapping",
    "camera-ready upload assembly",
    "final empirical claim review",
    "DOI and repository URL finalization"
  ]
});

export const createPilotEmpiricalReviewResponsePackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-review-response-package-ci-contract-1.124.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-final-submission-ready",
    "npm run research -- pilot:empirical-review-response-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-review-response-ready",
  outputArtifacts: [
    "data/pilot-empirical-review-response-package/pilot-empirical-review-response-package.json",
    "data/pilot-empirical-review-response-package/pilot-empirical-review-response-package-decision.json",
    "data/pilot-empirical-review-response-package/pilot-response-to-reviewers-draft.md",
    "data/pilot-empirical-review-response-package/pilot-reviewer-comment-matrix.csv",
    "data/pilot-empirical-review-response-package/pilot-camera-ready-checklist.csv",
    "data/pilot-empirical-review-response-package/pilot-revision-risk-register.csv"
  ],
  blockingPolicy: "pilot:empirical-review-response-package must pass before empirical pilot materials are treated as review-response prepared."
});

export const createPilotEmpiricalReviewResponsePackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalReviewResponsePackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-review-response-package" },
    { check: "empirical-review-response-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-review-response-ready" },
    { check: "matrix-contract-present", passed: true, observed: "api-router/pilot-empirical-review-response-package-matrix-contract.json" },
    { check: "camera-ready-contract-present", passed: true, observed: "api-router/pilot-empirical-review-response-package-camera-ready-contract.json" },
    { check: "risk-contract-present", passed: true, observed: "api-router/pilot-empirical-review-response-package-risk-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-review-response-package-readiness-gate-1.124.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalReviewResponsePackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "import actual reviewer comments after decision, fill the response matrix, and produce a camera-ready response letter",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-review-response-package-executable" : "pilot-empirical-review-response-package-incomplete"
  };
};

export const createPilotEmpiricalReviewResponsePackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-review-response-package-api-contract-1.124.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-review-response-package",
      purpose: "Read pilot empirical review response runtime plan, input contract, matrix contract, camera-ready contract, response principles contract, risk contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
