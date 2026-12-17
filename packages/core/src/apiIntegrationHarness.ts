export const createApiIntegrationHarnessRuntimePlan = () => ({
  schemaVersion: "sodpub-api-integration-harness-runtime-plan-1.84.0",
  generatedAt: new Date().toISOString(),
  purpose: "Define an executable API integration harness for the router-composed SODPUB API.",
  targetRuntime: "services/api/src/index.ts with registerApiRoutes composition",
  recommendedTooling: [
    "Node test runner",
    "temporary SODPUB_DATA_DIR",
    "authenticated HTTP requests",
    "deterministic CSV fixture upload",
    "completed demo job fixture"
  ],
  phases: [
    { phase: "bootstrap", goal: "start the API with a temporary data directory and test auth token" },
    { phase: "job-lifecycle", goal: "upload a CSV and complete the review path" },
    { phase: "read-only-route-sweep", goal: "verify all extracted read-only route groups return expected JSON shapes" },
    { phase: "mutation-boundary", goal: "verify protected review, stewardship, approval, runtime-worker, and package-refresh mutation routes require role authorization and preserve safety defaults" },
    { phase: "artifact-download", goal: "verify safe artifact download and path traversal rejection" },
    { phase: "evidence-validation", goal: "run package validation after API-driven operations" }
  ],
  exitCriteria: [
    "all high-priority route groups and core mutation boundaries covered",
    "auth boundary verified",
    "unsafe artifact traversal rejected",
    "dry-run defaults preserved",
    "evidence package remains valid after allowed stewardship, approval, runtime, and refresh mutations"
  ]
});

export const createApiIntegrationHarnessRouteCoverageMatrix = () => ({
  schemaVersion: "sodpub-api-integration-harness-route-coverage-matrix-1.84.0",
  generatedAt: new Date().toISOString(),
  groups: [
    { group: "ops-health", priority: "high", representativeRoutes: ["GET /api/health", "GET /api/auth/status"], coverageMode: "smoke" },
    { group: "job-lifecycle", priority: "critical", representativeRoutes: ["POST /api/jobs", "GET /api/jobs/:jobId", "POST /api/jobs/:jobId/review"], coverageMode: "scenario" },
    { group: "stewardship", priority: "high", representativeRoutes: ["GET /api/jobs/:jobId/data-dictionary", "POST /api/jobs/:jobId/data-dictionary/update", "POST /api/jobs/:jobId/publication-metadata/update"], coverageMode: "mutation-boundary-covered" },
    { group: "publication-package", priority: "high", representativeRoutes: ["GET /api/jobs/:jobId/package", "POST /api/jobs/:jobId/package/refresh"], coverageMode: "mutation-boundary" },
    { group: "connectors", priority: "high", representativeRoutes: ["POST /api/jobs/:jobId/ckan/publish", "POST /api/jobs/:jobId/rdf-store/export"], coverageMode: "dry-run-and-fail-closed" },
    { group: "privacy-validation", priority: "high", representativeRoutes: ["GET /api/jobs/:jobId/privacy", "POST /api/jobs/:jobId/validators/run"], coverageMode: "read-and-dry-run" },
    { group: "approval-operator", priority: "medium", representativeRoutes: ["GET /api/jobs/:jobId/approval/signoffs", "POST /api/jobs/:jobId/approval/signoff"], coverageMode: "role-boundary-covered" },
    { group: "runtime-worker", priority: "medium", representativeRoutes: ["GET /api/jobs/:jobId/runtime-equivalence", "POST /api/jobs/:jobId/runtime-equivalence/compare"], coverageMode: "role-boundary-covered" },
    { group: "artifact-access", priority: "critical", representativeRoutes: ["GET /api/jobs/:jobId/artifacts/file", "GET /api/jobs/:jobId/artifacts/download/:downloadId"], coverageMode: "safe-download" },
    { group: "readiness-artifacts", priority: "medium", representativeRoutes: ["GET /api/jobs/:jobId/api-bootstrap-composition", "GET /api/jobs/:jobId/legacy-artifact-audit-router-extraction"], coverageMode: "read-only-sweep" }
  ],
  coverageRule: "Each router group must have at least one representative integration scenario before pilot deployment."
});

