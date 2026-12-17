import test from "node:test";
import assert from "node:assert/strict";
import { createWorkerEvidenceWriteContract, createWorkerHandlerImplementationPlan, createWorkerHandlerRegistry, createWorkerRuntimeAcceptanceCriteria, createWorkerTaskSimulationPlan } from "./workerHandlerScaffold.js";

test("creates worker handler registry", () => {
  const registry = createWorkerHandlerRegistry();
  assert.ok(registry.handlers.some((handler) => handler.taskType === "sodpub.precheck"));
  assert.ok(registry.handlers.every((handler) => handler.handlerName.startsWith("handle")));
});

test("creates worker handler implementation plan", () => {
  const plan = createWorkerHandlerImplementationPlan();
  assert.ok(plan.phases.some((phase) => phase.title === "Zeebe task subscription"));
  assert.ok(plan.phases.some((phase) => phase.status === "implemented"));
});

test("creates worker task simulation plan", () => {
  const plan = createWorkerTaskSimulationPlan();
  assert.equal(plan.simulationMode, "contract-dispatch");
  assert.ok(plan.simulatedTasks.some((task) => task.taskType === "sodpub.package"));
});

test("creates worker evidence write contract", () => {
  const contract = createWorkerEvidenceWriteContract();
  assert.ok(contract.writeRules.some((rule) => rule.rule === "original-preservation"));
  assert.ok(contract.writeBoundaries.forbidden.some((item) => item.includes("../")));
});

test("creates worker runtime acceptance criteria", () => {
  const criteria = createWorkerRuntimeAcceptanceCriteria();
  assert.equal(criteria.readinessLevel, "handler-scaffold-ready");
  assert.ok(criteria.criteria.some((item) => item.id === "local-equivalence"));
});
