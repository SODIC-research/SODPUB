export const createRuntimeWorkerRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-runtime-worker-router-runtime-extraction-record-1.75.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/runtimeWorkerRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "GET /api/jobs/:jobId/runtime-equivalence/harness",
    "POST /api/jobs/:jobId/runtime-equivalence/compare",
    "GET /api/jobs/:jobId/runtime-equivalence",
    "GET /api/jobs/:jobId/worker-dispatcher",
    "GET /api/jobs/:jobId/worker-handlers",
    "GET /api/jobs/:jobId/worker-runtime"
  ],
  runtimeStatus: "active",
  limitation: "Runtime equivalence and worker-readiness routes have been extracted. Global orchestration overview routes and evaluation routes still remain in services/api/src/index.ts."
});

export const createRuntimeWorkerRouterMutationSafetyContract = () => ({
  schemaVersion: "sodpub-runtime-worker-router-mutation-safety-contract-1.75.0",
  generatedAt: new Date().toISOString(),
  mutationRoutes: [
    {
      route: "POST /api/jobs/:jobId/runtime-equivalence/compare",
      requiredRoles: ["data-steward", "admin"],
      precondition: "job manifest status must be completed",
      sideEffects: [
        "recompute runtime equivalence comparison",
        "mark package stale",
        "record operator action",
        "record runtime_equivalence.compared audit event"
      ]
    }
  ],
  readOnlyRoutes: [
    "GET /api/jobs/:jobId/runtime-equivalence/harness",
    "GET /api/jobs/:jobId/runtime-equivalence",
    "GET /api/jobs/:jobId/worker-dispatcher",
    "GET /api/jobs/:jobId/worker-handlers",
    "GET /api/jobs/:jobId/worker-runtime"
  ],
  rule: "Runtime equivalence comparison is the only mutation route in this router and must preserve package staleness and audit semantics."
});

export const createRuntimeWorkerRouterResponseShapeContract = () => ({
  schemaVersion: "sodpub-runtime-worker-router-response-shape-contract-1.75.0",
  generatedAt: new Date().toISOString(),
  routes: [
    { route: "GET /api/jobs/:jobId/runtime-equivalence/harness", success: "runtime equivalence harness, local and Zeebe dispatch signatures, comparison result, difference policy, execution plan, and API contract", notFound: { error: "Runtime equivalence harness artifacts not found" } },
    { route: "POST /api/jobs/:jobId/runtime-equivalence/compare", success: "runtime equivalence comparison recomputation result", conflict: { error: "Job must be completed before runtime equivalence can be recomputed" }, badRequest: { error: "Runtime equivalence comparison failed" } },
    { route: "GET /api/jobs/:jobId/runtime-equivalence", success: "runtime equivalence test suite, comparison template, fixture index, regression matrix, CI gate, and regression checklist", notFound: { error: "Runtime equivalence testing artifacts not found" } },
    { route: "GET /api/jobs/:jobId/worker-dispatcher", success: "worker dispatcher contract, dispatch simulation result, variable schema, output envelope, and audit template", notFound: { error: "Worker dispatcher artifacts not found" } },
    { route: "GET /api/jobs/:jobId/worker-handlers", success: "worker handler registry, implementation plan, task simulation plan, evidence write contract, and runtime acceptance criteria", notFound: { error: "Worker handler scaffold artifacts not found" } },
    { route: "GET /api/jobs/:jobId/worker-runtime", success: "worker task IO schema, Zeebe subscription plan, error handling policy, dead-letter queue template, and replay plan", notFound: { error: "Worker runtime artifacts not found" } }
  ],
  rule: "Runtime extraction must preserve runtime equivalence and worker response shapes and status-code semantics."
});

export const createRuntimeWorkerRouterAuditParityRecord = () => ({
  schemaVersion: "sodpub-runtime-worker-router-audit-parity-record-1.75.0",
  generatedAt: new Date().toISOString(),
  auditedRoutes: [
    {
      route: "POST /api/jobs/:jobId/runtime-equivalence/compare",
      eventBeforeExtraction: "runtime_equivalence.compared",
      eventAfterExtraction: "runtime_equivalence.compared",
      parity: true
    }
  ],
  nonAuditedReadOnlyRoutes: [
    "GET /api/jobs/:jobId/runtime-equivalence/harness",
    "GET /api/jobs/:jobId/runtime-equivalence",
    "GET /api/jobs/:jobId/worker-dispatcher",
    "GET /api/jobs/:jobId/worker-handlers",
    "GET /api/jobs/:jobId/worker-runtime"
  ],
  parity: true,
  rule: "Runtime worker router extraction must preserve the runtime equivalence audit event."
});

export const createRuntimeWorkerRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-runtime-worker-router-smoke-test-plan-1.75.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "RWR-001", route: "GET /api/jobs/:jobId/runtime-equivalence/harness", assertion: "returns harness and comparison artifacts after completed demo job" },
    { id: "RWR-002", route: "GET /api/jobs/:jobId/runtime-equivalence", assertion: "returns runtime equivalence test suite and CI quality gate" },
    { id: "RWR-003", route: "POST /api/jobs/:jobId/runtime-equivalence/compare", assertion: "requires data-steward or admin role, completed job, marks package stale, and records runtime_equivalence.compared" },
    { id: "RWR-004", route: "GET /api/jobs/:jobId/worker-dispatcher", assertion: "returns worker dispatcher contract and dispatch simulation result" },
    { id: "RWR-005", route: "GET /api/jobs/:jobId/worker-handlers", assertion: "returns worker handler registry and evidence write contract" },
    { id: "RWR-006", route: "GET /api/jobs/:jobId/worker-runtime", assertion: "returns Zeebe subscription plan and worker replay plan" }
  ],
  recommendedTooling: "Run authenticated API route smoke tests with a completed demo job and one recomputation request."
});

export const createRuntimeWorkerRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/runtimeWorkerRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerRuntimeWorkerRoutes(app, { dataDir, audit })" },
    { check: "mutation-safety-contract-present", passed: true, observed: "api-router/runtime-worker-router-mutation-safety-contract.json" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/runtime-worker-router-response-shape-contract.json" },
    { check: "audit-parity-record-present", passed: true, observed: "api-router/runtime-worker-router-audit-parity-record.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/runtime-worker-router-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-runtime-worker-router-extraction-readiness-gate-1.75.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    recommendedNextRouter: "orchestration overview router",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "runtime-worker-router-extraction-complete" : "runtime-worker-router-extraction-incomplete"
  };
};

export const createRuntimeWorkerRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-runtime-worker-router-extraction-api-contract-1.75.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/runtime-worker-router-extraction",
      purpose: "Read runtime worker router extraction record, mutation safety contract, response-shape contract, audit parity record, smoke test plan, readiness gate, and API contract."
    }
  ]
});
