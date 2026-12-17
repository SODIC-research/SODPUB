import { ParsedCsv } from "./csv.js";
import { CsvDatatype, DatasetProfile } from "./types.js";
import { normalizeHeaderName } from "./naming.js";

const isMissing = (value: string) => value.trim() === "" || ["na", "n/a", "null", "undefined", "-"].includes(value.trim().toLowerCase());
const isInteger = (value: string) => /^[-+]?\d+$/.test(value.trim());
const isDecimal = (value: string) => /^[-+]?\d+([.,]\d+)?$/.test(value.trim());
const isBoolean = (value: string) => /^(true|false|yes|no|ja|nein|j|n|0|1)$/i.test(value.trim());
const isDate = (value: string) => /^(\d{4}-\d{2}-\d{2}|\d{2}\.\d{2}\.\d{4}|\d{2}\/\d{2}\/\d{4})$/.test(value.trim());

export const inferDatatype = (values: string[]): CsvDatatype => {
  const nonEmpty = values.filter((value) => !isMissing(value));
  if (nonEmpty.length === 0) return "empty";
  if (nonEmpty.every(isInteger)) return "integer";
  if (nonEmpty.every(isDecimal)) return "decimal";
  if (nonEmpty.every(isBoolean)) return "boolean";
  if (nonEmpty.every(isDate)) return "date";
  return "string";
};

export const profileCsv = (parsed: ParsedCsv): DatasetProfile => {
  const duplicateSet = new Set<string>();
  let duplicateRowCount = 0;
  for (const record of parsed.records) {
    const signature = JSON.stringify(record);
    if (duplicateSet.has(signature)) duplicateRowCount += 1;
    duplicateSet.add(signature);
  }

  const columns = parsed.header.map((column, columnIndex) => {
    const sourceName = parsed.sourceHeader?.[columnIndex] ?? column;
    const values = parsed.records.map((record) => record[column] ?? "");
    const nonMissing = values.filter((value) => !isMissing(value));
    const distinct = new Set(nonMissing.map((value) => value.trim()));
    return {
      name: column,
      sourceName,
      columnIndex,
      normalizedName: normalizeHeaderName(sourceName),
      datatype: inferDatatype(values),
      missingCount: values.length - nonMissing.length,
      nonEmptyCount: nonMissing.length,
      distinctCount: distinct.size,
      examples: [...distinct].slice(0, 5)
    };
  });

  return {
    rowCount: parsed.records.length,
    columnCount: parsed.header.length,
    duplicateRowCount,
    columns
  };
};
