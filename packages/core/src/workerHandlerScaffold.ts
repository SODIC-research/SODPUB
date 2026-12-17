export const createWorkerHandlerRegistry = () => ({
  schemaVersion: "sodpub-worker-handler-registry-1.26.0",
  generatedAt: new Date().toISOString(),
  processId: "sodpub_csv_improvement",
  handlers: [
    {
      taskType: "sodpub.precheck",
      handlerName: "handlePrecheckTask",
      implementationStatus: "scaffolded",
      localEquivalent: "preCheckCsv + computeQuality + validateDataset",
      idempotencyKey: "jobId:precheck"
    },
    {
      taskType: "sodpub.profile",
      handlerName: "handleProfileTask",
      implementationStatus: "scaffolded",
      localEquivalent: "profileCsv + createSchemaProfile",
      idempotencyKey: "jobId:profile"
    },
    {
      taskType: "sodpub.suggest",
      handlerName: "handleSuggestTask",
      implementationStatus: "scaffolded",
      localEquivalent: "generateSuggestions + ruleCatalog",
      idempotencyKey: "jobId:suggest"
    },
    {
      taskType: "sodpub.review",
      handlerName: "handleReviewTask",
      implementationStatus: "human-gate-scaffolded",
      localEquivalent: "review decisions from API",
      idempotencyKey: "jobId:review"
    },
    {
      taskType: "sodpub.improve",
      handlerName: "handleImproveTask",
      implementationStatus: "scaffolded",
      localEquivalent: "applySuggestions",
      idempotencyKey: "jobId:improve"
    },
    {
      taskType: "sodpub.metadata",
      handlerName: "handleMetadataTask",
      implementationStatus: "scaffolded",
      localEquivalent: "createCsvwMetadata + createDcat + createDcatApDe",
      idempotencyKey: "jobId:metadata"
    },
    {
      taskType: "sodpub.validate",
      handlerName: "handleValidateTask",
      implementationStatus: "scaffolded",
      localEquivalent: "computeQuality + validateDataset + createShaclReport",
      idempotencyKey: "jobId:validate"
    },
    {
      taskType: "sodpub.package",
      handlerName: "handlePackageTask",
      implementationStatus: "scaffolded",
      localEquivalent: "writeEvidenceArtifacts + createChecksumFile + zipDirectory",
      idempotencyKey: "jobId:package"
    }
  ],
  rule: "Handlers are scaffolded as explicit runtime contracts. Production Zeebe handlers must call the same core functions as local-api mode."
});

export const createWorkerHandlerImplementationPlan = () => ({
  schemaVersion: "sodpub-worker-handler-implementation-plan-1.26.0",
  generatedAt: new Date().toISOString(),
  phases: [
    {
      phase: "phase-1",
      title: "Read-only handler scaffold",
      status: "implemented",
      tasks: [
        "Expose handler registry.",
        "Expose task IO schema.",
        "Expose Zeebe subscription plan.",
        "Keep contract mode as default."
      ]
    },
    {
      phase: "phase-2",
      title: "Local task dispatcher",
      status: "implemented-as-contract",
      tasks: [
        "Map task types to handler names.",
        "Validate required variables before dispatch.",
        "Return deterministic output envelopes."
      ]
    },
    {
      phase: "phase-3",
      title: "Zeebe task subscription",
      status: "planned",
      tasks: [
        "Open Zeebe client only when SODPUB_WORKER_MODE=zeebe.",
        "Subscribe to task types from orchestration/zeebe-subscription-plan.json.",
        "Complete jobs only after evidence artifacts have been written.",
        "Write Zeebe failure records when task execution fails."
      ]
    },
    {
      phase: "phase-4",
      title: "Runtime equivalence testing",
      status: "planned",
      tasks: [
        "Run local-api and Zeebe mode on the same input.",
        "Compare improved CSV output.",
        "Compare required evidence artifact coverage.",
        "Compare normalized run-log semantics."
      ]
    }
  ]
});

export const createWorkerTaskSimulationPlan = () => ({
  schemaVersion: "sodpub-worker-task-simulation-plan-1.26.0",
  generatedAt: new Date().toISOString(),
  simulationMode: "contract-dispatch",
  simulatedTasks: [
    {
      taskType: "sodpub.precheck",
      expectedResult: "validates required variables and returns planned evidence writes"
    },
    {
      taskType: "sodpub.profile",
      expectedResult: "validates profiling inputs and returns planned profile artifact"
    },
    {
      taskType: "sodpub.suggest",
      expectedResult: "validates suggestion inputs and returns planned suggestion artifacts"
    },
    {
      taskType: "sodpub.review",
      expectedResult: "marks human gate as awaiting API-provided review decisions"
    },
    {
      taskType: "sodpub.improve",
      expectedResult: "validates improvement inputs and returns planned improved CSV artifact"
    },
    {
      taskType: "sodpub.metadata",
      expectedResult: "validates metadata inputs and returns planned metadata artifacts"
    },
    {
      taskType: "sodpub.validate",
      expectedResult: "validates validation inputs and returns planned validation artifacts"
    },
    {
      taskType: "sodpub.package",
      expectedResult: "validates package inputs and returns planned archive artifacts"
    }
  ],
  limitation: "Simulation mode does not mutate files. It validates dispatch contracts before real Zeebe task handlers are enabled."
});

export const createWorkerEvidenceWriteContract = () => ({
  schemaVersion: "sodpub-worker-evidence-write-contract-1.26.0",
  generatedAt: new Date().toISOString(),
  writeRules: [
    {
      rule: "original-preservation",
      requirement: "Workers must never modify original/dataset.csv."
    },
    {
      rule: "task-before-complete",
      requirement: "A worker must write its evidence artifacts before completing the Zeebe job."
    },
    {
      rule: "failed-task-evidence",
      requirement: "A worker should write failure evidence when task execution fails after job initialization."
    },
    {
      rule: "idempotent-write",
      requirement: "Repeated execution for the same jobId and taskType must not corrupt existing evidence."
    },
    {
      rule: "package-last",
      requirement: "Package generation must run after metadata, validation, provenance, approval, and runtime artifacts are complete."
    }
  ],
  writeBoundaries: {
    allowedRoot: "jobDir",
    forbidden: ["absolute paths outside jobDir", "../ traversal", "original/dataset.csv mutation"]
  }
});

export const createWorkerRuntimeAcceptanceCriteria = () => ({
  schemaVersion: "sodpub-worker-runtime-acceptance-criteria-1.26.0",
  generatedAt: new Date().toISOString(),
  criteria: [
    {
      id: "worker-contract-complete",
      criterion: "Every BPMN service task has a task type, handler name, input variables, output variables, and evidence write list."
    },
    {
      id: "local-equivalence",
      criterion: "For the same input and review decisions, local-api and Zeebe-backed runs produce equivalent improved CSV and required evidence coverage."
    },
    {
      id: "failure-recording",
      criterion: "A failed Zeebe task produces a run-log or dead-letter record with jobId, taskType, error code, and operator action."
    },
    {
      id: "manual-gate-preserved",
      criterion: "Human review and signoff gates cannot be silently bypassed by worker execution."
    },
    {
      id: "publication-explicit",
      criterion: "Connector publication remains explicit and dry-run by default, even in Zeebe mode."
    }
  ],
  readinessLevel: "handler-scaffold-ready"
});
