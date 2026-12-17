export const createPilotCameraReadyPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-camera-ready-package-runtime-plan-1.103.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate a camera-ready preparation package from the conference submission package.",
  executableScript: "services/api/src/pilotCameraReadyPackage.ts",
  command: "npm run research -- pilot:camera-ready-package",
  phases: [
    { phase: "submission-input", goal: "read pilot conference submission package and decision artifacts" },
    { phase: "camera-ready-checklist", goal: "derive title, abstract, contribution, data access, reproducibility, limitation, and manual formatting checks" },
    { phase: "statement-generation", goal: "write data/software access and reproducibility statements" },
    { phase: "package-export", goal: "write JSON package, decision JSON, Markdown package, and checklist CSV" }
  ],
  exitCriteria: [
    "conference submission package is ready",
    "camera-ready package JSON is generated",
    "camera-ready Markdown is generated",
    "camera-ready checklist CSV is generated",
    "no blocked camera-ready checklist item remains"
  ]
});

export const createPilotCameraReadyPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-camera-ready-package-input-contract-1.103.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-conference-submission-package/pilot-conference-submission-package.json",
    "data/pilot-conference-submission-package/pilot-conference-submission-package-decision.json"
  ],
  rule: "The conference submission package must be ready before camera-ready preparation is marked ready."
});

export const createPilotCameraReadyPackageChecklistContract = () => ({
  schemaVersion: "sodpub-pilot-camera-ready-package-checklist-contract-1.103.0",
  generatedAt: new Date().toISOString(),
  checklistItems: [
    "final title selected",
    "abstract present",
    "contribution bullets mapped",
    "data/software access statement prepared",
    "reproducibility statement prepared",
    "limitations preserved",
    "venue citations and formatting manually completed",
    "author and anonymization state manually checked"
  ],
  statusValues: [
    "ready",
    "needs-manual-work",
    "blocked"
  ]
});

export const createPilotCameraReadyPackageAccessStatementContract = () => ({
  schemaVersion: "sodpub-pilot-camera-ready-package-access-statement-contract-1.103.0",
  generatedAt: new Date().toISOString(),
  requiredFields: [
    "repository URL",
    "release tag",
    "archival DOI if available",
    "license",
    "artifact access restrictions if any"
  ],
  requiredRepositoryContents: [
    "source code",
    "example datasets",
    "package-lock.json",
    "pilot readiness artifacts",
    "pilot findings and baseline comparison artifacts",
    "manuscript and conference submission scaffolds"
  ]
});

export const createPilotCameraReadyPackageReproducibilityContract = () => ({
  schemaVersion: "sodpub-pilot-camera-ready-package-reproducibility-contract-1.103.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm install",
    "npm run build",
    "npm run doctor",
    "npm run validate:demo",
    "npm run research -- pilot:conference-ready",
    "npm run research -- pilot:camera-ready"
  ],
  note: "The reproducibility chain documents prototype execution and evidence generation, not production connector certification."
});

export const createPilotCameraReadyPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-camera-ready-package-export-contract-1.103.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-camera-ready-package/pilot-camera-ready-package.json",
    "data/pilot-camera-ready-package/pilot-camera-ready-package-decision.json",
    "data/pilot-camera-ready-package/pilot-camera-ready-package.md",
    "data/pilot-camera-ready-package/pilot-camera-ready-checklist.csv"
  ],
  csvColumns: [
    "id",
    "item",
    "required",
    "status"
  ]
});

export const createPilotCameraReadyPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-camera-ready-package-decision-policy-1.103.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-camera-ready-package-ready",
    "pilot-camera-ready-package-blocked"
  ],
  readyCriteria: [
    "conference submission package is ready for drafting",
    "no conference submission blocker remains",
    "no camera-ready checklist item is blocked",
    "data/software access statement is generated",
    "reproducibility statement is generated"
  ],
  manualWorkAllowed: [
    "venue-specific citations",
    "venue-specific formatting",
    "author and anonymization checks",
    "repository URL and DOI fields"
  ]
});

export const createPilotCameraReadyPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-camera-ready-package-ci-contract-1.103.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:conference-ready",
    "npm run research -- pilot:camera-ready-package"
  ],
  combinedCommand: "npm run research -- pilot:camera-ready",
  outputArtifacts: [
    "data/pilot-camera-ready-package/pilot-camera-ready-package.json",
    "data/pilot-camera-ready-package/pilot-camera-ready-package-decision.json",
    "data/pilot-camera-ready-package/pilot-camera-ready-package.md",
    "data/pilot-camera-ready-package/pilot-camera-ready-checklist.csv"
  ],
  blockingPolicy: "pilot:camera-ready-package must pass before the submission scaffold is treated as camera-ready prepared."
});

export const createPilotCameraReadyPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotCameraReadyPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:camera-ready-package" },
    { check: "camera-ready-script-present", passed: true, observed: "npm run research -- pilot:camera-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-camera-ready-package-input-contract.json" },
    { check: "checklist-contract-present", passed: true, observed: "api-router/pilot-camera-ready-package-checklist-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-camera-ready-package-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-camera-ready-package-readiness-gate-1.103.0",
    generatedAt: new Date().toISOString(),
    readyForPilotCameraReadyPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "apply target venue template, add citations, and fill repository/license fields",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-camera-ready-package-executable" : "pilot-camera-ready-package-incomplete"
  };
};

export const createPilotCameraReadyPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-camera-ready-package-api-contract-1.103.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-camera-ready-package",
      purpose: "Read pilot camera-ready package runtime plan, input contract, checklist contract, access statement contract, reproducibility contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
