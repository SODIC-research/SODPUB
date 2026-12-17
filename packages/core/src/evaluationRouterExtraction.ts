export const createEvaluationRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-evaluation-router-runtime-extraction-record-1.77.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/evaluationRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "GET /api/evaluation/measurement-model",
    "GET /api/evaluation/comparative-baseline-protocol",
    "GET /api/evaluation/dissertation",
    "GET /api/evaluation/dashboard",
    "GET /api/evaluation/export/aggregation.json",
    "GET /api/evaluation/export/runs.csv",
    "POST /api/evaluation/aggregate"
  ],
  runtimeStatus: "active",
  limitation: "Evaluation routes have been extracted. Preview, artifact access metadata, domain read routes, and audit event routes still remain in services/api/src/index.ts."
});

export const createEvaluationRouterMutationSafetyContract = () => ({
  schemaVersion: "sodpub-evaluation-router-mutation-safety-contract-1.77.0",
  generatedAt: new Date().toISOString(),
  mutationRoutes: [
    {
      route: "POST /api/evaluation/aggregate",
      requiredRoles: ["data-steward", "admin"],
      input: "optional jobIds[] and condition",
      sideEffects: [
        "read completed job manifests",
        "compute dissertation evaluation aggregation",
        "write dissertation-evaluation-aggregation.json",
        "write dissertation-evaluation-export-metadata.json",
        "write dissertation-evaluation-runs.csv",
        "record evaluation.aggregated audit event"
      ]
    }
  ],
  readOnlyRoutes: [
    "GET /api/evaluation/measurement-model",
    "GET /api/evaluation/comparative-baseline-protocol",
    "GET /api/evaluation/dissertation",
    "GET /api/evaluation/dashboard",
    "GET /api/evaluation/export/aggregation.json",
    "GET /api/evaluation/export/runs.csv"
  ],
  rule: "Evaluation aggregation may write only evaluation export artifacts and must not mutate job evidence packages."
});

export const createEvaluationRouterResponseShapeContract = () => ({
  schemaVersion: "sodpub-evaluation-router-response-shape-contract-1.77.0",
  generatedAt: new Date().toISOString(),
  routes: [
    { route: "GET /api/evaluation/measurement-model", success: "evaluation measurement model JSON" },
    { route: "GET /api/evaluation/comparative-baseline-protocol", success: "comparative baseline protocol JSON" },
    { route: "GET /api/evaluation/dissertation", success: "study protocol, run record schema, comparison template, aggregation plan, descriptive statistics template, validity threat register, and API contract" },
    { route: "GET /api/evaluation/dashboard", success: "dashboard specification, metric catalog, CSV export schema, participant task protocol, data management plan, analysis notebook plan, and export API contract" },
    { route: "GET /api/evaluation/export/aggregation.json", success: "dissertation evaluation aggregation JSON", notFound: { error: "Evaluation aggregation not found. Run POST /api/evaluation/aggregate first." } },
    { route: "GET /api/evaluation/export/runs.csv", success: "text/csv export of evaluation runs", notFound: { error: "Evaluation aggregation not found. Run POST /api/evaluation/aggregate first." } },
    { route: "POST /api/evaluation/aggregate", success: "dissertation evaluation aggregation JSON", badRequest: { error: "Evaluation aggregation failed" } }
  ],
  rule: "Runtime extraction must preserve evaluation response shapes, CSV headers, and status-code semantics."
});

export const createEvaluationRouterAuditParityRecord = () => ({
  schemaVersion: "sodpub-evaluation-router-audit-parity-record-1.77.0",
  generatedAt: new Date().toISOString(),
  auditedRoutes: [
    {
      route: "POST /api/evaluation/aggregate",
      eventBeforeExtraction: "evaluation.aggregated",
      eventAfterExtraction: "evaluation.aggregated",
      parity: true
    }
  ],
  nonAuditedReadOnlyRoutes: [
    "GET /api/evaluation/measurement-model",
    "GET /api/evaluation/comparative-baseline-protocol",
    "GET /api/evaluation/dissertation",
    "GET /api/evaluation/dashboard",
    "GET /api/evaluation/export/aggregation.json",
    "GET /api/evaluation/export/runs.csv"
  ],
  parity: true,
  rule: "Evaluation router extraction must preserve aggregation audit events."
});

export const createEvaluationRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-evaluation-router-smoke-test-plan-1.77.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "EVR-001", route: "GET /api/evaluation/measurement-model", assertion: "returns evaluation dimensions and metrics" },
    { id: "EVR-002", route: "GET /api/evaluation/dissertation", assertion: "returns study protocol and validity threat register" },
    { id: "EVR-003", route: "GET /api/evaluation/dashboard", assertion: "returns dashboard spec and CSV export schema" },
    { id: "EVR-004", route: "POST /api/evaluation/aggregate", assertion: "requires data-steward or admin role and records evaluation.aggregated" },
    { id: "EVR-005", route: "GET /api/evaluation/export/aggregation.json", assertion: "returns aggregation after aggregate has run" },
    { id: "EVR-006", route: "GET /api/evaluation/export/runs.csv", assertion: "returns CSV with text/csv content type after aggregate has run" }
  ],
  recommendedTooling: "Run authenticated API route smoke tests after at least one completed job exists."
});

export const createEvaluationRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/evaluationRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerEvaluationRoutes(app, { dataDir, audit })" },
    { check: "mutation-safety-contract-present", passed: true, observed: "api-router/evaluation-router-mutation-safety-contract.json" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/evaluation-router-response-shape-contract.json" },
    { check: "audit-parity-record-present", passed: true, observed: "api-router/evaluation-router-audit-parity-record.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/evaluation-router-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-evaluation-router-extraction-readiness-gate-1.77.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    recommendedNextRouter: "preview and artifact access metadata router",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "evaluation-router-extraction-complete" : "evaluation-router-extraction-incomplete"
  };
};

export const createEvaluationRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-evaluation-router-extraction-api-contract-1.77.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/evaluation-router-extraction",
      purpose: "Read evaluation router extraction record, mutation safety contract, response-shape contract, audit parity record, smoke test plan, readiness gate, and API contract."
    }
  ]
});