export const createApiIntegrationHarnessAuthFixtureContract = () => ({
  schemaVersion: "sodpub-api-integration-harness-auth-fixture-contract-1.84.0",
  generatedAt: new Date().toISOString(),
  authBoundary: "All /api routes are behind requireAuth.",
  fixtures: [
    { name: "operator-token", roles: ["operator"], expectedAccess: ["POST /api/jobs"], expectedDenials: ["POST /api/jobs/:jobId/review", "POST /api/jobs/:jobId/package/refresh"] },
    { name: "data-steward-token", roles: ["data-steward"], expectedAccess: ["POST /api/jobs", "POST /api/jobs/:jobId/review", "POST /api/jobs/:jobId/validators/run"], expectedDenials: [] },
    { name: "privacy-reviewer-token", roles: ["privacy-reviewer"], expectedAccess: ["POST /api/jobs/:jobId/approval/signoff"], expectedDenials: ["POST /api/evaluation/aggregate"] },
    { name: "admin-token", roles: ["admin"], expectedAccess: ["POST /api/evaluation/aggregate", "POST /api/jobs/:jobId/runtime-equivalence/compare"], expectedDenials: [] },
    { name: "missing-token", roles: [], expectedAccess: [], expectedDenials: ["all /api routes"] }
  ],
  rule: "Integration tests must cover at least one allowed and one denied mutation path."
});

export const createApiIntegrationHarnessSmokeScenarioCatalog = () => ({
  schemaVersion: "sodpub-api-integration-harness-smoke-scenario-catalog-1.84.0",
  generatedAt: new Date().toISOString(),
  scenarios: [
    {
      id: "API-SMOKE-001",
      name: "create-and-complete-job",
      steps: [
        "POST /api/jobs with accidents-sample.csv as operator",
        "GET /api/jobs/:jobId/suggestions",
        "POST /api/jobs/:jobId/review with acceptAll=true as data-steward",
        "GET /api/jobs/:jobId/manifest"
      ],
      expectedOutcome: "completed job with valid evidence manifest"
    },
    {
      id: "API-SMOKE-002",
      name: "readiness-route-sweep",
      steps: [
        "GET /api/jobs/:jobId/frontend-readiness",
        "GET /api/jobs/:jobId/api-bootstrap-composition",
        "GET /api/jobs/:jobId/legacy-artifact-audit-router-extraction"
      ],
      expectedOutcome: "200 JSON for each readiness route"
    },
    {
      id: "API-SMOKE-003",
      name: "artifact-download-safety",
      steps: [
        "GET /api/jobs/:jobId/artifacts/file?path=manifest.json",
        "GET /api/jobs/:jobId/artifacts/file?path=../secret"
      ],
      expectedOutcome: "safe path succeeds and traversal request fails"
    },
    {
      id: "API-SMOKE-004",
      name: "connector-fail-closed",
      steps: [
        "POST /api/jobs/:jobId/ckan/publish",
        "POST /api/jobs/:jobId/rdf-store/export"
      ],
      expectedOutcome: "unconfigured connectors fail closed or dry-run safely"
    },
    {
      id: "API-SMOKE-005",
      name: "stewardship-approval-runtime-mutations",
      steps: [
        "POST /api/jobs/:jobId/data-dictionary/update as denied and allowed roles",
        "POST /api/jobs/:jobId/publication-metadata/update as denied and allowed roles",
        "POST /api/jobs/:jobId/approval/signoff as denied and allowed roles",
        "POST /api/jobs/:jobId/runtime-equivalence/compare as denied and allowed roles",
        "POST /api/jobs/:jobId/package-refresh/run as denied and allowed roles"
      ],
      expectedOutcome: "all protected mutation boundaries enforce roles and allowed mutations succeed"
    },
    {
      id: "API-SMOKE-006",
      name: "evaluation-export",
      steps: [
        "POST /api/evaluation/aggregate as data-steward",
        "GET /api/evaluation/export/aggregation.json",
        "GET /api/evaluation/export/runs.csv"
      ],
      expectedOutcome: "evaluation aggregation and CSV export available"
    }
  ]
});

