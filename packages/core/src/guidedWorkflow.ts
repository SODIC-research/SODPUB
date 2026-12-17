export type GuidedWorkflowInput = {
  jobId: string;
  status: string;
  suggestionCount: number;
  acceptedSuggestionCount: number;
  qualityBefore?: number;
  qualityAfter?: number;
  validationIssueCount?: number;
  packageStale?: boolean | null;
  metadataReady?: boolean | null;
  dictionaryReady?: boolean | null;
  releaseFrozen?: boolean | null;
};

const scoreStep = (passed: boolean, weight: number) => passed ? weight : 0;

export const createGuidedWorkflowState = (input: GuidedWorkflowInput) => {
  const steps = [
    {
      id: "upload",
      label: "Upload CSV",
      status: input.status === "awaiting_review" || input.status === "completed" ? "done" : "pending",
      evidence: "original/dataset.csv"
    },
    {
      id: "review",
      label: "Review suggestions",
      status: input.status === "completed" ? "done" : input.suggestionCount > 0 ? "active" : "pending",
      evidence: "provenance/review-decision-ledger.json"
    },
    {
      id: "inspect-quality",
      label: "Inspect quality delta",
      status: input.status === "completed" ? "done" : "pending",
      evidence: "validation/quality-delta.json"
    },
    {
      id: "complete-metadata",
      label: "Complete publication metadata",
      status: input.metadataReady ? "done" : input.status === "completed" ? "active" : "pending",
      evidence: "metadata-stewardship/metadata-approval-state.json"
    },
    {
      id: "complete-dictionary",
      label: "Complete data dictionary",
      status: input.dictionaryReady ? "done" : input.status === "completed" ? "active" : "pending",
      evidence: "dictionary/data-dictionary-approval-state.json"
    },
    {
      id: "refresh-package",
      label: "Refresh evidence package",
      status: input.packageStale === false ? "done" : input.status === "completed" ? "active" : "pending",
      evidence: "package-refresh/package-refresh-status.json"
    },
    {
      id: "freeze-release",
      label: "Freeze archival release",
      status: input.releaseFrozen ? "done" : input.status === "completed" ? "blocked" : "pending",
      evidence: "release-freeze/immutable-release-snapshot.json"
    }
  ];

  return {
    schemaVersion: "sodpub-guided-workflow-state-1.41.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    status: input.status,
    steps,
    currentStep: steps.find((step) => step.status === "active")?.id ?? steps.find((step) => step.status === "blocked")?.id ?? "complete",
    completedSteps: steps.filter((step) => step.status === "done").length,
    totalSteps: steps.length
  };
};

export const createActionCenterSummary = (input: GuidedWorkflowInput) => {
  const qualityDelta = typeof input.qualityBefore === "number" && typeof input.qualityAfter === "number"
    ? Number((input.qualityAfter - input.qualityBefore).toFixed(3))
    : null;

  const cards = [
    {
      id: "review",
      title: "Review status",
      value: `${input.acceptedSuggestionCount}/${input.suggestionCount} accepted`,
      severity: input.status === "awaiting_review" ? "action-required" : "ok"
    },
    {
      id: "quality",
      title: "Quality delta",
      value: qualityDelta === null ? "n/a" : String(qualityDelta),
      severity: qualityDelta !== null && qualityDelta >= 0 ? "ok" : "warning"
    },
    {
      id: "validation",
      title: "Validation issues",
      value: String(input.validationIssueCount ?? 0),
      severity: (input.validationIssueCount ?? 0) === 0 ? "ok" : "warning"
    },
    {
      id: "package",
      title: "Package freshness",
      value: input.packageStale === true ? "stale" : input.packageStale === false ? "fresh" : "unknown",
      severity: input.packageStale === true ? "action-required" : "ok"
    },
    {
      id: "release",
      title: "Release freeze",
      value: input.releaseFrozen ? "frozen" : "not frozen",
      severity: input.releaseFrozen ? "ok" : "info"
    }
  ];

  const nextActions = [];
  if (input.status === "awaiting_review") nextActions.push("Submit documented review decisions.");
  if (input.metadataReady === false) nextActions.push("Complete and review publication metadata.");
  if (input.dictionaryReady === false) nextActions.push("Complete and review the data dictionary.");
  if (input.packageStale === true) nextActions.push("Run package refresh before download, publication, or release freeze.");
  if (input.releaseFrozen === false && input.status === "completed") nextActions.push("Freeze release after all gates pass.");

  return {
    schemaVersion: "sodpub-action-center-summary-1.41.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    cards,
    nextActions,
    emptyState: nextActions.length === 0 ? "No immediate operator action required." : null
  };
};

