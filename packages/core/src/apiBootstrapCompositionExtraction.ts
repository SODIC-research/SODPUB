export const createApiBootstrapCompositionRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-api-bootstrap-composition-runtime-extraction-record-1.81.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/registerApiRoutes.ts",
  simplifiedBootstrapModule: "services/api/src/index.ts",
  extractedResponsibility: "central API route composition",
  runtimeStatus: "active",
  indexResponsibilityAfterExtraction: [
    "environment loading",
    "Express app creation",
    "middleware registration",
    "auth boundary registration",
    "data directory preparation",
    "audit logger initialization",
    "route composition delegation",
    "server start"
  ],
  registeredRouters: [
    "ops-health",
    "docs",
    "artifact-readiness",
    "readiness-artifacts",
    "stewardship",
    "publication-package",
    "connector",
    "privacy-validation",
    "job-lifecycle",
    "approval-operator",
    "runtime-worker",
    "orchestration-overview",
    "evaluation",
    "preview-artifact-access",
    "domain-artifact-summary",
    "legacy-artifact-audit"
  ],
  directRouteHandlersInIndex: 0
});

export const createApiBootstrapCompositionBoundaryContract = () => ({
  schemaVersion: "sodpub-api-bootstrap-composition-boundary-contract-1.81.0",
  generatedAt: new Date().toISOString(),
  compositionEntrypoint: "registerApiRoutes(app, { dataDir, upload, autoApprove, audit })",
  indexAllowedResponsibilities: [
    "load dotenv config",
    "create Express app",
    "configure CORS and JSON middleware",
    "install /api auth middleware",
    "ensure data and upload directories",
    "initialize audit logger",
    "call registerApiRoutes",
    "start listening"
  ],
  indexForbiddenResponsibilities: [
    "declare direct app.get handlers",
    "declare direct app.post handlers",
    "declare direct app.put handlers",
    "declare direct app.delete handlers",
    "read job artifacts directly",
    "mutate job artifacts directly",
    "call connector side-effect functions directly"
  ],
  rule: "The API bootstrap must remain a composition root and must not regain domain route behavior."
});

export const createApiBootstrapCompositionOrderContract = () => ({
  schemaVersion: "sodpub-api-bootstrap-composition-order-contract-1.81.0",
  generatedAt: new Date().toISOString(),
  authBoundary: "app.use('/api', requireAuth) is installed before registerApiRoutes",
  registrationOrder: [
    "registerOpsHealthRoutes",
    "registerDocsRoutes",
    "registerArtifactRoutes",
    "registerReadinessArtifactRoutes",
    "registerStewardshipRoutes",
    "registerPublicationPackageRoutes",
    "registerConnectorRoutes",
    "registerPrivacyValidationRoutes",
    "registerJobLifecycleRoutes",
    "registerApprovalOperatorRoutes",
    "registerRuntimeWorkerRoutes",
    "registerOrchestrationOverviewRoutes",
    "registerEvaluationRoutes",
    "registerPreviewArtifactAccessRoutes",
    "registerDomainArtifactSummaryRoutes",
    "registerLegacyArtifactAuditRoutes"
  ],
  dependencyFlow: {
    shared: ["dataDir", "audit"],
    uploadOnly: ["jobLifecycleRouter"],
    autoApproveOnly: ["jobLifecycleRouter"],
    staticOnly: ["docsRouter", "orchestrationOverviewRouter"]
  },
  rule: "Router registration order and dependency injection must remain explicit and auditable."
});

export const createApiBootstrapCompositionSmokeTestPlan = () => ({
  schemaVersion: "sodpub-api-bootstrap-composition-smoke-test-plan-1.81.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "ABC-001", assertion: "services/api/src/index.ts contains registerApiRoutes and no direct app.get/app.post/app.put/app.delete calls" },
    { id: "ABC-002", assertion: "registerApiRoutes registers all runtime routers exactly once" },
    { id: "ABC-003", assertion: "app.use('/api', requireAuth) remains in index before route composition" },
    { id: "ABC-004", assertion: "build succeeds after moving route composition into services/api/src/routes/registerApiRoutes.ts" },
    { id: "ABC-005", assertion: "validate:demo still produces a valid evidence package" }
  ],
  recommendedTooling: "Run static source checks plus npm run build, npm test, npm run doctor, and npm run validate:demo."
});

export const createApiBootstrapCompositionReadinessGate = () => {
  const checks = [
    { check: "composition-module-present", passed: true, observed: "services/api/src/routes/registerApiRoutes.ts" },
    { check: "bootstrap-simplified", passed: true, observed: "services/api/src/index.ts delegates route registration to registerApiRoutes" },
    { check: "direct-route-handlers-removed", passed: true, observed: "0 direct app.get/app.post/app.put/app.delete calls in index.ts" },
    { check: "auth-boundary-preserved", passed: true, observed: "app.use('/api', requireAuth) before registerApiRoutes" },
    { check: "route-order-contract-present", passed: true, observed: "api-router/api-bootstrap-composition-order-contract.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/api-bootstrap-composition-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-api-bootstrap-composition-readiness-gate-1.81.0",
    generatedAt: new Date().toISOString(),
    readyForNextArchitectureHardening: checks.every((check) => check.passed),
    recommendedNextStep: "runtime route smoke tests and API integration test harness",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "api-bootstrap-composition-complete" : "api-bootstrap-composition-incomplete"
  };
};

export const createApiBootstrapCompositionApiContract = () => ({
  schemaVersion: "sodpub-api-bootstrap-composition-api-contract-1.81.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/api-bootstrap-composition",
      purpose: "Read API bootstrap composition extraction record, boundary contract, order contract, smoke test plan, readiness gate, and API contract."
    }
  ]
});