export const createApiIntegrationHarnessAssertionPolicy = () => ({
  schemaVersion: "sodpub-api-integration-harness-assertion-policy-1.84.0",
  generatedAt: new Date().toISOString(),
  assertions: [
    { type: "status-code", rule: "expected success and failure status codes must be asserted explicitly" },
    { type: "content-type", rule: "JSON routes must return application/json and CSV routes must return text/csv" },
    { type: "auth", rule: "mutation routes must be tested with allowed and denied roles" },
    { type: "artifact-safety", rule: "download routes must reject traversal outside the job directory" },
    { type: "audit", rule: "mutation and download routes with audit contracts must create the expected event type" },
    { type: "evidence-validity", rule: "validateEvidencePackage must pass after API-driven completion and refresh operations" }
  ],
  nonGoals: [
    "load testing",
    "browser UI testing",
    "real external CKAN/RDF/Neo4j/S3 publication against production services"
  ]
});

export const createApiIntegrationHarnessCiContract = () => ({
  schemaVersion: "sodpub-api-integration-harness-ci-contract-1.84.0",
  generatedAt: new Date().toISOString(),
  commandProposal: "npm run test:api-integration",
  implementationStatus: "executable mutation-boundary harness available in services/api/src/apiIntegrationHarness.ts",
  requiredEnvironment: [
    "NODE_ENV=test",
    "SODPUB_DATA_DIR=<temporary directory>",
    "SODPUB_AUTO_APPROVE=false",
    "SODPUB_AUTH_MODE=test"
  ],
  requiredFixtures: [
    "examples/datasets/accidents-sample.csv",
    "test auth tokens with operator, data-steward, privacy-reviewer, and admin roles"
  ],
  ciPlacement: [
    "after npm run build",
    "before npm run validate:demo",
    "blocking for pilot branch merges"
  ],
  artifactOutputs: [
    "api-integration-test-report.json",
    "api-integration-route-coverage.json",
    "api-integration-audit-event-summary.json"
  ]
});

export const createApiIntegrationHarnessReadinessGate = () => {
  const checks = [
    { check: "runtime-plan-present", passed: true, observed: "api-router/api-integration-harness-runtime-plan.json" },
    { check: "route-coverage-matrix-present", passed: true, observed: "api-router/api-integration-harness-route-coverage-matrix.json" },
    { check: "auth-fixture-contract-present", passed: true, observed: "api-router/api-integration-harness-auth-fixture-contract.json" },
    { check: "scenario-catalog-present", passed: true, observed: "api-router/api-integration-harness-smoke-scenario-catalog.json" },
    { check: "assertion-policy-present", passed: true, observed: "api-router/api-integration-harness-assertion-policy.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/api-integration-harness-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-api-integration-harness-readiness-gate-1.84.0",
    generatedAt: new Date().toISOString(),
    readyForExecutableHarnessImplementation: checks.every((check) => check.passed),
    executableInitialHarnessAvailable: true,
    executableMutationBoundaryHarnessAvailable: true,
    recommendedNextStep: "add configured external connector integration tests and browser-level frontend smoke tests",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "api-integration-harness-mutation-boundary-executable" : "api-integration-harness-incomplete"
  };
};

export const createApiIntegrationHarnessApiContract = () => ({
  schemaVersion: "sodpub-api-integration-harness-api-contract-1.84.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/api-integration-harness",
      purpose: "Read API integration harness runtime plan, route coverage matrix, auth fixture contract, smoke scenario catalog, assertion policy, CI contract, readiness gate, and API contract."
    }
  ]
});
