import test from "node:test";
import assert from "node:assert/strict";
import { createApiSecurityPolicy, createDeploymentHardeningChecklist, createSecretsConfigurationChecklist, createSecurityReviewGate, createSecurityThreatModel } from "./security.js";

test("creates security threat model", () => {
  const model = createSecurityThreatModel();
  assert.ok(model.threats.length >= 5);
  assert.ok(model.threats.some((threat) => threat.category === "evidence-tampering"));
});

test("creates API security policy", () => {
  const policy = createApiSecurityPolicy();
  assert.equal(policy.productionDefault.publicApi, false);
  assert.ok(policy.recommendations.some((item) => item.control === "authentication"));
});

test("creates secrets configuration checklist", () => {
  const checklist = createSecretsConfigurationChecklist();
  assert.ok(checklist.secrets.some((secret) => secret.name === "CKAN_API_KEY"));
  assert.ok(checklist.secrets.find((secret) => secret.name === "S3_SECRET_ACCESS_KEY")?.mustNotAppearInEvidencePackage);
});

test("creates deployment hardening checklist", () => {
  const checklist = createDeploymentHardeningChecklist();
  assert.ok(checklist.checklist.some((item) => item.item === "Run behind HTTPS"));
  assert.ok(checklist.checklist.filter((item) => item.required).length >= 4);
});

test("creates security review gate", () => {
  const gate = createSecurityReviewGate({
    validationAfter: { csvwConformant: true, shaclConformant: true, issues: [] },
    privacyOverallRisk: "low",
    packageValidationAvailable: true
  });
  assert.equal(gate.passed, true);
});

test("security review gate blocks high privacy risk", () => {
  const gate = createSecurityReviewGate({
    validationAfter: { csvwConformant: true, shaclConformant: true, issues: [] },
    privacyOverallRisk: "high",
    packageValidationAvailable: true
  });
  assert.equal(gate.passed, false);
});
