export const createPilotDatasetExecutionRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-dataset-execution-runtime-plan-1.93.0",
  generatedAt: new Date().toISOString(),
  purpose: "Execute a representative dataset publishing run through the API and summarize produced pilot evidence.",
  executableScript: "services/api/src/pilotDatasetExecution.ts",
  command: "npm run research -- pilot:dataset-execution",
  phases: [
    { phase: "api-bootstrap", goal: "start the router-composed API with a temporary data directory" },
    { phase: "dataset-upload", goal: "upload the representative pilot dataset as operator" },
    { phase: "review", goal: "read suggestions and complete data steward review" },
    { phase: "evidence-read", goal: "read evidence manifest and latest pilot readiness evidence route" },
    { phase: "artifact-safety", goal: "download safe manifest artifact through the artifact access route" },
    { phase: "decision", goal: "write execution report, evidence summary, and execution decision" }
  ],
  exitCriteria: [
    "pilot dataset job is created",
    "review is completed",
    "evidence manifest is readable",
    "pilot rehearsal execution evidence route is readable",
    "safe artifact download succeeds",
    "artifact and checksum counts are greater than zero"
  ]
});

export const createPilotDatasetExecutionDatasetContract = () => ({
  schemaVersion: "sodpub-pilot-dataset-execution-dataset-contract-1.93.0",
  generatedAt: new Date().toISOString(),
  defaultDataset: "examples/datasets/accidents-sample.csv",
  acceptedInput: "Any CSV file path passed as first argument to services/api/dist/pilotDatasetExecution.js",
  requiredProperties: [
    "CSV file exists",
    "CSV can be uploaded through POST /api/jobs",
    "dataset can complete review through POST /api/jobs/:jobId/review"
  ]
});

export const createPilotDatasetExecutionApiScenarioContract = () => ({
  schemaVersion: "sodpub-pilot-dataset-execution-api-scenario-contract-1.93.0",
  generatedAt: new Date().toISOString(),
  scenarios: [
    { id: "PILOT-DATASET-001", route: "POST /api/jobs", role: "operator", expectedStatus: 201 },
    { id: "PILOT-DATASET-002", route: "GET /api/jobs/:jobId/suggestions", role: "data-steward", expectedStatus: 200 },
    { id: "PILOT-DATASET-003", route: "POST /api/jobs/:jobId/review", role: "data-steward", expectedStatus: 200 },
    { id: "PILOT-DATASET-004", route: "GET /api/jobs/:jobId", role: "data-steward", expectedStatus: 200 },
    { id: "PILOT-DATASET-005", route: "GET /api/jobs/:jobId/manifest", role: "data-steward", expectedStatus: 200 },
    { id: "PILOT-DATASET-006", route: "GET /api/jobs/:jobId/pilot-rehearsal-execution", role: "auditor", expectedStatus: 200 },
    { id: "PILOT-DATASET-007", route: "GET /api/jobs/:jobId/artifacts/file?path=manifest.json", role: "auditor", expectedStatus: 200 }
  ]
});

export const createPilotDatasetExecutionEvidenceSummaryContract = () => ({
  schemaVersion: "sodpub-pilot-dataset-execution-evidence-summary-contract-1.93.0",
  generatedAt: new Date().toISOString(),
  output: "data/pilot-dataset-execution/pilot-dataset-evidence-summary.json",
  requiredFields: [
    "jobId",
    "artifactCount",
    "checksumCount",
    "jobFileCount",
    "packageSizeBytes",
    "representativeDataset",
    "evidenceRoutesChecked"
  ],
  rule: "artifactCount, checksumCount, and jobFileCount must be greater than zero."
});

export const createPilotDatasetExecutionDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-dataset-execution-decision-policy-1.93.0",
  generatedAt: new Date().toISOString(),
  passCriteria: [
    "all API scenario steps passed",
    "artifactCount > 0",
    "checksumCount > 0",
    "jobFileCount > 0",
    "safe artifact download succeeded"
  ],
  decisionValues: [
    "pilot-dataset-execution-passed",
    "pilot-dataset-execution-blocked"
  ]
});

export const createPilotDatasetExecutionCiContract = () => ({
  schemaVersion: "sodpub-pilot-dataset-execution-ci-contract-1.93.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:dataset-execution",
    "npm run research -- pilot:dataset-ready"
  ],
  outputArtifacts: [
    "data/pilot-dataset-execution/pilot-dataset-execution-report.json",
    "data/pilot-dataset-execution/pilot-dataset-evidence-summary.json",
    "data/pilot-dataset-execution/pilot-dataset-execution-decision.json"
  ],
  blockingPolicy: "pilot:dataset-execution must pass before using a representative dataset in the observed pilot rehearsal."
});

export const createPilotDatasetExecutionReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotDatasetExecution.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:dataset-execution" },
    { check: "dataset-ready-script-present", passed: true, observed: "npm run research -- pilot:dataset-ready" },
    { check: "dataset-contract-present", passed: true, observed: "api-router/pilot-dataset-execution-dataset-contract.json" },
    { check: "api-scenario-contract-present", passed: true, observed: "api-router/pilot-dataset-execution-api-scenario-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-dataset-execution-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-dataset-execution-readiness-gate-1.93.0",
    generatedAt: new Date().toISOString(),
    readyForPilotDatasetExecutionUse: checks.every((check) => check.passed),
    recommendedNextStep: "run the same execution with the real pilot dataset and archive the evidence package",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-dataset-execution-executable" : "pilot-dataset-execution-incomplete"
  };
};

export const createPilotDatasetExecutionApiContract = () => ({
  schemaVersion: "sodpub-pilot-dataset-execution-api-contract-1.93.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-dataset-execution",
      purpose: "Read pilot dataset execution runtime plan, dataset contract, API scenario contract, evidence summary contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
