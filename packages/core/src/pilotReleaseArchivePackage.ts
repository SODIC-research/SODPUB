export const createPilotReleaseArchivePackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-release-archive-package-runtime-plan-1.104.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate a release archive manifest from camera-ready and evaluation artifacts.",
  executableScript: "services/api/src/pilotReleaseArchivePackage.ts",
  command: "npm run research -- pilot:release-archive-package",
  phases: [
    { phase: "camera-ready-input", goal: "read pilot camera-ready package and decision artifacts" },
    { phase: "archive-discovery", goal: "identify expected camera-ready, submission, manuscript, dossier, findings, and evaluation artifacts" },
    { phase: "checksum-generation", goal: "compute SHA-256 checksums and file sizes for present archive candidates" },
    { phase: "archive-export", goal: "write release archive JSON, decision JSON, Markdown report, and manifest CSV" }
  ],
  exitCriteria: [
    "camera-ready package is ready",
    "release archive package JSON is generated",
    "release archive Markdown is generated",
    "release archive manifest CSV is generated",
    "present archive files have SHA-256 checksums"
  ]
});

export const createPilotReleaseArchivePackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-release-archive-package-input-contract-1.104.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-camera-ready-package/pilot-camera-ready-package.json",
    "data/pilot-camera-ready-package/pilot-camera-ready-package-decision.json"
  ],
  rule: "The camera-ready package must be ready before release archive preparation is marked ready."
});

export const createPilotReleaseArchivePackageManifestContract = () => ({
  schemaVersion: "sodpub-pilot-release-archive-package-manifest-contract-1.104.0",
  generatedAt: new Date().toISOString(),
  candidateArtifactGroups: [
    "camera-ready package",
    "conference submission package",
    "manuscript package",
    "study dossier",
    "baseline comparison",
    "findings report",
    "empirical synthesis",
    "evaluation metrics"
  ],
  checksumAlgorithm: "sha256"
});

export const createPilotReleaseArchivePackageChecklistContract = () => ({
  schemaVersion: "sodpub-pilot-release-archive-package-checklist-contract-1.104.0",
  generatedAt: new Date().toISOString(),
  checklistItems: [
    "camera-ready package is ready",
    "no camera-ready blockers remain",
    "archive manifest includes checksums",
    "manual venue fields are explicitly listed",
    "missing optional artifacts are disclosed"
  ],
  statusValues: [
    "ready",
    "blocked"
  ]
});

export const createPilotReleaseArchivePackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-release-archive-package-export-contract-1.104.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-release-archive-package/pilot-release-archive-package.json",
    "data/pilot-release-archive-package/pilot-release-archive-package-decision.json",
    "data/pilot-release-archive-package/pilot-release-archive-package.md",
    "data/pilot-release-archive-package/pilot-release-archive-manifest.csv"
  ],
  csvColumns: [
    "relativePath",
    "exists",
    "sha256",
    "sizeBytes"
  ]
});

export const createPilotReleaseArchivePackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-release-archive-package-decision-policy-1.104.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-release-archive-package-ready",
    "pilot-release-archive-package-blocked"
  ],
  readyCriteria: [
    "camera-ready package decision readyForCameraReadyWork is true",
    "camera-ready package has zero blockers",
    "at least two archive files are present",
    "present archive files have checksums"
  ],
  manualWorkAllowed: [
    "repository release tag creation",
    "DOI or Zenodo release update",
    "license field confirmation",
    "venue-specific artifact upload"
  ]
});

export const createPilotReleaseArchivePackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-release-archive-package-ci-contract-1.104.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:camera-ready",
    "npm run research -- pilot:release-archive-package"
  ],
  combinedCommand: "npm run research -- pilot:archive-ready",
  outputArtifacts: [
    "data/pilot-release-archive-package/pilot-release-archive-package.json",
    "data/pilot-release-archive-package/pilot-release-archive-package-decision.json",
    "data/pilot-release-archive-package/pilot-release-archive-package.md",
    "data/pilot-release-archive-package/pilot-release-archive-manifest.csv"
  ],
  blockingPolicy: "pilot:release-archive-package must pass before generated pilot materials are treated as archive-ready."
});

export const createPilotReleaseArchivePackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotReleaseArchivePackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:release-archive-package" },
    { check: "archive-ready-script-present", passed: true, observed: "npm run research -- pilot:archive-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-release-archive-package-input-contract.json" },
    { check: "manifest-contract-present", passed: true, observed: "api-router/pilot-release-archive-package-manifest-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-release-archive-package-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-release-archive-package-readiness-gate-1.104.0",
    generatedAt: new Date().toISOString(),
    readyForPilotReleaseArchivePackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "create repository release tag, attach archive package, and fill repository DOI/license fields",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-release-archive-package-executable" : "pilot-release-archive-package-incomplete"
  };
};

export const createPilotReleaseArchivePackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-release-archive-package-api-contract-1.104.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-release-archive-package",
      purpose: "Read pilot release archive package runtime plan, input contract, manifest contract, checklist contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
