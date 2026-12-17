import test from "node:test";
import assert from "node:assert/strict";
import { createZeebeJobCompletionContract, createZeebeRuntimeApiContract, createZeebeRuntimeEquivalenceCheckpoint, createZeebeRuntimeRiskRegister, createZeebeWorkerHandlerStatus, createZeebeWorkerSubscriptionRuntime } from "./zeebeRuntimeExecution.js";

test("creates Zeebe worker subscription runtime", () => {
  const runtime = createZeebeWorkerSubscriptionRuntime();
  assert.equal(runtime.runtimeMode, "zeebe");
  assert.ok(runtime.activationGuard.requiredEnvironment.includes("ZEEBE_ADDRESS"));
});

test("creates Zeebe worker handler status", () => {
  const status = createZeebeWorkerHandlerStatus();
  assert.ok(status.handlers.some((handler) => handler.taskType === "sodpub.package"));
  assert.ok(status.handlers.every((handler) => handler.subscriptionStatus === "subscribable"));
});

test("creates Zeebe job completion contract", () => {
  const contract = createZeebeJobCompletionContract();
  assert.ok(contract.completionRules.some((rule) => rule.includes("complete")));
  assert.equal(contract.completionEnvelope.status, "completed|failed|awaiting-human-input");
});

test("creates Zeebe runtime equivalence checkpoint", () => {
  const checkpoint = createZeebeRuntimeEquivalenceCheckpoint();
  assert.ok(checkpoint.requiredBeforeProductionMutationHandlers.some((item) => item.includes("local-api")));
});

test("creates Zeebe runtime risk register", () => {
  const register = createZeebeRuntimeRiskRegister();
  assert.ok(register.risks.some((risk) => risk.risk === "runtime-divergence"));
});

test("creates Zeebe runtime API contract", () => {
  const contract = createZeebeRuntimeApiContract();
  assert.ok(contract.workerEntrypoints.some((entry) => entry.mode === "zeebe"));
  assert.ok(contract.environment.includes("SODPUB_WORKER_MODE"));
});
