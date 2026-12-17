export type CamundaTaskContract = {
  taskType: string;
  bpmnElementId: string;
  label: string;
  implementation: string;
  inputVariables: string[];
  outputVariables: string[];
  evidenceArtifacts: string[];
  retryPolicy: {
    maxRetries: number;
    retryBackoff: string;
  };
};

export const camundaTaskContracts: CamundaTaskContract[] = [
  {
    taskType: "sodpub.precheck",
    bpmnElementId: "Task_PreCheck",
    label: "Technical pre-check",
    implementation: "@sodpub/core.runInitialPipeline/pre-check segment",
    inputVariables: ["jobId", "originalCsvPath", "metadataDir", "provenanceDir", "validationDir"],
    outputVariables: ["preCheck", "runLog"],
    evidenceArtifacts: ["validation/quality-before.json", "validation/validation-result.json"],
    retryPolicy: { maxRetries: 3, retryBackoff: "PT30S" }
  },
  {
    taskType: "sodpub.profile",
    bpmnElementId: "Task_Profile",
    label: "Dataset profiling",
    implementation: "@sodpub/core.profileCsv",
    inputVariables: ["jobId", "originalCsvPath"],
    outputVariables: ["profile"],
    evidenceArtifacts: ["metadata/schema-profile.json"],
    retryPolicy: { maxRetries: 3, retryBackoff: "PT30S" }
  },
  {
    taskType: "sodpub.validate",
    bpmnElementId: "Task_Validate",
    label: "Validation",
    implementation: "@sodpub/core.validateDataset + semanticValidation",
    inputVariables: ["jobId", "preCheck", "profile"],
    outputVariables: ["validation", "qualityBefore"],
    evidenceArtifacts: ["validation/shacl-report.ttl", "validation/rdf-contract-validation.json"],
    retryPolicy: { maxRetries: 2, retryBackoff: "PT1M" }
  },
  {
    taskType: "sodpub.suggest",
    bpmnElementId: "Task_Suggest",
    label: "Best-practice suggestions",
    implementation: "@sodpub/core.generateSuggestions",
    inputVariables: ["jobId", "originalCsvPath", "profile"],
    outputVariables: ["suggestions"],
    evidenceArtifacts: ["provenance/suggestions.json", "provenance/rule-catalog.json"],
    retryPolicy: { maxRetries: 2, retryBackoff: "PT1M" }
  },
  {
    taskType: "sodpub.improve",
    bpmnElementId: "Task_Improve",
    label: "Apply CSV improvements",
    implementation: "@sodpub/core.applySuggestions",
    inputVariables: ["jobId", "decisions", "suggestions", "originalCsvPath", "improvedCsvPath"],
    outputVariables: ["reviewedSuggestions", "improvedCsvPath"],
    evidenceArtifacts: ["improved/dataset_improved.csv", "provenance/changeset.json", "provenance/review-decision-ledger.json"],
    retryPolicy: { maxRetries: 2, retryBackoff: "PT1M" }
  },
  {
    taskType: "sodpub.metadata",
    bpmnElementId: "Task_Metadata",
    label: "Generate metadata",
    implementation: "@sodpub/core.metadata + publicationBundle",
    inputVariables: ["jobId", "title", "description", "profileAfter", "preCheckAfter"],
    outputVariables: ["csvw", "dcat", "dcatApDe", "datapackage"],
    evidenceArtifacts: ["metadata/csvw-metadata.json", "metadata/dcat.ttl", "metadata/dcat-ap-de.ttl", "metadata/datapackage.json"],
    retryPolicy: { maxRetries: 2, retryBackoff: "PT1M" }
  },
  {
    taskType: "sodpub.provenance",
    bpmnElementId: "Task_Provenance",
    label: "Generate provenance",
    implementation: "@sodpub/core.provenance + evidence graph generation",
    inputVariables: ["jobId", "reviewedSuggestions", "runLog"],
    outputVariables: ["prov", "workflowTrace", "processQualityGraph"],
    evidenceArtifacts: ["provenance/prov-o.ttl", "provenance/workflow-trace.json", "graph/process-quality-graph.json"],
    retryPolicy: { maxRetries: 2, retryBackoff: "PT1M" }
  },
  {
    taskType: "sodpub.report",
    bpmnElementId: "Task_Report",
    label: "Generate reports and package",
    implementation: "@sodpub/core.report + evidence writer + zipDirectory",
    inputVariables: ["jobId", "jobDir", "packagePath", "qualityBefore", "qualityAfter"],
    outputVariables: ["packagePath", "manifest"],
    evidenceArtifacts: ["report/report.html", "report/report.pdf", "manifest.json", "checksums-sha256.txt"],
    retryPolicy: { maxRetries: 2, retryBackoff: "PT1M" }
  }
];

