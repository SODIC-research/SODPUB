export type SecurityHardeningInput = {
  authEnabled?: boolean | null;
  auditEnabled?: boolean | null;
  objectStorageConfigured?: boolean | null;
  ckanConfigured?: boolean | null;
  rdfStoreConfigured?: boolean | null;
  neo4jConfigured?: boolean | null;
  externalValidatorsEnabled?: boolean | null;
};

export const createProductionSecurityRolePermissionMatrix = () => ({
  schemaVersion: "sodpub-role-permission-matrix-1.58.0",
  generatedAt: new Date().toISOString(),
  roles: [
    {
      role: "viewer",
      permissions: [
        "job:read",
        "artifact:read",
        "report:read",
        "docs:read"
      ]
    },
    {
      role: "data-steward",
      permissions: [
        "job:read",
        "artifact:read",
        "dictionary:update",
        "metadata:update",
        "privacy:read",
        "redaction:read"
      ]
    },
    {
      role: "reviewer",
      permissions: [
        "job:read",
        "review:submit",
        "validation:read",
        "privacy:read",
        "release-candidate:read"
      ]
    },
    {
      role: "publisher",
      permissions: [
        "job:read",
        "connector:dry-run",
        "connector:publish",
        "release:freeze",
        "public-release:read",
        "deposit:read"
      ]
    },
    {
      role: "admin",
      permissions: [
        "job:create",
        "job:read",
        "job:delete",
        "artifact:read",
        "review:submit",
        "dictionary:update",
        "metadata:update",
        "connector:dry-run",
        "connector:publish",
        "release:freeze",
        "ops:read",
        "ci:read",
        "supply-chain:read"
      ]
    }
  ],
  rule: "Production deployments should map institutional identities to the smallest role set needed for each task."
});

export const createEndpointAuthorizationMatrix = () => ({
  schemaVersion: "sodpub-endpoint-authorization-matrix-1.58.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    { method: "POST", path: "/api/jobs", requiredRoles: ["admin"], risk: "high", reason: "creates new processing job from untrusted upload" },
    { method: "GET", path: "/api/jobs", requiredRoles: ["viewer", "data-steward", "reviewer", "publisher", "admin"], risk: "low", reason: "lists job metadata" },
    { method: "POST", path: "/api/jobs/:jobId/review", requiredRoles: ["reviewer", "admin"], risk: "high", reason: "changes accepted transformations" },
    { method: "POST", path: "/api/jobs/:jobId/data-dictionary/update", requiredRoles: ["data-steward", "admin"], risk: "medium", reason: "changes stewardship evidence" },
    { method: "POST", path: "/api/jobs/:jobId/publication-metadata/update", requiredRoles: ["data-steward", "admin"], risk: "medium", reason: "changes publication metadata" },
    { method: "POST", path: "/api/jobs/:jobId/ckan/publish", requiredRoles: ["publisher", "admin"], risk: "critical", reason: "may create external portal side effects" },
    { method: "POST", path: "/api/jobs/:jobId/rdf-store/export", requiredRoles: ["publisher", "admin"], risk: "high", reason: "may create external RDF store side effects" },
    { method: "POST", path: "/api/jobs/:jobId/release-freeze/run", requiredRoles: ["publisher", "admin"], risk: "high", reason: "freezes release state" },
    { method: "GET", path: "/api/ops/readiness", requiredRoles: ["admin"], risk: "medium", reason: "exposes deployment readiness details" },
    { method: "GET", path: "/api/ci/release-readiness", requiredRoles: ["admin"], risk: "low", reason: "exposes repository release policy" }
  ],
  defaultPolicy: "All write endpoints require authentication and explicit role authorization in production."
});

export const createSecurityHeadersPolicy = () => ({
  schemaVersion: "sodpub-security-headers-policy-1.58.0",
  generatedAt: new Date().toISOString(),
  headers: [
    { header: "Content-Security-Policy", recommendedValue: "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'", status: "required-for-production" },
    { header: "X-Content-Type-Options", recommendedValue: "nosniff", status: "required-for-production" },
    { header: "X-Frame-Options", recommendedValue: "DENY", status: "required-for-production" },
    { header: "Referrer-Policy", recommendedValue: "no-referrer", status: "recommended" },
    { header: "Permissions-Policy", recommendedValue: "camera=(), microphone=(), geolocation=()", status: "recommended" },
    { header: "Strict-Transport-Security", recommendedValue: "max-age=31536000; includeSubDomains", status: "required-behind-https" }
  ],
  rule: "Set headers at the reverse proxy or API gateway when the local Express server is not directly internet-facing."
});

export const createRateLimitPolicy = () => ({
  schemaVersion: "sodpub-rate-limit-policy-1.58.0",
  generatedAt: new Date().toISOString(),
  limits: [
    { routeGroup: "uploads", window: "15 minutes", maxRequests: 20, maxBodySize: "50MB", action: "reject" },
    { routeGroup: "connector-publish", window: "15 minutes", maxRequests: 10, maxBodySize: "1MB", action: "reject-and-audit" },
    { routeGroup: "metadata-updates", window: "15 minutes", maxRequests: 120, maxBodySize: "1MB", action: "reject-and-audit" },
    { routeGroup: "downloads", window: "15 minutes", maxRequests: 200, maxBodySize: "not-applicable", action: "throttle" },
    { routeGroup: "docs", window: "15 minutes", maxRequests: 500, maxBodySize: "not-applicable", action: "throttle" }
  ],
  recommendation: "Use an ingress controller, reverse proxy, or dedicated middleware for production rate limits."
});

