import { DatasetProfile, PreCheckResult, QualityReport, ValidationResult, ChangeSuggestion } from "./types.js";

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

export type EvaluationRunSummary = {
  jobId: string;
  datasetTitle: string;
  rows: number;
  columns: number;
  qualityBefore: number;
  qualityAfter: number;
  qualityMethodologyVersion?: string;
  dataQualityBefore?: number;
  dataQualityAfter?: number;
  acceptedChanges: number;
  rejectedChanges: number;
  validationIssuesAfter: number;
};

export const createEvaluationMeasurementModel = () => ({
  schemaVersion: "sodpub-evaluation-measurement-model-1.7.0",
  generatedAt: new Date().toISOString(),
  constructs: [
    {
      construct: "technical_quality",
      interpretation: "Degree to which the tabular file can be processed without structural defects.",
      indicators: ["malformedRowCount", "emptyColumnNames", "delimiterDetected", "headerAvailable"]
    },
    {
      construct: "data_completeness",
      interpretation: "Share of non-missing cells and availability of values across rows and columns.",
      indicators: ["missingCellCount", "rowCount", "columnCount"]
    },
    {
      construct: "data_consistency",
      interpretation: "Share of normalized headers and unique rows; string-valued columns are not penalized.",
      indicators: ["normalizedHeaderCount", "duplicateRowCount"]
    },
    {
      construct: "metadata_readiness",
      interpretation: "Share of eight observed title, description, license and CSVW checks passed; descriptive heuristic, not standards conformance.",
      indicators: ["metadataChecksPassed", "metadataChecksTotal"]
    },
    {
      construct: "process_auditability",
      interpretation: "Degree to which the workflow run is documented through provenance, logs, checksums, and review decisions.",
      indicators: ["provOTurtle", "bpmnRunLog", "reviewDecisionLedger", "checksums"]
    }
  ],
  recommendedStatistics: [
    "qualityBefore.overall",
    "qualityAfter.overall",
    "qualityDelta.overall",
    "acceptedChanges",
    "rejectedChanges",
    "validationIssuesAfter",
    "evidencePackageCompleteness"
  ],
  comparisonConditions: [
    "ad-hoc publication",
    "portal-native publication",
    "SODPUB workflow"
  ]
});

export const createDatasetSuitabilityCard = (input: {
  jobId: string;
  title: string;
  preCheck: PreCheckResult;
  profile: DatasetProfile;
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
}) => {
  const rows = input.profile.rowCount;
  const columns = input.profile.columnCount;
  const missingCells = input.profile.columns.reduce((sum, column) => sum + column.missingCount, 0);
  const typedColumns = input.profile.columns.filter((column) => column.datatype !== "string" && column.datatype !== "empty").length;
  const qualityDelta = round(input.qualityAfter.overall - input.qualityBefore.overall);
  const suitabilityScore = round((
    (rows > 0 ? 1 : 0) +
    (columns > 0 ? 1 : 0) +
    (input.preCheck.malformedRowCount === 0 ? 1 : 0)
  ) / 3);

  return {
    schemaVersion: "sodpub-dataset-suitability-card-1.7.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    title: input.title,
    datasetShape: {
      rows,
      columns,
      missingCells,
      duplicateRows: input.profile.duplicateRowCount,
      typedColumns
    },
    processingRisk: {
      malformedRows: input.preCheck.malformedRowCount,
      validationIssuesAfter: input.validationAfter.issues.length,
      qualityDelta
    },
    suitabilityScore,
    suitableForEvaluation: suitabilityScore >= 0.7,
    interpretation: "This is a structural processability heuristic, not a study inclusion criterion or a measure of data value. Zero and negative quality outcomes must not be excluded because of their outcome."
  };
};

