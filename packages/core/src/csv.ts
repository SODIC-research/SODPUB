import { readFile } from "node:fs/promises";
import { writeArtifactFile as writeFile } from './pipeline/artifactWrites.js';
import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";
import { uniqueNames } from "./naming.js";
import { CsvInputError, decodeCsvInput, detectCsvDelimiter, csvStructuralOptions, validateCsvDelimiter } from './csvDialect.js';
export { CsvInputError, validateCsvDelimiter } from './csvDialect.js';

export type ParsedCsv = {
  delimiter: string;
  header: string[];
  /** Original labels, in column order. `header` contains unique internal keys. */
  sourceHeader?: string[];
  records: Record<string, string>[];
  rows: string[][];
  raw: string;
  hasBom: boolean;
};

export const detectDelimiter = (text: string) => detectCsvDelimiter(text, parse);

export type CsvParseOptions = { delimiter?: string };

export const parseCsvFile = async (filePath: string, options: CsvParseOptions = {}): Promise<ParsedCsv> => {
  return parseCsvBuffer(await readFile(filePath), options);
};

/** Parse the same bytes that a caller hashes or archives, without a second filesystem read. */
export const parseCsvBuffer = (buffer: Uint8Array, options: CsvParseOptions = {}): ParsedCsv => {
  const { raw, hasBom } = decodeCsvInput(buffer);
  const delimiter = options.delimiter === undefined ? detectDelimiter(raw) : validateCsvDelimiter(options.delimiter);
  let rows: string[][];
  try {
    rows = parse(raw, csvStructuralOptions(delimiter)) as string[][];
  } catch (error) {
    throw new CsvInputError(`Invalid CSV: ${error instanceof Error ? error.message : "parse error"}`);
  }
  if (!rows.length) throw new CsvInputError("The CSV is empty; a header record is required.");
  const sourceHeader = rows[0];
  const malformed = rows.findIndex((row) => row.length !== sourceHeader.length);
  if (malformed !== -1) {
    throw new CsvInputError(`CSV record ${malformed + 1} has ${rows[malformed].length} fields; the header has ${sourceHeader.length}. Correct the row width before uploading; no fields have been discarded or inserted.`);
  }
  const header = uniqueNames(sourceHeader);
  const dataRows = rows.slice(1);
  const records = dataRows.map((row) => {
    const record: Record<string, string> = Object.create(null);
    header.forEach((column, index) => {
      record[column] = row[index] ?? "";
    });
    return record;
  });
  return { delimiter, sourceHeader, header, records, rows, raw, hasBom };
};

export const writeCsvRows = async (filePath: string, header: string[], rows: string[][], delimiter: string) => {
  const csv = stringify([header, ...rows], { delimiter });
  await writeFile(filePath, csv, "utf-8");
};

export const writeCsvFile = async (filePath: string, header: string[], records: Record<string, string>[], delimiter: string, sourceHeader = header) => {
  const rows = records.map((record) => header.map((column) => record[column] ?? ""));
  await writeCsvRows(filePath, sourceHeader, rows, delimiter);
};
