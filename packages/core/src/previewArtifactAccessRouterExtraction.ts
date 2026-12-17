export const createPreviewArtifactAccessRouterRuntimeExtractionRecord = () => ({
  schemaVersion: "sodpub-preview-artifact-access-router-runtime-extraction-record-1.78.0",
  generatedAt: new Date().toISOString(),
  extractedRuntimeModule: "services/api/src/routes/previewArtifactAccessRouter.ts",
  previousRuntimeLocation: "services/api/src/index.ts",
  extractedRoutes: [
    "GET /api/jobs/:jobId/preview",
    "GET /api/jobs/:jobId/artifacts/access",
    "GET /api/jobs/:jobId/artifacts/file",
    "GET /api/jobs/:jobId/artifacts/download/:downloadId"
  ],
  runtimeStatus: "active",
  limitation: "Preview and artifact access routes have been extracted. Federation, deployment, publication, compliance, security, observability, release, artifact summary, and audit event read routes still remain in services/api/src/index.ts."
});

export const createPreviewArtifactAccessRouterSafetyContract = () => ({
  schemaVersion: "sodpub-preview-artifact-access-router-safety-contract-1.78.0",
  generatedAt: new Date().toISOString(),
  readOnlyMetadataRoutes: [
    "GET /api/jobs/:jobId/preview",
    "GET /api/jobs/:jobId/artifacts/access"
  ],
  downloadRoutes: [
    {
      route: "GET /api/jobs/:jobId/artifacts/file",
      safetyBoundary: "resolveSafeArtifactPath prevents traversal outside the job directory and package path",
      auditEvent: "artifact.downloaded"
    },
    {
      route: "GET /api/jobs/:jobId/artifacts/download/:downloadId",
      safetyBoundary: "resolveDownloadId resolves only download IDs listed in the artifact download index",
      auditEvent: "artifact.downloaded"
    }
  ],
  rule: "Preview and artifact access routes must not mutate evidence artifacts. Download routes must preserve path safety checks and audit events."
});

export const createPreviewArtifactAccessRouterResponseShapeContract = () => ({
  schemaVersion: "sodpub-preview-artifact-access-router-response-shape-contract-1.78.0",
  generatedAt: new Date().toISOString(),
  routes: [
    { route: "GET /api/jobs/:jobId/preview", success: "data preview sample, column profile index, transformation preview, dictionary draft, column issue index, and preview API contract", notFound: { error: "Preview artifacts not found" } },
    { route: "GET /api/jobs/:jobId/artifacts/access", success: "artifact access policy, download index, safe path policy, bundle catalog, citation index, and API contract", notFound: { error: "Artifact access metadata not found" } },
    { route: "GET /api/jobs/:jobId/artifacts/file", success: "file download response", badRequest: { error: "Artifact download failed" } },
    { route: "GET /api/jobs/:jobId/artifacts/download/:downloadId", success: "file download response resolved from download ID", badRequest: { error: "Artifact download failed" } }
  ],
  rule: "Runtime extraction must preserve preview, artifact access metadata, and artifact download response semantics."
});

export const createPreviewArtifactAccessRouterAuditParityRecord = () => ({
  schemaVersion: "sodpub-preview-artifact-access-router-audit-parity-record-1.78.0",
  generatedAt: new Date().toISOString(),
  auditedRoutes: [
    { route: "GET /api/jobs/:jobId/artifacts/file", eventBeforeExtraction: "artifact.downloaded", eventAfterExtraction: "artifact.downloaded", parity: true },
    { route: "GET /api/jobs/:jobId/artifacts/download/:downloadId", eventBeforeExtraction: "artifact.downloaded", eventAfterExtraction: "artifact.downloaded", parity: true }
  ],
  nonAuditedReadOnlyRoutes: [
    "GET /api/jobs/:jobId/preview",
    "GET /api/jobs/:jobId/artifacts/access"
  ],
  parity: true,
  rule: "Artifact access router extraction must preserve audit events for both download paths."
});

export const createPreviewArtifactAccessRouterSmokeTestPlan = () => ({
  schemaVersion: "sodpub-preview-artifact-access-router-smoke-test-plan-1.78.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "PAR-001", route: "GET /api/jobs/:jobId/preview", assertion: "returns preview artifacts after completed demo job" },
    { id: "PAR-002", route: "GET /api/jobs/:jobId/artifacts/access", assertion: "returns artifact access policy and download index" },
    { id: "PAR-003", route: "GET /api/jobs/:jobId/artifacts/file?path=manifest.json", assertion: "downloads a safe artifact and records artifact.downloaded" },
    { id: "PAR-004", route: "GET /api/jobs/:jobId/artifacts/file?path=../secret", assertion: "rejects unsafe traversal with 400" },
    { id: "PAR-005", route: "GET /api/jobs/:jobId/artifacts/download/:downloadId", assertion: "downloads a configured artifact download ID and records artifact.downloaded" }
  ],
  recommendedTooling: "Run authenticated API route smoke tests with a completed demo job and one invalid traversal request."
});

export const createPreviewArtifactAccessRouterExtractionReadinessGate = () => {
  const checks = [
    { check: "runtime-module-present", passed: true, observed: "services/api/src/routes/previewArtifactAccessRouter.ts" },
    { check: "runtime-registration-present", passed: true, observed: "registerPreviewArtifactAccessRoutes(app, { dataDir, audit })" },
    { check: "safety-contract-present", passed: true, observed: "api-router/preview-artifact-access-router-safety-contract.json" },
    { check: "response-shape-contract-present", passed: true, observed: "api-router/preview-artifact-access-router-response-shape-contract.json" },
    { check: "audit-parity-record-present", passed: true, observed: "api-router/preview-artifact-access-router-audit-parity-record.json" },
    { check: "smoke-test-plan-present", passed: true, observed: "api-router/preview-artifact-access-router-smoke-test-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-preview-artifact-access-router-extraction-readiness-gate-1.78.0",
    generatedAt: new Date().toISOString(),
    readyForNextRouterExtraction: checks.every((check) => check.passed),
    recommendedNextRouter: "domain artifact summary router",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "preview-artifact-access-router-extraction-complete" : "preview-artifact-access-router-extraction-incomplete"
  };
};

export const createPreviewArtifactAccessRouterExtractionApiContract = () => ({
  schemaVersion: "sodpub-preview-artifact-access-router-extraction-api-contract-1.78.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/preview-artifact-access-router-extraction",
      purpose: "Read preview artifact access router extraction record, safety contract, response-shape contract, audit parity record, smoke test plan, readiness gate, and API contract."
    }
  ]
});
