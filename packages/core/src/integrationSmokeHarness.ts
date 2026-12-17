export type IntegrationReadinessInput = {
  apiHealthy?: boolean | null;
  frontendReachable?: boolean | null;
  auditBackendConfigured?: boolean | null;
  objectStorageConfigured?: boolean | null;
  ckanConfigured?: boolean | null;
  rdfStoreConfigured?: boolean | null;
  neo4jConfigured?: boolean | null;
  zeebeConfigured?: boolean | null;
  externalValidatorsEnabled?: boolean | null;
  packageValid?: boolean | null;
};

export const createIntegrationEndpointRegistry = () => ({
  schemaVersion: "sodpub-integration-endpoint-registry-1.60.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    { id: "api-health", system: "SODPUB API", type: "HTTP", check: "GET /health", requiredForLocalDemo: true, requiredForProduction: true },
    { id: "frontend", system: "SODPUB Frontend", type: "HTTP", check: "GET /", requiredForLocalDemo: true, requiredForProduction: true },
    { id: "audit-postgres", system: "PostgreSQL audit backend", type: "SQL", check: "connection and audit insert", requiredForLocalDemo: false, requiredForProduction: true },
    { id: "object-storage", system: "S3/MinIO object storage", type: "S3", check: "bucket write, list, read", requiredForLocalDemo: false, requiredForProduction: false },
    { id: "ckan", system: "CKAN portal", type: "HTTP API", check: "GET /api/3/action/status_show and dry-run package payload", requiredForLocalDemo: false, requiredForProduction: false },
    { id: "rdf-store", system: "SPARQL/RDF store", type: "SPARQL Graph Store", check: "ASK query or graph upload dry-run", requiredForLocalDemo: false, requiredForProduction: false },
    { id: "neo4j", system: "Neo4j", type: "Bolt/Cypher", check: "Cypher smoke query", requiredForLocalDemo: false, requiredForProduction: false },
    { id: "zeebe", system: "Camunda Zeebe", type: "gRPC", check: "worker subscription and runtime equivalence checkpoint", requiredForLocalDemo: false, requiredForProduction: false },
    { id: "external-validators", system: "External validators", type: "CLI", check: "validator command availability and dry-run", requiredForLocalDemo: false, requiredForProduction: false }
  ],
  rule: "Every optional production integration must have an explicit configured, disabled, or not-applicable state."
});

export const createConnectorHealthProbePlan = () => ({
  schemaVersion: "sodpub-connector-health-probe-plan-1.60.0",
  generatedAt: new Date().toISOString(),
  probes: [
    { connector: "ckan", probe: "status_show", command: "GET <CKAN_BASE_URL>/api/3/action/status_show", successCriteria: "HTTP 200 and success=true" },
    { connector: "rdf-store", probe: "sparql-ask", command: "ASK WHERE { ?s ?p ?o } LIMIT 1", successCriteria: "SPARQL endpoint returns boolean result or empty result without protocol error" },
    { connector: "neo4j", probe: "cypher-smoke", command: "RETURN 1 AS ok", successCriteria: "single row with ok=1" },
    { connector: "object-storage", probe: "roundtrip", command: "putObject, listObjects, getObject", successCriteria: "written object can be read back and checksum matches" },
    { connector: "zeebe", probe: "worker-subscription", command: "start worker and subscribe to registered task types", successCriteria: "worker can start without unknown task type failure" }
  ],
  safety: "Health probes must not publish datasets, delete remote objects, mutate production catalog records, or overwrite existing named graphs."
});

