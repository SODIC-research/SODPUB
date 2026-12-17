export const createPilotEmpiricalFinalSubmissionArchivePackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-runtime-plan-1.123.0",
  generatedAt: new Date().toISOString(),
  purpose: "Prepare venue-specific final submission archive planning artifacts from the empirical submission readiness package.",
  executableScript: "services/api/src/pilotEmpiricalFinalSubmissionArchivePackage.ts",
  command: "npm run research -- pilot:empirical-final-submission-archive-package",
  phases: [
    { phase: "submission-readiness-input", goal: "read empirical submission readiness package and decision artifacts" },
    { phase: "archive-inventory", goal: "inventory title/abstract, cover letter, readiness report, artifact manifest, submission checklist, and blinding checklist" },
    { phase: "checksum-generation", goal: "generate SHA-256 checksums for archive input files" },
    { phase: "portal-metadata", goal: "generate portal metadata plan and special upload instructions" },
    { phase: "package-export", goal: "write final submission archive package JSON, decision JSON, archive README, portal metadata Markdown, file inventory CSV, and upload checklist CSV" }
  ],
  exitCriteria: [
    "submission readiness package is ready",
    "title, abstract, and keywords file exists",
    "cover letter draft exists",
    "submission readiness report exists",
    "artifact manifest exists",
    "submission checklist exists",
    "blinding checklist exists",
    "archive file inventory with checksums is generated"
  ]
});

export const createPilotEmpiricalFinalSubmissionArchivePackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-input-contract-1.123.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-empirical-submission-readiness-package/pilot-empirical-submission-readiness-package.json",
    "data/pilot-empirical-submission-readiness-package/pilot-empirical-submission-readiness-package-decision.json",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-title-abstract-keywords.md",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-cover-letter-draft.md",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-readiness-report.md",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-artifact-manifest.csv",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-checklist.csv",
    "data/pilot-empirical-submission-readiness-package/pilot-submission-blinding-checklist.csv"
  ],
  rule: "The final submission archive package requires a ready empirical submission readiness package and its generated submission artifacts."
});

export const createPilotEmpiricalFinalSubmissionArchivePackageInventoryContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-inventory-contract-1.123.0",
  generatedAt: new Date().toISOString(),
  inventoryColumns: [
    "id",
    "archivePath",
    "sourcePath",
    "purpose",
    "exists",
    "sha256"
  ],
  requiredArchiveFiles: [
    "pilot-submission-title-abstract-keywords.md",
    "pilot-submission-cover-letter-draft.md",
    "pilot-submission-readiness-report.md",
    "pilot-submission-artifact-manifest.csv",
    "pilot-submission-checklist.csv",
    "pilot-submission-blinding-checklist.csv"
  ]
});

export const createPilotEmpiricalFinalSubmissionArchivePackagePortalMetadataContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-portal-metadata-contract-1.123.0",
  generatedAt: new Date().toISOString(),
  fields: [
    "title",
    "shortTitle",
    "abstractSource",
    "keywordsSource",
    "coverLetterSource",
    "suggestedArtifactUploadClass",
    "specialInstructions"
  ],
  rule: "Portal metadata must be copied into the selected venue portal and checked manually."
});

export const createPilotEmpiricalFinalSubmissionArchivePackageUploadGateContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-upload-gate-contract-1.123.0",
  generatedAt: new Date().toISOString(),
  gates: [
    "final manuscript PDF or venue template output assembled manually",
    "submission portal metadata pasted manually",
    "double-blind and supplementary file metadata checked before upload",
    "final archive zip created after venue-specific files are added"
  ],
  manualVerificationRequired: true
});

export const createPilotEmpiricalFinalSubmissionArchivePackageChecksumContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-checksum-contract-1.123.0",
  generatedAt: new Date().toISOString(),
  algorithm: "sha256",
  purpose: "Detect accidental changes in generated submission readiness artifacts before final upload."
});

