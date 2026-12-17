import { ParsedCsv } from "./csv.js";
import { ChangeSuggestion, DatasetProfile, ValidationResult } from "./types.js";

export type DataPreviewInput = {
  original: ParsedCsv;
  improved: ParsedCsv;
  profileBefore: DatasetProfile;
  profileAfter: DatasetProfile;
  validationAfter: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
};

const sampleRecords = (parsed: ParsedCsv, limit: number) => parsed.records.slice(0, limit).map((record, index) => ({
  rowIndex: index,
  values: record
}));

const columnByName = (profile: DatasetProfile) => new Map(profile.columns.map((column) => [column.name, column]));

export const createDataPreviewSample = (input: DataPreviewInput, limit = 10) => ({
  schemaVersion: "sodpub-data-preview-sample-1.30.0",
  generatedAt: new Date().toISOString(),
  limit,
  original: {
    delimiter: input.original.delimiter,
    rowCount: input.original.records.length,
    columnCount: input.original.header.length,
    header: input.original.header,
    rows: sampleRecords(input.original, limit)
  },
  improved: {
    delimiter: input.improved.delimiter,
    rowCount: input.improved.records.length,
    columnCount: input.improved.header.length,
    header: input.improved.header,
    rows: sampleRecords(input.improved, limit)
  },
  note: "This preview intentionally contains only the first rows. Use artifact downloads for full data access."
});

export const createColumnProfileIndex = (input: DataPreviewInput) => ({
  schemaVersion: "sodpub-column-profile-index-1.30.0",
  generatedAt: new Date().toISOString(),
  columns: input.profileAfter.columns.map((column) => {
    const before = input.profileBefore.columns.find((candidate) => candidate.normalizedName === column.normalizedName || candidate.name === column.name);
    return {
      name: column.name,
      normalizedName: column.normalizedName,
      datatype: column.datatype,
      missingCount: column.missingCount,
      nonEmptyCount: column.nonEmptyCount,
      distinctCount: column.distinctCount,
      examples: column.examples,
      before: before ? {
        name: before.name,
        datatype: before.datatype,
        missingCount: before.missingCount,
        distinctCount: before.distinctCount
      } : null
    };
  })
});

export const createTransformationPreview = (input: DataPreviewInput, limit = 25) => {
  const accepted = input.reviewedSuggestions.filter((suggestion) => suggestion.accepted);
  return {
    schemaVersion: "sodpub-transformation-preview-1.30.0",
    generatedAt: new Date().toISOString(),
    totalAcceptedChanges: accepted.length,
    shownChanges: accepted.slice(0, limit).map((suggestion) => ({
      suggestionId: suggestion.id,
      rowIndex: suggestion.rowIndex,
      column: suggestion.column,
      oldValue: suggestion.oldValue,
      newValue: suggestion.newValue,
      rule: suggestion.rule,
      confidence: suggestion.confidence
    })),
    omittedChanges: Math.max(0, accepted.length - limit)
  };
};

export const createDataDictionaryDraft = (input: DataPreviewInput) => ({
  schemaVersion: "sodpub-data-dictionary-draft-1.30.0",
  generatedAt: new Date().toISOString(),
  dictionary: input.profileAfter.columns.map((column) => ({
    column: column.name,
    normalizedName: column.normalizedName,
    datatype: column.datatype,
    description: `Column '${column.name}' inferred as ${column.datatype}. Description should be completed by the data steward.`,
    required: column.missingCount === 0,
    exampleValues: column.examples,
    stewardNote: "Please verify datatype, meaning, unit, allowed values, and controlled vocabulary alignment before publication."
  })),
  completionStatus: "draft",
  rule: "The data dictionary is generated as a draft and requires steward verification."
});

export const createColumnIssueIndex = (input: DataPreviewInput) => {
  const afterByName = columnByName(input.profileAfter);
  const issuesByColumn = new Map<string, Array<{ severity: string; message: string; path?: string }>>();
  for (const issue of input.validationAfter.issues) {
    const column = input.profileAfter.columns.find((candidate) => issue.path?.includes(candidate.name) || issue.message.includes(candidate.name));
    const key = column?.name ?? "dataset";
    issuesByColumn.set(key, [...(issuesByColumn.get(key) ?? []), issue]);
  }

  const columns = input.profileAfter.columns.map((column) => {
    const issues = issuesByColumn.get(column.name) ?? [];
    const lowCompleteness = input.profileAfter.rowCount > 0 && column.missingCount / input.profileAfter.rowCount > 0.2;
    return {
      column: column.name,
      datatype: column.datatype,
      missingCount: column.missingCount,
      issueCount: issues.length + (lowCompleteness ? 1 : 0),
      issues: [
        ...issues,
        ...(lowCompleteness ? [{ severity: "warning", message: "More than 20% missing values after processing.", path: column.name }] : [])
      ]
    };
  });

  const datasetIssues = issuesByColumn.get("dataset") ?? [];
  if (datasetIssues.length > 0 || !input.profileAfter.columns.length) {
    columns.push({
      column: "dataset",
      datatype: "string",
      missingCount: 0,
      issueCount: datasetIssues.length,
      issues: datasetIssues
    });
  }

  for (const column of input.profileAfter.columns) {
    afterByName.set(column.name, column);
  }

  return {
    schemaVersion: "sodpub-column-issue-index-1.30.0",
    generatedAt: new Date().toISOString(),
    totalIssues: columns.reduce((sum, column) => sum + column.issueCount, 0),
    columns
  };
};

export const createPreviewApiContract = () => ({
  schemaVersion: "sodpub-preview-api-contract-1.30.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/preview",
      purpose: "Read row preview, column profile index, transformation preview, data dictionary draft, and column issue index."
    }
  ],
  privacyRule: "Preview endpoints should be treated like dataset access. They may expose real cell values from the first rows."
});
