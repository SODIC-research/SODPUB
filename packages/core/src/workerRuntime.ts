export const createWorkerTaskIoSchema = () => ({
  schemaVersion: "sodpub-worker-task-io-schema-1.25.0",
  generatedAt: new Date().toISOString(),
  processId: "sodpub_csv_improvement",
  tasks: [
    {
      taskType: "sodpub.precheck",
      requiredInput: ["jobId", "originalCsvPath", "metadataDir", "provenanceDir", "validationDir"],
      requiredOutput: ["preCheck", "qualityBefore", "validationResult"],
      writes: ["validation/quality-before.json", "validation/validation-result.json"]
    },
    {
      taskType: "sodpub.profile",
      requiredInput: ["jobId", "originalCsvPath"],
      requiredOutput: ["profile"],
      writes: ["metadata/schema-profile.json"]
    },
    {
      taskType: "sodpub.suggest",
      requiredInput: ["jobId", "originalCsvPath", "profile"],
      requiredOutput: ["suggestions"],
      writes: ["provenance/suggestions.json"]
    },
    {
      taskType: "sodpub.review",
      requiredInput: ["jobId", "suggestions", "decisions"],
      requiredOutput: ["reviewedSuggestions"],
      writes: ["provenance/review-decision-ledger.json"]
    },
    {
      taskType: "sodpub.improve",
      requiredInput: ["jobId", "originalCsvPath", "reviewedSuggestions", "improvedCsvPath"],
      requiredOutput: ["improvedCsvPath", "changeSet"],
      writes: ["improved/dataset_improved.csv", "provenance/changeset.json"]
    },
    {
      taskType: "sodpub.metadata",
      requiredInput: ["jobId", "title", "description", "profileAfter", "preCheckAfter"],
      requiredOutput: ["csvw", "dcat", "dcatApDe"],
      writes: ["metadata/csvw-metadata.json", "metadata/dcat.ttl", "metadata/dcat-ap-de.ttl"]
    },
    {
      taskType: "sodpub.validate",
      requiredInput: ["jobId", "profileAfter", "preCheckAfter", "metadata"],
      requiredOutput: ["qualityAfter", "validationAfter"],
      writes: ["validation/quality-after.json", "validation/shacl-report.ttl"]
    },
    {
      taskType: "sodpub.package",
      requiredInput: ["jobId", "jobDir", "packagePath"],
      requiredOutput: ["packagePath", "manifest"],
      writes: ["manifest.json", "checksums-sha256.txt", "sodpub-output.zip"]
    }
  ],
  rule: "Each worker task must be deterministic for the same input variables and must write its evidence artifacts before task completion."
});

export const createZeebeSubscriptionPlan = () => ({
  schemaVersion: "sodpub-zeebe-subscription-plan-1.25.0",
  generatedAt: new Date().toISOString(),
  workerService: "@sodpub/worker",
  environment: {
    requiredForRuntime: ["ZEEBE_ADDRESS", "SODPUB_WORKER_MODE=zeebe"],
    optional: ["ZEEBE_CLIENT_ID", "ZEEBE_CLIENT_SECRET", "ZEEBE_AUTHORIZATION_SERVER_URL"]
  },
  subscriptions: [
    { taskType: "sodpub.precheck", maxJobsActive: 4, timeoutMs: 120000 },
    { taskType: "sodpub.profile", maxJobsActive: 4, timeoutMs: 120000 },
    { taskType: "sodpub.suggest", maxJobsActive: 4, timeoutMs: 120000 },
    { taskType: "sodpub.review", maxJobsActive: 2, timeoutMs: 300000 },
    { taskType: "sodpub.improve", maxJobsActive: 4, timeoutMs: 120000 },
    { taskType: "sodpub.metadata", maxJobsActive: 4, timeoutMs: 120000 },
    { taskType: "sodpub.validate", maxJobsActive: 2, timeoutMs: 300000 },
    { taskType: "sodpub.package", maxJobsActive: 2, timeoutMs: 300000 }
  ],
  deploymentGuard: "Zeebe mode should only be enabled after local-api equivalence tests pass for the target dataset class."
});

export const createWorkerErrorHandlingPolicy = () => ({
  schemaVersion: "sodpub-worker-error-handling-policy-1.25.0",
  generatedAt: new Date().toISOString(),
  retryableErrors: [
    "temporary-object-storage-failure",
    "temporary-rdf-store-failure",
    "temporary-ckan-failure",
    "external-validator-timeout",
    "zeebe-temporary-unavailable"
  ],
  nonRetryableErrors: [
    "missing-original-dataset",
    "malformed-csv-unrecoverable",
    "invalid-review-decision",
    "path-boundary-violation",
    "checksum-mismatch-after-package"
  ],
  retryPolicy: {
    defaultMaxRetries: 3,
    backoff: "exponential",
    firstBackoff: "PT30S",
    maxBackoff: "PT10M"
  },
  evidenceRule: "Every failed worker must write a failed task record when local file-system access is still available."
});

export const createWorkerDeadLetterQueueTemplate = () => ({
  schemaVersion: "sodpub-worker-dead-letter-queue-template-1.25.0",
  generatedAt: new Date().toISOString(),
  queueName: "sodpub-worker-dead-letter",
  recordShape: {
    jobId: "string",
    taskType: "string",
    bpmnElementId: "string|null",
    failureTime: "ISO-8601 timestamp",
    errorCode: "string",
    errorMessage: "string",
    retriesRemaining: "number",
    evidenceWritten: "boolean",
    operatorAction: "string"
  },
  operatorActions: [
    "inspect-run-log",
    "inspect-worker-error",
    "fix-input-or-configuration",
    "retry-task",
    "abort-run-with-evidence"
  ]
});

export const createWorkerReplayPlan = () => ({
  schemaVersion: "sodpub-worker-replay-plan-1.25.0",
  generatedAt: new Date().toISOString(),
  replayModes: [
    {
      mode: "artifact-replay",
      description: "Recreate reports, manifests, checksums, and package archive from existing evidence artifacts."
    },
    {
      mode: "task-retry",
      description: "Retry only the failed Zeebe task after correcting the underlying issue."
    },
    {
      mode: "full-rerun",
      description: "Re-run the full workflow from original/dataset.csv when deterministic reproduction is required."
    }
  ],
  replaySafetyRules: [
    "Never overwrite original/dataset.csv.",
    "Keep previous failed evidence package if a retry creates a new package.",
    "Record replay reason and actor in the audit log.",
    "Connector publication must remain explicit and dry-run by default after replay."
  ]
});