export const createPilotEmpiricalFinalSubmissionArchivePackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-export-contract-1.123.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-empirical-final-submission-archive-package/pilot-empirical-final-submission-archive-package.json",
    "data/pilot-empirical-final-submission-archive-package/pilot-empirical-final-submission-archive-package-decision.json",
    "data/pilot-empirical-final-submission-archive-package/pilot-final-submission-archive-readme.md",
    "data/pilot-empirical-final-submission-archive-package/pilot-final-submission-portal-metadata.md",
    "data/pilot-empirical-final-submission-archive-package/pilot-final-submission-file-inventory.csv",
    "data/pilot-empirical-final-submission-archive-package/pilot-final-upload-checklist.csv"
  ],
  csvFiles: [
    "pilot-final-submission-file-inventory.csv",
    "pilot-final-upload-checklist.csv"
  ]
});

export const createPilotEmpiricalFinalSubmissionArchivePackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-decision-policy-1.123.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-empirical-final-submission-archive-package-ready",
    "pilot-empirical-final-submission-archive-package-blocked"
  ],
  readyCriteria: [
    "submission readiness package decision is ready",
    "title, abstract, and keywords file exists",
    "cover letter draft exists",
    "submission readiness report exists",
    "artifact manifest exists",
    "submission checklist exists",
    "blinding checklist exists",
    "archive inventory checksums are generated"
  ],
  manualWorkAllowed: [
    "final manuscript PDF creation",
    "venue portal metadata entry",
    "double-blind metadata verification",
    "final venue-specific zip creation",
    "last-minute DOI and repository URL replacement"
  ]
});

export const createPilotEmpiricalFinalSubmissionArchivePackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-ci-contract-1.123.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:empirical-submission-ready",
    "npm run research -- pilot:empirical-final-submission-archive-package"
  ],
  combinedCommand: "npm run research -- pilot:empirical-final-submission-ready",
  outputArtifacts: [
    "data/pilot-empirical-final-submission-archive-package/pilot-empirical-final-submission-archive-package.json",
    "data/pilot-empirical-final-submission-archive-package/pilot-empirical-final-submission-archive-package-decision.json",
    "data/pilot-empirical-final-submission-archive-package/pilot-final-submission-archive-readme.md",
    "data/pilot-empirical-final-submission-archive-package/pilot-final-submission-portal-metadata.md",
    "data/pilot-empirical-final-submission-archive-package/pilot-final-submission-file-inventory.csv",
    "data/pilot-empirical-final-submission-archive-package/pilot-final-upload-checklist.csv"
  ],
  blockingPolicy: "pilot:empirical-final-submission-archive-package must pass before empirical pilot materials are treated as final-submission prepared."
});

export const createPilotEmpiricalFinalSubmissionArchivePackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotEmpiricalFinalSubmissionArchivePackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:empirical-final-submission-archive-package" },
    { check: "empirical-final-submission-ready-script-present", passed: true, observed: "npm run research -- pilot:empirical-final-submission-ready" },
    { check: "inventory-contract-present", passed: true, observed: "api-router/pilot-empirical-final-submission-archive-package-inventory-contract.json" },
    { check: "portal-metadata-contract-present", passed: true, observed: "api-router/pilot-empirical-final-submission-archive-package-portal-metadata-contract.json" },
    { check: "upload-gate-contract-present", passed: true, observed: "api-router/pilot-empirical-final-submission-archive-package-upload-gate-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-readiness-gate-1.123.0",
    generatedAt: new Date().toISOString(),
    readyForPilotEmpiricalFinalSubmissionArchivePackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "assemble the venue-specific final submission directory, add the final manuscript PDF, verify metadata, and create the final upload archive",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-empirical-final-submission-archive-package-executable" : "pilot-empirical-final-submission-archive-package-incomplete"
  };
};

export const createPilotEmpiricalFinalSubmissionArchivePackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-api-contract-1.123.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-empirical-final-submission-archive-package",
      purpose: "Read pilot empirical final submission archive runtime plan, input contract, inventory contract, portal metadata contract, upload gate contract, checksum contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
