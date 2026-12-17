import { DatasetProfile, PreCheckResult } from "./types.js";

export const createSchemaProfile = (preCheck: PreCheckResult, profile: DatasetProfile) => ({
  schemaVersion: "sodpub-schema-profile-0.4.0",
  generatedAt: new Date().toISOString(),
  table: {
    rowCount: profile.rowCount,
    columnCount: profile.columnCount,
    delimiter: preCheck.delimiter,
    encoding: preCheck.encoding,
    hasBom: preCheck.hasBom
  },
  columns: profile.columns.map((column, index) => ({
    index,
    name: column.name,
    normalizedName: column.normalizedName,
    inferredDatatype: column.datatype,
    missingCount: column.missingCount,
    nonEmptyCount: column.nonEmptyCount,
    distinctCount: column.distinctCount,
    examples: column.examples,
    nullable: column.missingCount > 0,
    candidateIdentifier: column.missingCount === 0 && column.distinctCount === profile.rowCount
  }))
});
