import { SODPUB_ZEEBE_PROCESS_ID, SODPUB_ZEEBE_TASK_TYPES, SODPUB_ZEEBE_STAGED_PROCESS_ID, SODPUB_ZEEBE_STEPS, SODPUB_ZEEBE_STAGED_TASK_TYPES } from './workflowExecution.js';

const adapterHandlers = () => [
  ...(['prepare', 'complete'] as const).map(operation => ({ taskType: SODPUB_ZEEBE_TASK_TYPES[operation], processId: SODPUB_ZEEBE_PROCESS_ID,
    subscriptionStatus: 'source-implemented', executionStatus: 'api-owned-section', newZeebeJobs: false })),
  ...SODPUB_ZEEBE_STEPS.map(task => ({ taskType: SODPUB_ZEEBE_STAGED_TASK_TYPES[task], processId: SODPUB_ZEEBE_STAGED_PROCESS_ID,
    subscriptionStatus: 'source-implemented', executionStatus: 'api-owned-core-task', newZeebeJobs: true }))
];
const equivalenceRequirements = [
  'Run local-api mode on deterministic fixtures.', 'Run Zeebe subscription mode on the same fixtures.',
  'Compare improved CSV content.', 'Compare required evidence artifact coverage.',
  'Compare normalized lifecycle events.', 'Document accepted runtime-specific differences.'
];

export const createZeebeWorkerSubscriptionRuntime = () => ({
  schemaVersion: 'sodpub-zeebe-worker-subscription-runtime-2',
  generatedAt: new Date().toISOString(),
  runtimeMode: "zeebe",
  scope: 'Available source adapters only. Does not establish active subscriptions, broker deployment, runtime correctness or equivalence.',
  availableHandlers: adapterHandlers(),
  activationGuard: {
    requiredEnvironment: ['SODPUB_WORKER_MODE=zeebe', 'SODPUB_WORKER_TOKEN (32..512 characters; same private credential as API bridge)'],
    optionalEnvironment: ['ZEEBE_ADDRESS', 'SODPUB_WORKER_API_URL', "ZEEBE_CLIENT_ID", "ZEEBE_CLIENT_SECRET", "ZEEBE_AUTHORIZATION_SERVER_URL"],
    disabledByDefault: true
  },
  subscriptionStrategy: {
    taskSource: 'packages/core/src/workflowExecution.ts',
    runtimeSource: 'services/worker/src/zeebeExecution.ts',
    dispatchSource: 'services/api/src/jobExecution.ts',
    handlerBehavior: 'Version 2 requests one bound real API core task with retained predecessor receipts. Version 1 requests a retained section. Broker completion requires API-ready receipt hashes; dispatch simulation is not the runtime computation.'
  },
  safetyRules: [
    "Zeebe subscriptions are opened only when SODPUB_WORKER_MODE=zeebe.",
    "Unknown task types fail closed.",
    "Missing required variables fail before completion.",
    'The worker does not mount API data. The API owns computation, locks and retained results.',
    'Human/automatic review is sealed before continuation; broker retries do not authorize failed API retries.',
    'Local and broker-controlled execution call the same core functions; runtime/output equivalence remains unverified.'
  ]
});

export const createZeebeWorkerHandlerStatus = () => ({
  schemaVersion: 'sodpub-zeebe-worker-handler-status-2',
  generatedAt: new Date().toISOString(),
  handlers: adapterHandlers(),
  limitation: 'Source implementation only: ten subscriptions across retained v1 (two sections) and new v2 (eight tasks). No live subscription, deployment, successful execution or production-readiness observation is asserted.'
});

export const createZeebeJobCompletionContract = () => ({
  schemaVersion: 'sodpub-zeebe-job-completion-contract-2',
  generatedAt: new Date().toISOString(),
  completionEnvelope: {
    operation: 'prepare|complete',
    task: 'one of eight v2 logical tasks; absent for v1',
    jobId: "string",
    status: 'running|ready|failed|paused|cancelled',
    sourceSha256: 'SHA-256',
    receiptSha256: 'v2 ready task receipt SHA-256',
    submissionSha256: 'retained review SHA-256 for completion',
    packageSha256: 'initial ZIP SHA-256 for ready report/v1 complete'
  },
  completionRules: [
    'Broker jobs complete only after ready from the matching retained API task and required receipt hashes.',
    'Review continuation requires sealed decisions, never a simulated awaiting-human-input envelope.',
    'Failed/paused API states require the existing explicit retry/resume; broker retries only re-observe.',
    'A lost post-acknowledgement report remains unknown and does not fail an already acknowledged broker task.'
  ]
});

export const createZeebeRuntimeEquivalenceCheckpoint = () => ({
  schemaVersion: 'sodpub-zeebe-runtime-equivalence-checkpoint-2',
  generatedAt: new Date().toISOString(),
  checkpoint: 'eight-task-source-implemented',
  requiredBeforeProductionClaims: [...equivalenceRequirements],
  requiredBeforeProductionMutationHandlers: [...equivalenceRequirements],
  legacyRequirementsFieldNote: 'Deprecated checklist alias for older readers. This is not an implemented test gate and does not disable the available source handlers or assert that verification ran.',
  currentStatus: 'real-api-owned-eight-task-source-implemented; runtime-recovery-and-equivalence-unverified'
});

export const createZeebeRuntimeRiskRegister = () => ({
  schemaVersion: 'sodpub-zeebe-runtime-risk-register-2',
  generatedAt: new Date().toISOString(),
  risks: [
    {
      risk: "runtime-divergence",
      severity: "high",
      mitigation: 'Use the shared core computations with exact receipt/input binding; verify both adapters and output equivalence before production claims.'
    },
    {
      risk: "silent-human-gate-bypass",
      severity: "high",
      mitigation: 'The retained review message and exact saved decisions are required before improvement; later signoff/privacy/publication gates remain separate.'
    },
    {
      risk: "partial-evidence-mutation",
      severity: "medium",
      mitigation: "Data-changing handlers must write evidence before completion and package refresh must run after mutable operations."
    },
    {
      risk: "Zeebe configuration drift",
      severity: "medium",
      mitigation: "Expose required environment variables and subscription plan artifacts in every evidence package."
    }
  ]
});

export const createZeebeRuntimeApiContract = () => ({
  schemaVersion: 'sodpub-zeebe-runtime-api-contract-2',
  generatedAt: new Date().toISOString(),
  workerEntrypoints: [
    {
      command: "npm run start -w @sodpub/worker",
      mode: "contract",
      behavior: "Print contracts and do not open Zeebe network connections."
    },
    {
      command: "SODPUB_WORKER_MODE=zeebe npm run start -w @sodpub/worker",
      mode: "zeebe",
      behavior: "Open Zeebe task subscriptions when @camunda8/sdk and Zeebe configuration are available."
    }
  ],
  environment: ["SODPUB_WORKER_MODE", 'SODPUB_EXECUTION_ENGINE', 'SODPUB_WORKER_TOKEN', 'SODPUB_WORKER_API_URL', "ZEEBE_ADDRESS", "ZEEBE_CLIENT_ID", "ZEEBE_CLIENT_SECRET", "ZEEBE_AUTHORIZATION_SERVER_URL"]
});