export const createIntegrationSmokeTestMatrix = () => ({
  schemaVersion: "sodpub-integration-smoke-test-matrix-1.60.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "INT-001", scope: "local", name: "API and frontend boot", command: "docker compose up --build api frontend", expected: "GET /health and frontend root respond" },
    { id: "INT-002", scope: "pipeline", name: "demo evidence validation", command: "npm run validate:demo", expected: "valid=true and no missing artifacts" },
    { id: "INT-003", scope: "ckan", name: "CKAN dry-run safety", command: "POST /api/jobs/:jobId/ckan/dry-run", expected: "payload generated without remote side effects" },
    { id: "INT-004", scope: "rdf-store", name: "RDF export dry-run", command: "GET /api/jobs/:jobId/rdf-store/plan", expected: "named graph index and SPARQL smoke queries available" },
    { id: "INT-005", scope: "neo4j", name: "Neo4j import smoke", command: "POST /api/jobs/:jobId/neo4j/import", expected: "blocked when unconfigured, succeeds when configured" },
    { id: "INT-006", scope: "object-storage", name: "Evidence package export", command: "POST /api/jobs/:jobId/object-storage/export", expected: "blocked when unconfigured, export manifest when configured" },
    { id: "INT-007", scope: "security", name: "auth and audit production gate", command: "GET /api/jobs/:jobId/security-hardening", expected: "auth and audit state visible" },
    { id: "INT-008", scope: "release", name: "public release bundle smoke", command: "GET /api/jobs/:jobId/public-release", expected: "bundle manifest and readiness gate available" }
  ]
});

export const createIntegrationRuntimeConfigChecklist = () => ({
  schemaVersion: "sodpub-integration-runtime-config-checklist-1.60.0",
  generatedAt: new Date().toISOString(),
  groups: [
    {
      group: "API",
      variables: ["PORT", "SODPUB_DATA_DIR", "SODPUB_AUTO_APPROVE", "SODPUB_AUTH_ENABLED"]
    },
    {
      group: "PostgreSQL audit",
      variables: ["DATABASE_URL"]
    },
    {
      group: "Object storage",
      variables: ["SODPUB_OBJECT_STORAGE_ENDPOINT", "SODPUB_OBJECT_STORAGE_BUCKET", "SODPUB_OBJECT_STORAGE_ACCESS_KEY", "SODPUB_OBJECT_STORAGE_SECRET_KEY"]
    },
    {
      group: "CKAN",
      variables: ["CKAN_BASE_URL", "CKAN_API_KEY", "CKAN_OWNER_ORG"]
    },
    {
      group: "RDF store",
      variables: ["RDF_STORE_BASE_URL", "RDF_STORE_USERNAME", "RDF_STORE_PASSWORD"]
    },
    {
      group: "Neo4j",
      variables: ["NEO4J_URI", "NEO4J_USER", "NEO4J_PASSWORD"]
    },
    {
      group: "External validators",
      variables: ["SODPUB_ENABLE_EXTERNAL_VALIDATORS", "SODPUB_SHACL_COMMAND"]
    }
  ],
  rule: "Secrets must be provided through deployment secret stores, not committed files."
});

export const createEndToEndPilotScenario = () => ({
  schemaVersion: "sodpub-end-to-end-pilot-scenario-1.60.0",
  generatedAt: new Date().toISOString(),
  scenario: "Pilot deployment with one data steward, one reviewer, and one publisher.",
  steps: [
    "Upload CSV through frontend.",
    "Review suggestions and submit decisions.",
    "Complete data dictionary and publication metadata in steward workbench.",
    "Inspect privacy, redaction, release candidate, public release, deposit, and supply-chain panels.",
    "Run CKAN dry-run and object-storage export in a non-production namespace.",
    "Validate full evidence package and public release bundle.",
    "Record signoffs and freeze release snapshot.",
    "Publish only when privacy, security, connector, and public release gates allow it."
  ],
  measuredOutputs: [
    "time-to-complete-review",
    "number-of-manual-decisions",
    "validation-issue-count-after-review",
    "privacy-gate-state",
    "public-release-readiness",
    "connector-publication-decision"
  ]
});

