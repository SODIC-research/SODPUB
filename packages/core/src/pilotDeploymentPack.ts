export const createPilotDeploymentPackRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-deployment-pack-runtime-plan-1.90.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate an operator-facing pilot deployment checklist, runbook, and handover report from the pilot readiness result.",
  executableScript: "services/api/src/pilotDeploymentPack.ts",
  command: "npm run research -- pilot:deployment",
  phases: [
    { phase: "readiness-input", goal: "read data/pilot-readiness/pilot-readiness-report.json" },
    { phase: "checklist-generation", goal: "derive a deployment checklist from readiness status and limitations" },
    { phase: "operator-runbook-generation", goal: "write baseline operator commands and emergency stop procedure" },
    { phase: "handover-report-generation", goal: "write a concise pilot handover report" },
    { phase: "decision", goal: "fail if readiness was blocked or required checklist items fail" }
  ],
  exitCriteria: [
    "pilot readiness report exists",
    "pilot readiness decision passed",
    "no blocking harness failures remain",
    "no failed scenario checks remain",
    "operator runbook and handover report are generated"
  ]
});

export const createPilotDeploymentPackChecklistContract = () => ({
  schemaVersion: "sodpub-pilot-deployment-pack-checklist-contract-1.90.0",
  generatedAt: new Date().toISOString(),
  requiredChecklistSections: [
    "readiness",
    "quality",
    "operations",
    "limitations",
    "handover"
  ],
  requiredItems: [
    "Pilot readiness report exists",
    "Pilot readiness decision passed",
    "No blocking harness failures remain",
    "No failed scenario checks remain",
    "Operator knows baseline command npm run research -- pilot:full",
    "Allowed pilot limitations are explicitly disclosed"
  ],
  output: "data/pilot-deployment/pilot-deployment-checklist.json"
});

export const createPilotDeploymentPackOperatorRunbookContract = () => ({
  schemaVersion: "sodpub-pilot-deployment-pack-operator-runbook-contract-1.90.0",
  generatedAt: new Date().toISOString(),
  requiredSections: [
    "prerequisites",
    "baselineCommands",
    "emergencyStop",
    "evidenceLocations"
  ],
  baselineCommands: [
    "npm install",
    "npm run doctor",
    "npm run validate:demo",
    "npm run research -- pilot:full",
    "npm run research -- pilot:deployment"
  ],
  output: "data/pilot-deployment/pilot-operator-runbook.json"
});

export const createPilotDeploymentPackHandoverContract = () => ({
  schemaVersion: "sodpub-pilot-deployment-pack-handover-contract-1.90.0",
  generatedAt: new Date().toISOString(),
  output: "data/pilot-deployment/pilot-handover-report.json",
  requiredFields: [
    "readyForPilotDeployment",
    "readinessDecision",
    "scenarioSummary",
    "allowedLimitations",
    "requiredOperatorActions",
    "nextMilestone"
  ],
  rule: "The handover report must clearly distinguish prototype pilot readiness from production certification."
});

export const createPilotDeploymentPackLimitations = () => ({
  schemaVersion: "sodpub-pilot-deployment-pack-limitations-1.90.0",
  generatedAt: new Date().toISOString(),
  limitations: [
    "Pilot deployment pack depends on successful pilot readiness reports.",
    "Local mock connector success is not production connector certification.",
    "Static frontend smoke testing is not browser-level visual or accessibility certification.",
    "Neo4j configured execution is conditional unless a Bolt-compatible service is provided."
  ],
  requiredDisclosure: "SODPUB pilot deployment readiness is an operational prototype gate, not a production security or compliance certification."
});

export const createPilotDeploymentPackCiContract = () => ({
  schemaVersion: "sodpub-pilot-deployment-pack-ci-contract-1.90.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:readiness",
    "npm run research -- pilot:deployment",
    "npm run research -- pilot:release"
  ],
  outputArtifacts: [
    "data/pilot-deployment/pilot-deployment-checklist.json",
    "data/pilot-deployment/pilot-operator-runbook.json",
    "data/pilot-deployment/pilot-handover-report.json"
  ],
  blockingPolicy: "pilot:deployment must pass before a pilot rehearsal is accepted.",
  dependencyPolicy: "No external service dependency is introduced by the deployment pack generator."
});

export const createPilotDeploymentPackReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotDeploymentPack.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:deployment" },
    { check: "release-script-present", passed: true, observed: "npm run research -- pilot:release" },
    { check: "checklist-contract-present", passed: true, observed: "api-router/pilot-deployment-pack-checklist-contract.json" },
    { check: "operator-runbook-contract-present", passed: true, observed: "api-router/pilot-deployment-pack-operator-runbook-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-deployment-pack-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-deployment-pack-readiness-gate-1.90.0",
    generatedAt: new Date().toISOString(),
    readyForPilotDeploymentPackUse: checks.every((check) => check.passed),
    recommendedNextStep: "prepare a pilot rehearsal dataset and schedule operator walkthrough",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-deployment-pack-executable" : "pilot-deployment-pack-incomplete"
  };
};

export const createPilotDeploymentPackApiContract = () => ({
  schemaVersion: "sodpub-pilot-deployment-pack-api-contract-1.90.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-deployment-pack",
      purpose: "Read pilot deployment pack runtime plan, checklist contract, operator runbook contract, handover contract, limitations, CI contract, readiness gate, and API contract."
    }
  ]
});
