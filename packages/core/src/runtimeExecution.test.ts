import test from "node:test";
import assert from "node:assert/strict";
import { createCamundaRuntimeAdapterContract, createRuntimeEquivalencePlan, createRuntimeExecutionMode, createWorkerRuntimeChecklist } from "./runtimeExecution.js";

test("creates runtime execution mode artifact", () => {
  const mode = createRuntimeExecutionMode();
  assert.equal(mode.defaultMode, "local-api");
  assert.ok(mode.modes.some((item) => item.mode === "camunda-runtime"));
});

test("creates Camunda runtime adapter contract", () => {
  const contract = createCamundaRuntimeAdapterContract();
  assert.equal(contract.processId, "sodpub_csv_improvement");
  assert.ok(contract.expectedTaskTypes.includes("sodpub.package"));
});

test("creates worker runtime checklist", () => {
  const checklist = createWorkerRuntimeChecklist();
  assert.ok(checklist.checklist.some((item) => item.taskType === "sodpub.validate"));
});

test("creates runtime equivalence plan", () => {
  const plan = createRuntimeEquivalencePlan();
  assert.ok(plan.comparisons.some((comparison) => comparison.artifact === "improved/dataset_improved.csv"));
});
