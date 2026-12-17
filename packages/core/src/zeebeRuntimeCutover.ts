export type ZeebeCutoverInput = {
  zeebeConfigured?: boolean | null;
  workerMode?: string | null;
  localEquivalencePassed?: boolean | null;
  packageValid?: boolean | null;
  authEnabled?: boolean | null;
  auditEnabled?: boolean | null;
};

const taskTypes = [
  "sodpub.precheck",
  "sodpub.profile",
  "sodpub.suggest",
  "sodpub.review",
  "sodpub.improve",
  "sodpub.metadata",
  "sodpub.validate",
  "sodpub.package"
];

export const createZeebeCutoverPlan = () => ({
  schemaVersion: "sodpub-zeebe-cutover-plan-1.61.0",
  generatedAt: new Date().toISOString(),
  stages: [
    {
      stage: "contract-only",
      runtimeMode: "contract",
      purpose: "Print worker contracts and validate task type coverage without connecting to Zeebe.",
      exitCriteria: ["worker contract starts", "task types match BPMN contract", "unit tests pass"]
    },
    {
      stage: "shadow-dispatch",
      runtimeMode: "zeebe-dispatch",
      purpose: "Dispatch tasks through the worker simulation and compare evidence signatures against the local pipeline.",
      exitCriteria: ["runtime equivalence comparison passes", "no missing task variables", "no undocumented evidence writes"]
    },
    {
      stage: "controlled-zeebe-runtime",
      runtimeMode: "zeebe-runtime",
      purpose: "Run selected datasets through Zeebe-backed workers with connector side effects disabled.",
      exitCriteria: ["package validates", "runtime equivalence gate passes", "audit trail complete"]
    },
    {
      stage: "pilot-runtime",
      runtimeMode: "zeebe-runtime",
      purpose: "Use Zeebe runtime for controlled pilot users with dry-run connectors and explicit rollback path.",
      exitCriteria: ["pilot acceptance criteria passed", "operator signoff complete", "fallback tested"]
    }
  ],
  rollbackStrategy: "Switch SODPUB_WORKER_MODE back to contract or local API orchestration and rerun package validation.",
  rule: "Zeebe must not become the primary runtime until local equivalence and evidence package validation both pass."
});

export const createZeebeRuntimeOperationalReadiness = (input: ZeebeCutoverInput = {}) => {
  const checks = [
    { check: "zeebe-configured", passed: input.zeebeConfigured === true, observed: input.zeebeConfigured ?? null },
    { check: "worker-mode-zeebe", passed: input.workerMode === "zeebe", observed: input.workerMode ?? null },
    { check: "local-equivalence-passed", passed: input.localEquivalencePassed === true, observed: input.localEquivalencePassed ?? null },
    { check: "package-valid", passed: input.packageValid === true, observed: input.packageValid ?? null },
    { check: "auth-enabled-for-pilot", passed: input.authEnabled === true, observed: input.authEnabled ?? null },
    { check: "audit-enabled-for-pilot", passed: input.auditEnabled === true, observed: input.auditEnabled ?? null },
    { check: "task-types-covered", passed: true, observed: taskTypes.length },
    { check: "rollback-plan-present", passed: true, observed: "orchestration/zeebe-cutover-plan.json" }
  ];

  return {
    schemaVersion: "sodpub-zeebe-runtime-operational-readiness-1.61.0",
    generatedAt: new Date().toISOString(),
    readyForPilotRuntime: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "zeebe-runtime-ready-for-controlled-pilot" : "zeebe-runtime-not-ready"
  };
};

export const createZeebeTaskRetryBoundary = () => ({
  schemaVersion: "sodpub-zeebe-task-retry-boundary-1.61.0",
  generatedAt: new Date().toISOString(),
  taskRetryPolicy: taskTypes.map((taskType) => ({
    taskType,
    maxRetries: taskType === "sodpub.review" ? 1 : 3,
    timeoutMs: taskType === "sodpub.review" || taskType === "sodpub.package" ? 300000 : 120000,
    retryableErrors: ["temporary-io-error", "temporary-external-service-error", "zeebe-temporary-unavailable"],
    nonRetryableErrors: ["invalid-input", "missing-required-variable", "path-boundary-violation", "checksum-mismatch"]
  })),
  rule: "A task may be retried only when it can repeat without corrupting existing evidence artifacts."
});

export const createZeebeWorkerHeartbeatPolicy = () => ({
  schemaVersion: "sodpub-zeebe-worker-heartbeat-policy-1.61.0",
  generatedAt: new Date().toISOString(),
  heartbeat: {
    recommendedIntervalMs: 30000,
    stalledAfterMs: 180000,
    stalledAction: "mark-task-stalled-and-record-operator-action"
  },
  observableSignals: [
    "worker process alive",
    "active job count",
    "last successful task completion",
    "last failed task",
    "dead-letter count",
    "runtime equivalence checkpoint status"
  ],
  rule: "A stalled worker must not silently leave a SODPUB job in publication-ready state."
});

