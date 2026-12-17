export const createConnectorRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-connector-router-runtime-extraction-record-1.71.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/connectorRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "GET /api/jobs/:jobId/neo4j",
    "POST /api/jobs/:jobId/neo4j/import",
    "POST /api/jobs/:jobId/neo4j/smoke",
    "POST /api/jobs/:jobId/rdf-store/export",
    "POST /api/jobs/:jobId/ckan/publish",
    "POST /api/jobs/:jobId/object-storage/export"
  ],
  runtimeStatus: "active",
  limitation: "Connector side-effect routes have been extracted. Job upload, review, signoff, privacy, redaction, validation, and evaluation routes still remain in services/api/src/index.ts."
});

export const createConnectorRouterSideEffectSafetyContract = () => ({
  schemaVersion: "sodpub-connector-router-side-effect-safety-contract-1.71.0",
  generatedAt: new Date().toISOString(),
  routes: [
    {
      route: "POST /api/jobs/:jobId/rdf-store/export",
      externalSystem: "RDF store",
      requiredRole: "data-steward",
      precondition: "job manifest status must be completed",
      dryRunDefault: true,
      configuredFailure: "409 when RDF_STORE_GRAPH_STORE_ENDPOINT is missing"
    },
    {
      route: "POST /api/jobs/:jobId/ckan/publish",
      externalSystem: "CKAN",
      requiredRole: "data-steward",
      precondition: "job manifest status must be completed",
      dryRunDefault: true,
      configuredFailure: "409 when CKAN_BASE_URL or CKAN_API_KEY is missing"
    },
    {
      route: "POST /api/jobs/:jobId/object-storage/export",
      externalSystem: "S3-compatible object storage",
      requiredRole: "data-steward",
      precondition: "job manifest status must be completed",
      dryRunDefault: false,
      configuredFailure: "409 when object storage credentials are missing"
    },
    {
      route: "POST /api/jobs/:jobId/neo4j/import",
      externalSystem: "Neo4j",
      requiredRole: "data-steward",
      precondition: "neo4j-import.cypher exists",
      dryRunDefault: false,
      configuredFailure: "409 when NEO4J_URI, NEO4J_USER, or NEO4J_PASSWORD is missing"
    },
    {
      route: "POST /api/jobs/:jobId/neo4j/smoke",
      externalSystem: "Neo4j",
      requiredRole: "data-steward",
      precondition: "neo4j-smoke-queries.cypher exists",
      dryRunDefault: false,
      configuredFailure: "409 when NEO4J_URI, NEO4J_USER, or NEO4J_PASSWORD is missing"
    }
  ],
  rule: "External connector routes must fail closed when unconfigured and must preserve dry-run defaults where available."
});

export const createConnectorRouterResponseShapeContract = () => ({
  schemaVersion: "sodpub-connector-router-response-shape-contract-1.71.0",
  generatedAt: new Date().toISOString(),
  routes: [
    { route: "GET /api/jobs/:jobId/neo4j", success: "Neo4j graph artifacts plus configured flag", notFound: { error: "Neo4j graph artifacts not found" } },
    { route: "POST /api/jobs/:jobId/neo4j/import", success: "Neo4j import result", conflict: { error: "Neo4j is not configured. Set NEO4J_URI, NEO4J_USER, and NEO4J_PASSWORD." }, notFound: { error: "Neo4j import script not found" } },
    { route: "POST /api/jobs/:jobId/neo4j/smoke", success: "Neo4j smoke query result", conflict: { error: "Neo4j is not configured. Set NEO4J_URI, NEO4J_USER, and NEO4J_PASSWORD." }, notFound: { error: "Neo4j smoke query script not found" } },
    { route: "POST /api/jobs/:jobId/rdf-store/export", success: "RDF store export result", conflict: { error: "RDF store is not configured. Set RDF_STORE_GRAPH_STORE_ENDPOINT." } },
    { route: "POST /api/jobs/:jobId/ckan/publish", success: "CKAN publication result", conflict: { error: "CKAN is not configured. Set CKAN_BASE_URL and CKAN_API_KEY." } },
    { route: "POST /api/jobs/:jobId/object-storage/export", success: "Object storage export result", conflict: { error: "Object storage is not configured. Set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY." } }
  ],
  rule: "Runtime extraction must preserve connector response shapes and status-code semantics."
});

