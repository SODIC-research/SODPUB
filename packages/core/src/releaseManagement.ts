import { ChangeSuggestion, DatasetProfile, QualityReport, ValidationResult } from "./types.js";

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

export type ReleaseManagementInput = {
  jobId: string;
  title: string;
  description: string;
  profileBefore: DatasetProfile;
  profileAfter: DatasetProfile;
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
};

const versionFromDate = () => {
  const date = new Date();
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}.${month}.${day}`;
};

export const createDatasetVersionManifest = (input: ReleaseManagementInput) => ({
  schemaVersion: "sodpub-dataset-version-manifest-1.12.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  dataset: {
    title: input.title,
    description: input.description,
    releaseVersion: versionFromDate(),
    releaseCandidate: true,
    releaseType: input.reviewedSuggestions.length === 0 ? "metadata-only" : "data-and-metadata-improvement"
  },
  files: {
    original: "original/dataset.csv",
    improved: "improved/dataset_improved.csv",
    evidencePackage: "sodpub-output.zip"
  },
  quality: {
    before: input.qualityBefore.overall,
    after: input.qualityAfter.overall,
    delta: round(input.qualityAfter.overall - input.qualityBefore.overall)
  },
  review: {
    suggestionsTotal: input.reviewedSuggestions.length,
    accepted: input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length,
    rejected: input.reviewedSuggestions.filter((suggestion) => !suggestion.accepted).length
  }
});

export const createDatasetVersionDiff = (input: ReleaseManagementInput) => {
  const beforeColumns = new Map(input.profileBefore.columns.map((column) => [column.normalizedName, column]));
  const afterColumns = new Map(input.profileAfter.columns.map((column) => [column.normalizedName, column]));
  const addedColumns = Array.from(afterColumns.keys()).filter((column) => !beforeColumns.has(column));
  const removedColumns = Array.from(beforeColumns.keys()).filter((column) => !afterColumns.has(column));
  const changedDatatypes = Array.from(afterColumns.entries())
    .filter(([name, afterColumn]) => beforeColumns.has(name) && beforeColumns.get(name)?.datatype !== afterColumn.datatype)
    .map(([name, afterColumn]) => ({
      column: name,
      before: beforeColumns.get(name)?.datatype,
      after: afterColumn.datatype
    }));

  return {
    schemaVersion: "sodpub-dataset-version-diff-1.12.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    rowCount: {
      before: input.profileBefore.rowCount,
      after: input.profileAfter.rowCount,
      delta: input.profileAfter.rowCount - input.profileBefore.rowCount
    },
    columnCount: {
      before: input.profileBefore.columnCount,
      after: input.profileAfter.columnCount,
      delta: input.profileAfter.columnCount - input.profileBefore.columnCount
    },
    addedColumns,
    removedColumns,
    changedDatatypes,
    acceptedChanges: input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).map((suggestion) => ({
      suggestionId: suggestion.id,
      column: suggestion.column,
      rowIndex: suggestion.rowIndex,
      rule: suggestion.rule,
      oldValue: suggestion.oldValue,
      newValue: suggestion.newValue
    })),
    compatibility: {
      breakingSchemaChange: removedColumns.length > 0 || changedDatatypes.length > 0,
      dataContentChanged: input.reviewedSuggestions.some((suggestion) => suggestion.accepted && suggestion.rowIndex !== null),
      metadataOnly: input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).every((suggestion) => suggestion.rowIndex === null)
    }
  };
};

export const createPublicationDecisionRecord = (input: ReleaseManagementInput) => {
  const highSeverityValidationIssues = input.validationAfter.issues.filter((issue) => issue.severity === "violation").length;
  const accepted = input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length;
  const rejected = input.reviewedSuggestions.filter((suggestion) => !suggestion.accepted).length;
  const qualityImproved = input.qualityAfter.overall >= input.qualityBefore.overall;
  const ready = qualityImproved && highSeverityValidationIssues === 0;

  return {
    schemaVersion: "sodpub-publication-decision-record-1.12.0",
    generatedAt: new Date().toISOString(),
    jobId: input.jobId,
    decision: ready ? "release-candidate" : "hold-for-review",
    rationale: ready
      ? "Quality did not decrease and no validation violations remain."
      : "Publication requires additional review due to validation violations or quality regression.",
    gates: [
      {
        gate: "quality-not-decreased",
        passed: qualityImproved,
        observed: {
          before: input.qualityBefore.overall,
          after: input.qualityAfter.overall
        }
      },
      {
        gate: "no-validation-violations",
        passed: highSeverityValidationIssues === 0,
        observed: highSeverityValidationIssues
      },
      {
        gate: "review-counts-present",
        passed: accepted + rejected === input.reviewedSuggestions.length,
        observed: { accepted, rejected, total: input.reviewedSuggestions.length }
      }
    ],
    requiredHumanDecision: ready ? "data-steward-final-approval" : "data-steward-remediation"
  };
};

export const createReleaseNotesMarkdown = (input: ReleaseManagementInput) => {
  const accepted = input.reviewedSuggestions.filter((suggestion) => suggestion.accepted);
  const rejected = input.reviewedSuggestions.filter((suggestion) => !suggestion.accepted);
  const lines = [
    `# Release Notes: ${input.title}`,
    "",
    `Generated at: ${new Date().toISOString()}`,
    "",
    "## Summary",
    "",
    `- Job ID: ${input.jobId}`,
    `- Rows before: ${input.profileBefore.rowCount}`,
    `- Rows after: ${input.profileAfter.rowCount}`,
    `- Columns before: ${input.profileBefore.columnCount}`,
    `- Columns after: ${input.profileAfter.columnCount}`,
    `- Quality before: ${input.qualityBefore.overall}`,
    `- Quality after: ${input.qualityAfter.overall}`,
    `- Quality delta: ${round(input.qualityAfter.overall - input.qualityBefore.overall)}`,
    `- Accepted changes: ${accepted.length}`,
    `- Rejected changes: ${rejected.length}`,
    "",
    "## Accepted Changes by Rule",
    ""
  ];

  const byRule = new Map<string, number>();
  for (const suggestion of accepted) {
    byRule.set(suggestion.rule, (byRule.get(suggestion.rule) ?? 0) + 1);
  }
  for (const [rule, count] of byRule.entries()) {
    lines.push(`- ${rule}: ${count}`);
  }
  if (byRule.size === 0) lines.push("- No accepted data changes.");

  lines.push("", "## Validation", "");
  lines.push(`- Validation issues after processing: ${input.validationAfter.issues.length}`);
  lines.push("", "## Evidence Package", "");
  lines.push("The release is accompanied by a SODPUB evidence package containing original data, improved data, metadata, provenance, validation reports, checksums, and governance artifacts.");
  lines.push("");

  return `${lines.join("\n")}\n`;
};

export const createLandingPageMetadata = (input: ReleaseManagementInput) => ({
  schemaVersion: "sodpub-landing-page-metadata-1.12.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  title: input.title,
  description: input.description,
  summary: {
    rows: input.profileAfter.rowCount,
    columns: input.profileAfter.columnCount,
    qualityScore: input.qualityAfter.overall,
    validationIssues: input.validationAfter.issues.length,
    acceptedChanges: input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length
  },
  recommendedLinks: [
    { label: "Improved CSV", path: "improved/dataset_improved.csv" },
    { label: "CSVW Metadata", path: "metadata/csvw-metadata.json" },
    { label: "DCAT RDF", path: "metadata/dcat.ttl" },
    { label: "PROV-O Provenance", path: "provenance/prov-o.ttl" },
    { label: "HTML Report", path: "report/report.html" },
    { label: "Evidence Manifest", path: "manifest.json" }
  ],
  citationHint: "Use CITATION.cff from the evidence package when referencing this SODPUB run."
});
