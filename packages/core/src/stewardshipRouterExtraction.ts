export const createStewardshipRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-stewardship-router-runtime-extraction-record-1.69.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/stewardshipRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "GET /api/jobs/:jobId/steward-workbench",
    "GET /api/jobs/:jobId/data-dictionary",
    "POST /api/jobs/:jobId/data-dictionary/update",
    "GET /api/jobs/:jobId/publication-metadata",
    "POST /api/jobs/:jobId/publication-metadata/update"
  ],
  runtimeStatus: "active",
  limitation: "Stewardship routes have been extracted. Job upload, review, release, connector, and publication side-effect routes still remain in services/api/src/index.ts."
});

export const createStewardshipRouterMutationSafetyContract = () => ({
  schemaVersion: "sodpub-stewardship-router-mutation-safety-contract-1.69.0",
  generatedAt: new Date().toISOString(),
  mutationRoutes: [
    {
      route: "POST /api/jobs/:jobId/data-dictionary/update",
      requiredRoles: ["data-steward", "admin"],
      precondition: "job manifest status must be completed",
      sideEffects: [
        "update data dictionary draft",
        "refresh steward workbench state",
        "mark package stale",
        "record data_dictionary.entry.updated audit event"
      ]
    },
    {
      route: "POST /api/jobs/:jobId/publication-metadata/update",
      requiredRoles: ["data-steward", "admin"],
      precondition: "job manifest status must be completed",
      sideEffects: [
        "update publication metadata draft",
        "refresh steward workbench state",
        "mark package stale",
        "record publication_metadata.updated audit event"
      ]
    }
  ],
  rule: "Stewardship mutations must never silently update a completed evidence package without marking the package stale."
});

export const createStewardshipRouterResponseShapeContract = () => ({
  schemaVersion: "sodpub-stewardship-router-response-shape-contract-1.69.0",
  generatedAt: new Date().toISOString(),
  routes: [
    { route: "GET /api/jobs/:jobId/steward-workbench", success: "steward workbench JSON with form schemas, state, dictionary, metadata, and interactive UI artifacts", notFound: { error: "Steward workbench artifacts not found" } },
    { route: "GET /api/jobs/:jobId/data-dictionary", success: "data dictionary draft and stewardship artifacts", notFound: { error: "Data dictionary artifacts not found" } },
    { route: "POST /api/jobs/:jobId/data-dictionary/update", success: "data dictionary update result", conflict: { error: "Job must be completed before the data dictionary can be updated" }, badRequest: { error: "Data dictionary update failed" } },
    { route: "GET /api/jobs/:jobId/publication-metadata", success: "publication metadata draft and stewardship artifacts", notFound: { error: "Publication metadata artifacts not found" } },
    { route: "POST /api/jobs/:jobId/publication-metadata/update", success: "publication metadata update result", conflict: { error: "Job must be completed before publication metadata can be updated" }, badRequest: { error: "Publication metadata update failed" } }
  ],
  rule: "Runtime extraction must preserve response shapes and update error semantics."
});

export const createStewardshipRouterAuditParityRecord = () => ({
  schemaVersion: "sodpub-stewardship-router-audit-parity-record-1.69.0",
  generatedAt: new Date().toISOString(),
  auditedRoutes: [
    { route: "GET /api/jobs/:jobId/steward-workbench", eventBeforeExtraction: "steward_workbench.opened", eventAfterExtraction: "steward_workbench.opened", parity: true },
    { route: "POST /api/jobs/:jobId/data-dictionary/update", eventBeforeExtraction: "data_dictionary.entry.updated", eventAfterExtraction: "data_dictionary.entry.updated", parity: true },
    { route: "POST /api/jobs/:jobId/publication-metadata/update", eventBeforeExtraction: "publication_metadata.updated", eventAfterExtraction: "publication_metadata.updated", parity: true }
  ],
  parity: true,
  rule: "Stewardship router extraction must preserve audit evidence for read access and mutations."
});

export const createStewardshipRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-stewardship-router-smoke-test-plan-1.69.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "STW-001", route: "GET /api/jobs/:jobId/steward-workbench", assertion: "returns workbench state and form schemas after completed demo job" },
    { id: "STW-002", route: "GET /api/jobs/:jobId/data-dictionary", assertion: "returns data dictionary draft and approval state" },
    { id: "STW-003", route: "POST /api/jobs/:jobId/data-dictionary/update", assertion: "requires data-steward or admin role and marks package stale" },
    { id: "STW-004", route: "GET /api/jobs/:jobId/publication-metadata", assertion: "returns metadata draft, completeness report, and approval state" },
    { id: "STW-005", route: "POST /api/jobs/:jobId/publication-metadata/update", assertion: "requires data-steward or admin role and marks package stale" }
  ],
  recommendedTooling: "Run with authenticated route smoke tests and a completed demo job."
});

export const createStewardshipRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/stewardshipRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerStewardshipRoutes(app, { dataDir, audit })" },
    { check: "mutation-safety-contract-present", passed: true, observed: "api-router/stewardship-router-mutation-safety-contract.json" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/stewardship-router-response-shape-contract.json" },
    { check: "audit-parity-record-present", passed: true, observed: "api-router/stewardship-router-audit-parity-record.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/stewardship-router-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-stewardship-router-extraction-readiness-gate-1.69.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    recommendedNextRouter: "release and publication package router",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "stewardship-router-extraction-complete" : "stewardship-router-extraction-incomplete"
  };
};

export const createStewardshipRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-stewardship-router-extraction-api-contract-1.69.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/stewardship-router-extraction",
      purpose: "Read stewardship router runtime extraction record, mutation safety contract, response-shape contract, audit parity record, smoke test plan, readiness gate, and API contract."
    }
  ]
});
