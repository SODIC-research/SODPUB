import { ChangeSuggestion, QualityReport, RunLogEntry, ValidationResult } from "./types.js";

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

const durationMs = (startIso?: string, endIso?: string) => {
  if (!startIso || !endIso) return null;
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.max(0, end - start);
};

export const createRuntimeMetrics = (input: {
  jobId: string;
  runLog: RunLogEntry[];
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
}) => {
  const first = input.runLog[0]?.timestamp;
  const last = input.runLog[input.runLog.length - 1]?.timestamp;
  const accepted = input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length;
  const rejected = input.reviewedSuggestions.filter((suggestion) => !suggestion.accepted).length;
  const stepsByStatus = input.runLog.reduce<Record<string, number>>((acc, entry) => {
    acc[entry.status] = (acc[entry.status] ?? 0) + 1;
    return acc;
  }, {});

  return {
    schemaVersion: "sodpub-runtime-metrics-1.13.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    execution: {
      logEvents: input.runLog.length,
      firstEventAt: first ?? null,
      lastEventAt: last ?? null,
      durationMs: durationMs(first, last),
      stepsByStatus
    },
    quality: {
      before: input.qualityBefore.overall,
      after: input.qualityAfter.overall,
      delta: round(input.qualityAfter.overall - input.qualityBefore.overall)
    },
    validation: {
      issuesAfter: input.validationAfter.issues.length,
      violationsAfter: input.validationAfter.issues.filter((issue) => issue.severity === "violation").length,
      warningsAfter: input.validationAfter.issues.filter((issue) => issue.severity === "warning").length
    },
    review: {
      suggestions: input.reviewedSuggestions.length,
      accepted,
      rejected,
      acceptanceRate: input.reviewedSuggestions.length === 0 ? 1 : round(accepted / input.reviewedSuggestions.length)
    }
  };
};

export const createRuntimeHealthReport = (input: {
  runLog: RunLogEntry[];
  validationAfter: ValidationResult;
  qualityAfter: QualityReport;
}) => {
  const failedSteps = input.runLog.filter((entry) => entry.status === "failed");
  const warnings = [];
  if (failedSteps.length > 0) warnings.push("Workflow contains failed run-log events.");
  if (input.validationAfter.issues.some((issue) => issue.severity === "violation")) warnings.push("Validation violations remain after processing.");
  if (input.qualityAfter.overall < 0.75) warnings.push("Quality score after processing is below the default service threshold.");

  return {
    schemaVersion: "sodpub-runtime-health-report-1.13.0",
    generatedAt: new Date().toISOString(),
    healthy: failedSteps.length === 0 && warnings.length === 0,
    status: failedSteps.length > 0 ? "failed" : warnings.length > 0 ? "degraded" : "healthy",
    failedSteps: failedSteps.map((entry) => ({
      step: entry.step,
      timestamp: entry.timestamp,
      details: entry.details ?? {}
    })),
    warnings,
    recommendation: failedSteps.length > 0
      ? "Inspect failed workflow steps before publication."
      : warnings.length > 0
        ? "Inspect warnings before treating the run as release-ready."
        : "No runtime health issues detected."
  };
};

export const createServiceLevelObjectivePolicy = () => ({
  schemaVersion: "sodpub-slo-policy-1.13.0",
  generatedAt: new Date().toISOString(),
  objectives: [
    {
      id: "slo-evidence-package-validity",
      name: "Evidence package validity",
      target: ">= 0.99",
      measurement: "share of completed runs with valid evidence package",
      rationale: "A workflow focused on reproducibility must reliably produce complete evidence packages."
    },
    {
      id: "slo-runtime-completion",
      name: "Runtime completion",
      target: ">= 0.95",
      measurement: "share of started runs reaching completed state",
      rationale: "Operational deployments need stable completion behavior."
    },
    {
      id: "slo-review-documentation",
      name: "Review documentation coverage",
      target: ">= 0.95",
      measurement: "share of suggestions with explicit review rationale",
      rationale: "Human-in-the-loop decisions must be documented."
    },
    {
      id: "slo-validation-transparency",
      name: "Validation transparency",
      target: "1.00",
      measurement: "share of runs with generated validation reports",
      rationale: "Validation artifacts are required for scientific auditability."
    }
  ],
  note: "These are suggested operational objectives for deployed SODPUB instances. They are not empirical performance claims."
});

export const createErrorTaxonomy = () => ({
  schemaVersion: "sodpub-error-taxonomy-1.13.0",
  generatedAt: new Date().toISOString(),
  categories: [
    {
      code: "INPUT_PARSE_ERROR",
      severity: "high",
      description: "CSV input cannot be parsed reliably.",
      recommendedResponse: "Stop publication and request source-data repair."
    },
    {
      code: "VALIDATION_ERROR",
      severity: "medium",
      description: "Validation found structural or semantic issues.",
      recommendedResponse: "Generate validation evidence and require review."
    },
    {
      code: "REVIEW_INCOMPLETE",
      severity: "medium",
      description: "Human review decisions are missing or incomplete.",
      recommendedResponse: "Block completion until review is documented."
    },
    {
      code: "EVIDENCE_PACKAGE_INCOMPLETE",
      severity: "high",
      description: "Required evidence artifacts are missing.",
      recommendedResponse: "Block release and rerun package validation."
    },
    {
      code: "CONNECTOR_FAILURE",
      severity: "medium",
      description: "Optional external connector failed.",
      recommendedResponse: "Keep local evidence package and retry connector separately."
    }
  ]
});

export const createMonitoringDashboardSpec = () => ({
  schemaVersion: "sodpub-monitoring-dashboard-spec-1.13.0",
  generatedAt: new Date().toISOString(),
  widgets: [
    {
      id: "completed-runs",
      title: "Completed Runs",
      metric: "count(job.status.completed)",
      visualization: "number"
    },
    {
      id: "valid-evidence-packages",
      title: "Valid Evidence Packages",
      metric: "share(evidence.valid)",
      visualization: "percentage"
    },
    {
      id: "mean-quality-delta",
      title: "Mean Quality Delta",
      metric: "mean(quality.delta)",
      visualization: "line"
    },
    {
      id: "review-coverage",
      title: "Review Coverage",
      metric: "share(review.rationale.present)",
      visualization: "percentage"
    },
    {
      id: "validation-issues",
      title: "Validation Issues After Processing",
      metric: "sum(validation.issuesAfter)",
      visualization: "bar"
    },
    {
      id: "connector-status",
      title: "Connector Status",
      metric: "count(connector.status.byType)",
      visualization: "table"
    }
  ],
  recommendedLabels: ["jobId", "datasetTitle", "condition", "connector", "status"]
});
