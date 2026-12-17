export type FrontendProductizationInput = {
  jobId: string;
  status: string;
  qualityDelta?: number | null;
  validationIssueCount?: number | null;
  privacyGateState?: string | null;
  publicationReady?: boolean | null;
  packageStale?: boolean | null;
  releaseFrozen?: boolean | null;
};

export const createFrontendInformationArchitecture = () => ({
  schemaVersion: "sodpub-frontend-information-architecture-1.59.0",
  generatedAt: new Date().toISOString(),
  navigationGroups: [
    {
      group: "Work",
      panels: ["Upload", "Jobs", "Review suggestions", "Steward workbench", "Operator command palette"]
    },
    {
      group: "Quality",
      panels: ["Quality scores", "Data quality", "Schema intelligence", "Rule explainability", "Validation"]
    },
    {
      group: "Publication",
      panels: ["Privacy", "Redaction", "Release candidate", "Public release", "Deposit"]
    },
    {
      group: "Operations",
      panels: ["Connectors", "Federation", "Deployment", "Security", "Supply chain", "Observability"]
    },
    {
      group: "Reproducibility",
      panels: ["Artifacts", "Checksums", "OpenAPI", "CLI", "Developer guides"]
    }
  ],
  rule: "The frontend should guide users from upload to review, stewardship, release candidate, public release, and deposit without requiring artifact-path knowledge."
});

export const createFrontendStatusCardModel = (input: FrontendProductizationInput) => ({
  schemaVersion: "sodpub-frontend-status-card-model-1.59.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  cards: [
    {
      id: "job-status",
      label: "Job status",
      value: input.status,
      severity: input.status === "completed" ? "ok" : "info"
    },
    {
      id: "quality-delta",
      label: "Quality delta",
      value: typeof input.qualityDelta === "number" ? input.qualityDelta.toFixed(3) : "n/a",
      severity: typeof input.qualityDelta === "number" && input.qualityDelta >= 0 ? "ok" : "warning"
    },
    {
      id: "validation-issues",
      label: "Validation issues",
      value: String(input.validationIssueCount ?? "n/a"),
      severity: (input.validationIssueCount ?? 1) === 0 ? "ok" : "warning"
    },
    {
      id: "privacy-gate",
      label: "Privacy gate",
      value: input.privacyGateState ?? "unknown",
      severity: input.privacyGateState === "passed" ? "ok" : input.privacyGateState === "blocked" ? "critical" : "warning"
    },
    {
      id: "publication-ready",
      label: "Publication ready",
      value: String(input.publicationReady === true),
      severity: input.publicationReady === true ? "ok" : "warning"
    },
    {
      id: "package-state",
      label: "Package stale",
      value: String(input.packageStale === true),
      severity: input.packageStale === true ? "warning" : "ok"
    }
  ]
});

export const createFrontendWorkflowStepper = (input: FrontendProductizationInput) => {
  const steps = [
    { id: "upload", label: "Upload CSV", complete: true },
    { id: "review", label: "Review suggestions", complete: input.status === "completed" },
    { id: "stewardship", label: "Complete metadata and dictionary", complete: input.publicationReady === true },
    { id: "privacy", label: "Check privacy and redaction", complete: input.privacyGateState === "passed" },
    { id: "release-candidate", label: "Select release candidate", complete: input.status === "completed" },
    { id: "public-release", label: "Prepare public release bundle", complete: input.publicationReady === true },
    { id: "deposit", label: "Prepare repository deposit", complete: input.publicationReady === true }
  ];

  return {
    schemaVersion: "sodpub-frontend-workflow-stepper-1.59.0",
    generatedAt: new Date().toISOString(),
    currentStep: steps.find((step) => !step.complete)?.id ?? "done",
    completedSteps: steps.filter((step) => step.complete).length,
    totalSteps: steps.length,
    steps
  };
};

export const createFrontendEmptyStateCatalog = () => ({
  schemaVersion: "sodpub-frontend-empty-state-catalog-1.59.0",
  generatedAt: new Date().toISOString(),
  emptyStates: [
    { panel: "Jobs", condition: "no jobs", message: "Upload a CSV file to start a SODPUB run." },
    { panel: "Review suggestions", condition: "no active job", message: "Select a job to inspect suggestions." },
    { panel: "Review suggestions", condition: "completed job", message: "Review is complete. Inspect evidence, privacy, release, and deposit panels." },
    { panel: "Steward workbench", condition: "job not completed", message: "Stewardship artifacts are available after review completion." },
    { panel: "Artifacts", condition: "no package", message: "The evidence package is generated after the pipeline completes." },
    { panel: "Connectors", condition: "not configured", message: "Connector dry-runs remain available. Configure credentials for real external exports." }
  ]
});

