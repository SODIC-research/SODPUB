export type WorkerDispatchVariables = Record<string, unknown>;

export const createWorkerVariableValidationSchema = () => ({
  schemaVersion: "sodpub-worker-variable-validation-schema-1.27.0",
  generatedAt: new Date().toISOString(),
  processId: "sodpub_csv_improvement",
  taskVariables: [
    {
      taskType: "sodpub.precheck",
      required: ["jobId", "originalCsvPath", "metadataDir", "provenanceDir", "validationDir"]
    },
    {
      taskType: "sodpub.profile",
      required: ["jobId", "originalCsvPath"]
    },
    {
      taskType: "sodpub.suggest",
      required: ["jobId", "originalCsvPath", "profile"]
    },
    {
      taskType: "sodpub.review",
      required: ["jobId", "suggestions", "decisions"]
    },
    {
      taskType: "sodpub.improve",
      required: ["jobId", "originalCsvPath", "reviewedSuggestions", "improvedCsvPath"]
    },
    {
      taskType: "sodpub.metadata",
      required: ["jobId", "title", "description", "profileAfter", "preCheckAfter"]
    },
    {
      taskType: "sodpub.validate",
      required: ["jobId", "profileAfter", "preCheckAfter", "metadata"]
    },
    {
      taskType: "sodpub.package",
      required: ["jobId", "jobDir", "packagePath"]
    }
  ],
  validationRule: "A dispatch attempt is valid only when all required variables for the selected task type are present and not null."
});

export const createWorkerTaskOutputEnvelopeSchema = () => ({
  schemaVersion: "sodpub-worker-task-output-envelope-schema-1.27.0",
  generatedAt: new Date().toISOString(),
  envelope: {
    taskType: "string",
    jobId: "string",
    status: "completed|failed|skipped|awaiting-human-input",
    handlerName: "string",
    startedAt: "ISO-8601 timestamp",
    finishedAt: "ISO-8601 timestamp",
    requiredInputsPresent: "boolean",
    missingInputs: "string[]",
    plannedEvidenceWrites: "string[]",
    outputVariables: "Record<string, unknown>",
    error: "string|null"
  },
  rule: "The envelope is written or returned before the worker completes, fails, or skips a task."
});

const registry = [
  {
    taskType: "sodpub.precheck",
    handlerName: "handlePrecheckTask",
    required: ["jobId", "originalCsvPath", "metadataDir", "provenanceDir", "validationDir"],
    writes: ["validation/quality-before.json", "validation/validation-result.json"],
    outputVariables: ["preCheck", "qualityBefore", "validationResult"]
  },
  {
    taskType: "sodpub.profile",
    handlerName: "handleProfileTask",
    required: ["jobId", "originalCsvPath"],
    writes: ["metadata/schema-profile.json"],
    outputVariables: ["profile"]
  },
  {
    taskType: "sodpub.suggest",
    handlerName: "handleSuggestTask",
    required: ["jobId", "originalCsvPath", "profile"],
    writes: ["provenance/suggestions.json"],
    outputVariables: ["suggestions"]
  },
  {
    taskType: "sodpub.review",
    handlerName: "handleReviewTask",
    required: ["jobId", "suggestions", "decisions"],
    writes: ["provenance/review-decision-ledger.json"],
    outputVariables: ["reviewedSuggestions"]
  },
  {
    taskType: "sodpub.improve",
    handlerName: "handleImproveTask",
    required: ["jobId", "originalCsvPath", "reviewedSuggestions", "improvedCsvPath"],
    writes: ["improved/dataset_improved.csv", "provenance/changeset.json"],
    outputVariables: ["improvedCsvPath", "changeSet"]
  },
  {
    taskType: "sodpub.metadata",
    handlerName: "handleMetadataTask",
    required: ["jobId", "title", "description", "profileAfter", "preCheckAfter"],
    writes: ["metadata/csvw-metadata.json", "metadata/dcat.ttl", "metadata/dcat-ap-de.ttl"],
    outputVariables: ["csvw", "dcat", "dcatApDe"]
  },
  {
    taskType: "sodpub.validate",
    handlerName: "handleValidateTask",
    required: ["jobId", "profileAfter", "preCheckAfter", "metadata"],
    writes: ["validation/quality-after.json", "validation/shacl-report.ttl"],
    outputVariables: ["qualityAfter", "validationAfter"]
  },
  {
    taskType: "sodpub.package",
    handlerName: "handlePackageTask",
    required: ["jobId", "jobDir", "packagePath"],
    writes: ["manifest.json", "checksums-sha256.txt", "sodpub-output.zip"],
    outputVariables: ["packagePath", "manifest"]
  }
];

