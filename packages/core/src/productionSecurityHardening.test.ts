import test from "node:test";
import assert from "node:assert/strict";
import { createAuditTrailCompletenessPolicy, createEndpointAuthorizationMatrix, createProductionAuthConfigurationGuide, createRateLimitPolicy, createProductionSecurityRolePermissionMatrix, createSecretExposureScanPlan, createSecurityHardeningApiContract, createSecurityHardeningReadinessGate, createSecurityHeadersPolicy } from "./productionSecurityHardening.js";

test("creates role permission matrix", () => {
  const matrix = createProductionSecurityRolePermissionMatrix();
  assert.ok(matrix.roles.some((role) => role.role === "admin"));
  assert.ok(matrix.roles.some((role) => role.permissions.includes("connector:publish")));
});

test("creates endpoint authorization matrix", () => {
  const matrix = createEndpointAuthorizationMatrix();
  assert.ok(matrix.endpoints.some((endpoint) => endpoint.path.includes("ckan/publish") && endpoint.risk === "critical"));
  assert.equal(matrix.defaultPolicy.includes("write endpoints"), true);
});

test("creates security headers and rate limit policies", () => {
  const headers = createSecurityHeadersPolicy();
  const limits = createRateLimitPolicy();
  assert.ok(headers.headers.some((header) => header.header === "Content-Security-Policy"));
  assert.ok(limits.limits.some((limit) => limit.routeGroup === "uploads"));
});

test("creates secret scan plan and auth configuration guide", () => {
  const scan = createSecretExposureScanPlan();
  const auth = createProductionAuthConfigurationGuide();
  assert.ok(scan.patterns.some((pattern) => pattern.id === "ckan-api-key"));
  assert.ok(auth.supportedModes.some((mode) => mode.mode === "reverse-proxy-auth"));
});

test("creates audit trail policy", () => {
  const policy = createAuditTrailCompletenessPolicy();
  assert.ok(policy.requiredAuditEvents.includes("release.frozen"));
  assert.equal(policy.missingEventAction, "block-production-readiness");
});

test("creates security hardening readiness gate", () => {
  const failed = createSecurityHardeningReadinessGate({ authEnabled: false, auditEnabled: false, externalValidatorsEnabled: false });
  const passed = createSecurityHardeningReadinessGate({ authEnabled: true, auditEnabled: true, objectStorageConfigured: false, ckanConfigured: false, rdfStoreConfigured: false, neo4jConfigured: false, externalValidatorsEnabled: false });
  assert.equal(failed.ready, false);
  assert.equal(passed.ready, true);
});

test("creates security hardening API contract", () => {
  const contract = createSecurityHardeningApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("security-hardening")));
});
