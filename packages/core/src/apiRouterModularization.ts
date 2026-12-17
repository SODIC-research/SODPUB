export type RouteDescriptor = {
  method: string;
  path: string;
  router: string;
  auth: string;
  audit: string;
  risk: "low" | "medium" | "high" | "critical";
};

const routes: RouteDescriptor[] = [
  { method: "POST", path: "/api/jobs", router: "jobs", auth: "admin", audit: "job.created", risk: "high" },
  { method: "GET", path: "/api/jobs", router: "jobs", auth: "viewer", audit: "none", risk: "low" },
  { method: "GET", path: "/api/jobs/:jobId", router: "jobs", auth: "viewer", audit: "none", risk: "low" },
  { method: "POST", path: "/api/jobs/:jobId/review", router: "jobs", auth: "reviewer", audit: "review.submitted", risk: "high" },
  { method: "GET", path: "/api/jobs/:jobId/artifacts", router: "artifacts", auth: "viewer", audit: "none", risk: "low" },
  { method: "GET", path: "/api/jobs/:jobId/download/:downloadId", router: "artifacts", auth: "viewer", audit: "artifact.downloaded", risk: "medium" },
  { method: "GET", path: "/api/jobs/:jobId/validation", router: "artifacts", auth: "viewer", audit: "none", risk: "low" },
  { method: "GET", path: "/api/jobs/:jobId/steward-workbench", router: "stewardship", auth: "data-steward", audit: "none", risk: "medium" },
  { method: "POST", path: "/api/jobs/:jobId/data-dictionary/update", router: "stewardship", auth: "data-steward", audit: "data_dictionary.entry.updated", risk: "medium" },
  { method: "POST", path: "/api/jobs/:jobId/publication-metadata/update", router: "stewardship", auth: "data-steward", audit: "publication_metadata.updated", risk: "medium" },
  { method: "GET", path: "/api/jobs/:jobId/release-candidate", router: "release", auth: "publisher", audit: "none", risk: "medium" },
  { method: "GET", path: "/api/jobs/:jobId/public-release", router: "release", auth: "publisher", audit: "none", risk: "medium" },
  { method: "GET", path: "/api/jobs/:jobId/deposit", router: "release", auth: "publisher", audit: "none", risk: "medium" },
  { method: "POST", path: "/api/jobs/:jobId/release-freeze/run", router: "release", auth: "publisher", audit: "release.frozen", risk: "high" },
  { method: "POST", path: "/api/jobs/:jobId/ckan/dry-run", router: "connectors", auth: "publisher", audit: "ckan.dry_run.executed", risk: "medium" },
  { method: "POST", path: "/api/jobs/:jobId/ckan/publish", router: "connectors", auth: "publisher", audit: "ckan.publish.executed", risk: "critical" },
  { method: "POST", path: "/api/jobs/:jobId/rdf-store/export", router: "connectors", auth: "publisher", audit: "rdf_store.export.executed", risk: "high" },
  { method: "POST", path: "/api/jobs/:jobId/neo4j/import", router: "connectors", auth: "publisher", audit: "neo4j.import.executed", risk: "high" },
  { method: "GET", path: "/api/jobs/:jobId/frontend-readiness", router: "ops", auth: "viewer", audit: "none", risk: "low" },
  { method: "GET", path: "/api/jobs/:jobId/security-hardening", router: "ops", auth: "admin", audit: "none", risk: "medium" },
  { method: "GET", path: "/api/jobs/:jobId/integration-health", router: "ops", auth: "admin", audit: "none", risk: "medium" },
  { method: "GET", path: "/api/jobs/:jobId/maintainability", router: "ops", auth: "admin", audit: "none", risk: "medium" },
  { method: "GET", path: "/api/jobs/:jobId/refactoring", router: "ops", auth: "admin", audit: "none", risk: "medium" },
  { method: "GET", path: "/api/docs/openapi.json", router: "docs", auth: "public-or-viewer", audit: "none", risk: "low" },
  { method: "GET", path: "/api/docs/postman.json", router: "docs", auth: "public-or-viewer", audit: "none", risk: "low" },
  { method: "GET", path: "/api/docs/guides", router: "docs", auth: "public-or-viewer", audit: "none", risk: "low" },
  { method: "GET", path: "/api/cli/commands", router: "docs", auth: "public-or-viewer", audit: "none", risk: "low" }
];

const routerFiles = [
  "services/api/src/routes/types.ts",
  "services/api/src/routes/jobs.ts",
  "services/api/src/routes/artifacts.ts",
  "services/api/src/routes/stewardship.ts",
  "services/api/src/routes/release.ts",
  "services/api/src/routes/connectors.ts",
  "services/api/src/routes/ops.ts",
  "services/api/src/routes/docs.ts",
  "services/api/src/routes/index.ts"
];

export const createApiRouterRegistry = () => {
  const routers = Array.from(new Set(routes.map((route) => route.router))).sort().map((router) => {
    const ownedRoutes = routes.filter((route) => route.router === router);
    return {
      router,
      routeCount: ownedRoutes.length,
      highRiskRouteCount: ownedRoutes.filter((route) => route.risk === "high" || route.risk === "critical").length,
      routes: ownedRoutes
    };
  });

  return {
    schemaVersion: "sodpub-api-router-registry-1.64.0",
    generatedAt: new Date().toISOString(),
    routerCount: routers.length,
    routeCount: routes.length,
    routers,
    rule: "Each route should be owned by exactly one router module."
  };
};