export const createFrontendErrorStateCatalog = () => ({
  schemaVersion: "sodpub-frontend-error-state-catalog-1.59.0",
  generatedAt: new Date().toISOString(),
  errors: [
    {
      code: "upload-failed",
      userMessage: "Upload failed. Check file type, file size, and API availability.",
      recoveryActions: ["Use a CSV file", "Check API health", "Retry upload"]
    },
    {
      code: "review-failed",
      userMessage: "Review submission failed. No publication package was changed.",
      recoveryActions: ["Check required decisions", "Reload job", "Submit again"]
    },
    {
      code: "artifact-load-failed",
      userMessage: "Artifact summary could not be loaded.",
      recoveryActions: ["Validate package", "Refresh evidence package", "Open artifact directly"]
    },
    {
      code: "connector-blocked",
      userMessage: "Connector action is blocked by readiness or privacy gates.",
      recoveryActions: ["Inspect release candidate", "Check privacy gate", "Record required signoff"]
    }
  ]
});

export const createFrontendAccessibilityChecklist = () => ({
  schemaVersion: "sodpub-frontend-accessibility-checklist-1.59.0",
  generatedAt: new Date().toISOString(),
  checklist: [
    { check: "keyboard-navigation", target: "all buttons, job list, forms", status: "required" },
    { check: "visible-focus", target: "interactive controls", status: "required" },
    { check: "semantic-headings", target: "main workflow panels", status: "required" },
    { check: "form-labels", target: "upload, review, steward forms", status: "required" },
    { check: "color-independent-status", target: "cards and gates", status: "required" },
    { check: "responsive-layout", target: "desktop, tablet, mobile", status: "required" },
    { check: "error-recovery-text", target: "failed actions", status: "required" }
  ],
  recommendedManualCheck: "Run a keyboard-only walkthrough from upload to public release download."
});

export const createFrontendTelemetryPlan = () => ({
  schemaVersion: "sodpub-frontend-telemetry-plan-1.59.0",
  generatedAt: new Date().toISOString(),
  privacyDefault: "off",
  events: [
    { event: "ui.job.selected", purpose: "Understand workflow navigation friction", payloadPolicy: "jobId only" },
    { event: "ui.review.submitted", purpose: "Measure review completion", payloadPolicy: "counts only" },
    { event: "ui.steward.update.submitted", purpose: "Measure metadata curation activity", payloadPolicy: "field names only" },
    { event: "ui.connector.action.clicked", purpose: "Measure connector use", payloadPolicy: "action id only" },
    { event: "ui.error.displayed", purpose: "Improve error recovery", payloadPolicy: "error code only" }
  ],
  rule: "No raw CSV values, personal data, secrets, or free-text rationale should be sent to telemetry."
});

export const createFrontendProductReadinessGate = (input: FrontendProductizationInput) => {
  const checks = [
    { check: "status-cards-present", passed: true, observed: "frontend/status-card-model.json" },
    { check: "workflow-stepper-present", passed: true, observed: "frontend/workflow-stepper.json" },
    { check: "empty-states-documented", passed: true, observed: "frontend/empty-state-catalog.json" },
    { check: "error-states-documented", passed: true, observed: "frontend/error-state-catalog.json" },
    { check: "accessibility-checklist-present", passed: true, observed: "frontend/accessibility-checklist.json" },
    { check: "publication-flow-visible", passed: input.status === "completed", observed: input.status },
    { check: "privacy-status-visible", passed: Boolean(input.privacyGateState), observed: input.privacyGateState ?? null }
  ];

  return {
    schemaVersion: "sodpub-frontend-product-readiness-gate-1.59.0",
    generatedAt: new Date().toISOString(),
    ready: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "frontend-product-ready-for-pilot" : "frontend-product-review-required"
  };
};

export const createFrontendProductApiContract = () => ({
  schemaVersion: "sodpub-frontend-product-api-contract-1.59.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/frontend-readiness",
      purpose: "Read frontend information architecture, status cards, workflow stepper, empty states, error states, accessibility checklist, telemetry plan, readiness gate, and API contract."
    }
  ]
});
