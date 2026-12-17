import test from "node:test";
import assert from "node:assert/strict";
import { createWorkerDeadLetterQueueTemplate, createWorkerErrorHandlingPolicy, createWorkerReplayPlan, createWorkerTaskIoSchema, createZeebeSubscriptionPlan } from "./workerRuntime.js";

test("creates worker task IO schema", () => {
  const schema = createWorkerTaskIoSchema();
  assert.ok(schema.tasks.some((task) => task.taskType === "sodpub.package"));
  assert.ok(schema.tasks.every((task) => task.requiredInput.length > 0));
});

test("creates Zeebe subscription plan", () => {
  const plan = createZeebeSubscriptionPlan();
  assert.ok(plan.environment.requiredForRuntime.includes("ZEEBE_ADDRESS"));
  assert.ok(plan.subscriptions.some((subscription) => subscription.taskType === "sodpub.review"));
});

test("creates worker error handling policy", () => {
  const policy = createWorkerErrorHandlingPolicy();
  assert.ok(policy.retryableErrors.includes("external-validator-timeout"));
  assert.ok(policy.nonRetryableErrors.includes("path-boundary-violation"));
});

test("creates dead letter queue template", () => {
  const template = createWorkerDeadLetterQueueTemplate();
  assert.equal(template.queueName, "sodpub-worker-dead-letter");
  assert.ok(template.operatorActions.includes("retry-task"));
});

test("creates worker replay plan", () => {
  const plan = createWorkerReplayPlan();
  assert.ok(plan.replayModes.some((mode) => mode.mode === "artifact-replay"));
  assert.ok(plan.replaySafetyRules.some((rule) => rule.includes("original/dataset.csv")));
});
