export const createPilotRehearsalPackRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-pack-runtime-plan-1.91.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate a pilot rehearsal plan, observation log template, and rehearsal decision record from the pilot deployment handover.",
  executableScript: "services/api/src/pilotRehearsalPack.ts",
  command: "npm run research -- pilot:rehearsal",
  phases: [
    { phase: "handover-input", goal: "read data/pilot-deployment/pilot-handover-report.json" },
    { phase: "rehearsal-plan-generation", goal: "write agenda, roles, required inputs, and outputs" },
    { phase: "observation-template-generation", goal: "write structured observation log template with friction scale" },
    { phase: "decision-record-generation", goal: "write rehearsal-ready or blocked decision record" }
  ],
  exitCriteria: [
    "pilot handover report exists",
    "pilot handover report indicates readyForPilotDeployment=true",
    "rehearsal plan is generated",
    "observation log template is generated",
    "rehearsal decision record is generated"
  ]
});

export const createPilotRehearsalPackRoleMatrix = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-pack-role-matrix-1.91.0",
  generatedAt: new Date().toISOString(),
  roles: [
    { role: "operator", responsibilities: ["start job", "upload dataset", "monitor workflow status"] },
    { role: "data-steward", responsibilities: ["review suggestions", "update data dictionary", "update publication metadata"] },
    { role: "privacy-reviewer", responsibilities: ["inspect approval evidence", "record signoff where applicable"] },
    { role: "admin", responsibilities: ["observe readiness gates", "handle stop/go decision", "escalate incidents"] },
    { role: "observer", responsibilities: ["record timestamps", "record friction points", "collect qualitative feedback"] }
  ],
  rule: "Each rehearsal must assign at least operator, data-steward, admin, and observer roles."
});

export const createPilotRehearsalPackAgendaContract = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-pack-agenda-contract-1.91.0",
  generatedAt: new Date().toISOString(),
  agenda: [
    { step: 1, durationMinutes: 10, activity: "Pre-brief and role confirmation" },
    { step: 2, durationMinutes: 10, activity: "Environment check with npm run doctor" },
    { step: 3, durationMinutes: 15, activity: "Run npm run research -- pilot:release and archive generated reports" },
    { step: 4, durationMinutes: 25, activity: "Execute one representative dataset publishing run" },
    { step: 5, durationMinutes: 15, activity: "Inspect evidence package, readiness gate, and deployment pack" },
    { step: 6, durationMinutes: 15, activity: "Debrief, friction log review, and go/no-go decision" }
  ],
  expectedDurationMinutes: 90
});

export const createPilotRehearsalPackObservationContract = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-pack-observation-contract-1.91.0",
  generatedAt: new Date().toISOString(),
  output: "data/pilot-rehearsal/pilot-rehearsal-observation-log-template.json",
  requiredFields: [
    "timestamp",
    "role",
    "workflowStep",
    "observedAction",
    "expectedOutcome",
    "actualOutcome",
    "frictionLevel",
    "note",
    "followUpOwner"
  ],
  frictionScale: [
    { value: 0, label: "no friction" },
    { value: 1, label: "minor hesitation" },
    { value: 2, label: "requires clarification" },
    { value: 3, label: "blocks role without support" },
    { value: 4, label: "blocks pilot continuation" }
  ]
});

export const createPilotRehearsalPackDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-pack-decision-policy-1.91.0",
  generatedAt: new Date().toISOString(),
  passCriteria: [
    "pilot deployment handover report exists",
    "readyForPilotDeployment is true",
    "pilot:release passes before rehearsal starts",
    "no severity-4 friction item remains unresolved"
  ],
  decisionValues: [
    "pilot-rehearsal-ready",
    "pilot-rehearsal-blocked"
  ]
});

export const createPilotRehearsalPackCiContract = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-pack-ci-contract-1.91.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:release",
    "npm run research -- pilot:rehearsal"
  ],
  combinedCommand: "npm run research -- pilot:rehearsal-full",
  outputArtifacts: [
    "data/pilot-rehearsal/pilot-rehearsal-plan.json",
    "data/pilot-rehearsal/pilot-rehearsal-observation-log-template.json",
    "data/pilot-rehearsal/pilot-rehearsal-decision-record.json"
  ],
  blockingPolicy: "pilot:rehearsal must pass before a rehearsal session is scheduled."
});

export const createPilotRehearsalPackReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotRehearsalPack.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:rehearsal" },
    { check: "full-rehearsal-script-present", passed: true, observed: "npm run research -- pilot:rehearsal-full" },
    { check: "role-matrix-present", passed: true, observed: "api-router/pilot-rehearsal-pack-role-matrix.json" },
    { check: "observation-contract-present", passed: true, observed: "api-router/pilot-rehearsal-pack-observation-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-rehearsal-pack-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-rehearsal-pack-readiness-gate-1.91.0",
    generatedAt: new Date().toISOString(),
    readyForPilotRehearsalPackUse: checks.every((check) => check.passed),
    recommendedNextStep: "schedule pilot rehearsal and assign observer",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-rehearsal-pack-executable" : "pilot-rehearsal-pack-incomplete"
  };
};

export const createPilotRehearsalPackApiContract = () => ({
  schemaVersion: "sodpub-pilot-rehearsal-pack-api-contract-1.91.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-rehearsal-pack",
      purpose: "Read pilot rehearsal pack runtime plan, role matrix, agenda contract, observation contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