export const createIntegrationFailureModeRegister = () => ({
  schemaVersion: "sodpub-integration-failure-mode-register-1.60.0",
  generatedAt: new Date().toISOString(),
  failures: [
    { id: "IFM-001", system: "CKAN", failure: "remote API unavailable", expectedBehavior: "dry-run remains available and publish endpoint returns actionable error" },
    { id: "IFM-002", system: "RDF store", failure: "SPARQL endpoint rejects update", expectedBehavior: "export plan remains available and graph upload is not marked complete" },
    { id: "IFM-003", system: "Object storage", failure: "bucket write denied", expectedBehavior: "local package remains intact and export action is audited" },
    { id: "IFM-004", system: "Neo4j", failure: "constraint or transaction failure", expectedBehavior: "import evidence records failed query without corrupting evidence package" },
    { id: "IFM-005", system: "Zeebe", failure: "worker task failure", expectedBehavior: "dead-letter template and runtime equivalence checkpoint explain failure" },
    { id: "IFM-006", system: "PostgreSQL", failure: "audit backend unavailable", expectedBehavior: "production readiness gate fails and local JSON evidence remains available" }
  ]
});

export const createIntegrationAcceptanceCriteria = () => ({
  schemaVersion: "sodpub-integration-acceptance-criteria-1.60.0",
  generatedAt: new Date().toISOString(),
  criteria: [
    { id: "IAC-001", criterion: "Unconfigured optional connectors fail closed with explicit messages.", required: true },
    { id: "IAC-002", criterion: "Dry-run connector paths are available without remote side effects.", required: true },
    { id: "IAC-003", criterion: "Evidence package validation remains valid after connector actions.", required: true },
    { id: "IAC-004", criterion: "Configured connectors produce auditable success or failure artifacts.", required: true },
    { id: "IAC-005", criterion: "Public release bundle and full evidence package can be downloaded separately.", required: true },
    { id: "IAC-006", criterion: "Production security hardening gate exposes auth and audit state.", required: true },
    { id: "IAC-007", criterion: "Runtime equivalence plan documents any Zeebe/local divergence.", required: true }
  ]
});

export const createIntegrationReadinessGate = (input: IntegrationReadinessInput = {}) => {
  const checks = [
    { check: "api-health-state-explicit", passed: input.apiHealthy !== undefined && input.apiHealthy !== null, observed: input.apiHealthy ?? null },
    { check: "frontend-state-explicit", passed: input.frontendReachable !== undefined && input.frontendReachable !== null, observed: input.frontendReachable ?? null },
    { check: "audit-backend-state-explicit", passed: input.auditBackendConfigured !== undefined && input.auditBackendConfigured !== null, observed: input.auditBackendConfigured ?? null },
    { check: "object-storage-state-explicit", passed: input.objectStorageConfigured !== undefined && input.objectStorageConfigured !== null, observed: input.objectStorageConfigured ?? null },
    { check: "ckan-state-explicit", passed: input.ckanConfigured !== undefined && input.ckanConfigured !== null, observed: input.ckanConfigured ?? null },
    { check: "rdf-store-state-explicit", passed: input.rdfStoreConfigured !== undefined && input.rdfStoreConfigured !== null, observed: input.rdfStoreConfigured ?? null },
    { check: "neo4j-state-explicit", passed: input.neo4jConfigured !== undefined && input.neo4jConfigured !== null, observed: input.neo4jConfigured ?? null },
    { check: "zeebe-state-explicit", passed: input.zeebeConfigured !== undefined && input.zeebeConfigured !== null, observed: input.zeebeConfigured ?? null },
    { check: "external-validator-state-explicit", passed: input.externalValidatorsEnabled !== undefined && input.externalValidatorsEnabled !== null, observed: input.externalValidatorsEnabled ?? null },
    { check: "package-valid-state-explicit", passed: input.packageValid !== undefined && input.packageValid !== null, observed: input.packageValid ?? null }
  ];

  return {
    schemaVersion: "sodpub-integration-readiness-gate-1.60.0",
    generatedAt: new Date().toISOString(),
    readyForControlledPilot: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "integration-state-complete-for-controlled-pilot" : "integration-state-incomplete"
  };
};

export const createIntegrationApiContract = () => ({
  schemaVersion: "sodpub-integration-api-contract-1.60.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/integration-health",
      purpose: "Read integration endpoint registry, connector health probe plan, smoke test matrix, runtime config checklist, pilot scenario, failure-mode register, acceptance criteria, readiness gate, and API contract."
    }
  ]
});
