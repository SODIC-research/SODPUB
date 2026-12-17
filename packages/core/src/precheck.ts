import { ParsedCsv } from "./csv.js";
import { PreCheckResult } from "./types.js";

export const preCheckCsv = (parsed: ParsedCsv): PreCheckResult => {
  const columnCount = parsed.header.length;
  const malformedRowCount = parsed.rows.slice(1).filter((row) => row.length !== columnCount).length;
  const sourceHeader = parsed.sourceHeader ?? parsed.header;
  const emptyColumnNames = sourceHeader.filter((name) => name.trim() === "");
  const duplicateColumnNames = sourceHeader.filter((name, index) => sourceHeader.indexOf(name) !== index);
  return {
    encoding: "utf-8",
    delimiter: parsed.delimiter,
    hasBom: parsed.hasBom,
    header: sourceHeader,
    rowCount: parsed.records.length,
    columnCount,
    malformedRowCount,
    emptyColumnNames,
    duplicateColumnNames
  };
};