export const validateWorkerVariables = (taskType: string, variables: WorkerDispatchVariables) => {
  const entry = registry.find((item) => item.taskType === taskType);
  if (!entry) {
    return {
      taskType,
      knownTaskType: false,
      required: [],
      missing: [],
      valid: false
    };
  }

  const missing = entry.required.filter((key) => variables[key] === undefined || variables[key] === null);
  return {
    taskType,
    knownTaskType: true,
    required: entry.required,
    missing,
    valid: missing.length === 0
  };
};

export const simulateWorkerDispatch = (taskType: string, variables: WorkerDispatchVariables) => {
  const startedAt = new Date().toISOString();
  const entry = registry.find((item) => item.taskType === taskType);
  const validation = validateWorkerVariables(taskType, variables);
  const jobId = typeof variables.jobId === "string" ? variables.jobId : "unknown";

  if (!entry) {
    return {
      taskType,
      jobId,
      status: "failed",
      handlerName: null,
      startedAt,
      finishedAt: new Date().toISOString(),
      requiredInputsPresent: false,
      missingInputs: [],
      plannedEvidenceWrites: [],
      outputVariables: {},
      error: `Unknown task type: ${taskType}`
    };
  }

  if (!validation.valid) {
    return {
      taskType,
      jobId,
      status: "failed",
      handlerName: entry.handlerName,
      startedAt,
      finishedAt: new Date().toISOString(),
      requiredInputsPresent: false,
      missingInputs: validation.missing,
      plannedEvidenceWrites: entry.writes,
      outputVariables: {},
      error: `Missing required variables: ${validation.missing.join(", ")}`
    };
  }

  const awaitingHumanInput = taskType === "sodpub.review" && Array.isArray(variables.decisions) && variables.decisions.length === 0;

  return {
    taskType,
    jobId,
    status: awaitingHumanInput ? "awaiting-human-input" : "completed",
    handlerName: entry.handlerName,
    startedAt,
    finishedAt: new Date().toISOString(),
    requiredInputsPresent: true,
    missingInputs: [],
    plannedEvidenceWrites: entry.writes,
    outputVariables: Object.fromEntries(entry.outputVariables.map((key) => [key, `${key}:planned`])),
    error: null
  };
};

export const createWorkerDispatcherContract = () => ({
  schemaVersion: "sodpub-worker-dispatcher-contract-1.27.0",
  generatedAt: new Date().toISOString(),
  dispatcher: {
    mode: "contract-dispatch",
    defaultRuntime: "local-simulation",
    zeebeRuntimeStatus: "handler-ready-not-subscribed"
  },
  supportedTaskTypes: registry.map((entry) => ({
    taskType: entry.taskType,
    handlerName: entry.handlerName,
    required: entry.required,
    writes: entry.writes,
    outputVariables: entry.outputVariables
  })),
  safetyRules: [
    "Dispatch simulation must not mutate files.",
    "Real worker handlers must call the same core functions as local-api mode.",
    "Unknown task types fail closed.",
    "Missing variables fail before any evidence write.",
    "Human review tasks may return awaiting-human-input rather than completed."
  ]
});

export const createWorkerDispatchSimulationResult = () => ({
  schemaVersion: "sodpub-worker-dispatch-simulation-result-1.27.0",
  generatedAt: new Date().toISOString(),
  simulations: registry.map((entry) => simulateWorkerDispatch(entry.taskType, Object.fromEntries(entry.required.map((key) => [key, key === "decisions" ? [] : `${key}:example`])))),
  limitation: "Simulation validates dispatch contracts and task envelopes. It does not execute data-changing handlers."
});

export const createWorkerDispatchAuditTemplate = () => ({
  schemaVersion: "sodpub-worker-dispatch-audit-template-1.27.0",
  generatedAt: new Date().toISOString(),
  eventTypes: [
    {
      eventType: "worker.dispatch.started",
      requiredPayload: ["jobId", "taskType", "handlerName"]
    },
    {
      eventType: "worker.dispatch.completed",
      requiredPayload: ["jobId", "taskType", "handlerName", "plannedEvidenceWrites"]
    },
    {
      eventType: "worker.dispatch.failed",
      requiredPayload: ["jobId", "taskType", "handlerName", "error", "missingInputs"]
    },
    {
      eventType: "worker.dispatch.awaiting_human_input",
      requiredPayload: ["jobId", "taskType", "handlerName"]
    }
  ],
  rule: "Every dispatched worker task should have start and terminal audit events."
});