export const createSecretExposureScanPlan = () => ({
  schemaVersion: "sodpub-secret-exposure-scan-plan-1.58.0",
  generatedAt: new Date().toISOString(),
  scanTargets: [
    ".env",
    ".env.production",
    "docker-compose.yml",
    "services/api",
    "services/worker",
    "packages/core",
    "data",
    "sodpub-output"
  ],
  patterns: [
    { id: "generic-api-key", patternDescription: "API key or token variable names", action: "manual-review" },
    { id: "postgres-url", patternDescription: "PostgreSQL connection URLs", action: "block-public-release" },
    { id: "s3-secret", patternDescription: "S3 access secret values", action: "block-public-release" },
    { id: "neo4j-password", patternDescription: "Neo4j password values", action: "block-public-release" },
    { id: "ckan-api-key", patternDescription: "CKAN API key values", action: "block-public-release" }
  ],
  commands: [
    "git grep -n -i \"api_key\\|secret\\|password\\|token\" -- . ':!package-lock.json'",
    "npm audit --omit=dev",
    "npm run validate:demo"
  ],
  rule: "Never include secrets in evidence packages, public release bundles, screenshots, or repository examples."
});

export const createProductionAuthConfigurationGuide = () => ({
  schemaVersion: "sodpub-production-auth-configuration-guide-1.58.0",
  generatedAt: new Date().toISOString(),
  supportedModes: [
    {
      mode: "reverse-proxy-auth",
      description: "An institutional reverse proxy injects authenticated user and role headers.",
      recommendedFor: "university or lab deployments"
    },
    {
      mode: "bearer-token",
      description: "A deployment-managed token grants access to selected API roles.",
      recommendedFor: "service-to-service and small controlled pilots"
    },
    {
      mode: "local-development",
      description: "Authentication can be disabled only for localhost demos and deterministic tests.",
      recommendedFor: "developer machines"
    }
  ],
  requiredClaims: ["subject", "roles", "issuedAt", "issuer"],
  productionRule: "Auth disabled means research/local mode only. Do not expose such deployments beyond localhost."
});

export const createAuditTrailCompletenessPolicy = () => ({
  schemaVersion: "sodpub-audit-trail-completeness-policy-1.58.0",
  generatedAt: new Date().toISOString(),
  requiredAuditEvents: [
    "job.created",
    "review.submitted",
    "data_dictionary.entry.updated",
    "publication_metadata.updated",
    "validators.external.executed",
    "metadata.materialized",
    "ckan.publish.executed",
    "rdf_store.export.executed",
    "release.frozen",
    "package.refreshed",
    "evaluation.aggregated"
  ],
  rule: "Every state-changing endpoint must produce either an audit event or an operator action history entry.",
  missingEventAction: "block-production-readiness"
});

export const createSecurityHardeningReadinessGate = (input: SecurityHardeningInput = {}) => {
  const checks = [
    { check: "auth-enabled", passed: input.authEnabled === true, observed: input.authEnabled ?? null },
    { check: "audit-enabled", passed: input.auditEnabled === true, observed: input.auditEnabled ?? null },
    { check: "object-storage-state-explicit", passed: input.objectStorageConfigured !== undefined && input.objectStorageConfigured !== null, observed: input.objectStorageConfigured ?? null },
    { check: "ckan-state-explicit", passed: input.ckanConfigured !== undefined && input.ckanConfigured !== null, observed: input.ckanConfigured ?? null },
    { check: "rdf-store-state-explicit", passed: input.rdfStoreConfigured !== undefined && input.rdfStoreConfigured !== null, observed: input.rdfStoreConfigured ?? null },
    { check: "neo4j-state-explicit", passed: input.neo4jConfigured !== undefined && input.neo4jConfigured !== null, observed: input.neo4jConfigured ?? null },
    { check: "external-validator-state-explicit", passed: input.externalValidatorsEnabled !== undefined && input.externalValidatorsEnabled !== null, observed: input.externalValidatorsEnabled ?? null },
    { check: "role-matrix-present", passed: true, observed: "security/role-permission-matrix.json" },
    { check: "endpoint-authorization-matrix-present", passed: true, observed: "security/endpoint-authorization-matrix.json" },
    { check: "secret-scan-plan-present", passed: true, observed: "security/secret-exposure-scan-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-security-hardening-readiness-gate-1.58.0",
    generatedAt: new Date().toISOString(),
    ready: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "production-security-ready" : "production-security-review-required"
  };
};

export const createSecurityHardeningApiContract = () => ({
  schemaVersion: "sodpub-security-hardening-api-contract-1.58.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/security-hardening",
      purpose: "Read role matrix, endpoint authorization matrix, headers policy, rate-limit policy, secret scan plan, auth guide, audit completeness policy, readiness gate, and API contract."
    }
  ]
});
