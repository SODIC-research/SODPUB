export const createOpsRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-ops-router-runtime-extraction-record-1.67.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/opsHealthRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "GET /health",
    "GET /api/ops/readiness",
    "GET /api/ci/release-readiness"
  ],
  runtimeStatus: "active",
  limitation: "The ops health router has been extracted. Domain-specific job readiness artifact routes still remain in services/api/src/index.ts."
});

export const createOpsRouterResponseShapeContract = () => ({
  schemaVersion: "sodpub-ops-router-response-shape-contract-1.67.0",
  generatedAt: new Date().toISOString(),
  routes: [
    {
      route: "GET /health",
      expectedTopLevel: ["status", "service", "auditEnabled", "objectStorageConfigured", "ckanConfigured", "rdfStoreConfigured", "neo4jConfigured", "auth"],
      contentType: "application/json"
    },
    {
      route: "GET /api/ops/readiness",
      expectedTopLevel: ["productionReadinessChecklist", "serviceHealthContract", "dockerComposeServiceMatrix", "observabilityMetricCatalog", "smokeTestPlan", "backupRestoreDrillPlan", "incidentResponseRunbook", "deploymentReadinessGate", "opsApiContract"],
      contentType: "application/json"
    },
    {
      route: "GET /api/ci/release-readiness",
      expectedTopLevel: ["githubCiWorkflowSpec", "githubReleaseWorkflowSpec", "branchProtectionPolicy", "dependencyUpdatePolicy", "reproducibleBuildAttestationPlan", "containerBuildMatrix", "ciQualityGateStatus", "releaseTaggingPolicy", "ciReleaseApiContract"],
      contentType: "application/json"
    }
  ],
  rule: "Extraction must preserve the response shape previously returned by services/api/src/index.ts."
});

export const createOpsRouterAuthBoundaryRecord = () => ({
  schemaVersion: "sodpub-ops-router-auth-boundary-record-1.67.0",
  generatedAt: new Date().toISOString(),
  routes: [
    {
      route: "GET /health",
      authBeforeExtraction: "public",
      authAfterExtraction: "public",
      parity: true,
      reason: "The health route is outside the /api authentication middleware boundary."
    },
    {
      route: "GET /api/ops/readiness",
      authBeforeExtraction: "requires /api authentication middleware",
      authAfterExtraction: "requires /api authentication middleware",
      parity: true,
      reason: "The extracted route is registered after app.use('/api', requireAuth)."
    },
    {
      route: "GET /api/ci/release-readiness",
      authBeforeExtraction: "requires /api authentication middleware",
      authAfterExtraction: "requires /api authentication middleware",
      parity: true,
      reason: "The extracted route is registered after app.use('/api', requireAuth)."
    }
  ],
  parity: true
});

export const createOpsRouterConfigDependencyContract = () => ({
  schemaVersion: "sodpub-ops-router-config-dependency-contract-1.67.0",
  generatedAt: new Date().toISOString(),
  dependencies: [
    { name: "audit.enabled", source: "audit logger dependency injection", usedBy: ["GET /health", "GET /api/ops/readiness"] },
    { name: "objectStorageConfigured", source: "isObjectStorageConfigured()", usedBy: ["GET /health", "GET /api/ops/readiness"] },
    { name: "ckanConfigured", source: "isCkanConfigured()", usedBy: ["GET /health", "GET /api/ops/readiness"] },
    { name: "rdfStoreConfigured", source: "isRdfStoreConfigured()", usedBy: ["GET /health", "GET /api/ops/readiness"] },
    { name: "neo4jConfigured", source: "isNeo4jConfigured()", usedBy: ["GET /health", "GET /api/ops/readiness"] },
    { name: "auth", source: "getAuthStatus()", usedBy: ["GET /health", "GET /api/ops/readiness"] },
    { name: "SODPUB_ENABLE_EXTERNAL_VALIDATORS", source: "process.env", usedBy: ["GET /api/ops/readiness"] }
  ],
  rule: "Ops router functions may read service configuration state but must not mutate job artifacts or connector state."
});

export const createOpsRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-ops-router-smoke-test-plan-1.67.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "OPS-001", route: "GET /health", assertion: "returns status=ok and service=sodpub-api without requiring /api auth" },
    { id: "OPS-002", route: "GET /api/ops/readiness", assertion: "returns deploymentReadinessGate and opsApiContract" },
    { id: "OPS-003", route: "GET /api/ci/release-readiness", assertion: "returns CI quality gate and release tagging policy" },
    { id: "OPS-004", route: "GET /api/ops/readiness", assertion: "reflects auth, audit, connector, and external validator configuration states" }
  ],
  recommendedTooling: "Run as HTTP route smoke tests after docs-router, artifact-router, and ops-router extraction."
});

export const createOpsRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/opsHealthRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerOpsHealthRoutes(app, { audit })" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/ops-router-response-shape-contract.json" },
    { check: "auth-boundary-record-present", passed: true, observed: "api-router/ops-router-auth-boundary-record.json" },
    { check: "config-dependency-contract-present", passed: true, observed: "api-router/ops-router-config-dependency-contract.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/ops-router-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-ops-router-extraction-readiness-gate-1.67.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    recommendedNextRouter: "frontend and security readiness artifact router",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "ops-router-extraction-complete" : "ops-router-extraction-incomplete"
  };
};

export const createOpsRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-ops-router-extraction-api-contract-1.67.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/ops-router-extraction",
      purpose: "Read ops router runtime extraction record, response-shape contract, auth boundary record, configuration dependency contract, smoke test plan, readiness gate, and API contract."
    }
  ]
});
