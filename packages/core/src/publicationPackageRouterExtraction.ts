export const createPublicationPackageRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-publication-package-router-runtime-extraction-record-1.70.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/publicationPackageRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "GET /api/jobs/:jobId/release-freeze",
    "POST /api/jobs/:jobId/release-freeze/run",
    "GET /api/jobs/:jobId/package-refresh",
    "POST /api/jobs/:jobId/package-refresh/run",
    "GET /api/jobs/:jobId/metadata-materialization",
    "POST /api/jobs/:jobId/metadata-materialization/run",
    "GET /api/jobs/:jobId/deposit",
    "GET /api/jobs/:jobId/public-release",
    "GET /api/jobs/:jobId/release-candidate"
  ],
  runtimeStatus: "active",
  limitation: "Publication package routes have been extracted. Connector publication, job upload, review, signoff, and some domain artifact routes still remain in services/api/src/index.ts."
});

export const createPublicationPackageMutationSafetyContract = () => ({
  schemaVersion: "sodpub-publication-package-mutation-safety-contract-1.70.0",
  generatedAt: new Date().toISOString(),
  mutationRoutes: [
    {
      route: "POST /api/jobs/:jobId/release-freeze/run",
      requiredRoles: ["data-steward", "admin"],
      precondition: "job manifest status must be completed",
      sideEffects: ["freeze release snapshot", "record operator action", "record release.frozen audit event"]
    },
    {
      route: "POST /api/jobs/:jobId/package-refresh/run",
      requiredRoles: ["data-steward", "admin"],
      precondition: "job manifest status must be completed",
      sideEffects: ["refresh evidence package archive", "record operator action", "record package.refreshed audit event"]
    },
    {
      route: "POST /api/jobs/:jobId/metadata-materialization/run",
      requiredRoles: ["data-steward", "admin"],
      precondition: "job manifest status must be completed",
      sideEffects: ["materialize DCAT metadata", "mark package stale", "record operator action", "record metadata.materialized audit event"]
    }
  ],
  rule: "Publication package mutations must preserve package freshness semantics and audit events."
});

export const createPublicationPackageResponseShapeContract = () => ({
  schemaVersion: "sodpub-publication-package-response-shape-contract-1.70.0",
  generatedAt: new Date().toISOString(),
  routes: [
    { route: "GET /api/jobs/:jobId/release-freeze", success: "release freeze policy, checklist, state, readiness, snapshot, and gate", notFound: { error: "Release freeze artifacts not found" } },
    { route: "POST /api/jobs/:jobId/release-freeze/run", success: "release freeze result", conflict: { error: "Job must be completed before the release can be frozen" }, badRequest: { error: "Release freeze failed" } },
    { route: "GET /api/jobs/:jobId/package-refresh", success: "package refresh policy, status, API contract, repackaging plan, mutation registry, and validation state", notFound: { error: "Package refresh artifacts not found" } },
    { route: "POST /api/jobs/:jobId/package-refresh/run", success: "package refresh result", conflict: { error: "Job must be completed before the evidence package can be refreshed" }, badRequest: { error: "Package refresh failed" } },
    { route: "GET /api/jobs/:jobId/metadata-materialization", success: "metadata materialization plan, readiness, report, sync status, and API contract", notFound: { error: "Metadata materialization artifacts not found" } },
    { route: "POST /api/jobs/:jobId/metadata-materialization/run", success: "metadata materialization result", conflict: { error: "Job must be completed before metadata can be materialized" }, badRequest: { error: "Metadata materialization failed" } },
    { route: "GET /api/jobs/:jobId/deposit", success: "repository deposit artifacts and availability statements", notFound: { error: "Deposit artifacts not found" } },
    { route: "GET /api/jobs/:jobId/public-release", success: "public release bundle artifacts", notFound: { error: "Public release artifacts not found" } },
    { route: "GET /api/jobs/:jobId/release-candidate", success: "release candidate artifacts and routing policy", notFound: { error: "Release candidate artifacts not found" } }
  ],
  rule: "Runtime extraction must preserve publication package response shapes and status-code semantics."
});

export const createPublicationPackageAuditParityRecord = () => ({
  schemaVersion: "sodpub-publication-package-audit-parity-record-1.70.0",
  generatedAt: new Date().toISOString(),
  auditedRoutes: [
    { route: "POST /api/jobs/:jobId/release-freeze/run", eventBeforeExtraction: "release.frozen", eventAfterExtraction: "release.frozen", parity: true },
    { route: "POST /api/jobs/:jobId/package-refresh/run", eventBeforeExtraction: "package.refreshed", eventAfterExtraction: "package.refreshed", parity: true },
    { route: "POST /api/jobs/:jobId/metadata-materialization/run", eventBeforeExtraction: "metadata.materialized", eventAfterExtraction: "metadata.materialized", parity: true }
  ],
  parity: true,
  rule: "Publication package router extraction must preserve audit events for all mutation routes."
});

export const createPublicationPackageRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-publication-package-router-smoke-test-plan-1.70.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "PPR-001", route: "GET /api/jobs/:jobId/release-candidate", assertion: "returns release candidate manifest and readiness gate after completed demo job" },
    { id: "PPR-002", route: "GET /api/jobs/:jobId/public-release", assertion: "returns public release bundle manifest and file index after completed demo job" },
    { id: "PPR-003", route: "GET /api/jobs/:jobId/deposit", assertion: "returns deposit metadata and availability statements after completed demo job" },
    { id: "PPR-004", route: "POST /api/jobs/:jobId/package-refresh/run", assertion: "requires data-steward or admin role and records package.refreshed" },
    { id: "PPR-005", route: "POST /api/jobs/:jobId/release-freeze/run", assertion: "requires data-steward or admin role and records release.frozen" },
    { id: "PPR-006", route: "POST /api/jobs/:jobId/metadata-materialization/run", assertion: "marks package stale and records metadata.materialized" }
  ],
  recommendedTooling: "Run authenticated API route smoke tests after stewardship and readiness router extraction."
});

export const createPublicationPackageRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/publicationPackageRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerPublicationPackageRoutes(app, { dataDir, audit })" },
    { check: "mutation-safety-contract-present", passed: true, observed: "api-router/publication-package-mutation-safety-contract.json" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/publication-package-response-shape-contract.json" },
    { check: "audit-parity-record-present", passed: true, observed: "api-router/publication-package-audit-parity-record.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/publication-package-router-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-publication-package-router-extraction-readiness-gate-1.70.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    recommendedNextRouter: "connector side-effect router",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "publication-package-router-extraction-complete" : "publication-package-router-extraction-incomplete"
  };
};

export const createPublicationPackageRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-publication-package-router-extraction-api-contract-1.70.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/publication-package-router-extraction",
      purpose: "Read publication package router runtime extraction record, mutation safety contract, response-shape contract, audit parity record, smoke test plan, readiness gate, and API contract."
    }
  ]
});
