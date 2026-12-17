import test from "node:test";
import assert from "node:assert/strict";
import { createDockerComposeProductionProfile, createEnvironmentVariableMatrix, createKubernetesDeploymentSketch, createOperationalRunbook, createProductionDeploymentReadiness } from "./deployment.js";

test("creates production deployment readiness checklist", () => {
  const readiness = createProductionDeploymentReadiness();
  assert.equal(readiness.readyByDefault, false);
  assert.ok(readiness.checks.some((check) => check.check === "api-authentication-configured"));
});

test("creates environment variable matrix", () => {
  const matrix = createEnvironmentVariableMatrix();
  assert.ok(matrix.groups.some((group) => group.group === "ckan"));
  assert.ok(matrix.groups.flatMap((group) => group.variables).some((variable) => variable.name === "CKAN_API_KEY" && variable.secret));
});

test("creates Docker Compose production profile", () => {
  const profile = createDockerComposeProductionProfile();
  assert.ok(profile.services.some((service) => service.service === "api"));
  assert.ok(profile.services.some((service) => service.service === "minio"));
});

test("creates Kubernetes deployment sketch", () => {
  const sketch = createKubernetesDeploymentSketch();
  assert.equal(sketch.namespace, "sodpub");
  assert.ok(sketch.resources.some((resource) => resource.kind === "PersistentVolumeClaim"));
});

test("creates operational runbook", () => {
  const runbook = createOperationalRunbook({ jobId: "job-1", title: "Dataset" });
  assert.equal(runbook.jobId, "job-1");
  assert.ok(runbook.procedures.some((procedure) => procedure.name === "Recover from connector failure"));
});
