export type SodpubStepStatus = "pending" | "running" | "completed" | "failed" | "awaiting_review";

export type SodpubJobStatus = "created" | "preparing" | "awaiting_review" | "running" | "completed" | "failed" | "paused" | "cancelled";

export type CsvDatatype = "integer" | "decimal" | "boolean" | "date" | "string" | "empty";

export type PreCheckResult = {
  encoding: string;
  delimiter: string;
  hasBom: boolean;
  header: string[];
  rowCount: number;
  columnCount: number;
  malformedRowCount: number;
  emptyColumnNames: string[];
  duplicateColumnNames?: string[];
};

export type ColumnProfile = {
  name: string;
  sourceName?: string;
  columnIndex?: number;
  normalizedName: string;
  datatype: CsvDatatype;
  missingCount: number;
  nonEmptyCount: number;
  distinctCount: number;
  examples: string[];
};

export type DatasetProfile = {
  rowCount: number;
  columnCount: number;
  duplicateRowCount: number;
  columns: ColumnProfile[];
};

export type QualityReport = {
  technical: number;
  completeness: number;
  consistency: number;
  metadata: number;
  overall: number;
  metrics: Record<string, number>;
  measurement?: {
    version: string;
    kind: "descriptive-heuristic";
    metadataChecks: Array<{ id: string; passed: boolean }>;
    limitations: string[];
  };
};

export type ChangeSuggestion = {
  id: string;
  rowIndex: number | null;
  column: string;
  columnIndex?: number;
  columnTitle?: string;
  oldValue: string;
  newValue: string;
  rule: string;
  rules?: string[];
  confidence: number;
  accepted: boolean;
  rationale?: string;
};

export type ReviewDecision = {
  suggestionId: string;
  accepted: boolean;
  rationale?: string;
  newValue?: string;
};

export type ValidationResult = {
  /** Legacy name: only the implemented CSV structural checks, not full CSVW conformance. */
  csvwConformant: boolean;
  /** True only after a completed SHACL run; false also covers not-run. Inspect semanticValidation. */
  shaclConformant: boolean;
  semanticValidation?: { status: "not-run" | "completed"; profile?: string; conforms: boolean | null; report?: string };
  issues: Array<{
    source?: "csv" | "shacl";
    severity: "info" | "warning" | "violation";
    message: string;
    path?: string;
    focusNode?: string;
    artifact?: string;
    sourceConstraintComponent?: string;
  }>;
};

export type RunLogEntry = {
  step: string;
  status: "started" | "completed" | "failed";
  timestamp: string;
  details?: Record<string, unknown>;
};

export type SodpubJobManifest = {
  evidenceProfile?: import('./evidenceProfile.js').EvidenceProfileId;
  jobId: string;
  status: SodpubJobStatus;
  createdAt: string;
  updatedAt: string;
  originalFileName: string;
  csvDelimiter?: string;
  title: string;
  description: string;
  outputDir: string;
  packagePath?: string;
  error?: string;
};

export type PipelinePaths = {
  jobDir: string;
  originalDir: string;
  improvedDir: string;
  metadataDir: string;
  provenanceDir: string;
  validationDir: string;
  reportDir: string;
  graphDir: string;
  originalCsvPath: string;
  improvedCsvPath: string;
  packagePath: string;
};
