import { DissertationEvaluationRunRecord } from "./dissertationEvaluationRunner.js";

const csvEscape = (value: unknown) => {
  if (value === null || value === undefined) return "";
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const createEvaluationDashboardSpec = () => ({
  schemaVersion: "sodpub-evaluation-dashboard-spec-1.46.0",
  generatedAt: new Date().toISOString(),
  purpose: "Provide a compact dashboard specification for dissertation evaluation results.",
  cards: [
    { id: "run-count", label: "Runs", metric: "runCount" },
    { id: "mean-quality-delta", label: "Mean quality delta", metric: "qualityDelta.mean" },
    { id: "mean-metadata-delta", label: "Mean metadata delta", metric: "metadataDelta.mean" },
    { id: "violations-after", label: "Validation violations after", metric: "validationViolationsAfter.mean" },
    { id: "evidence-artifacts", label: "Evidence artifacts", metric: "evidenceArtifactCount.mean" },
    { id: "verified-checksums", label: "Verified checksums", metric: "verifiedChecksums.mean" }
  ],
  charts: [
    {
      id: "quality-delta-by-condition",
      type: "bar",
      x: "condition",
      y: "qualityDelta.mean"
    },
    {
      id: "metadata-delta-by-condition",
      type: "bar",
      x: "condition",
      y: "metadataDelta.mean"
    },
    {
      id: "time-to-publication-by-condition",
      type: "box-or-strip",
      x: "condition",
      y: "timeToPublicationSeconds"
    }
  ],
  interpretationWarning: "The dashboard is descriptive and should not be used as causal evidence without a justified evaluation design."
});

export const createEvaluationMetricCatalog = () => ({
  schemaVersion: "sodpub-evaluation-metric-catalog-1.46.0",
  generatedAt: new Date().toISOString(),
  metrics: [
    {
      id: "qualityBefore",
      scale: "0..1",
      interpretation: "Quality score before improvement, derived from SODPUB quality artifacts."
    },
    {
      id: "qualityAfter",
      scale: "0..1",
      interpretation: "Quality score after improvement, derived from SODPUB quality artifacts."
    },
    {
      id: "qualityDelta",
      scale: "-1..1",
      interpretation: "qualityAfter minus qualityBefore."
    },
    {
      id: "metadataDelta",
      scale: "-1..1",
      interpretation: "metadataAfter minus metadataBefore."
    },
    {
      id: "acceptedChanges",
      scale: "count",
      interpretation: "Number of suggestions accepted by the human review step."
    },
    {
      id: "validationViolationsAfter",
      scale: "count",
      interpretation: "Blocking validation violations after processing."
    },
    {
      id: "evidenceArtifactCount",
      scale: "count",
      interpretation: "Number of required evidence artifacts verified by the package validator."
    },
    {
      id: "verifiedChecksums",
      scale: "count",
      interpretation: "Number of checksum entries verified."
    },
    {
      id: "timeToPublicationSeconds",
      scale: "seconds",
      interpretation: "Estimated time between job creation and last manifest update."
    }
  ],
  rule: "Report metric definitions together with every exported evaluation table."
});

export const createEvaluationCsvExportSchema = () => ({
  schemaVersion: "sodpub-evaluation-csv-export-schema-1.46.0",
  generatedAt: new Date().toISOString(),
  delimiter: ",",
  header: [
    "jobId",
    "datasetTitle",
    "condition",
    "qualityMethodologyVersion",
    "dataQualityBefore",
    "dataQualityAfter",
    "rows",
    "columns",
    "qualityBefore",
    "qualityAfter",
    "qualityDelta",
    "metadataBefore",
    "metadataAfter",
    "metadataDelta",
    "acceptedChanges",
    "rejectedChanges",
    "validationIssuesAfter",
    "validationViolationsAfter",
    "evidenceArtifactCount",
    "verifiedChecksums",
    "timeToPublicationSeconds"
  ],
  missingValue: "",
  fileName: "dissertation-evaluation-runs.csv"
});

export const createEvaluationParticipantTaskProtocol = () => ({
  schemaVersion: "sodpub-evaluation-participant-task-protocol-1.46.0",
  generatedAt: new Date().toISOString(),
  tasks: [
    {
      id: "T1",
      title: "Prepare a CSV dataset for publication",
      conditionApplicability: ["ad-hoc", "portal-native", "sodpub"],
      successCriterion: "A publishable dataset artifact and corresponding metadata are produced."
    },
    {
      id: "T2",
      title: "Document metadata and dictionary decisions",
      conditionApplicability: ["portal-native", "sodpub"],
      successCriterion: "Required publication metadata fields and relevant column descriptions are documented."
    },
    {
      id: "T3",
      title: "Resolve or document validation issues",
      conditionApplicability: ["sodpub"],
      successCriterion: "Validation report has no undocumented blocking violations."
    },
    {
      id: "T4",
      title: "Export evidence for reproducibility",
      conditionApplicability: ["sodpub"],
      successCriterion: "Evidence package can be validated and checksums can be verified."
    }
  ],
  observerNotes: [
    "Record task start and end time outside SODPUB if human-time measurement is required.",
    "Do not compare participant identities in exported SODPUB run records.",
    "Keep qualitative notes separate from machine-generated evidence unless consent and ethics approval allow linkage."
  ]
});

export const createEvaluationDataManagementPlan = () => ({
  schemaVersion: "sodpub-evaluation-data-management-plan-1.46.0",
  generatedAt: new Date().toISOString(),
  dataTypes: [
    "SODPUB evidence packages",
    "aggregated evaluation run records",
    "descriptive statistics",
    "optional external observer notes"
  ],
  storage: [
    "Store raw evidence packages in a versioned research repository.",
    "Store exported CSV and JSON aggregations together with the exact SODPUB release version.",
    "Separate participant-identifying notes from technical evidence artifacts."
  ],
  retention: [
    "Keep reproducibility artifacts for the period required by the dissertation or publication venue.",
    "Remove personal data from public replication packages unless explicit consent and legal basis exist."
  ],
  openScienceRule: "Publish technical evidence, scripts, and anonymized aggregations when possible. Do not publish participant-identifying raw notes by default."
});

export const createEvaluationAnalysisNotebookPlan = () => ({
  schemaVersion: "sodpub-evaluation-analysis-notebook-plan-1.46.0",
  generatedAt: new Date().toISOString(),
  notebooks: [
    {
      file: "analysis/01_descriptive_statistics.ipynb",
      purpose: "Load exported CSV, compute descriptive statistics, and reproduce dashboard values."
    },
    {
      file: "analysis/02_condition_comparison.ipynb",
      purpose: "Compare ad-hoc, portal-native, and SODPUB conditions descriptively."
    },
    {
      file: "analysis/03_validity_checks.ipynb",
      purpose: "Inspect missing data, outliers, and assumption warnings."
    }
  ],
  requiredInputs: [
    "data/evaluation/dissertation-evaluation-aggregation.json",
    "data/evaluation/dissertation-evaluation-runs.csv",
    "SODPUB versioned release archive"
  ],
  reportingRecommendation: "Use medians and ranges for small samples. Add confidence intervals only when the design and sample justify them."
});

export const createEvaluationExportApiContract = () => ({
  schemaVersion: "sodpub-evaluation-export-api-contract-1.46.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/evaluation/export/runs.csv",
      purpose: "Download current dissertation evaluation run records as CSV."
    },
    {
      method: "GET",
      path: "/api/evaluation/export/aggregation.json",
      purpose: "Download current dissertation evaluation aggregation JSON."
    },
    {
      method: "GET",
      path: "/api/evaluation/dashboard",
      purpose: "Read dashboard specification, metric catalog, export schema, task protocol, data management plan, analysis plan, and export API contract."
    }
  ]
});

export const serializeEvaluationRunsCsv = (runs: DissertationEvaluationRunRecord[]) => {
  const header = createEvaluationCsvExportSchema().header;
  const lines = [
    header.join(","),
    ...runs.map((run) => header.map((field) => csvEscape((run as Record<string, unknown>)[field])).join(","))
  ];
  return `${lines.join("\n")}\n`;
};