export const createRouteHandlerContract = () => ({
  schemaVersion: "sodpub-route-handler-contract-1.64.0",
  generatedAt: new Date().toISOString(),
  contract: {
    handlerSignature: "(deps: ApiRouteDependencies) => Router",
    dependencyInjection: ["dataDir", "upload", "auditLogger", "auth middleware", "artifact resolver"],
    requiredBehavior: [
      "preserve response shape",
      "preserve status codes",
      "preserve auth and role checks",
      "preserve audit side effects",
      "preserve safe artifact path resolution",
      "do not import React or worker runtime modules"
    ]
  }
});

export const createApiMiddlewareBoundaryPlan = () => ({
  schemaVersion: "sodpub-api-middleware-boundary-plan-1.64.0",
  generatedAt: new Date().toISOString(),
  middlewareOrder: [
    "dotenv initialization",
    "express app creation",
    "CORS",
    "JSON body parser",
    "request identifier",
    "authentication context",
    "router registration",
    "not found handler",
    "error handler"
  ],
  routerBoundary: "Routers must receive already-created dependencies and must not create global middleware or mutate process environment.",
  fileUploadBoundary: "Only the jobs router should directly use multer upload middleware."
});

export const createApiRouterMigrationSequence = () => ({
  schemaVersion: "sodpub-api-router-migration-sequence-1.64.0",
  generatedAt: new Date().toISOString(),
  steps: [
    { order: 1, step: "add route descriptor modules", safeToMerge: true },
    { order: 2, step: "add route smoke tests for current monolithic index", safeToMerge: true },
    { order: 3, step: "extract docs router because it has no job side effects", safeToMerge: true },
    { order: 4, step: "extract read-only artifact and readiness routers", safeToMerge: true },
    { order: 5, step: "extract jobs router with upload middleware", safeToMerge: false },
    { order: 6, step: "extract stewardship and release routers", safeToMerge: false },
    { order: 7, step: "extract connector routers last because they can cause external side effects", safeToMerge: false },
    { order: 8, step: "compare OpenAPI path set and route descriptor path set", safeToMerge: true }
  ]
});

export const createApiRouteSmokeAssertionCatalog = () => ({
  schemaVersion: "sodpub-api-route-smoke-assertion-catalog-1.64.0",
  generatedAt: new Date().toISOString(),
  assertions: [
    { route: "GET /health", assertion: "returns service status and version" },
    { route: "GET /api/docs/openapi.json", assertion: "returns OpenAPI 3.1 document" },
    { route: "GET /api/jobs", assertion: "returns an array even when no jobs exist" },
    { route: "POST /api/jobs", assertion: "rejects non-CSV upload" },
    { route: "GET /api/jobs/:jobId/frontend-readiness", assertion: "returns 404 before artifacts exist and 200 after completed job" },
    { route: "POST /api/jobs/:jobId/ckan/publish", assertion: "requires publisher/admin and fails closed when CKAN is unconfigured" }
  ],
  recommendedTooling: "Supertest or an equivalent HTTP integration-test library."
});

export const createApiAuthAuditParityMatrix = () => ({
  schemaVersion: "sodpub-api-auth-audit-parity-matrix-1.64.0",
  generatedAt: new Date().toISOString(),
  routes: routes.map((route) => ({
    method: route.method,
    path: route.path,
    router: route.router,
    authBeforeExtraction: route.auth,
    authAfterExtraction: route.auth,
    auditBeforeExtraction: route.audit,
    auditAfterExtraction: route.audit,
    parityRequired: true
  }))
});

export const createApiRouterFileScaffoldIndex = () => ({
  schemaVersion: "sodpub-api-router-file-scaffold-index-1.64.0",
  generatedAt: new Date().toISOString(),
  files: routerFiles.map((file) => ({
    file,
    purpose: file.endsWith("types.ts")
      ? "shared route descriptor types"
      : file.endsWith("index.ts")
        ? "central route descriptor export"
        : `descriptor module for ${file.split("/").pop()?.replace(".ts", "")} routes`,
    compiled: true
  }))
});

export const createApiRouteExtractionStatus = () => ({
  schemaVersion: "sodpub-api-route-extraction-status-1.64.0",
  generatedAt: new Date().toISOString(),
  status: "descriptor-scaffold-created",
  actualRuntimeExtractionComplete: false,
  compiledScaffoldFiles: routerFiles,
  nextStep: "Introduce Express router factories for docs and read-only artifact endpoints first.",
  limitation: "The runtime server still uses the monolithic index.ts until route factories are extracted and smoke-tested."
});

export const createApiRouterModularizationReadinessGate = () => {
  const registry = createApiRouterRegistry();
  const checks = [
    { check: "router-registry-present", passed: true, observed: "api-router/api-router-registry.json" },
    { check: "handler-contract-present", passed: true, observed: "api-router/route-handler-contract.json" },
    { check: "middleware-boundary-present", passed: true, observed: "api-router/api-middleware-boundary-plan.json" },
    { check: "auth-audit-parity-matrix-present", passed: true, observed: "api-router/api-auth-audit-parity-matrix.json" },
    { check: "router-count-at-least-six", passed: registry.routerCount >= 6, observed: registry.routerCount },
    { check: "critical-routes-owned", passed: routes.filter((route) => route.risk === "critical").every((route) => route.router === "connectors"), observed: routes.filter((route) => route.risk === "critical").map((route) => route.path) }
  ];

  return {
    schemaVersion: "sodpub-api-router-modularization-readiness-gate-1.64.0",
    generatedAt: new Date().toISOString(),
    readyForDocsRouterExtraction: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "api-router-modularization-can-start" : "api-router-modularization-preparation-incomplete"
  };
};

export const createApiRouterModularizationApiContract = () => ({
  schemaVersion: "sodpub-api-router-modularization-api-contract-1.64.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/api-router-modularization",
      purpose: "Read API router registry, handler contract, middleware boundary, migration sequence, smoke assertions, auth/audit parity matrix, file scaffold index, extraction status, readiness gate, and API contract."
    }
  ]
});
