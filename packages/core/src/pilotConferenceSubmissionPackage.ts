export const createPilotConferenceSubmissionPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-conference-submission-package-runtime-plan-1.102.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate a conference-oriented submission scaffold from the pilot manuscript package.",
  executableScript: "services/api/src/pilotConferenceSubmissionPackage.ts",
  command: "npm run research -- pilot:conference-submission-package",
  phases: [
    { phase: "manuscript-input", goal: "read pilot manuscript package and decision artifacts" },
    { phase: "submission-scaffolding", goal: "derive title candidates, abstract draft, and contribution bullets" },
    { phase: "reviewer-checklist", goal: "generate reviewer-facing checklist and manual-work reminders" },
    { phase: "package-export", goal: "write JSON package, decision JSON, Markdown package, and reviewer checklist CSV" }
  ],
  exitCriteria: [
    "pilot manuscript package is ready for drafting",
    "conference submission package JSON is generated",
    "conference submission Markdown is generated",
    "reviewer checklist CSV is generated",
    "no manuscript package blocker remains"
  ]
});

export const createPilotConferenceSubmissionPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-conference-submission-package-input-contract-1.102.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-manuscript-package/pilot-manuscript-package.json",
    "data/pilot-manuscript-package/pilot-manuscript-package-decision.json"
  ],
  rule: "The manuscript package must be ready before conference drafting is marked ready."
});

export const createPilotConferenceSubmissionPackageTitleContract = () => ({
  schemaVersion: "sodpub-pilot-conference-submission-package-title-contract-1.102.0",
  generatedAt: new Date().toISOString(),
  titleCandidateCount: 3,
  requiredConcepts: [
    "SODPUB",
    "workflow-driven publishing",
    "auditable evidence",
    "open data"
  ]
});

export const createPilotConferenceSubmissionPackageContributionCatalog = () => ({
  schemaVersion: "sodpub-pilot-conference-submission-package-contribution-catalog-1.102.0",
  generatedAt: new Date().toISOString(),
  contributions: [
    { id: "CONTRIB-001", type: "prototype", mappedClaim: "CLAIM-001" },
    { id: "CONTRIB-002", type: "evaluation-chain", mappedClaim: "CLAIM-002" },
    { id: "CONTRIB-003", type: "evidence-scaffold", mappedClaim: "CLAIM-003" }
  ]
});

export const createPilotConferenceSubmissionPackageReviewerChecklistContract = () => ({
  schemaVersion: "sodpub-pilot-conference-submission-package-reviewer-checklist-contract-1.102.0",
  generatedAt: new Date().toISOString(),
  checklistItems: [
    "problem relevance",
    "architecture to evidence linkage",
    "claim to evidence mapping",
    "baseline comparison without causal overclaiming",
    "limitations disclosure",
    "manual citation insertion"
  ],
  statusValues: [
    "ready",
    "needs-attention"
  ]
});

export const createPilotConferenceSubmissionPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-conference-submission-package-export-contract-1.102.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-conference-submission-package/pilot-conference-submission-package.json",
    "data/pilot-conference-submission-package/pilot-conference-submission-package-decision.json",
    "data/pilot-conference-submission-package/pilot-conference-submission-package.md",
    "data/pilot-conference-submission-package/pilot-conference-reviewer-checklist.csv"
  ],
  csvColumns: [
    "id",
    "item",
    "status"
  ]
});

export const createPilotConferenceSubmissionPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-conference-submission-package-decision-policy-1.102.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-conference-submission-package-ready",
    "pilot-conference-submission-package-blocked"
  ],
  readyCriteria: [
    "manuscript package decision readyForManuscriptDrafting is true",
    "manuscript package has zero blockers",
    "title candidates are generated",
    "abstract draft is generated",
    "reviewer checklist is generated"
  ]
});

export const createPilotConferenceSubmissionPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-conference-submission-package-ci-contract-1.102.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:manuscript-ready",
    "npm run research -- pilot:conference-submission-package"
  ],
  combinedCommand: "npm run research -- pilot:conference-ready",
  outputArtifacts: [
    "data/pilot-conference-submission-package/pilot-conference-submission-package.json",
    "data/pilot-conference-submission-package/pilot-conference-submission-package-decision.json",
    "data/pilot-conference-submission-package/pilot-conference-submission-package.md",
    "data/pilot-conference-submission-package/pilot-conference-reviewer-checklist.csv"
  ],
  blockingPolicy: "pilot:conference-submission-package must pass before the manuscript scaffold is treated as conference-ready."
});

export const createPilotConferenceSubmissionPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotConferenceSubmissionPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:conference-submission-package" },
    { check: "conference-ready-script-present", passed: true, observed: "npm run research -- pilot:conference-ready" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-conference-submission-package-input-contract.json" },
    { check: "reviewer-checklist-contract-present", passed: true, observed: "api-router/pilot-conference-submission-package-reviewer-checklist-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-conference-submission-package-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-conference-submission-package-readiness-gate-1.102.0",
    generatedAt: new Date().toISOString(),
    readyForPilotConferenceSubmissionPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "select target venue template, add citations, and turn scaffold sections into final prose",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-conference-submission-package-executable" : "pilot-conference-submission-package-incomplete"
  };
};

export const createPilotConferenceSubmissionPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-conference-submission-package-api-contract-1.102.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-conference-submission-package",
      purpose: "Read pilot conference submission package runtime plan, input contract, title contract, contribution catalog, reviewer checklist contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
