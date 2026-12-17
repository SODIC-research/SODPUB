import test from "node:test";
import assert from "node:assert/strict";
import { createBuildProvenanceAttestation, createDependencyInventory, createDependencyRiskRegister, createLicenseComplianceReport, createPackageLockIntegritySummary, createSpdxSoftwareBillOfMaterials, createSupplyChainApiContract, createSupplyChainReadinessGate, createVulnerabilityAuditPlan } from "./supplyChainAudit.js";

const packageJsonRaw = JSON.stringify({
  name: "sodpub",
  version: "1.57.0",
  workspaces: ["packages/core"],
  dependencies: { express: "^4.0.0" },
  devDependencies: { typescript: "^5.0.0" }
});

const packageLockRaw = JSON.stringify({
  lockfileVersion: 3,
  packages: {
    "": { version: "1.57.0" },
    "node_modules/express": { version: "4.18.0", resolved: "https://registry.npmjs.org/express/-/express-4.18.0.tgz", integrity: "sha512-test", license: "MIT" },
    "node_modules/typescript": { version: "5.7.0", resolved: "https://registry.npmjs.org/typescript/-/typescript-5.7.0.tgz", integrity: "sha512-test", license: "Apache-2.0" }
  }
});

test("creates dependency inventory", () => {
  const inventory = createDependencyInventory(packageJsonRaw, packageLockRaw);
  assert.equal(inventory.package.name, "sodpub");
  assert.equal(inventory.declaredDependencyCount, 2);
  assert.equal(inventory.lockedPackageCount, 2);
});

test("creates SPDX software bill of materials", () => {
  const sbom = createSpdxSoftwareBillOfMaterials(packageJsonRaw, packageLockRaw);
  assert.equal(sbom.spdxVersion, "SPDX-2.3");
  assert.ok(sbom.packages.some((pkg) => pkg.name === "express"));
});

test("creates license compliance report", () => {
  const report = createLicenseComplianceReport(packageJsonRaw, packageLockRaw);
  assert.equal(report.allowed, true);
  assert.equal(report.reviewRequiredCount, 0);
});

test("creates package lock integrity summary", () => {
  const summary = createPackageLockIntegritySummary(packageLockRaw);
  assert.equal(summary.passed, true);
  assert.equal(summary.packagesWithIntegrity, 2);
});

test("creates vulnerability audit plan and dependency risk register", () => {
  const plan = createVulnerabilityAuditPlan();
  const register = createDependencyRiskRegister(packageJsonRaw, packageLockRaw);
  assert.ok(plan.commands.some((command) => command.command.includes("npm audit")));
  assert.ok(register.risks.some((risk) => risk.id === "SC-003"));
});

test("creates build provenance attestation", () => {
  const attestation = createBuildProvenanceAttestation(packageJsonRaw, packageLockRaw);
  assert.equal(attestation.subject.version, "1.57.0");
  assert.equal(attestation.lockfileIntegrityPassed, true);
});

test("creates supply-chain readiness gate and API contract", () => {
  const gate = createSupplyChainReadinessGate(packageJsonRaw, packageLockRaw);
  const contract = createSupplyChainApiContract();
  assert.equal(gate.ready, true);
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("supply-chain")));
});
