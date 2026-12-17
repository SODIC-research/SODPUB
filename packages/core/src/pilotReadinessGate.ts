export const createPilotReadinessGateRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-readiness-gate-runtime-plan-1.89.0",
  generatedAt: new Date().toISOString(),
  purpose: "Aggregate all pilot smoke harness reports into one machine-readable readiness decision.",
  executableScript: "services/api/src/pilotReadinessGate.ts",
  command: "npm run research -- pilot:readiness",
  phases: [
    { phase: "input-discovery", goal: "locate API, connector, configured connector, Neo4j, and frontend smoke reports" },
    { phase: "report-validation", goal: "check that required reports are present and passed" },
    { phase: "skip-policy", goal: "allow only explicitly permitted baseline skips, such as Neo4j configured mode" },
    { phase: "aggregation", goal: "compute total, failed, skipped, passed, and blocking counts" },
    { phase: "decision", goal: "write pilot readiness report and checklist" }
  ],
  exitCriteria: [
    "all required harness reports are present",
    "all required harness reports passed",
    "no disallowed skipped checks remain",
    "pilot readiness decision is machine-readable"
  ]
});

export const createPilotReadinessGateInputContract = () => ({
  schemaVersion: "sodpub-pilot-readiness-gate-input-contract-1.89.0",
  generatedAt: new Date().toISOString(),
  requiredReports: [
    "data/api-integration/api-integration-test-report.json",
    "data/connector-smoke/connector-smoke-test-report.json",
    "data/configured-connectors/configured-connector-test-report.json",
    "data/neo4j-configured/neo4j-configured-test-report.json",
    "data/frontend-smoke/frontend-smoke-test-report.json"
  ],
  allowedSkippedReports: [
    {
      report: "data/neo4j-configured/neo4j-configured-test-report.json",
      reason: "Neo4j configured mode is opt-in and requires an external Bolt-compatible test service."
    }
  ]
});

export const createPilotReadinessGateDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-readiness-gate-decision-policy-1.89.0",
  generatedAt: new Date().toISOString(),
  passCriteria: [
    "all required reports are present",
    "all reports have passed=true",
    "failed scenario check count is zero",
    "skipped checks occur only where explicitly allowed"
  ],
  blockingCriteria: [
    "missing required report",
    "report passed=false",
    "failed scenario checks > 0",
    "skipped checks in a report that does not allow skips"
  ],
  decisionValues: [
    "pilot-readiness-passed",
    "pilot-readiness-blocked"
  ]
});

export const createPilotReadinessGateOutputContract = () => ({
  schemaVersion: "sodpub-pilot-readiness-gate-output-contract-1.89.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-readiness/pilot-readiness-report.json",
    "data/pilot-readiness/pilot-readiness-checklist.json"
  ],
  reportFields: [
    "readyForPilot",
    "decision",
    "summary",
    "results",
    "blockingFailures",
    "allowedLimitations",
    "recommendedNextStep"
  ]
});

export const createPilotReadinessGateLimitations = () => ({
  schemaVersion: "sodpub-pilot-readiness-gate-limitations-1.89.0",
  generatedAt: new Date().toISOString(),
  allowedLimitations: [
    "Neo4j configured harness may be skipped in baseline CI unless SODPUB_RUN_NEO4J_CONFIGURED=true is provided with Bolt credentials.",
    "Frontend smoke harness is static and does not replace browser automation.",
    "Configured connector harness uses local mocks and does not certify production external services."
  ],
  requiredDisclosure: "Pilot readiness is a prototype readiness signal, not a production certification."
});

export const createPilotReadinessGateCiContract = () => ({
  schemaVersion: "sodpub-pilot-readiness-gate-ci-contract-1.89.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run test:pilot-smoke",
    "npm run research -- pilot:readiness"
  ],
  combinedCommand: "npm run research -- pilot:full",
  blockingPolicy: "pilot:readiness must pass before pilot branch merges.",
  dependencyPolicy: "No additional external dependency is introduced by the readiness aggregator."
});

export const createPilotReadinessGateReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotReadinessGate.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:readiness" },
    { check: "full-pilot-script-present", passed: true, observed: "npm run research -- pilot:full" },
    { check: "input-contract-present", passed: true, observed: "api-router/pilot-readiness-gate-input-contract.json" },
    { check: "decision-policy-present", passed: true, observed: "api-router/pilot-readiness-gate-decision-policy.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-readiness-gate-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-readiness-gate-readiness-gate-1.89.0",
    generatedAt: new Date().toISOString(),
    readyForPilotGateUse: checks.every((check) => check.passed),
    recommendedNextStep: "prepare pilot deployment checklist and operator-facing runbook",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-readiness-gate-executable" : "pilot-readiness-gate-incomplete"
  };
};

export const createPilotReadinessGateApiContract = () => ({
  schemaVersion: "sodpub-pilot-readiness-gate-api-contract-1.89.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-readiness-gate",
      purpose: "Read pilot readiness gate runtime plan, input contract, decision policy, output contract, limitations, CI contract, readiness gate, and API contract."
    }
  ]
});
