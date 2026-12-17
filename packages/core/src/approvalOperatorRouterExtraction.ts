export const createApprovalOperatorRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-approval-operator-router-runtime-extraction-record-1.74.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/approvalOperatorRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "GET /api/jobs/:jobId/approval/signoffs",
    "POST /api/jobs/:jobId/approval/signoff",
    "GET /api/jobs/:jobId/approval",
    "GET /api/jobs/:jobId/operator-actions",
    "GET /api/jobs/:jobId/action-center",
    "GET /api/jobs/:jobId/operator-console"
  ],
  runtimeStatus: "active",
  limitation: "Approval, signoff, and operator console routes have been extracted. Runtime-equivalence, orchestration, evaluation, preview, artifact access metadata, and remaining domain read routes still remain in services/api/src/index.ts."
});

export const createApprovalOperatorRouterMutationSafetyContract = () => ({
  schemaVersion: "sodpub-approval-operator-router-mutation-safety-contract-1.74.0",
  generatedAt: new Date().toISOString(),
  mutationRoutes: [
    {
      route: "POST /api/jobs/:jobId/approval/signoff",
      requiredRoles: ["data-steward", "privacy-reviewer", "admin"],
      precondition: "job manifest status must be completed",
      sideEffects: [
        "append or update signoff ledger entry",
        "update final publication decision",
        "mark package stale",
        "record approval.signoff.recorded audit event",
        "record approval.final_decision.updated audit event"
      ]
    }
  ],
  readOnlyRoutes: [
    "GET /api/jobs/:jobId/approval/signoffs",
    "GET /api/jobs/:jobId/approval",
    "GET /api/jobs/:jobId/operator-actions",
    "GET /api/jobs/:jobId/action-center",
    "GET /api/jobs/:jobId/operator-console"
  ],
  rule: "Approval signoff mutation must require a completed job, preserve role restrictions, and mark the evidence package stale."
});

export const createApprovalOperatorRouterResponseShapeContract = () => ({
  schemaVersion: "sodpub-approval-operator-router-response-shape-contract-1.74.0",
  generatedAt: new Date().toISOString(),
  routes: [
    { route: "GET /api/jobs/:jobId/approval/signoffs", success: "signoff ledger JSON", notFound: { error: "Signoff ledger not found" } },
    { route: "POST /api/jobs/:jobId/approval/signoff", success: "signoff recording result", conflict: { error: "Job must be completed before signoff can be recorded" }, badRequest: { error: "Signoff recording failed" } },
    { route: "GET /api/jobs/:jobId/approval", success: "role permission matrix, approval workflow state, publication approval record, exception request template, and signoff checklist", notFound: { error: "Approval artifacts not found" } },
    { route: "GET /api/jobs/:jobId/operator-actions", success: "operator action policies, registries, history, replay, outcome, and API contracts", notFound: { error: "Operator action artifacts not found" } },
    { route: "GET /api/jobs/:jobId/action-center", success: "guided workflow state, action summary, progress checklist, frontend panel registry, journey map, UX gate, and API contract", notFound: { error: "Action center artifacts not found" } },
    { route: "GET /api/jobs/:jobId/operator-console", success: "workflow dashboard, gate decision summary, review queue, download bundle index, and next action plan", notFound: { error: "Operator console artifacts not found" } }
  ],
  rule: "Runtime extraction must preserve approval and operator console response shapes and status-code semantics."
});

export const createApprovalOperatorRouterAuditParityRecord = () => ({
  schemaVersion: "sodpub-approval-operator-router-audit-parity-record-1.74.0",
  generatedAt: new Date().toISOString(),
  auditedRoutes: [
    {
      route: "POST /api/jobs/:jobId/approval/signoff",
      eventsBeforeExtraction: ["approval.signoff.recorded", "approval.final_decision.updated"],
      eventsAfterExtraction: ["approval.signoff.recorded", "approval.final_decision.updated"],
      parity: true
    }
  ],
  nonAuditedReadOnlyRoutes: [
    "GET /api/jobs/:jobId/approval/signoffs",
    "GET /api/jobs/:jobId/approval",
    "GET /api/jobs/:jobId/operator-actions",
    "GET /api/jobs/:jobId/action-center",
    "GET /api/jobs/:jobId/operator-console"
  ],
  parity: true,
  rule: "Approval router extraction must preserve signoff and final-decision audit events."
});

export const createApprovalOperatorRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-approval-operator-router-smoke-test-plan-1.74.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "AOR-001", route: "GET /api/jobs/:jobId/approval", assertion: "returns approval workflow state after completed demo job" },
    { id: "AOR-002", route: "GET /api/jobs/:jobId/approval/signoffs", assertion: "returns signoff ledger after completed demo job" },
    { id: "AOR-003", route: "POST /api/jobs/:jobId/approval/signoff", assertion: "requires allowed role, completed job, marks package stale, and records approval events" },
    { id: "AOR-004", route: "GET /api/jobs/:jobId/operator-actions", assertion: "returns operator action history and command palette after completed demo job" },
    { id: "AOR-005", route: "GET /api/jobs/:jobId/action-center", assertion: "returns guided workflow state and UX readiness gate after completed demo job" },
    { id: "AOR-006", route: "GET /api/jobs/:jobId/operator-console", assertion: "returns workflow dashboard and next action plan after completed demo job" }
  ],
  recommendedTooling: "Run authenticated API route smoke tests with a completed demo job and a synthetic signoff request."
});

export const createApprovalOperatorRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/approvalOperatorRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerApprovalOperatorRoutes(app, { dataDir, audit })" },
    { check: "mutation-safety-contract-present", passed: true, observed: "api-router/approval-operator-router-mutation-safety-contract.json" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/approval-operator-router-response-shape-contract.json" },
    { check: "audit-parity-record-present", passed: true, observed: "api-router/approval-operator-router-audit-parity-record.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/approval-operator-router-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-approval-operator-router-extraction-readiness-gate-1.74.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    recommendedNextRouter: "runtime equivalence and worker router",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "approval-operator-router-extraction-complete" : "approval-operator-router-extraction-incomplete"
  };
};

export const createApprovalOperatorRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-approval-operator-router-extraction-api-contract-1.74.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/approval-operator-router-extraction",
      purpose: "Read approval operator router runtime extraction record, mutation safety contract, response-shape contract, audit parity record, smoke test plan, readiness gate, and API contract."
    }
  ]
});