export const createComparativeBaselineProtocol = () => ({
  schemaVersion: "sodpub-comparative-baseline-protocol-1.7.0",
  generatedAt: new Date().toISOString(),
  goal: "Compare SODPUB-assisted CSV publication against ad-hoc and portal-native publication processes.",
  design: {
    unitOfAnalysis: "dataset publication run",
    recommendedMinimumRunsPerCondition: 6,
    conditions: [
      {
        id: "A",
        label: "ad-hoc",
        description: "Participant improves and publishes the dataset without a prescribed workflow."
      },
      {
        id: "B",
        label: "portal-native",
        description: "Participant uses the default portal workflow and available portal-native checks."
      },
      {
        id: "C",
        label: "sodpub",
        description: "Participant uses SODPUB with review, provenance, metadata generation, and evidence package validation."
      }
    ]
  },
  dependentVariables: [
    "qualityAfter.overall",
    "qualityDelta.overall",
    "metadataReadiness",
    "validationIssuesAfter",
    "documentedReviewDecisionShare",
    "evidencePackageCompleteness",
    "timeToPublication"
  ],
  validityNotes: [
    "Small samples should be reported descriptively.",
    "Self-reported operator confidence should be separated from measured artifact quality.",
    "SODPUB evidence completeness is not identical to portal publication success."
  ]
});

export const createDissertationEvaluationReadiness = (input: {
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
}) => {
  const rationaleCoverage = input.reviewedSuggestions.length === 0
    ? 1
    : input.reviewedSuggestions.filter((suggestion) => Boolean(suggestion.rationale?.trim())).length / input.reviewedSuggestions.length;
  const checks = [
    {
      check: "quality-measured-before-and-after",
      passed: typeof input.qualityBefore.overall === "number" && typeof input.qualityAfter.overall === "number"
    },
    {
      check: "comparable-quality-methodology",
      passed: (input.qualityBefore.measurement?.version ?? "legacy-unversioned") === (input.qualityAfter.measurement?.version ?? "legacy-unversioned")
    },
    {
      check: "review-decisions-documented",
      passed: rationaleCoverage >= 0.8,
      observed: round(rationaleCoverage)
    },
    {
      check: "validation-result-available",
      passed: Array.isArray(input.validationAfter.issues),
      observed: input.validationAfter.issues.length
    }
  ];
  return {
    schemaVersion: "sodpub-dissertation-evaluation-readiness-1.7.0",
    generatedAt: new Date().toISOString(),
    ready: checks.every((check) => check.passed),
    checks,
    recommendation: checks.every((check) => check.passed)
      ? "Run evidence is available for inspection. Study inclusion must follow a pre-specified protocol, including zero and negative outcomes."
      : "This run should be inspected before inclusion in dissertation-level evaluation."
  };
};

export const createBatchEvaluationSummary = (runs: EvaluationRunSummary[]) => {
  const versions = new Set(runs.map((run) => run.qualityMethodologyVersion ?? "legacy-unversioned"));
  if (versions.size > 1) throw new Error("Cannot aggregate different quality methodology versions. Re-evaluate the inputs using one version.");
  const avg = (values: number[]) => values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
  const qualityDeltas = runs.map((run) => run.qualityAfter - run.qualityBefore);
  return {
    schemaVersion: "sodpub-batch-evaluation-summary-1.7.0",
    qualityMethodologyVersion: [...versions][0] ?? null,
    generatedAt: new Date().toISOString(),
    runCount: runs.length,
    aggregate: {
      meanQualityBefore: round(avg(runs.map((run) => run.qualityBefore))),
      meanQualityAfter: round(avg(runs.map((run) => run.qualityAfter))),
      meanQualityDelta: round(avg(qualityDeltas)),
      totalAcceptedChanges: runs.reduce((sum, run) => sum + run.acceptedChanges, 0),
      totalRejectedChanges: runs.reduce((sum, run) => sum + run.rejectedChanges, 0),
      totalValidationIssuesAfter: runs.reduce((sum, run) => sum + run.validationIssuesAfter, 0)
    },
    runs
  };
};