export const createJobProgressChecklist = () => ({
  schemaVersion: "sodpub-job-progress-checklist-1.41.0",
  generatedAt: new Date().toISOString(),
  checklist: [
    { step: "Upload CSV", required: true, api: "POST /api/jobs" },
    { step: "Review suggestions", required: true, api: "POST /api/jobs/:jobId/review" },
    { step: "Inspect preview and quality", required: true, api: "GET /api/jobs/:jobId/preview" },
    { step: "Complete data dictionary", required: false, api: "POST /api/jobs/:jobId/data-dictionary/update" },
    { step: "Complete publication metadata", required: false, api: "POST /api/jobs/:jobId/publication-metadata/update" },
    { step: "Run optional connectors and validators", required: false, api: "POST /api/jobs/:jobId/validators/run" },
    { step: "Refresh package", required: true, api: "POST /api/jobs/:jobId/package-refresh/run" },
    { step: "Freeze release", required: false, api: "POST /api/jobs/:jobId/release-freeze/run" }
  ]
});

export const createFrontendPanelRegistry = () => ({
  schemaVersion: "sodpub-frontend-panel-registry-1.41.0",
  generatedAt: new Date().toISOString(),
  panels: [
    { id: "upload", label: "Upload", endpoint: "POST /api/jobs", userGoal: "Create a new SODPUB job." },
    { id: "review", label: "Review suggestions", endpoint: "GET /api/jobs/:jobId/suggestions", userGoal: "Document human decisions." },
    { id: "quality", label: "Quality", endpoint: "GET /api/jobs/:jobId/quality", userGoal: "Understand before/after quality." },
    { id: "preview", label: "Data preview", endpoint: "GET /api/jobs/:jobId/preview", userGoal: "Inspect changed data." },
    { id: "dictionary", label: "Data dictionary", endpoint: "GET /api/jobs/:jobId/data-dictionary", userGoal: "Complete semantic column documentation." },
    { id: "publication-metadata", label: "Publication metadata", endpoint: "GET /api/jobs/:jobId/publication-metadata", userGoal: "Prepare harvestable metadata." },
    { id: "package-refresh", label: "Package refresh", endpoint: "GET /api/jobs/:jobId/package-refresh", userGoal: "Keep checksums and archive current." },
    { id: "release-freeze", label: "Release freeze", endpoint: "GET /api/jobs/:jobId/release-freeze", userGoal: "Create immutable archival snapshot." }
  ]
});

export const createUserJourneyMap = () => ({
  schemaVersion: "sodpub-user-journey-map-1.41.0",
  generatedAt: new Date().toISOString(),
  personas: [
    {
      persona: "operator",
      goal: "Upload CSV and obtain improved data plus evidence package.",
      criticalPath: ["upload", "review", "download"]
    },
    {
      persona: "data-steward",
      goal: "Curate dictionary, metadata, validation, and publication readiness.",
      criticalPath: ["review", "dictionary", "publication-metadata", "package-refresh", "release-freeze"]
    },
    {
      persona: "researcher",
      goal: "Reuse evidence packages for reproducible evaluation.",
      criticalPath: ["download", "runtime-equivalence", "evaluation-aggregation"]
    }
  ]
});

export const createUxReadinessGate = (input: GuidedWorkflowInput) => {
  const checks = [
    { check: "job-selectable", passed: Boolean(input.jobId) },
    { check: "review-state-visible", passed: input.suggestionCount >= 0 },
    { check: "quality-state-visible", passed: typeof input.qualityAfter === "number" || input.status !== "completed" },
    { check: "next-actions-derivable", passed: true },
    { check: "release-state-visible", passed: input.releaseFrozen !== null || input.status !== "completed" }
  ];
  return {
    schemaVersion: "sodpub-ux-readiness-gate-1.41.0",
    generatedAt: new Date().toISOString(),
    passed: checks.every((check) => check.passed),
    checks,
    score: Number((checks.reduce((sum, check) => sum + scoreStep(check.passed, 1), 0) / checks.length).toFixed(3))
  };
};

export const createGuidedActionApiContract = () => ({
  schemaVersion: "sodpub-guided-action-api-contract-1.41.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/action-center",
      purpose: "Read guided workflow state, action-center summary, checklist, frontend panel registry, user journey map, UX readiness gate, and API contract."
    }
  ],
  frontendRule: "The action center should be the first panel shown after job selection so users understand the next required action."
});
