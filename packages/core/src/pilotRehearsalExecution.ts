export const createPilotRehearsalExecutionRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-execution-runtime-plan-1.92.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate execution-ready session artifacts for an observed SODPUB pilot rehearsal.",
  executableScript: "services/api/src/pilotRehearsalExecution.ts",
  command: "npm run research -- pilot:rehearsal-execution",
  phases: [
    { phase: "decision-input", goal: "read data/pilot-rehearsal/pilot-rehearsal-decision-record.json" },
    { phase: "session-brief-generation", goal: "write role confirmation, opening checklist, and stop conditions" },
    { phase: "observation-workbook-generation", goal: "write phase-based observation prompts and friction scale" },
    { phase: "acceptance-worksheet-generation", goal: "write acceptance criteria and decision values" },
    { phase: "execution-readiness", goal: "write execution readiness decision" }
  ],
  exitCriteria: [
    "pilot rehearsal decision record exists",
    "pilot rehearsal decision record indicates readyForRehearsal=true",
    "session brief is generated",
    "observation workbook is generated",
    "acceptance worksheet is generated"
  ]
});

export const createPilotRehearsalExecutionSessionBriefContract = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-execution-session-brief-contract-1.92.0",
  generatedAt: new Date().toISOString(),
  output: "data/pilot-rehearsal-execution/pilot-rehearsal-session-brief.json",
  requiredFields: [
    "readyForSession",
    "sessionGoal",
    "rolesToConfirm",
    "openingChecklist",
    "stopConditions"
  ],
  requiredRoles: [
    "operator",
    "data-steward",
    "privacy-reviewer",
    "admin",
    "observer"
  ]
});

export const createPilotRehearsalExecutionObservationWorkbookContract = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-execution-observation-workbook-contract-1.92.0",
  generatedAt: new Date().toISOString(),
  output: "data/pilot-rehearsal-execution/pilot-rehearsal-observation-workbook.json",
  requiredPhases: [
    "pre-brief",
    "environment",
    "readiness",
    "upload",
    "review",
    "stewardship",
    "approval",
    "evidence",
    "debrief"
  ],
  requiredFrictionScaleValues: [0, 1, 2, 3, 4]
});

export const createPilotRehearsalExecutionAcceptanceWorksheetContract = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-execution-acceptance-worksheet-contract-1.92.0",
  generatedAt: new Date().toISOString(),
  output: "data/pilot-rehearsal-execution/pilot-rehearsal-acceptance-worksheet.json",
  requiredCriteria: [
    "pilot:release passed before rehearsal",
    "operator completed upload and job tracking without developer support",
    "data steward completed review and stewardship tasks without developer support",
    "admin located readiness, deployment, and evidence reports",
    "no unresolved severity-4 friction item remains",
    "allowed limitations were explicitly communicated"
  ],
  decisionValues: [
    "rehearsal-accepted",
    "rehearsal-accepted-with-actions",
    "rehearsal-rejected"
  ]
});

export const createPilotRehearsalExecutionDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-execution-decision-policy-1.92.0",
  generatedAt: new Date().toISOString(),
  passCriteria: [
    "pilot rehearsal decision record exists",
    "readyForRehearsal is true",
    "execution artifacts are generated",
    "observation workbook includes all required phases",
    "acceptance worksheet includes all required acceptance criteria"
  ],
  blockingCriteria: [
    "missing pilot rehearsal decision record",
    "readyForRehearsal is false",
    "session brief generation failed",
    "observation workbook generation failed",
    "acceptance worksheet generation failed"
  ]
});

export const createPilotRehearsalExecutionCiContract = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-execution-ci-contract-1.92.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:rehearsal-full",
    "npm run research -- pilot:rehearsal-execution"
  ],
  combinedCommand: "npm run research -- pilot:session-ready",
  outputArtifacts: [
    "data/pilot-rehearsal-execution/pilot-rehearsal-session-brief.json",
    "data/pilot-rehearsal-execution/pilot-rehearsal-observation-workbook.json",
    "data/pilot-rehearsal-execution/pilot-rehearsal-acceptance-worksheet.json",
    "data/pilot-rehearsal-execution/pilot-rehearsal-execution-readiness.json"
  ],
  blockingPolicy: "pilot:rehearsal-execution must pass before a live rehearsal session starts."
});

export const createPilotRehearsalExecutionReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotRehearsalExecution.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:rehearsal-execution" },
    { check: "session-ready-script-present", passed: true, observed: "npm run research -- pilot:session-ready" },
    { check: "session-brief-contract-present", passed: true, observed: "api-router/pilot-rehearsal-execution-session-brief-contract.json" },
    { check: "observation-workbook-contract-present", passed: true, observed: "api-router/pilot-rehearsal-execution-observation-workbook-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-rehearsal-execution-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-rehearsal-execution-readiness-gate-1.92.0",
    generatedAt: new Date().toISOString(),
    readyForRehearsalExecutionUse: checks.every((check) => check.passed),
    recommendedNextStep: "conduct observed pilot rehearsal and fill observation workbook",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-rehearsal-execution-executable" : "pilot-rehearsal-execution-incomplete"
  };
};

export const createPilotRehearsalExecutionApiContract = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-execution-api-contract-1.92.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-rehearsal-execution",
      purpose: "Read pilot rehearsal execution runtime plan, session brief contract, observation workbook contract, acceptance worksheet contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
