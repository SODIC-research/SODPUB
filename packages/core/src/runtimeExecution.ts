export const createRuntimeExecutionMode = () => ({
  schemaVersion: "sodpub-runtime-execution-mode-1.20.0",
  generatedAt: new Date().toISOString(),
  modes: [
    {
      mode: "local-api",
      status: "implemented",
      description: "The API executes the SODPUB pipeline directly and writes all evidence artifacts."
    },
    {
      mode: "camunda-contract",
      status: "implemented",
      description: "BPMN task contracts, worker bindings, deployment plans, and lint reports are generated."
    },
    {
      mode: "camunda-runtime",
      status: "adapter-ready",
      description: "API and worker contracts are prepared for Zeebe-backed execution. Production use requires configured Zeebe runtime and worker subscriptions."
    }
  ],
  defaultMode: "local-api",
  migrationRule: "A job must produce the same evidence package whether run in local API mode or in Camunda runtime mode."
});

export const createCamundaRuntimeAdapterContract = () => ({
  schemaVersion: "sodpub-camunda-runtime-adapter-contract-1.20.0",
  generatedAt: new Date().toISOString(),
  processId: "sodpub_csv_improvement",
  startVariables: [
    "jobId",
    "title",
    "description",
    "originalCsvPath",
    "metadataDir",
    "provenanceDir",
    "validationDir",
    "reportDir",
    "jobDir",
    "packagePath"
  ],
  expectedTaskTypes: [
    "sodpub.precheck",
    "sodpub.profile",
    "sodpub.suggest",
    "sodpub.review",
    "sodpub.improve",
    "sodpub.metadata",
    "sodpub.validate",
    "sodpub.package"
  ],
  workerRequirements: [
    "Workers must be idempotent for a given jobId and taskType.",
    "Workers must write evidence artifacts before completing the Zeebe job.",
    "Workers must record failed, skipped, and exception states in the run log.",
    "Workers must not mutate original/dataset.csv.",
    "Workers must preserve local evidence package equivalence with local-api mode."
  ],
  failureSemantics: {
    retryable: ["connector failure", "temporary validator failure", "temporary object storage failure"],
    nonRetryable: ["malformed input that cannot be parsed", "missing original dataset", "invalid review decisions"],
    compensation: "The evidence package should include failed task evidence when the run cannot be completed."
  }
});

export const createWorkerRuntimeChecklist = () => ({
  schemaVersion: "sodpub-worker-runtime-checklist-1.20.0",
  generatedAt: new Date().toISOString(),
  checklist: [
    {
      taskType: "sodpub.precheck",
      implementedInLocalPipeline: true,
      camundaWorkerRequired: true,
      evidenceArtifacts: ["validation/validation-result.json", "provenance/bpmn-run-log-initial.json"]
    },
    {
      taskType: "sodpub.profile",
      implementedInLocalPipeline: true,
      camundaWorkerRequired: true,
      evidenceArtifacts: ["metadata/schema-profile.json"]
    },
    {
      taskType: "sodpub.suggest",
      implementedInLocalPipeline: true,
      camundaWorkerRequired: true,
      evidenceArtifacts: ["provenance/suggestions.json"]
    },
    {
      taskType: "sodpub.review",
      implementedInLocalPipeline: true,
      camundaWorkerRequired: true,
      evidenceArtifacts: ["provenance/review-decision-ledger.json"]
    },
    {
      taskType: "sodpub.improve",
      implementedInLocalPipeline: true,
      camundaWorkerRequired: true,
      evidenceArtifacts: ["improved/dataset_improved.csv", "provenance/changeset.json"]
    },
    {
      taskType: "sodpub.metadata",
      implementedInLocalPipeline: true,
      camundaWorkerRequired: true,
      evidenceArtifacts: ["metadata/csvw-metadata.json", "metadata/dcat.ttl", "metadata/dcat-ap-de.ttl"]
    },
    {
      taskType: "sodpub.validate",
      implementedInLocalPipeline: true,
      camundaWorkerRequired: true,
      evidenceArtifacts: ["validation/quality-after.json", "validation/shacl-report.ttl"]
    },
    {
      taskType: "sodpub.package",
      implementedInLocalPipeline: true,
      camundaWorkerRequired: true,
      evidenceArtifacts: ["manifest.json", "checksums-sha256.txt", "sodpub-output.zip"]
    }
  ]
});

export const createRuntimeEquivalencePlan = () => ({
  schemaVersion: "sodpub-runtime-equivalence-plan-1.20.0",
  generatedAt: new Date().toISOString(),
  equivalenceTarget: "local-api and camunda-runtime must produce semantically equivalent evidence packages",
  comparisons: [
    {
      artifact: "manifest.json",
      comparison: "same required artifact keys"
    },
    {
      artifact: "checksums-sha256.txt",
      comparison: "checksums may differ when timestamps differ, but all referenced files must exist and validate"
    },
    {
      artifact: "provenance/bpmn-run-log.json",
      comparison: "Camunda runtime should include task lifecycle events corresponding to local run-log steps"
    },
    {
      artifact: "validation/quality-after.json",
      comparison: "quality dimensions should be equal for identical input and review decisions"
    },
    {
      artifact: "improved/dataset_improved.csv",
      comparison: "file content should be equal for identical accepted suggestions"
    }
  ],
  testStrategy: [
    "Run the same CSV in local-api mode and camunda-runtime mode.",
    "Apply identical review decisions.",
    "Validate both evidence packages.",
    "Compare required artifact coverage, quality scores, improved CSV content, and normalized run-log semantics."
  ]
});
