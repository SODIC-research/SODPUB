import { ChangeSuggestion, DatasetProfile, PreCheckResult, QualityReport, RunLogEntry, ValidationResult } from "./types.js";

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

export type ResearchEvaluationInput = {
  jobId: string;
  title: string;
  preCheckBefore: PreCheckResult;
  preCheckAfter: PreCheckResult;
  profileBefore: DatasetProfile;
  profileAfter: DatasetProfile;
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationBefore: ValidationResult;
  validationAfter: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
  runLog: RunLogEntry[];
};

export const createBenchmarkProtocol = (input: ResearchEvaluationInput) => {
  const accepted = input.reviewedSuggestions.filter((item) => item.accepted);
  const rejected = input.reviewedSuggestions.filter((item) => !item.accepted);
  return {
    schemaVersion: "sodpub-benchmark-protocol-0.8.0",
    jobId: input.jobId,
    title: input.title,
    generatedAt: new Date().toISOString(),
    objective: "Compare ad-hoc CSV publication, portal-native publication, and BPMN-orchestrated SODPUB publication using identical input datasets.",
    unitsOfAnalysis: [
      "dataset release",
      "workflow execution",
      "metadata artifact",
      "operator review decision"
    ],
    conditions: [
      {
        id: "C1",
        label: "Ad-hoc publication",
        description: "Technical user publishes or repairs the CSV without explicit process support."
      },
      {
        id: "C2",
        label: "Portal-native baseline",
        description: "Dataset is published through the default portal workflow without SODPUB evidence package generation."
      },
      {
        id: "C3",
        label: "SODPUB workflow",
        description: "Dataset is processed by BPMN-orchestrated SODPUB with validation, review, provenance, and export artifacts."
      }
    ],
    primaryMeasures: [
      "overall_quality_delta",
      "metadata_quality_delta",
      "number_of_documented_changes",
      "number_of_validation_violations_after",
      "evidence_package_completeness",
      "human_review_decision_coverage"
    ],
    observedRunSummary: {
      qualityBefore: input.qualityBefore.overall,
      qualityAfter: input.qualityAfter.overall,
      qualityDelta: round(input.qualityAfter.overall - input.qualityBefore.overall),
      metadataQualityDelta: round(input.qualityAfter.metadata - input.qualityBefore.metadata),
      validationIssuesBefore: input.validationBefore.issues.length,
      validationIssuesAfter: input.validationAfter.issues.length,
      acceptedChanges: accepted.length,
      rejectedChanges: rejected.length
    },
    recommendedReporting: {
      statistics: [
        "median quality delta per condition",
        "range and interquartile range of metadata quality",
        "share of runs with complete evidence package",
        "share of accepted suggestions by rule"
      ],
      notes: [
        "This artifact is a protocol template and a run-specific measurement summary.",
        "It does not prove effectiveness by itself. It prepares the run for later empirical evaluation."
      ]
    }
  };
};

export const createProcessMiningEventLog = (input: ResearchEvaluationInput) => ({
  schemaVersion: "sodpub-process-mining-log-0.8.0",
  caseId: input.jobId,
  generatedAt: new Date().toISOString(),
  events: input.runLog.map((entry, index) => ({
    eventIndex: index,
    caseId: input.jobId,
    activity: entry.step,
    lifecycleTransition: entry.status,
    timestamp: entry.timestamp,
    resource: "sodpub-worker",
    details: entry.details ?? {}
  }))
});

