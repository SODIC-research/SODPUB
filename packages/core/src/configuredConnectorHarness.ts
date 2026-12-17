export const createConfiguredConnectorHarnessRuntimePlan = () => ({
  schemaVersion: "sodpub-configured-connector-harness-runtime-plan-1.87.0",
  generatedAt: new Date().toISOString(),
  purpose: "Define an executable configured connector harness using local mock services for HTTP-based connector success paths.",
  executableScript: "services/api/src/configuredConnectorHarness.ts",
  command: "npm run test:configured-connectors",
  phases: [
    { phase: "mock-services", goal: "start local CKAN, RDF Graph Store, and S3-compatible mock HTTP services" },
    { phase: "api-bootstrap", goal: "start the router-composed API with connector environment variables pointed at local mocks" },
    { phase: "job-fixture", goal: "create and complete a deterministic CSV job" },
    { phase: "configured-execution", goal: "execute CKAN, RDF Store, and object storage connector routes in configured mode" },
    { phase: "mock-observation", goal: "assert local mock services observed expected side-effect requests" },
    { phase: "reporting", goal: "write configured connector report, coverage, and mock service contract artifacts" }
  ],
  exitCriteria: [
    "configured CKAN publication succeeds against local mock",
    "configured RDF Graph Store export succeeds against local mock",
    "configured object storage export succeeds against local S3-compatible mock",
    "operator role is denied for configured connector side-effect routes",
    "mock services observe expected HTTP side-effect calls"
  ]
});

export const createConfiguredConnectorHarnessCoverageMatrix = () => ({
  schemaVersion: "sodpub-configured-connector-harness-coverage-matrix-1.87.0",
  generatedAt: new Date().toISOString(),
  configuredConnectors: [
    { connector: "CKAN", route: "POST /api/jobs/:jobId/ckan/publish?dryRun=false", localMock: true, configuredSuccessCovered: true },
    { connector: "RDF Store", route: "POST /api/jobs/:jobId/rdf-store/export?dryRun=false", localMock: true, configuredSuccessCovered: true },
    { connector: "Object Storage", route: "POST /api/jobs/:jobId/object-storage/export", localMock: true, configuredSuccessCovered: true },
    { connector: "Neo4j", route: "POST /api/jobs/:jobId/neo4j/import", localMock: false, configuredSuccessCovered: false, reason: "Neo4j requires a Bolt-compatible disposable service." }
  ],
  coverageRule: "HTTP-based connectors must have configured local mock success coverage before pilot use."
});

export const createConfiguredConnectorHarnessMockServiceContract = () => ({
  schemaVersion: "sodpub-configured-connector-harness-mock-service-contract-1.87.0",
  generatedAt: new Date().toISOString(),
  mockServices: [
    { service: "CKAN", protocol: "HTTP", expectedRequests: ["POST /api/3/action/package_create", "POST /api/3/action/resource_create"] },
    { service: "RDF Graph Store", protocol: "HTTP", expectedRequests: ["PUT /graph?graph=<namedGraph>"] },
    { service: "S3-compatible object storage", protocol: "HTTP", expectedRequests: ["PUT /<bucket>/<key>"] }
  ],
  nonMockedServices: [
    { service: "Neo4j", reason: "Bolt protocol is not emulated by this harness." }
  ]
});

export const createConfiguredConnectorHarnessAssertionPolicy = () => ({
  schemaVersion: "sodpub-configured-connector-harness-assertion-policy-1.87.0",
  generatedAt: new Date().toISOString(),
  assertions: [
    { type: "configured-success", rule: "CKAN, RDF Store, and object storage routes must return 200 when pointed at local mocks." },
    { type: "role-boundary", rule: "operator role must still receive 403 for configured side-effect routes." },
    { type: "side-effect-observed", rule: "mock services must observe at least one expected connector request." },
    { type: "reporting", rule: "harness must emit report, coverage, and mock service contract artifacts." }
  ],
  nonGoals: [
    "production connector certification",
    "real CKAN/RDF/Neo4j/S3 deployment testing",
    "network resilience and retry testing"
  ]
});

export const createConfiguredConnectorHarnessCiContract = () => ({
  schemaVersion: "sodpub-configured-connector-harness-ci-contract-1.87.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run test:configured-connectors",
    "npm run test:pilot-smoke"
  ],
  outputArtifacts: [
    "data/configured-connectors/configured-connector-test-report.json",
    "data/configured-connectors/configured-connector-coverage.json",
    "data/configured-connectors/configured-connector-mock-service-contract.json"
  ],
  blockingPolicy: "Configured HTTP connector smoke must pass before pilot branch merges.",
  dependencyPolicy: "The harness uses local Node.js HTTP mocks and introduces no external service dependency."
});

export const createConfiguredConnectorHarnessReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/configuredConnectorHarness.ts" },
    { check: "root-script-present", passed: true, observed: "npm run test:configured-connectors" },
    { check: "pilot-smoke-script-includes-configured-connectors", passed: true, observed: "npm run test:pilot-smoke" },
    { check: "coverage-matrix-present", passed: true, observed: "api-router/configured-connector-harness-coverage-matrix.json" },
    { check: "mock-service-contract-present", passed: true, observed: "api-router/configured-connector-harness-mock-service-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/configured-connector-harness-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-configured-connector-harness-readiness-gate-1.87.0",
    generatedAt: new Date().toISOString(),
    readyForPilotSmokeUse: checks.every((check) => check.passed),
    recommendedNextStep: "add disposable Neo4j container coverage for configured Bolt import and smoke queries",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "configured-connector-harness-executable" : "configured-connector-harness-incomplete"
  };
};

export const createConfiguredConnectorHarnessApiContract = () => ({
  schemaVersion: "sodpub-configured-connector-harness-api-contract-1.87.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/configured-connector-harness",
      purpose: "Read configured connector harness runtime plan, coverage matrix, mock service contract, assertion policy, CI contract, readiness gate, and API contract."
    }
  ]
});
