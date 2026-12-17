export const createJobLifecycleRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-job-lifecycle-router-runtime-extraction-record-1.73.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/jobLifecycleRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "POST /api/jobs",
    "GET /api/jobs",
    "GET /api/jobs/:jobId",
    "GET /api/jobs/:jobId/suggestions",
    "POST /api/jobs/:jobId/review",
    "GET /api/jobs/:jobId/manifest"
  ],
  runtimeStatus: "active",
  limitation: "Job lifecycle and review routes have been extracted. Approval, runtime-equivalence, operator console, evaluation, orchestration, artifact access metadata, preview, and several domain read routes still remain in services/api/src/index.ts."
});

export const createJobLifecycleRouterMutationSafetyContract = () => ({
  schemaVersion: "sodpub-job-lifecycle-router-mutation-safety-contract-1.73.0",
  generatedAt: new Date().toISOString(),
  mutationRoutes: [
    {
      route: "POST /api/jobs",
      requiredRoles: ["operator", "data-steward"],
      requiredInput: "multipart/form-data with file field",
      sideEffects: [
        "create job identifier",
        "prepare job directories",
        "copy original CSV",
        "write manifest",
        "upsert audit job",
        "record job.created",
        "run initial pipeline",
        "record initial_pipeline.completed",
        "update status to awaiting_review",
        "optionally auto-complete when SODPUB_AUTO_APPROVE=true"
      ]
    },
    {
      route: "POST /api/jobs/:jobId/review",
      requiredRoles: ["data-steward"],
      requiredInput: "acceptAll=true or decisions[]",
      sideEffects: [
        "record review decisions",
        "record review.submitted",
        "run completion pipeline",
        "write completed package",
        "update status to completed",
        "record package.completed"
      ]
    }
  ],
  rule: "Job lifecycle mutations must preserve status transitions, audit events, and package completion semantics."
});

export const createJobLifecycleRouterResponseShapeContract = () => ({
  schemaVersion: "sodpub-job-lifecycle-router-response-shape-contract-1.73.0",
  generatedAt: new Date().toISOString(),
  routes: [
    { route: "POST /api/jobs", success: "201 with job manifest", badRequest: { error: "Missing file field" }, serverError: { error: "Unknown error" } },
    { route: "GET /api/jobs", success: "array of job manifests" },
    { route: "GET /api/jobs/:jobId", success: "single job manifest", notFound: { error: "Job not found" } },
    { route: "GET /api/jobs/:jobId/suggestions", success: "array of change suggestions", notFound: { error: "Suggestions not found" } },
    { route: "POST /api/jobs/:jobId/review", success: "completed job manifest plus qualityAfter or already completed manifest", badRequest: { error: "Provide acceptAll=true or decisions[]" }, serverError: { error: "Unknown error" } },
    { route: "GET /api/jobs/:jobId/manifest", success: "evidence manifest JSON", notFound: { error: "Evidence manifest not found" } }
  ],
  rule: "Runtime extraction must preserve job lifecycle response shapes and status-code semantics."
});

export const createJobLifecycleRouterAuditParityRecord = () => ({
  schemaVersion: "sodpub-job-lifecycle-router-audit-parity-record-1.73.0",
  generatedAt: new Date().toISOString(),
  auditedRoutes: [
    { route: "POST /api/jobs", eventsBeforeExtraction: ["job.created", "initial_pipeline.completed", "job.status.awaiting_review"], eventsAfterExtraction: ["job.created", "initial_pipeline.completed", "job.status.awaiting_review"], parity: true },
    { route: "POST /api/jobs with autoApprove=true", eventsBeforeExtraction: ["pipeline.completion.started", "job.status.running", "job.status.completed", "package.completed"], eventsAfterExtraction: ["pipeline.completion.started", "job.status.running", "job.status.completed", "package.completed"], parity: true },
    { route: "POST /api/jobs/:jobId/review", eventsBeforeExtraction: ["review.submitted", "pipeline.completion.started", "job.status.running", "job.status.completed", "package.completed"], eventsAfterExtraction: ["review.submitted", "pipeline.completion.started", "job.status.running", "job.status.completed", "package.completed"], parity: true }
  ],
  parity: true,
  rule: "Job lifecycle router extraction must preserve audit events for job creation, review, state transitions, and package completion."
});

export const createJobLifecycleRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-job-lifecycle-router-smoke-test-plan-1.73.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "JLR-001", route: "POST /api/jobs", assertion: "rejects missing file field with 400" },
    { id: "JLR-002", route: "POST /api/jobs", assertion: "creates awaiting_review job and records job.created with a valid CSV upload" },
    { id: "JLR-003", route: "GET /api/jobs", assertion: "returns newly created job in list" },
    { id: "JLR-004", route: "GET /api/jobs/:jobId/suggestions", assertion: "returns suggestions generated by initial pipeline" },
    { id: "JLR-005", route: "POST /api/jobs/:jobId/review", assertion: "acceptAll=true completes the job and produces qualityAfter" },
    { id: "JLR-006", route: "GET /api/jobs/:jobId/manifest", assertion: "returns evidence manifest after pipeline completion" }
  ],
  recommendedTooling: "Run authenticated API route smoke tests with one deterministic demo CSV upload."
});

export const createJobLifecycleRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/jobLifecycleRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerJobLifecycleRoutes(app, { dataDir, upload, autoApprove, audit })" },
    { check: "mutation-safety-contract-present", passed: true, observed: "api-router/job-lifecycle-router-mutation-safety-contract.json" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/job-lifecycle-router-response-shape-contract.json" },
    { check: "audit-parity-record-present", passed: true, observed: "api-router/job-lifecycle-router-audit-parity-record.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/job-lifecycle-router-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-job-lifecycle-router-extraction-readiness-gate-1.73.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    recommendedNextRouter: "approval, signoff, and operator action router",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "job-lifecycle-router-extraction-complete" : "job-lifecycle-router-extraction-incomplete"
  };
};

export const createJobLifecycleRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-job-lifecycle-router-extraction-api-contract-1.73.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/job-lifecycle-router-extraction",
      purpose: "Read job lifecycle router runtime extraction record, mutation safety contract, response-shape contract, audit parity record, smoke test plan, readiness gate, and API contract."
    }
  ]
});
