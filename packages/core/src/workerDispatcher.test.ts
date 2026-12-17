import test from "node:test";
import assert from "node:assert/strict";
import { createWorkerDispatchAuditTemplate, createWorkerDispatcherContract, createWorkerDispatchSimulationResult, createWorkerTaskOutputEnvelopeSchema, createWorkerVariableValidationSchema, simulateWorkerDispatch, validateWorkerVariables } from "./workerDispatcher.js";

test("creates worker variable validation schema", () => {
  const schema = createWorkerVariableValidationSchema();
  assert.ok(schema.taskVariables.some((task) => task.taskType === "sodpub.package"));
});

test("validates worker variables", () => {
  const valid = validateWorkerVariables("sodpub.profile", { jobId: "job-1", originalCsvPath: "original/dataset.csv" });
  const invalid = validateWorkerVariables("sodpub.profile", { jobId: "job-1" });
  assert.equal(valid.valid, true);
  assert.equal(invalid.valid, false);
  assert.ok(invalid.missing.includes("originalCsvPath"));
});

test("simulates worker dispatch", () => {
  const result = simulateWorkerDispatch("sodpub.package", { jobId: "job-1", jobDir: "job", packagePath: "pkg.zip" });
  assert.equal(result.status, "completed");
  assert.equal(result.handlerName, "handlePackageTask");
});

test("simulates unknown task failure", () => {
  const result = simulateWorkerDispatch("sodpub.unknown", { jobId: "job-1" });
  assert.equal(result.status, "failed");
  assert.ok(String(result.error).includes("Unknown task type"));
});

test("creates worker dispatcher contract", () => {
  const contract = createWorkerDispatcherContract();
  assert.ok(contract.supportedTaskTypes.some((task) => task.taskType === "sodpub.validate"));
  assert.ok(contract.safetyRules.some((rule) => rule.includes("fail closed")));
});

test("creates worker dispatch simulation result", () => {
  const result = createWorkerDispatchSimulationResult();
  assert.ok(result.simulations.some((simulation) => simulation.taskType === "sodpub.review"));
});

test("creates worker task output envelope schema and audit template", () => {
  const envelope = createWorkerTaskOutputEnvelopeSchema();
  const audit = createWorkerDispatchAuditTemplate();
  assert.equal(envelope.envelope.status, "completed|failed|skipped|awaiting-human-input");
  assert.ok(audit.eventTypes.some((event) => event.eventType === "worker.dispatch.failed"));
});
