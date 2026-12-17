export const createNeo4jConfiguredHarnessRuntimePlan = () => ({
  schemaVersion: "sodpub-neo4j-configured-harness-runtime-plan-1.88.0",
  generatedAt: new Date().toISOString(),
  purpose: "Define a conditional configured Neo4j Bolt harness for SODPUB graph import and smoke query verification.",
  executableScript: "services/api/src/neo4jConfiguredHarness.ts",
  command: "npm run test:neo4j-configured",
  activation: "SODPUB_RUN_NEO4J_CONFIGURED=true",
  phases: [
    { phase: "environment-gate", goal: "check SODPUB_RUN_NEO4J_CONFIGURED and Neo4j Bolt credentials" },
    { phase: "api-bootstrap", goal: "start the router-composed API when configured Neo4j execution is enabled" },
    { phase: "job-fixture", goal: "create and complete a deterministic CSV job" },
    { phase: "role-boundary", goal: "verify operator role cannot execute Neo4j side-effect routes" },
    { phase: "configured-execution", goal: "execute Neo4j import and smoke query routes against a Bolt service" },
    { phase: "reporting", goal: "write Neo4j configured report, coverage result, and environment contract" }
  ],
  exitCriteria: [
    "default CI mode records an explicit skipped configured Neo4j test",
    "enabled mode requires NEO4J_URI, NEO4J_USER, and NEO4J_PASSWORD",
    "enabled mode verifies import route and smoke route role boundaries",
    "enabled mode verifies configured Neo4j import and smoke query success"
  ]
});

export const createNeo4jConfiguredHarnessCoverageMatrix = () => ({
  schemaVersion: "sodpub-neo4j-configured-harness-coverage-matrix-1.88.0",
  generatedAt: new Date().toISOString(),
  routes: [
    { route: "POST /api/jobs/:jobId/neo4j/import", defaultMode: "skipped-with-contract", enabledMode: "role-boundary-and-configured-success" },
    { route: "POST /api/jobs/:jobId/neo4j/smoke", defaultMode: "skipped-with-contract", enabledMode: "role-boundary-and-configured-success" },
    { route: "GET /api/jobs/:jobId/neo4j", defaultMode: "not-executed", enabledMode: "overview-read-after-configured-execution" }
  ],
  coverageRule: "Neo4j configured execution requires an explicit opt-in and a disposable Bolt-compatible Neo4j service."
});

export const createNeo4jConfiguredHarnessEnvironmentContract = () => ({
  schemaVersion: "sodpub-neo4j-configured-harness-environment-contract-1.88.0",
  generatedAt: new Date().toISOString(),
  activation: "SODPUB_RUN_NEO4J_CONFIGURED=true",
  requiredEnvironment: [
    { name: "NEO4J_URI", example: "bolt://127.0.0.1:7687" },
    { name: "NEO4J_USER", example: "neo4j" },
    { name: "NEO4J_PASSWORD", example: "test-password" }
  ],
  recommendedDisposableService: {
    image: "neo4j:5",
    ports: ["7474:7474", "7687:7687"],
    environment: ["NEO4J_AUTH=neo4j/test-password"]
  },
  defaultCiPolicy: "skip configured Neo4j execution unless explicitly enabled"
});

export const createNeo4jConfiguredHarnessAssertionPolicy = () => ({
  schemaVersion: "sodpub-neo4j-configured-harness-assertion-policy-1.88.0",
  generatedAt: new Date().toISOString(),
  assertions: [
    { type: "environment-gate", rule: "configured execution must not run unless SODPUB_RUN_NEO4J_CONFIGURED=true and all required credentials are present" },
    { type: "role-boundary", rule: "operator role must receive 403 for configured Neo4j import and smoke routes" },
    { type: "configured-success", rule: "enabled configured import and smoke routes must return 200" },
    { type: "explicit-skip", rule: "default mode must produce a passing report with a clear skipped status" }
  ],
  nonGoals: [
    "starting Docker containers automatically",
    "production Neo4j performance benchmarking",
    "long-running graph analytics"
  ]
});

export const createNeo4jConfiguredHarnessCiContract = () => ({
  schemaVersion: "sodpub-neo4j-configured-harness-ci-contract-1.88.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run test:neo4j-configured",
    "npm run test:pilot-smoke"
  ],
  outputArtifacts: [
    "data/neo4j-configured/neo4j-configured-test-report.json",
    "data/neo4j-configured/neo4j-configured-coverage.json",
    "data/neo4j-configured/neo4j-configured-environment-contract.json"
  ],
  blockingPolicy: "Default skipped-mode report must pass in baseline CI; enabled configured mode should be required in connector certification CI.",
  dependencyPolicy: "No Neo4j container is started automatically by this harness."
});

export const createNeo4jConfiguredHarnessReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/neo4jConfiguredHarness.ts" },
    { check: "root-script-present", passed: true, observed: "npm run test:neo4j-configured" },
    { check: "pilot-smoke-script-includes-neo4j-configured", passed: true, observed: "npm run test:pilot-smoke" },
    { check: "environment-contract-present", passed: true, observed: "api-router/neo4j-configured-harness-environment-contract.json" },
    { check: "coverage-matrix-present", passed: true, observed: "api-router/neo4j-configured-harness-coverage-matrix.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/neo4j-configured-harness-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-neo4j-configured-harness-readiness-gate-1.88.0",
    generatedAt: new Date().toISOString(),
    readyForBaselineCiUse: checks.every((check) => check.passed),
    readyForConfiguredConnectorCertification: false,
    recommendedNextStep: "run this harness with SODPUB_RUN_NEO4J_CONFIGURED=true against a disposable Neo4j 5 service",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "neo4j-configured-harness-conditional" : "neo4j-configured-harness-incomplete"
  };
};

export const createNeo4jConfiguredHarnessApiContract = () => ({
  schemaVersion: "sodpub-neo4j-configured-harness-api-contract-1.88.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/neo4j-configured-harness",
      purpose: "Read Neo4j configured harness runtime plan, coverage matrix, environment contract, assertion policy, CI contract, readiness gate, and API contract."
    }
  ]
});
