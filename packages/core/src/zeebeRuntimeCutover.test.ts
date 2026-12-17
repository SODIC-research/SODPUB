import test from "node:test";
import assert from "node:assert/strict";
import { createZeebeCutoverApiContract, createZeebeCutoverPlan, createZeebeIncidentRunbook, createZeebeLocalParityGate, createZeebePilotRolloutChecklist, createZeebeRuntimeOperationalReadiness, createZeebeTaskRetryBoundary, createZeebeVariableMappingContract, createZeebeWorkerHeartbeatPolicy } from "./zeebeRuntimeCutover.js";

test("creates Zeebe cutover plan", () => {
  const plan = createZeebeCutoverPlan();
  assert.ok(plan.stages.some((stage) => stage.runtimeMode === "zeebe-runtime"));
  assert.ok(plan.rollbackStrategy.includes("local API"));
});

test("creates Zeebe runtime operational readiness", () => {
  const blocked = createZeebeRuntimeOperationalReadiness({ zeebeConfigured: false, workerMode: "contract" });
  const ready = createZeebeRuntimeOperationalReadiness({ zeebeConfigured: true, workerMode: "zeebe", localEquivalencePassed: true, packageValid: true, authEnabled: true, auditEnabled: true });
  assert.equal(blocked.readyForPilotRuntime, false);
  assert.equal(ready.readyForPilotRuntime, true);
});

test("creates Zeebe task retry boundary", () => {
  const boundary = createZeebeTaskRetryBoundary();
  assert.ok(boundary.taskRetryPolicy.some((task) => task.taskType === "sodpub.review" && task.maxRetries === 1));
  assert.ok(boundary.rule.includes("corrupting"));
});

test("creates Zeebe worker heartbeat policy and variable mapping contract", () => {
  const heartbeat = createZeebeWorkerHeartbeatPolicy();
  const mapping = createZeebeVariableMappingContract();
  assert.equal(heartbeat.heartbeat.recommendedIntervalMs, 30000);
  assert.ok(mapping.variables.some((variable) => variable.name === "jobId" && variable.required));
});

test("creates Zeebe local parity gate", () => {
  const blocked = createZeebeLocalParityGate({ localEquivalencePassed: false, packageValid: true });
  const ready = createZeebeLocalParityGate({ localEquivalencePassed: true, packageValid: true });
  assert.equal(blocked.parityReady, false);
  assert.equal(ready.parityReady, true);
});

test("creates Zeebe incident runbook and pilot rollout checklist", () => {
  const runbook = createZeebeIncidentRunbook();
  const checklist = createZeebePilotRolloutChecklist();
  assert.ok(runbook.incidents.some((incident) => incident.severity === "critical"));
  assert.ok(checklist.checklist.every((item) => item.required === true));
});

test("creates Zeebe cutover API contract", () => {
  const contract = createZeebeCutoverApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("zeebe-cutover")));
});