export const createCamundaTaskContract = () => ({
  schemaVersion: "sodpub-camunda-task-contract-1.2.0",
  generatedAt: new Date().toISOString(),
  processId: "sodpub_csv_improvement",
  taskCount: camundaTaskContracts.length,
  tasks: camundaTaskContracts
});

export const createWorkerBindingMatrix = () => ({
  schemaVersion: "sodpub-worker-binding-matrix-1.2.0",
  generatedAt: new Date().toISOString(),
  bindings: camundaTaskContracts.map((task) => ({
    taskType: task.taskType,
    bpmnElementId: task.bpmnElementId,
    workerService: "@sodpub/worker",
    coreImplementation: task.implementation,
    evidenceArtifactCount: task.evidenceArtifacts.length,
    retryPolicy: task.retryPolicy
  }))
});

export const extractZeebeTaskTypes = (bpmnXml: string) => Array.from(
  bpmnXml.matchAll(/zeebe:taskDefinition\s+type="([^"]+)"/g)
).map((match) => match[1]);

export const createBpmnLintReport = (bpmnXml: string) => {
  const discovered = extractZeebeTaskTypes(bpmnXml);
  const expected = camundaTaskContracts.map((task) => task.taskType);
  const missingInBpmn = expected.filter((taskType) => !discovered.includes(taskType));
  const undocumentedInContract = discovered.filter((taskType) => !expected.includes(taskType));
  const duplicateTaskTypes = discovered.filter((taskType, index) => discovered.indexOf(taskType) !== index);
  return {
    schemaVersion: "sodpub-bpmn-lint-report-1.2.0",
    generatedAt: new Date().toISOString(),
    processIdPresent: bpmnXml.includes('id="sodpub_csv_improvement"'),
    executableProcessPresent: bpmnXml.includes('isExecutable="true"'),
    discoveredTaskTypes: discovered,
    expectedTaskTypes: expected,
    missingInBpmn,
    undocumentedInContract,
    duplicateTaskTypes,
    valid: missingInBpmn.length === 0 && undocumentedInContract.length === 0 && duplicateTaskTypes.length === 0
  };
};

export const createCamundaDeploymentPlan = () => ({
  schemaVersion: "sodpub-camunda-deployment-plan-1.2.0",
  generatedAt: new Date().toISOString(),
  bpmnFile: "infra/bpmn/sodpub.bpmn",
  processId: "sodpub_csv_improvement",
  recommendedSteps: [
    {
      order: 1,
      action: "start-zeebe",
      command: "docker compose --profile camunda up zeebe worker",
      expectedResult: "Zeebe gateway is reachable at localhost:26500."
    },
    {
      order: 2,
      action: "deploy-bpmn",
      command: "Deploy infra/bpmn/sodpub.bpmn using Camunda Modeler, zbctl, or the Camunda 8 API.",
      expectedResult: "Process definition sodpub_csv_improvement is deployed."
    },
    {
      order: 3,
      action: "start-workers",
      command: "npm run start -w @sodpub/worker",
      expectedResult: "Workers expose task bindings for all SODPUB service task types."
    },
    {
      order: 4,
      action: "run-local-api",
      command: "npm run dev -w @sodpub/api",
      expectedResult: "API can create SODPUB jobs and preserve evidence package compatibility."
    }
  ],
  note: "The local API execution remains the default stable mode. Camunda execution is represented through a task contract and worker binding plan."
});

export const createWorkflowStateMachine = () => ({
  schemaVersion: "sodpub-workflow-state-machine-1.2.0",
  generatedAt: new Date().toISOString(),
  states: [
    { state: "created", description: "Job exists but input has not yet been processed." },
    { state: "preparing", description: "Original CSV is copied and the initial pipeline is running." },
    { state: "awaiting_review", description: "Suggestions are available and require human decisions." },
    { state: "running", description: "Reviewed changes are applied and evidence artifacts are generated." },
    { state: "completed", description: "Evidence package and download archive are ready." },
    { state: "failed", description: "A technical failure occurred." }
  ],
  transitions: [
    { from: "created", to: "preparing", trigger: "POST /api/jobs" },
    { from: "preparing", to: "awaiting_review", trigger: "initial pipeline completed" },
    { from: "awaiting_review", to: "running", trigger: "POST /api/jobs/:jobId/review" },
    { from: "running", to: "completed", trigger: "evidence package generated" },
    { from: "*", to: "failed", trigger: "unhandled exception" }
  ]
});