export const createZeebeVariableMappingContract = () => ({
  schemaVersion: "sodpub-zeebe-variable-mapping-contract-1.61.0",
  generatedAt: new Date().toISOString(),
  processId: "sodpub_csv_improvement",
  variables: [
    { name: "jobId", direction: "input-output", required: true, type: "string" },
    { name: "originalCsvPath", direction: "input", required: true, type: "string" },
    { name: "improvedCsvPath", direction: "input-output", required: true, type: "string" },
    { name: "metadataDir", direction: "input", required: true, type: "string" },
    { name: "provenanceDir", direction: "input", required: true, type: "string" },
    { name: "validationDir", direction: "input", required: true, type: "string" },
    { name: "profile", direction: "output", required: false, type: "object" },
    { name: "suggestions", direction: "output", required: false, type: "array" },
    { name: "decisions", direction: "input", required: false, type: "array" },
    { name: "reviewedSuggestions", direction: "output", required: false, type: "array" },
    { name: "qualityAfter", direction: "output", required: false, type: "object" },
    { name: "validationAfter", direction: "output", required: false, type: "object" },
    { name: "packagePath", direction: "output", required: false, type: "string" }
  ],
  boundaryRule: "Only serializable values should be passed through Zeebe variables. Large files remain file-system or object-storage artifacts."
});

export const createZeebeLocalParityGate = (input: ZeebeCutoverInput = {}) => {
  const checks = [
    { check: "local-equivalence-passed", passed: input.localEquivalencePassed === true, observed: input.localEquivalencePassed ?? null },
    { check: "package-valid", passed: input.packageValid === true, observed: input.packageValid ?? null },
    { check: "variable-mapping-contract-present", passed: true, observed: "orchestration/zeebe-variable-mapping-contract.json" },
    { check: "retry-boundary-present", passed: true, observed: "orchestration/zeebe-task-retry-boundary.json" },
    { check: "heartbeat-policy-present", passed: true, observed: "orchestration/zeebe-worker-heartbeat-policy.json" }
  ];

  return {
    schemaVersion: "sodpub-zeebe-local-parity-gate-1.61.0",
    generatedAt: new Date().toISOString(),
    parityReady: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "local-zeebe-parity-established" : "local-zeebe-parity-open"
  };
};

export const createZeebeIncidentRunbook = () => ({
  schemaVersion: "sodpub-zeebe-incident-runbook-1.61.0",
  generatedAt: new Date().toISOString(),
  incidents: [
    {
      id: "ZRB-001",
      condition: "worker cannot connect to Zeebe",
      severity: "high",
      response: ["keep local API runtime active", "check ZEEBE_ADDRESS and credentials", "run worker in contract mode", "record incident"]
    },
    {
      id: "ZRB-002",
      condition: "task repeatedly fails with missing variables",
      severity: "medium",
      response: ["inspect variable mapping contract", "compare BPMN task variables", "block cutover", "add regression test"]
    },
    {
      id: "ZRB-003",
      condition: "Zeebe package output differs from local output",
      severity: "critical",
      response: ["stop pilot runtime", "store both evidence packages", "run runtime equivalence comparison", "use local pipeline for release"]
    },
    {
      id: "ZRB-004",
      condition: "dead-letter queue grows during pilot",
      severity: "high",
      response: ["pause new Zeebe jobs", "triage dead-letter records", "replay safe tasks only", "document operator decision"]
    }
  ]
});

export const createZeebePilotRolloutChecklist = () => ({
  schemaVersion: "sodpub-zeebe-pilot-rollout-checklist-1.61.0",
  generatedAt: new Date().toISOString(),
  checklist: [
    { item: "Run worker in contract mode.", required: true },
    { item: "Run shadow dispatch for deterministic demo datasets.", required: true },
    { item: "Validate local and Zeebe evidence packages.", required: true },
    { item: "Keep connector publication in dry-run mode.", required: true },
    { item: "Enable audit and authentication.", required: true },
    { item: "Document rollback from Zeebe to local API runtime.", required: true },
    { item: "Record pilot operator and reviewer signoff.", required: true }
  ]
});

export const createZeebeCutoverApiContract = () => ({
  schemaVersion: "sodpub-zeebe-cutover-api-contract-1.61.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/zeebe-cutover",
      purpose: "Read Zeebe cutover plan, operational readiness, retry boundary, heartbeat policy, variable mapping contract, local parity gate, incident runbook, pilot rollout checklist, and API contract."
    }
  ]
});
