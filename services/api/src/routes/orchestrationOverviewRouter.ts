import type { Express } from "express";
import {
  createBpmnLintReport,
  createCamundaDeploymentPlan,
  createCamundaTaskContract,
  createWorkerBindingMatrix
} from "@sodpub/core";

export const registerOrchestrationOverviewRoutes = (app: Express) => {
  app.get("/api/orchestration/contract", (_req, res) => {
    res.json(createCamundaTaskContract());
  });

  app.get("/api/orchestration/worker-bindings", (_req, res) => {
    res.json(createWorkerBindingMatrix());
  });

  app.get("/api/orchestration/deployment-plan", (_req, res) => {
    res.json(createCamundaDeploymentPlan());
  });

  app.get("/api/orchestration/bpmn-lint", (_req, res) => {
    const taskContract = createCamundaTaskContract();
    const snippet = taskContract.tasks.map((task) => `<zeebe:taskDefinition type="${task.taskType}" />`).join("\n");
    res.json(createBpmnLintReport(`<bpmn:process id="sodpub_csv_improvement" isExecutable="true">${snippet}</bpmn:process>`));
  });
};