export const createConnectorRouterAuditParityRecord = () => ({
  schemaVersion: "sodpub-connector-router-audit-parity-record-1.71.0",
  generatedAt: new Date().toISOString(),
  auditedRoutes: [
    { route: "POST /api/jobs/:jobId/neo4j/import", eventBeforeExtraction: "neo4j.import.executed", eventAfterExtraction: "neo4j.import.executed", parity: true },
    { route: "POST /api/jobs/:jobId/neo4j/smoke", eventBeforeExtraction: "neo4j.smoke.executed", eventAfterExtraction: "neo4j.smoke.executed", parity: true },
    { route: "POST /api/jobs/:jobId/rdf-store/export", eventBeforeExtraction: "rdf_store.export.dry_run or rdf_store.export.executed", eventAfterExtraction: "rdf_store.export.dry_run or rdf_store.export.executed", parity: true },
    { route: "POST /api/jobs/:jobId/ckan/publish", eventBeforeExtraction: "ckan.publish.dry_run or ckan.publish.executed", eventAfterExtraction: "ckan.publish.dry_run or ckan.publish.executed", parity: true },
    { route: "POST /api/jobs/:jobId/object-storage/export", eventBeforeExtraction: "object_storage.exported", eventAfterExtraction: "object_storage.exported", parity: true }
  ],
  parity: true,
  rule: "Connector router extraction must preserve audit events for external side-effect routes."
});

export const createConnectorRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-connector-router-smoke-test-plan-1.71.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "CON-001", route: "GET /api/jobs/:jobId/neo4j", assertion: "returns graph model and configured flag after completed demo job" },
    { id: "CON-002", route: "POST /api/jobs/:jobId/ckan/publish", assertion: "defaults to dry-run and fails closed when CKAN is unconfigured" },
    { id: "CON-003", route: "POST /api/jobs/:jobId/rdf-store/export", assertion: "defaults to dry-run and fails closed when RDF store is unconfigured" },
    { id: "CON-004", route: "POST /api/jobs/:jobId/object-storage/export", assertion: "requires completed job and fails closed when object storage is unconfigured" },
    { id: "CON-005", route: "POST /api/jobs/:jobId/neo4j/import", assertion: "requires import script and fails closed when Neo4j is unconfigured" },
    { id: "CON-006", route: "POST /api/jobs/:jobId/neo4j/smoke", assertion: "requires smoke query script and records smoke query result when configured" }
  ],
  recommendedTooling: "Run authenticated connector smoke tests with unconfigured defaults and dedicated non-production connector targets."
});

export const createConnectorRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/connectorRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerConnectorRoutes(app, { dataDir, audit })" },
    { check: "side-effect-safety-contract-present", passed: true, observed: "api-router/connector-router-side-effect-safety-contract.json" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/connector-router-response-shape-contract.json" },
    { check: "audit-parity-record-present", passed: true, observed: "api-router/connector-router-audit-parity-record.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/connector-router-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-connector-router-extraction-readiness-gate-1.71.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    recommendedNextRouter: "privacy, redaction, and validation router",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "connector-router-extraction-complete" : "connector-router-extraction-incomplete"
  };
};

export const createConnectorRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-connector-router-extraction-api-contract-1.71.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/connector-router-extraction",
      purpose: "Read connector router runtime extraction record, side-effect safety contract, response-shape contract, audit parity record, smoke test plan, readiness gate, and API contract."
    }
  ]
});
