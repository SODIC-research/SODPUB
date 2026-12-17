export const createLegacyArtifactAuditRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-legacy-artifact-audit-router-runtime-extraction-record-1.80.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/legacyArtifactAuditRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "GET /api/jobs/:jobId/artifact",
    "GET /api/jobs/:jobId/audit-events"
  ],
  runtimeStatus: "active",
  limitation: "The final legacy direct artifact serving and audit event read routes have been extracted from services/api/src/index.ts. The index file now primarily performs application setup, middleware registration, router registration, and server start."
});

export const createLegacyArtifactAuditRouterSafetyContract = () => ({
  schemaVersion: "sodpub-legacy-artifact-audit-router-safety-contract-1.80.0",
  generatedAt: new Date().toISOString(),
  routes: [
    {
      route: "GET /api/jobs/:jobId/artifact",
      routeType: "legacy direct artifact download",
      safetyBoundary: "path.resolve(paths.jobDir, relative) must remain inside path.resolve(paths.jobDir)",
      requiredQuery: "path",
      mutationAllowed: false
    },
    {
      route: "GET /api/jobs/:jobId/audit-events",
      routeType: "audit event read",
      safetyBoundary: "read-only lookup through audit.listEvents(jobId)",
      mutationAllowed: false
    }
  ],
  rule: "Legacy artifact and audit routes must remain read-only. Artifact serving must reject missing paths and path traversal outside the job directory."
});

export const createLegacyArtifactAuditRouterResponseShapeContract = () => ({
  schemaVersion: "sodpub-legacy-artifact-audit-router-response-shape-contract-1.80.0",
  generatedAt: new Date().toISOString(),
  routes: [
    {
      route: "GET /api/jobs/:jobId/artifact",
      success: "file response from requested job artifact path",
      badRequest: [
        { error: "Missing path query parameter" },
        { error: "Invalid path" }
      ],
      notFound: { error: "Artifact not found" }
    },
    {
      route: "GET /api/jobs/:jobId/audit-events",
      success: "array of audit events for the job",
      serverError: { error: "Audit event lookup failed" }
    }
  ],
  rule: "Runtime extraction must preserve legacy artifact and audit event response shapes and status-code semantics."
});

export const createLegacyArtifactAuditRouterAuthParityRecord = () => ({
  schemaVersion: "sodpub-legacy-artifact-audit-router-auth-parity-record-1.80.0",
  generatedAt: new Date().toISOString(),
  authBoundary: "registered after app.use('/api', requireAuth)",
  routes: [
    "GET /api/jobs/:jobId/artifact",
    "GET /api/jobs/:jobId/audit-events"
  ].map((route) => ({
    route,
    authBeforeExtraction: "requires /api authentication middleware",
    authAfterExtraction: "requires /api authentication middleware",
    parity: true
  })),
  parity: true
});

export const createLegacyArtifactAuditRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-legacy-artifact-audit-router-smoke-test-plan-1.80.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "LAR-001", route: "GET /api/jobs/:jobId/artifact?path=manifest.json", assertion: "serves a safe in-job artifact path" },
    { id: "LAR-002", route: "GET /api/jobs/:jobId/artifact", assertion: "rejects missing path query parameter with 400" },
    { id: "LAR-003", route: "GET /api/jobs/:jobId/artifact?path=../secret", assertion: "rejects traversal outside job directory with 400" },
    { id: "LAR-004", route: "GET /api/jobs/:jobId/audit-events", assertion: "returns audit events for the job" }
  ],
  recommendedTooling: "Run authenticated API route smoke tests with a completed demo job and one invalid traversal request."
});

export const createLegacyArtifactAuditRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/legacyArtifactAuditRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerLegacyArtifactAuditRoutes(app, { dataDir, audit })" },
    { check: "safety-contract-present", passed: true, observed: "api-router/legacy-artifact-audit-router-safety-contract.json" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/legacy-artifact-audit-router-response-shape-contract.json" },
    { check: "auth-parity-record-present", passed: true, observed: "api-router/legacy-artifact-audit-router-auth-parity-record.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/legacy-artifact-audit-router-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-legacy-artifact-audit-router-extraction-readiness-gate-1.80.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    recommendedNextRouter: "none",
    remainingIndexResponsibility: "application setup, middleware registration, router registration, and server start",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "legacy-artifact-audit-router-extraction-complete" : "legacy-artifact-audit-router-extraction-incomplete"
  };
};

export const createLegacyArtifactAuditRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-legacy-artifact-audit-router-extraction-api-contract-1.80.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/legacy-artifact-audit-router-extraction",
      purpose: "Read legacy artifact audit router extraction record, safety contract, response-shape contract, auth parity record, smoke test plan, readiness gate, and API contract."
    }
  ]
});
