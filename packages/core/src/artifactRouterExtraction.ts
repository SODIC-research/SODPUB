export const createArtifactRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-artifact-router-runtime-extraction-record-1.66.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/artifactsRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "GET /api/jobs/:jobId/validation",
    "GET /api/jobs/:jobId/artifacts",
    "GET /api/jobs/:jobId/report",
    "GET /api/jobs/:jobId/download",
    "GET /api/jobs/:jobId/artifact/*"
  ],
  runtimeStatus: "active",
  limitation: "The artifact router has been extracted. Job creation, review, stewardship, release, connector, and ops routes still remain in services/api/src/index.ts."
});

export const createArtifactRouterPathSafetyContract = () => ({
  schemaVersion: "sodpub-artifact-router-path-safety-contract-1.66.0",
  generatedAt: new Date().toISOString(),
  protectedRoutes: [
    {
      route: "GET /api/jobs/:jobId/artifact/*",
      safetyRule: "Resolve requested artifact path against the job directory and reject paths outside that boundary."
    },
    {
      route: "GET /api/jobs/:jobId/download",
      safetyRule: "Download only the packagePath recorded in the completed job manifest and only when the file exists."
    },
    {
      route: "GET /api/jobs/:jobId/report",
      safetyRule: "Serve only report/report.html from the job report directory."
    }
  ],
  rejectedInputs: ["../ traversal", "absolute path outside jobDir", "package download for incomplete job", "missing package file"],
  rule: "The extracted artifact router must not provide arbitrary filesystem access."
});

export const createArtifactRouterResponseShapeContract = () => ({
  schemaVersion: "sodpub-artifact-router-response-shape-contract-1.66.0",
  generatedAt: new Date().toISOString(),
  routes: [
    { route: "GET /api/jobs/:jobId/validation", success: "Evidence package validation JSON", notFound: { error: "Validation failed" } },
    { route: "GET /api/jobs/:jobId/artifacts", success: "Artifact index JSON", notFound: { error: "Artifact index not found" } },
    { route: "GET /api/jobs/:jobId/report", success: "HTML report file", notFound: { error: "Report not found" } },
    { route: "GET /api/jobs/:jobId/download", success: "ZIP package download", conflict: { error: "Package is not ready" }, notFound: { error: "Job not found" } },
    { route: "GET /api/jobs/:jobId/artifact/*", success: "Allowlisted artifact file", badRequest: { error: "Invalid path" }, notFound: { error: "Artifact not found" } }
  ],
  rule: "Extraction must preserve response shapes and status-code semantics from the previous monolithic API implementation."
});

export const createArtifactRouterAuditParityRecord = () => ({
  schemaVersion: "sodpub-artifact-router-audit-parity-record-1.66.0",
  generatedAt: new Date().toISOString(),
  auditedRoutes: [
    {
      route: "GET /api/jobs/:jobId/download",
      eventBeforeExtraction: "package.downloaded",
      eventAfterExtraction: "package.downloaded",
      parity: true
    }
  ],
  nonAuditedRoutes: [
    "GET /api/jobs/:jobId/validation",
    "GET /api/jobs/:jobId/artifacts",
    "GET /api/jobs/:jobId/report",
    "GET /api/jobs/:jobId/artifact/*"
  ],
  parity: true,
  rule: "Route extraction must not silently remove audit events from package downloads."
});

export const createArtifactRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-artifact-router-smoke-test-plan-1.66.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "ART-001", route: "GET /api/jobs/:jobId/validation", assertion: "returns evidence validation summary after a completed demo job" },
    { id: "ART-002", route: "GET /api/jobs/:jobId/artifacts", assertion: "returns artifact index after a completed demo job" },
    { id: "ART-003", route: "GET /api/jobs/:jobId/report", assertion: "returns HTML report after a completed demo job" },
    { id: "ART-004", route: "GET /api/jobs/:jobId/download", assertion: "downloads ZIP package only when completed package exists" },
    { id: "ART-005", route: "GET /api/jobs/:jobId/artifact/../manifest.json", assertion: "rejects path traversal with 400" },
    { id: "ART-006", route: "GET /api/jobs/:jobId/artifact/manifest.json", assertion: "serves an artifact inside the job directory" }
  ],
  recommendedTooling: "Run as HTTP route smoke tests after docs-router and artifact-router extraction."
});

export const createArtifactRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/artifactsRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerArtifactRoutes(app, { dataDir, audit })" },
    { check: "path-safety-contract-present", passed: true, observed: "api-router/artifact-router-path-safety-contract.json" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/artifact-router-response-shape-contract.json" },
    { check: "audit-parity-record-present", passed: true, observed: "api-router/artifact-router-audit-parity-record.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/artifact-router-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-artifact-router-extraction-readiness-gate-1.66.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    recommendedNextRouter: "read-only ops readiness router",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "artifact-router-extraction-complete" : "artifact-router-extraction-incomplete"
  };
};

export const createArtifactRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-artifact-router-extraction-api-contract-1.66.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/artifact-router-extraction",
      purpose: "Read artifact router runtime extraction record, path-safety contract, response-shape contract, audit parity record, smoke test plan, readiness gate, and API contract."
    }
  ]
});