export const createXesEventLog = (input: ResearchEvaluationInput) => {
  const events = input.runLog.map((entry) => `      <event>
        <string key="concept:name" value="${entry.step}"/>
        <string key="lifecycle:transition" value="${entry.status}"/>
        <date key="time:timestamp" value="${entry.timestamp}"/>
        <string key="org:resource" value="sodpub-worker"/>
      </event>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8" ?>
<log xes.version="1.0" xes.features="nested-attributes" openxes.version="1.0RC7">
  <extension name="Concept" prefix="concept" uri="http://www.xes-standard.org/concept.xesext"/>
  <extension name="Lifecycle" prefix="lifecycle" uri="http://www.xes-standard.org/lifecycle.xesext"/>
  <extension name="Time" prefix="time" uri="http://www.xes-standard.org/time.xesext"/>
  <extension name="Organizational" prefix="org" uri="http://www.xes-standard.org/org.xesext"/>
  <trace>
    <string key="concept:name" value="${input.jobId}"/>
${events}
  </trace>
</log>
`;
};

export const createRuleCoverageMatrix = (input: ResearchEvaluationInput) => {
  const rules = new Map<string, { proposed: number; accepted: number; rejected: number; averageConfidence: number }>();
  for (const suggestion of input.reviewedSuggestions) {
    const current = rules.get(suggestion.rule) ?? { proposed: 0, accepted: 0, rejected: 0, averageConfidence: 0 };
    current.proposed += 1;
    current.accepted += suggestion.accepted ? 1 : 0;
    current.rejected += suggestion.accepted ? 0 : 1;
    current.averageConfidence += suggestion.confidence;
    rules.set(suggestion.rule, current);
  }

  return {
    schemaVersion: "sodpub-rule-coverage-matrix-0.8.0",
    jobId: input.jobId,
    generatedAt: new Date().toISOString(),
    rules: Array.from(rules.entries()).map(([rule, values]) => ({
      rule,
      proposed: values.proposed,
      accepted: values.accepted,
      rejected: values.rejected,
      acceptanceRate: values.proposed === 0 ? 0 : round(values.accepted / values.proposed),
      averageConfidence: values.proposed === 0 ? 0 : round(values.averageConfidence / values.proposed)
    }))
  };
};

export const createDatasetFingerprint = (input: ResearchEvaluationInput) => ({
  schemaVersion: "sodpub-dataset-fingerprint-0.8.0",
  jobId: input.jobId,
  generatedAt: new Date().toISOString(),
  before: {
    rows: input.preCheckBefore.rowCount,
    columns: input.preCheckBefore.columnCount,
    delimiter: input.preCheckBefore.delimiter,
    malformedRows: input.preCheckBefore.malformedRowCount,
    duplicateRows: input.profileBefore.duplicateRowCount,
    columnNames: input.profileBefore.columns.map((column) => column.name),
    inferredDatatypes: input.profileBefore.columns.map((column) => ({ column: column.name, datatype: column.datatype }))
  },
  after: {
    rows: input.preCheckAfter.rowCount,
    columns: input.preCheckAfter.columnCount,
    delimiter: input.preCheckAfter.delimiter,
    malformedRows: input.preCheckAfter.malformedRowCount,
    duplicateRows: input.profileAfter.duplicateRowCount,
    columnNames: input.profileAfter.columns.map((column) => column.name),
    inferredDatatypes: input.profileAfter.columns.map((column) => ({ column: column.name, datatype: column.datatype }))
  }
});

export const createReviewBurdenEstimate = (input: ResearchEvaluationInput) => {
  const suggestions = input.reviewedSuggestions.length;
  const highConfidence = input.reviewedSuggestions.filter((item) => item.confidence >= 0.9).length;
  const mediumConfidence = input.reviewedSuggestions.filter((item) => item.confidence >= 0.7 && item.confidence < 0.9).length;
  const lowConfidence = input.reviewedSuggestions.filter((item) => item.confidence < 0.7).length;
  const estimatedSeconds = highConfidence * 5 + mediumConfidence * 15 + lowConfidence * 30;
  return {
    schemaVersion: "sodpub-review-burden-estimate-0.8.0",
    jobId: input.jobId,
    generatedAt: new Date().toISOString(),
    suggestions,
    highConfidence,
    mediumConfidence,
    lowConfidence,
    estimatedReviewSeconds: estimatedSeconds,
    estimatedReviewMinutes: round(estimatedSeconds / 60),
    interpretation: "This is a heuristic estimate for planning user studies and is not a measured value."
  };
};
