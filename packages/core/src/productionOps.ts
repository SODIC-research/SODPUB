export type DeploymentReadinessInput = {
  auditEnabled?: boolean;
  objectStorageConfigured?: boolean;
  ckanConfigured?: boolean;
  rdfStoreConfigured?: boolean;
  neo4jConfigured?: boolean;
  authEnabled?: boolean;
  externalValidatorsEnabled?: boolean;
};

export const createProductionReadinessChecklist = () => ({
  schemaVersion: "sodpub-production-readiness-checklist-1.47.0",
  generatedAt: new Date().toISOString(),
  checklist: [
    { item: "API service configured", required: true, evidence: "GET /health" },
    { item: "PostgreSQL audit backend reachable", required: true, evidence: "auditEnabled=true" },
    { item: "Authentication configured for non-local deployments", required: true, evidence: "auth.enabled=true" },
    { item: "Object storage configured for durable evidence packages", required: false, evidence: "objectStorageConfigured=true" },
    { item: "RDF store configured for graph publication", required: false, evidence: "rdfStoreConfigured=true" },
    { item: "Neo4j configured for property graph projection", required: false, evidence: "neo4jConfigured=true" },
    { item: "External validators installed or explicitly disabled", required: true, evidence: "SODPUB_ENABLE_EXTERNAL_VALIDATORS" },
    { item: "Backup and restore drill documented", required: true, evidence: "ops/backup-restore-drill-plan.json" },
    { item: "Incident response runbook documented", required: true, evidence: "ops/incident-response-runbook.json" }
  ]
});

export const createServiceHealthContract = () => ({
  schemaVersion: "sodpub-service-health-contract-1.47.0",
  generatedAt: new Date().toISOString(),
  endpoint: "GET /health",
  expectedFields: [
    "status",
    "service",
    "auditEnabled",
    "objectStorageConfigured",
    "ckanConfigured",
    "rdfStoreConfigured",
    "neo4jConfigured",
    "auth"
  ],
  okRule: "status must be ok and service must be sodpub-api.",
  productionRule: "Production deployments should enable audit and authentication, and should explicitly document optional connector states."
});

export const createDockerComposeServiceMatrix = () => ({
  schemaVersion: "sodpub-docker-compose-service-matrix-1.47.0",
  generatedAt: new Date().toISOString(),
  services: [
    { service: "api", role: "SODPUB API and local orchestrator", requiredForLocalDemo: true, defaultPort: 8080 },
    { service: "frontend", role: "Operator and steward UI", requiredForLocalDemo: true, defaultPort: 5173 },
    { service: "postgres", role: "Audit and job metadata backend", requiredForLocalDemo: false, defaultPort: 5432 },
    { service: "minio", role: "Object storage for evidence packages", requiredForLocalDemo: false, defaultPort: 9000 },
    { service: "neo4j", role: "Property graph projection", requiredForLocalDemo: false, defaultPort: 7687 },
    { service: "worker", role: "Guarded Zeebe worker runtime", requiredForLocalDemo: false, profile: "camunda" },
    { service: "zeebe", role: "Camunda Zeebe broker", requiredForLocalDemo: false, profile: "camunda" }
  ],
  recommendedCommands: [
    "docker compose up --build api frontend",
    "docker compose --profile camunda up --build",
    "docker compose logs -f api worker"
  ]
});

export const createObservabilityMetricCatalog = () => ({
  schemaVersion: "sodpub-observability-metric-catalog-1.47.0",
  generatedAt: new Date().toISOString(),
  metrics: [
    { id: "jobs_created_total", type: "counter", source: "audit events", interpretation: "Number of SODPUB jobs created." },
    { id: "jobs_completed_total", type: "counter", source: "manifests", interpretation: "Number of completed jobs." },
    { id: "evidence_package_validation_failures_total", type: "counter", source: "validateEvidencePackage", interpretation: "Failed package validations." },
    { id: "operator_actions_total", type: "counter", source: "operator action history", interpretation: "User-triggered post-completion actions." },
    { id: "package_stale_jobs", type: "gauge", source: "package-refresh-status.json", interpretation: "Completed jobs whose package must be refreshed." },
    { id: "release_freeze_failures_total", type: "counter", source: "release freeze API", interpretation: "Failed attempts to freeze a release." }
  ],
  exportRecommendation: "Expose these as Prometheus metrics or derive them from audit tables in a production deployment."
});

