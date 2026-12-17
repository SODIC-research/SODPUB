import test from "node:test";
import assert from "node:assert/strict";
import { createBpmnLintReport, createCamundaDeploymentPlan, createCamundaTaskContract, createWorkerBindingMatrix, extractZeebeTaskTypes } from "./orchestration.js";

test("extracts Zeebe task types from BPMN XML", () => {
  const types = extractZeebeTaskTypes('<zeebe:taskDefinition type="sodpub.precheck" /><zeebe:taskDefinition type="sodpub.profile" />');
  assert.deepEqual(types, ["sodpub.precheck", "sodpub.profile"]);
});

test("creates Camunda task contract and binding matrix", () => {
  const contract = createCamundaTaskContract();
  const matrix = createWorkerBindingMatrix();
  assert.equal(contract.taskCount, 8);
  assert.equal(matrix.bindings.length, 8);
  assert.ok(contract.tasks.some((task) => task.taskType === "sodpub.report"));
});

test("validates BPMN task coverage", () => {
  const taskTypes = createCamundaTaskContract().tasks.map((task) => `<zeebe:taskDefinition type="${task.taskType}" />`).join("\n");
  const lint = createBpmnLintReport(`<bpmn:process id="sodpub_csv_improvement" isExecutable="true">${taskTypes}</bpmn:process>`);
  assert.equal(lint.valid, true);
  assert.equal(lint.missingInBpmn.length, 0);
});

test("reports missing BPMN task coverage", () => {
  const lint = createBpmnLintReport('<bpmn:process id="sodpub_csv_improvement" isExecutable="true"><zeebe:taskDefinition type="sodpub.precheck" /></bpmn:process>');
  assert.equal(lint.valid, false);
  assert.ok(lint.missingInBpmn.length > 0);
});

test("creates Camunda deployment plan", () => {
  const plan = createCamundaDeploymentPlan();
  assert.equal(plan.processId, "sodpub_csv_improvement");
  assert.ok(plan.recommendedSteps.length >= 4);
});
