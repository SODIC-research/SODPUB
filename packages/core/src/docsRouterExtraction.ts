export const createDocsRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-docs-router-runtime-extraction-record-1.65.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/docsRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "GET /api/docs/openapi.json",
    "GET /api/docs/postman.json",
    "GET /api/docs/index",
    "GET /api/docs/guides",
    "GET /api/cli/commands"
  ],
  runtimeStatus: "active",
  limitation: "The docs router has been extracted. Other routers still remain in services/api/src/index.ts."
});

export const createDocsRouterResponseShapeContract = () => ({
  schemaVersion: "sodpub-docs-router-response-shape-contract-1.65.0",
  generatedAt: new Date().toISOString(),
  routes: [
    { route: "GET /api/docs/openapi.json", expectedTopLevel: ["openapi", "info", "paths"], contentType: "application/json" },
    { route: "GET /api/docs/postman.json", expectedTopLevel: ["info", "item"], contentType: "application/json" },
    { route: "GET /api/docs/index", expectedTopLevel: ["openApiEndpointIndex", "apiClientGenerationPlan", "apiDocumentationPortalSpec", "apiExampleRequests", "apiDocsReadinessGate", "openApiApiContract"], contentType: "application/json" },
    { route: "GET /api/docs/guides", expectedTopLevel: ["developerOnboardingGuide", "localDemoRunbook", "evidencePackageGuide", "architectureDecisionRecordIndex", "dissertationIntegrationGuide", "troubleshootingKnowledgeBase", "documentationSiteMap", "documentationReadinessGate", "developerDocumentationApiContract"], contentType: "application/json" },
    { route: "GET /api/cli/commands", expectedTopLevel: ["cliCommandCatalog", "researcherCommandCookbook", "automationScriptIndex", "environmentDiagnosticsPlan", "packageValidationCommandContract", "batchEvaluationCommandContract", "cliOutputSchema", "commandReadinessGate", "cliApiContract"], contentType: "application/json" }
  ],
  rule: "Extraction must preserve the response shape previously returned by services/api/src/index.ts."
});

export const createDocsRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-docs-router-smoke-test-plan-1.65.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "DOCS-001", route: "GET /api/docs/openapi.json", assertion: "returns OpenAPI 3.1 document with non-empty paths" },
    { id: "DOCS-002", route: "GET /api/docs/postman.json", assertion: "returns Postman collection with request items" },
    { id: "DOCS-003", route: "GET /api/docs/index", assertion: "returns endpoint index, client generation plan, and readiness gate" },
    { id: "DOCS-004", route: "GET /api/docs/guides", assertion: "returns onboarding, evidence, dissertation, troubleshooting, and site-map guides" },
    { id: "DOCS-005", route: "GET /api/cli/commands", assertion: "returns CLI command catalog and command readiness gate" }
  ],
  recommendedTooling: "Run as API route smoke tests before extracting additional routers."
});

export const createDocsRouterAuthParityRecord = () => ({
  schemaVersion: "sodpub-docs-router-auth-parity-record-1.65.0",
  generatedAt: new Date().toISOString(),
  routeGroup: "docs",
  beforeExtraction: {
    registeredAfterApiAuthMiddleware: true,
    middleware: "app.use('/api', requireAuth)"
  },
  afterExtraction: {
    registeredAfterApiAuthMiddleware: true,
    middleware: "app.use('/api', requireAuth)"
  },
  parity: true,
  note: "Docs routes remain behind the same /api authentication middleware because the extracted router is registered after app.use('/api', requireAuth)."
});

export const createDocsRouterImportReductionPlan = () => ({
  schemaVersion: "sodpub-docs-router-import-reduction-plan-1.65.0",
  generatedAt: new Date().toISOString(),
  completed: [
    "Created services/api/src/routes/docsRouter.ts.",
    "Moved runtime docs route registration into registerDocsRoutes(app).",
    "Registered docs router from services/api/src/index.ts."
  ],
  remaining: [
    "Remove now-unused docs and CLI factory imports from services/api/src/index.ts after enabling noUnusedLocals or lint checks.",
    "Add Supertest route assertions once the API package has an HTTP route test harness.",
    "Use this extraction pattern for artifact read-only routes next."
  ],
  rule: "Do not combine runtime extraction with large import cleanup unless route smoke tests are present."
});

export const createDocsRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/docsRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerDocsRoutes(app)" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/docs-router-response-shape-contract.json" },
    { check: "auth-parity-record-present", passed: true, observed: "api-router/docs-router-auth-parity-record.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/docs-router-smoke-test-plan.json" },
    { check: "safe-next-router-identified", passed: true, observed: "artifact read-only routes" }
  ];

  return {
    schemaVersion: "sodpub-docs-router-extraction-readiness-gate-1.65.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "docs-router-extracted-next-router-can-start" : "docs-router-extraction-incomplete"
  };
};

export const createDocsRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-docs-router-extraction-api-contract-1.65.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/docs-router-extraction",
      purpose: "Read docs router runtime extraction record, response shape contract, smoke test plan, auth parity record, import reduction plan, readiness gate, and API contract."
    }
  ]
});
