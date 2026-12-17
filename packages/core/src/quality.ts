import { DatasetProfile, PreCheckResult, QualityReport } from "./types.js";

const round = (value: number) => Math.max(0, Math.min(1, Math.round(value * 1000) / 1000));

export type QualityMetadataEvidence = {
  title?: string;
  description?: string;
  license?: string | null;
  csvw?: unknown;
};

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const textPresent = (value: unknown) => typeof value === "string" && value.trim().length > 0;

export const createQualityMethodology = () => ({
  version: "sodpub-quality-2",
  kind: "descriptive-heuristic" as const,
  weights: { technical: 0.25, completeness: 0.25, consistency: 0.25, metadata: 0.25 },
  dimensions: {
    technical: "1 - (malformed rows + empty headers + duplicate header occurrences) / (rows + columns), bounded to [0,1]",
    completeness: "Non-missing cells / all cells; missing markers use the profiling policy",
    consistency: "Mean of snake_case header share and unique-row share; string columns are not penalized",
    metadata: "Passed observed metadata checks / 8; absent evidence fails the corresponding check",
    dataQuality: "Mean of technical, completeness and consistency, reported separately from metadata enrichment"
  },
  metadataCriteria: [
    "title is non-empty", "description is non-empty", "license is non-empty",
    "CSVW context is declared", "CSVW table URL is non-empty",
    "CSVW dialect matches observed delimiter, encoding and header presence",
    "CSVW columns match the observed column count, order, keys and original labels",
    "CSVW datatypes match all inferred column datatypes"
  ],
  limitations: [
    "Heuristic indicators are not validated measures of fitness for use, FAIR maturity or standards compliance.",
    "Metadata presence and inferred datatypes do not establish semantic correctness or external validator conformance.",
    "The baseline observes upload title and description; the CSV-only upload does not inspect pre-existing external metadata.",
    "Scores from sodpub-quality-2 must not be compared directly with the previous fixed-metadata scoring scheme."
  ]
});

export const measureMetadataCoverage = (preCheck: PreCheckResult, profile: DatasetProfile, evidence: QualityMetadataEvidence = {}) => {
  const csvw = isRecord(evidence.csvw) ? evidence.csvw : {};
  const dialect = isRecord(csvw.dialect) ? csvw.dialect : {};
  const schema = isRecord(csvw.tableSchema) ? csvw.tableSchema : {};
  const columns = Array.isArray(schema.columns) ? schema.columns : [];
  const columnsMatch = profile.columnCount > 0 && columns.length === profile.columnCount && columns.every((column, index) =>
    isRecord(column) && column.name === profile.columns[index].name && column.titles === (profile.columns[index].sourceName ?? profile.columns[index].name));
  const checks = [
    { id: "title", passed: textPresent(evidence.title) },
    { id: "description", passed: textPresent(evidence.description) },
    { id: "license", passed: textPresent(evidence.license) },
    { id: "csvw-context", passed: csvw["@context"] === "http://www.w3.org/ns/csvw" },
    { id: "csvw-table-url", passed: textPresent(csvw.url) },
    { id: "csvw-dialect", passed: dialect.delimiter === preCheck.delimiter && dialect.encoding === preCheck.encoding && dialect.header === true },
    { id: "csvw-columns", passed: columnsMatch },
    { id: "csvw-datatypes", passed: columnsMatch && columns.every((column, index) => isRecord(column) && column.datatype === (profile.columns[index].datatype === "empty" ? "string" : profile.columns[index].datatype)) }
  ];
  return { checks, score: round(checks.filter((check) => check.passed).length / checks.length) };
};

export const computeQuality = (preCheck: PreCheckResult, profile: DatasetProfile, evidence: QualityMetadataEvidence = {}): QualityReport => {
  const totalCells = Math.max(1, profile.rowCount * profile.columnCount);
  const missingCells = profile.columns.reduce((sum, column) => sum + column.missingCount, 0);
  const normalizedHeaderCount = profile.columns.filter((column) => (column.sourceName ?? column.name) === column.normalizedName).length;
  const typedColumns = profile.columns.filter((column) => column.datatype !== "string" && column.datatype !== "empty").length;
  const duplicateHeaderCount = preCheck.duplicateColumnNames?.length ?? preCheck.header.filter((name, index) => preCheck.header.indexOf(name) !== index).length;
  const technical = round(1 - (preCheck.malformedRowCount + preCheck.emptyColumnNames.length + duplicateHeaderCount) / Math.max(1, profile.rowCount + profile.columnCount));
  const completeness = round(1 - missingCells / totalCells);
  const consistency = round((normalizedHeaderCount / Math.max(1, profile.columnCount) + (1 - profile.duplicateRowCount / Math.max(1, profile.rowCount))) / 2);
  const metadataAssessment = measureMetadataCoverage(preCheck, profile, evidence);
  const metadata = metadataAssessment.score;
  const overall = round((technical + completeness + consistency + metadata) / 4);
  return {
    technical,
    completeness,
    consistency,
    metadata,
    overall,
    measurement: {
      version: "sodpub-quality-2", kind: "descriptive-heuristic",
      metadataChecks: metadataAssessment.checks,
      limitations: createQualityMethodology().limitations
    },
    metrics: {
      rowCount: profile.rowCount,
      columnCount: profile.columnCount,
      malformedRowCount: preCheck.malformedRowCount,
      duplicateRowCount: profile.duplicateRowCount,
      missingCellCount: missingCells,
      normalizedHeaderCount,
      typedColumnCount: typedColumns,
      duplicateHeaderCount,
      metadataChecksPassed: metadataAssessment.checks.filter((check) => check.passed).length,
      metadataChecksTotal: metadataAssessment.checks.length,
      dataQuality: round((technical + completeness + consistency) / 3)
    }
  };
};