export const createSmokeTestPlan = () => ({
  schemaVersion: "sodpub-smoke-test-plan-1.47.0",
  generatedAt: new Date().toISOString(),
  tests: [
    { id: "health", command: "curl http://localhost:8080/health", expected: "status=ok" },
    { id: "frontend", command: "curl http://localhost:5173", expected: "HTML response" },
    { id: "demo", command: "npm run validate:demo", expected: "valid=true" },
    { id: "package-validator", command: "node packages/core/dist/validatePackage.js <sodpub-output>", expected: "issues=[]" },
    { id: "evaluation-dashboard", command: "curl http://localhost:8080/api/evaluation/dashboard", expected: "dashboardSpec present" }
  ],
  failureRule: "Any failed smoke test blocks deployment promotion."
});

export const createBackupRestoreDrillPlan = () => ({
  schemaVersion: "sodpub-backup-restore-drill-plan-1.47.0",
  generatedAt: new Date().toISOString(),
  scope: [
    "data directory",
    "PostgreSQL audit tables",
    "object storage bucket",
    "versioned release ZIP files",
    "configuration and environment files without secrets"
  ],
  drillSteps: [
    "Create a completed SODPUB job.",
    "Run package validation and record checksum count.",
    "Back up data directory and audit database.",
    "Restore into a clean environment.",
    "Run package validation again.",
    "Compare manifest artifact count and checksum verification count.",
    "Record restore duration and any missing artifacts."
  ],
  successCriteria: [
    "All restored evidence packages validate.",
    "Audit event count is not lower than before backup.",
    "No secret material is exposed in the backup artifact."
  ]
});

export const createIncidentResponseRunbook = () => ({
  schemaVersion: "sodpub-incident-response-runbook-1.47.0",
  generatedAt: new Date().toISOString(),
  incidents: [
    {
      incident: "evidence-package-validation-failure",
      severity: "high",
      firstActions: ["block release freeze", "run package refresh", "inspect missing artifacts", "preserve failing package copy"]
    },
    {
      incident: "connector-published-wrong-metadata",
      severity: "high",
      firstActions: ["stop connector publishing", "export connector action payload", "roll back portal metadata manually if needed", "record operator action"]
    },
    {
      incident: "audit-backend-unavailable",
      severity: "medium",
      firstActions: ["disable production publishing", "preserve local evidence", "restart PostgreSQL", "check audit migrations"]
    },
    {
      incident: "suspected-sensitive-data-in-csv",
      severity: "critical",
      firstActions: ["stop release", "restrict package access", "run privacy review", "document redaction decision"]
    }
  ]
});

export const createDeploymentReadinessGate = (input: DeploymentReadinessInput = {}) => {
  const checks = [
    { check: "audit-enabled", required: true, passed: input.auditEnabled === true },
    { check: "auth-enabled", required: true, passed: input.authEnabled === true },
    { check: "external-validator-state-explicit", required: true, passed: input.externalValidatorsEnabled !== undefined },
    { check: "object-storage-state-explicit", required: false, passed: input.objectStorageConfigured !== undefined },
    { check: "rdf-store-state-explicit", required: false, passed: input.rdfStoreConfigured !== undefined },
    { check: "neo4j-state-explicit", required: false, passed: input.neo4jConfigured !== undefined },
    { check: "ckan-state-explicit", required: false, passed: input.ckanConfigured !== undefined }
  ];
  const requiredChecks = checks.filter((check) => check.required);
  return {
    schemaVersion: "sodpub-deployment-readiness-gate-1.47.0",
    generatedAt: new Date().toISOString(),
    passed: requiredChecks.every((check) => check.passed),
    checks,
    mode: requiredChecks.every((check) => check.passed) ? "production-ready" : "research-or-local-mode",
    recommendation: requiredChecks.every((check) => check.passed)
      ? "Deployment passes required readiness checks."
      : "Do not claim production deployment readiness until required checks pass."
  };
};

export const createOpsApiContract = () => ({
  schemaVersion: "sodpub-ops-api-contract-1.47.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    { method: "GET", path: "/health", purpose: "Basic service health and connector configuration status." },
    { method: "GET", path: "/api/ops/readiness", purpose: "Read production readiness checklist, health contract, smoke test plan, observability catalog, and readiness gate." }
  ]
});
