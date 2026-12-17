import "dotenv/config";
import {
  createBpmnLintReport,
  createCamundaDeploymentPlan,
  createCamundaTaskContract,
  createWorkerBindingMatrix,
  createWorkerTaskIoSchema,
  createZeebeSubscriptionPlan,
  createWorkerErrorHandlingPolicy,
  createWorkerHandlerRegistry,
  createWorkerTaskSimulationPlan,
  createWorkerRuntimeAcceptanceCriteria,
  createWorkerDispatcherContract,
  createWorkerDispatchSimulationResult,
  createWorkerVariableValidationSchema,
  createRuntimeEquivalenceComparisonTemplate,
  createRegressionTestMatrix,
  createReleaseRegressionChecklist,
  createZeebeWorkerSubscriptionRuntime,
  createZeebeWorkerHandlerStatus,
  createZeebeJobCompletionContract,
  createZeebeRuntimeEquivalenceCheckpoint,
  createZeebeRuntimeRiskRegister,
  createZeebeRuntimeApiContract
} from "@sodpub/core";

const zeebeAddress = process.env.ZEEBE_ADDRESS ?? "localhost:26500";
const mode = process.env.SODPUB_WORKER_MODE ?? "contract";

const printContractMode = () => {
  const taskContract = createCamundaTaskContract();
  const bindingMatrix = createWorkerBindingMatrix();
  const deploymentPlan = createCamundaDeploymentPlan();
  const bpmnContractSnippet = taskContract.tasks.map((task) => `<zeebe:taskDefinition type="${task.taskType}" />`).join("\n");
  const lint = createBpmnLintReport(`<bpmn:process id="sodpub_csv_improvement" isExecutable="true">${bpmnContractSnippet}</bpmn:process>`);

  console.log(JSON.stringify({
    service: "@sodpub/worker",
    mode,
    zeebeAddress,
    taskTypes: taskContract.tasks.map((task) => task.taskType),
    bindingCount: bindingMatrix.bindings.length,
    bpmnContractValid: lint.valid,
    deploymentPlan: deploymentPlan.recommendedSteps.map((step) => step.action),
    workerTaskIoSchema: createWorkerTaskIoSchema().tasks.map((task) => ({ taskType: task.taskType, writes: task.writes })),
    zeebeSubscriptionPlan: createZeebeSubscriptionPlan().subscriptions,
    workerErrorHandlingPolicy: {
      retryableErrors: createWorkerErrorHandlingPolicy().retryableErrors,
      nonRetryableErrors: createWorkerErrorHandlingPolicy().nonRetryableErrors
    },
    workerHandlerRegistry: createWorkerHandlerRegistry().handlers.map((handler) => ({ taskType: handler.taskType, handlerName: handler.handlerName, status: handler.implementationStatus })),
    workerTaskSimulationPlan: createWorkerTaskSimulationPlan().simulatedTasks.map((task) => task.taskType),
    workerRuntimeAcceptanceCriteria: createWorkerRuntimeAcceptanceCriteria().criteria.map((criterion) => criterion.id),
    workerDispatcherContract: createWorkerDispatcherContract().supportedTaskTypes.map((task) => ({ taskType: task.taskType, handlerName: task.handlerName })),
    workerDispatchSimulationResult: createWorkerDispatchSimulationResult().simulations.map((simulation) => ({ taskType: simulation.taskType, status: simulation.status })),
    workerVariableValidationSchema: createWorkerVariableValidationSchema().taskVariables.map((task) => ({ taskType: task.taskType, required: task.required })),
    runtimeEquivalenceComparisonTemplate: createRuntimeEquivalenceComparisonTemplate().allowedDecisions,
    regressionTestMatrix: createRegressionTestMatrix().matrix.map((entry) => ({ area: entry.area, requiredInCi: entry.requiredInCi })),
    releaseRegressionChecklist: createReleaseRegressionChecklist().checklist.map((item) => ({ item: item.item, command: item.command, required: item.required })),
    zeebeWorkerSubscriptionRuntime: createZeebeWorkerSubscriptionRuntime(),
    zeebeWorkerHandlerStatus: createZeebeWorkerHandlerStatus().handlers,
    zeebeJobCompletionContract: createZeebeJobCompletionContract().completionEnvelope,
    zeebeRuntimeEquivalenceCheckpoint: createZeebeRuntimeEquivalenceCheckpoint().currentStatus,
    zeebeRuntimeRiskRegister: createZeebeRuntimeRiskRegister().risks.map((risk) => ({ risk: risk.risk, severity: risk.severity })),
    zeebeRuntimeApiContract: createZeebeRuntimeApiContract().workerEntrypoints
  }, null, 2));
};

if (mode === "contract") {
  printContractMode();
  console.log("SODPUB worker contract mode is active. No Zeebe network connection is opened.");
  setInterval(() => {}, 60000);
} else if (mode === "zeebe") {
  const { startZeebeExecution } = await import("./zeebeExecution.js");
  await startZeebeExecution();
} else {
  throw new Error("SODPUB_WORKER_MODE must be contract or zeebe.");
}
