import { DatasetProfile, PreCheckResult, ValidationResult } from "./types.js";

export const validateDataset = (preCheck: PreCheckResult, profile: DatasetProfile): ValidationResult => {
  const issues: ValidationResult["issues"] = [];
  if (preCheck.malformedRowCount > 0) {
    issues.push({ severity: "violation", message: `${preCheck.malformedRowCount} malformed rows detected`, path: "csv:rows" });
  }
  if (preCheck.emptyColumnNames.length > 0) {
    issues.push({ severity: "violation", message: "Empty column names detected", path: "csv:header" });
  }
  if ((preCheck.duplicateColumnNames?.length ?? 0) > 0) {
    issues.push({ severity: "violation", message: "Duplicate column names remain; values are preserved by column position", path: "csv:header" });
  }
  for (const column of profile.columns) {
    if (column.datatype === "empty") {
      issues.push({ severity: "warning", message: `Column ${column.name} is empty`, path: `csv:${column.name}` });
    }
    if (column.missingCount > 0) {
      issues.push({ severity: "info", message: `Column ${column.name} has ${column.missingCount} missing values`, path: `csv:${column.name}` });
    }
  }
  return {
    csvwConformant: !issues.some((issue) => issue.severity === "violation"),
    shaclConformant: false,
    semanticValidation: { status: "not-run", conforms: null },
    issues: issues.map((issue) => ({ ...issue, source: "csv" as const }))
  };
};
