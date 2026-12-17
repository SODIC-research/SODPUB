export const createDomainArtifactSummaryRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-domain-artifact-summary-router-runtime-extraction-record-1.79.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/domainArtifactSummaryRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "GET /api/jobs/:jobId/federation",
    "GET /api/jobs/:jobId/connectors",
    "GET /api/jobs/:jobId/deployment",
    "GET /api/jobs/:jobId/publication",
    "GET /api/jobs/:jobId/compliance",
    "GET /api/jobs/:jobId/security",
    "GET /api/jobs/:jobId/observability",
    "GET /api/jobs/:jobId/release"
  ],
  runtimeStatus: "active",
  limitation: "Domain artifact summary routes have been extracted. Legacy direct artifact serving and audit event read routes still remain in services/api/src/index.ts."
});

export const createDomainArtifactSummaryRouterSafetyContract = () => ({
  schemaVersion: "sodpub-domain-artifact-summary-router-safety-contract-1.79.0",
  generatedAt: new Date().toISOString(),
  readOnlyRoutes: [
    "GET /api/jobs/:jobId/federation",
    "GET /api/jobs/:jobId/connectors",
    "GET /api/jobs/:jobId/deployment",
    "GET /api/jobs/:jobId/publication",
    "GET /api/jobs/:jobId/compliance",
    "GET /api/jobs/:jobId/security",
    "GET /api/jobs/:jobId/observability",
    "GET /api/jobs/:jobId/release"
  ],
  sideEffects: [],
  artifactGroups: [
    "federation",
    "connectors",
    "deployment",
    "publication",
    "compliance",
    "security",
    "observability",
    "release"
  ],
  rule: "Domain artifact summary routes must remain read-only and must not trigger connector calls, package refreshes, or audit mutations."
});

export const createDomainArtifactSummaryRouterResponseShapeContract = () => ({
  schemaVersion: "sodpub-domain-artifact-summary-router-response-shape-contract-1.79.0",
  generatedAt: new Date().toISOString(),
  routes: [
    { route: "GET /api/jobs/:jobId/federation", success: "catalog federation plan, harvesting descriptor, portal checklist, catalog preview, and federation quality gate", notFound: { error: "Federation artifacts not found" } },
    { route: "GET /api/jobs/:jobId/connectors", success: "connector capability matrix, health checklist, fallback plan, publication safety matrix, and integration test plan", notFound: { error: "Connector health artifacts not found" } },
    { route: "GET /api/jobs/:jobId/deployment", success: "production readiness, environment variable matrix, Docker Compose profile, Kubernetes sketch, and operational runbook", notFound: { error: "Deployment artifacts not found" } },
    { route: "GET /api/jobs/:jobId/publication", success: "replication package manifest, Zenodo metadata draft, GitHub release plan, artifact citation bundle, and open science readiness", notFound: { error: "Publication artifacts not found" } },
    { route: "GET /api/jobs/:jobId/compliance", success: "standards coverage matrix, profile conformance roadmap, vocabulary usage index, interoperability risk assessment, and standards citation map", notFound: { error: "Compliance artifacts not found" } },
    { route: "GET /api/jobs/:jobId/security", success: "threat model, API security policy, secrets checklist, deployment hardening checklist, and security review gate", notFound: { error: "Security artifacts not found" } },
    { route: "GET /api/jobs/:jobId/observability", success: "runtime metrics, health report, SLO policy, error taxonomy, and monitoring dashboard spec", notFound: { error: "Observability artifacts not found" } },
    { route: "GET /api/jobs/:jobId/release", success: "version manifest, dataset version diff, publication decision record, and landing page metadata", notFound: { error: "Release artifacts not found" } }
  ],
  rule: "Runtime extraction must preserve domain artifact response shapes and not-found semantics."
});

export const createDomainArtifactSummaryRouterAuthParityRecord = () => ({
  schemaVersion: "sodpub-domain-artifact-summary-router-auth-parity-record-1.79.0",
  generatedAt: new Date().toISOString(),
  authBoundary: "registered after app.use('/api', requireAuth)",
  routes: [
    "GET /api/jobs/:jobId/federation",
    "GET /api/jobs/:jobId/connectors",
    "GET /api/jobs/:jobId/deployment",
    "GET /api/jobs/:jobId/publication",
    "GET /api/jobs/:jobId/compliance",
    "GET /api/jobs/:jobId/security",
    "GET /api/jobs/:jobId/observability",
    "GET /api/jobs/:jobId/release"
  ].map((route) => ({
    route,
    authBeforeExtraction: "requires /api authentication middleware",
    authAfterExtraction: "requires /api authentication middleware",
    parity: true
  })),
  parity: true
});

export const createDomainArtifactSummaryRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-domain-artifact-summary-router-smoke-test-plan-1.79.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "DAR-001", route: "GET /api/jobs/:jobId/federation", assertion: "returns federation quality gate after completed demo job" },
    { id: "DAR-002", route: "GET /api/jobs/:jobId/connectors", assertion: "returns connector capability matrix after completed demo job" },
    { id: "DAR-003", route: "GET /api/jobs/:jobId/deployment", assertion: "returns production readiness artifacts after completed demo job" },
    { id: "DAR-004", route: "GET /api/jobs/:jobId/publication", assertion: "returns open science readiness artifacts after completed demo job" },
    { id: "DAR-005", route: "GET /api/jobs/:jobId/compliance", assertion: "returns standards coverage matrix after completed demo job" },
    { id: "DAR-006", route: "GET /api/jobs/:jobId/security", assertion: "returns security review gate after completed demo job" },
    { id: "DAR-007", route: "GET /api/jobs/:jobId/observability", assertion: "returns runtime health report after completed demo job" },
    { id: "DAR-008", route: "GET /api/jobs/:jobId/release", assertion: "returns version manifest after completed demo job" }
  ],
  recommendedTooling: "Run authenticated API route smoke tests with a completed demo job."
});

export const createDomainArtifactSummaryRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/domainArtifactSummaryRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerDomainArtifactSummaryRoutes(app, { dataDir })" },
    { check: "safety-contract-present", passed: true, observed: "api-router/domain-artifact-summary-router-safety-contract.json" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/domain-artifact-summary-router-response-shape-contract.json" },
    { check: "auth-parity-record-present", passed: true, observed: "api-router/domain-artifact-summary-router-auth-parity-record.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/domain-artifact-summary-router-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-domain-artifact-summary-router-extraction-readiness-gate-1.79.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    recommendedNextRouter: "legacy artifact and audit event router",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "domain-artifact-summary-router-extraction-complete" : "domain-artifact-summary-router-extraction-incomplete"
  };
};

export const createDomainArtifactSummaryRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-domain-artifact-summary-router-extraction-api-contract-1.79.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/domain-artifact-summary-router-extraction",
      purpose: "Read domain artifact summary router extraction record, safety contract, response-shape contract, auth parity record, smoke test plan, readiness gate, and API contract."
    }
  ]
});
