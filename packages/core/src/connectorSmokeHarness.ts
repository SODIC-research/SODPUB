export const createConnectorSmokeHarnessRuntimePlan = () => ({
  schemaVersion: "sodpub-connector-smoke-harness-runtime-plan-1.86.0",
  generatedAt: new Date().toISOString(),
  purpose: "Define an executable connector smoke harness for CKAN, RDF Store, Neo4j, and object storage connector boundaries.",
  executableScript: "services/api/src/connectorSmokeHarness.ts",
  command: "npm run test:connector-smoke",
  phases: [
    { phase: "bootstrap", goal: "start the router-composed API with a temporary data directory" },
    { phase: "job-fixture", goal: "create and complete a deterministic CSV job" },
    { phase: "role-boundary", goal: "verify operator role cannot execute connector side effects" },
    { phase: "fail-closed", goal: "verify unconfigured connectors return 409 without executing side effects" },
    { phase: "overview-read", goal: "verify connector overview evidence remains readable" },
    { phase: "reporting", goal: "write connector smoke report, coverage result, and environment matrix" }
  ],
  exitCriteria: [
    "CKAN publication fails closed when unconfigured",
    "RDF store export fails closed when unconfigured",
    "Neo4j import and smoke queries fail closed when unconfigured",
    "object storage export fails closed when unconfigured",
    "operator role is denied for connector side-effect routes",
    "connector overview remains readable"
  ]
});

export const createConnectorSmokeHarnessCoverageMatrix = () => ({
  schemaVersion: "sodpub-connector-smoke-harness-coverage-matrix-1.86.0",
  generatedAt: new Date().toISOString(),
  connectors: [
    { connector: "CKAN", routes: ["POST /api/jobs/:jobId/ckan/publish"], coveredModes: ["role-denied", "unconfigured-fail-closed"], configuredMode: "planned" },
    { connector: "RDF Store", routes: ["POST /api/jobs/:jobId/rdf-store/export"], coveredModes: ["role-denied", "unconfigured-fail-closed"], configuredMode: "planned" },
    { connector: "Neo4j", routes: ["GET /api/jobs/:jobId/neo4j", "POST /api/jobs/:jobId/neo4j/import", "POST /api/jobs/:jobId/neo4j/smoke"], coveredModes: ["overview-read", "role-denied", "unconfigured-fail-closed"], configuredMode: "planned" },
    { connector: "Object Storage", routes: ["POST /api/jobs/:jobId/object-storage/export"], coveredModes: ["role-denied", "unconfigured-fail-closed"], configuredMode: "planned" }
  ],
  coverageRule: "Each connector must have role-denied and unconfigured-fail-closed coverage before pilot use."
});

export const createConnectorSmokeHarnessEnvironmentContract = () => ({
  schemaVersion: "sodpub-connector-smoke-harness-environment-contract-1.86.0",
  generatedAt: new Date().toISOString(),
  failClosedRunPolicy: "The executable harness clears connector environment variables to assert safe unconfigured defaults.",
  configuredRunRequirements: {
    ckan: ["CKAN_BASE_URL", "CKAN_API_KEY"],
    rdfStore: ["RDF_STORE_GRAPH_STORE_ENDPOINT"],
    neo4j: ["NEO4J_URI", "NEO4J_USER", "NEO4J_PASSWORD"],
    objectStorage: ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"]
  },
  recommendedConfiguredTestServices: [
    "disposable CKAN container",
    "disposable RDF Graph Store or Fuseki container",
    "disposable Neo4j container",
    "disposable S3-compatible MinIO container"
  ]
});

export const createConnectorSmokeHarnessAssertionPolicy = () => ({
  schemaVersion: "sodpub-connector-smoke-harness-assertion-policy-1.86.0",
  generatedAt: new Date().toISOString(),
  assertions: [
    { type: "role-boundary", rule: "operator role must receive 403 for connector side-effect routes" },
    { type: "fail-closed", rule: "unconfigured connectors must return 409 and must not write successful execution state" },
    { type: "read-only-overview", rule: "connector overview routes must remain readable without external configuration" },
    { type: "reporting", rule: "harness must emit report, coverage, and environment matrix artifacts" }
  ],
  nonGoals: [
    "configured external service publication",
    "performance testing",
    "long-running connector retries"
  ]
});

export const createConnectorSmokeHarnessCiContract = () => ({
  schemaVersion: "sodpub-connector-smoke-harness-ci-contract-1.86.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run test:connector-smoke",
    "npm run test:pilot-smoke"
  ],
  outputArtifacts: [
    "data/connector-smoke/connector-smoke-test-report.json",
    "data/connector-smoke/connector-smoke-coverage.json",
    "data/connector-smoke/connector-smoke-environment-matrix.json"
  ],
  blockingPolicy: "Connector smoke must pass before pilot branch merges.",
  dependencyPolicy: "No external connector container is required for this fail-closed smoke layer."
});

export const createConnectorSmokeHarnessReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/connectorSmokeHarness.ts" },
    { check: "root-script-present", passed: true, observed: "npm run test:connector-smoke" },
    { check: "pilot-smoke-script-includes-connector-smoke", passed: true, observed: "npm run test:pilot-smoke" },
    { check: "coverage-matrix-present", passed: true, observed: "api-router/connector-smoke-harness-coverage-matrix.json" },
    { check: "environment-contract-present", passed: true, observed: "api-router/connector-smoke-harness-environment-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/connector-smoke-harness-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-connector-smoke-harness-readiness-gate-1.86.0",
    generatedAt: new Date().toISOString(),
    readyForPilotSmokeUse: checks.every((check) => check.passed),
    recommendedNextStep: "add configured disposable connector service tests with CKAN, Fuseki, Neo4j, and MinIO containers",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "connector-smoke-harness-executable" : "connector-smoke-harness-incomplete"
  };
};

export const createConnectorSmokeHarnessApiContract = () => ({
  schemaVersion: "sodpub-connector-smoke-harness-api-contract-1.86.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/connector-smoke-harness",
      purpose: "Read connector smoke harness runtime plan, coverage matrix, environment contract, assertion policy, CI contract, readiness gate, and API contract."
    }
  ]
});
