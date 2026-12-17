import { ChangeSuggestion, QualityReport, ValidationResult } from "./types.js";

export type OperatorConsoleInput = {
  jobId: string;
  title: string;
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
  privacyRisk: string;
  securityGatePassed: boolean;
  federationReady: boolean;
};

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

export const createOperatorWorkflowDashboard = (input: OperatorConsoleInput) => {
  const accepted = input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length;
  const rejected = input.reviewedSuggestions.filter((suggestion) => !suggestion.accepted).length;
  const validationViolations = input.validationAfter.issues.filter((issue) => issue.severity === "violation").length;
  const validationWarnings = input.validationAfter.issues.filter((issue) => issue.severity === "warning").length;

  return {
    schemaVersion: "sodpub-operator-workflow-dashboard-1.22.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    title: input.title,
    stages: [
      { stage: "upload", status: "completed", label: "CSV uploaded and preserved as original evidence." },
      { stage: "analysis", status: "completed", label: "Profiling, quality baseline, and suggestions generated." },
      { stage: "review", status: "completed", label: `${accepted} suggestions accepted and ${rejected} rejected.` },
      { stage: "improvement", status: "completed", label: "Improved CSV generated." },
      { stage: "validation", status: validationViolations === 0 ? "completed" : "attention-required", label: `${validationViolations} violations and ${validationWarnings} warnings after processing.` },
      { stage: "evidence", status: "completed", label: "Evidence package generated and checksum-verifiable." },
      { stage: "publication", status: input.securityGatePassed && input.federationReady ? "ready" : "attention-required", label: "Publication readiness depends on security, privacy, validation, and federation gates." }
    ],
    keyMetrics: {
      qualityBefore: input.qualityBefore.overall,
      qualityAfter: input.qualityAfter.overall,
      qualityDelta: round(input.qualityAfter.overall - input.qualityBefore.overall),
      suggestions: input.reviewedSuggestions.length,
      accepted,
      rejected,
      validationIssues: input.validationAfter.issues.length,
      privacyRisk: input.privacyRisk,
      securityGatePassed: input.securityGatePassed,
      federationReady: input.federationReady
    }
  };
};

export const createGateDecisionSummary = (input: OperatorConsoleInput) => {
  const validationViolations = input.validationAfter.issues.filter((issue) => issue.severity === "violation").length;
  const qualityNotDecreased = input.qualityAfter.overall >= input.qualityBefore.overall;
  const gates = [
    {
      gate: "quality-not-decreased",
      passed: qualityNotDecreased,
      observed: { before: input.qualityBefore.overall, after: input.qualityAfter.overall }
    },
    {
      gate: "no-validation-violations",
      passed: validationViolations === 0,
      observed: validationViolations
    },
    {
      gate: "privacy-risk-not-high",
      passed: input.privacyRisk !== "high",
      observed: input.privacyRisk
    },
    {
      gate: "security-gate-passed",
      passed: input.securityGatePassed,
      observed: input.securityGatePassed
    },
    {
      gate: "federation-ready",
      passed: input.federationReady,
      observed: input.federationReady
    }
  ];

  return {
    schemaVersion: "sodpub-gate-decision-summary-1.22.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    readyForPortalPublication: gates.every((gate) => gate.passed),
    gates,
    failedGates: gates.filter((gate) => !gate.passed).map((gate) => gate.gate)
  };
};

export const createReviewQueue = (input: OperatorConsoleInput) => ({
  schemaVersion: "sodpub-review-queue-1.22.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  pendingItems: input.reviewedSuggestions
    .filter((suggestion) => !suggestion.accepted || suggestion.confidence < 0.8)
    .map((suggestion) => ({
      suggestionId: suggestion.id,
      column: suggestion.column,
      rowIndex: suggestion.rowIndex,
      rule: suggestion.rule,
      confidence: suggestion.confidence,
      accepted: suggestion.accepted,
      reason: !suggestion.accepted ? "rejected-suggestion" : "low-confidence-accepted-suggestion"
    })),
  reviewPolicy: "Rejected and low-confidence accepted suggestions should remain visible to data stewards and auditors."
});

export const createDownloadBundleIndex = () => ({
  schemaVersion: "sodpub-download-bundle-index-1.22.0",
  generatedAt: new Date().toISOString(),
  bundles: [
    {
      id: "improved-data",
      label: "Improved data",
      artifacts: ["improved/dataset_improved.csv", "metadata/csvw-metadata.json", "metadata/schema-profile.json"]
    },
    {
      id: "metadata-rdf",
      label: "Metadata and RDF",
      artifacts: ["metadata/dcat.ttl", "metadata/dcat-ap-de.ttl", "provenance/prov-o.ttl", "validation/quality.ttl"]
    },
    {
      id: "audit-evidence",
      label: "Audit evidence",
      artifacts: ["manifest.json", "checksums-sha256.txt", "provenance/changeset.json", "provenance/review-decision-ledger.json", "provenance/bpmn-run-log.json"]
    },
    {
      id: "reports",
      label: "Reports",
      artifacts: ["report/report.html", "report/report.pdf", "release/release-notes.md"]
    },
    {
      id: "full-package",
      label: "Full evidence package",
      artifacts: ["sodpub-output.zip"]
    }
  ]
});

export const createNextActionPlan = (input: OperatorConsoleInput) => {
  const gateSummary = createGateDecisionSummary(input);
  const actions = [];
  if (!gateSummary.gates.find((gate) => gate.gate === "quality-not-decreased")?.passed) {
    actions.push({ priority: "high", action: "Inspect quality regression before publication." });
  }
  if (!gateSummary.gates.find((gate) => gate.gate === "no-validation-violations")?.passed) {
    actions.push({ priority: "high", action: "Resolve validation violations or document exception rationale." });
  }
  if (!gateSummary.gates.find((gate) => gate.gate === "privacy-risk-not-high")?.passed) {
    actions.push({ priority: "high", action: "Send the run to a privacy reviewer before publication." });
  }
  if (!gateSummary.gates.find((gate) => gate.gate === "security-gate-passed")?.passed) {
    actions.push({ priority: "high", action: "Resolve failed security gate before external publication." });
  }
  if (!gateSummary.gates.find((gate) => gate.gate === "federation-ready")?.passed) {
    actions.push({ priority: "medium", action: "Complete federation readiness checks before exposing harvestable metadata." });
  }
  if (actions.length === 0) {
    actions.push({ priority: "normal", action: "Review final metadata fields and proceed with controlled publication or archiving." });
  }

  return {
    schemaVersion: "sodpub-next-action-plan-1.22.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    actions
  };
};
