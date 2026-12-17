/** Shared Node/browser input policies. Parser adapters remain supplied by the caller. */
export class CsvInputError extends Error {
  constructor(message: string) { super(message); this.name = 'CsvInputError'; }
}
export type CsvRecordParserOptions = { delimiter: string; bom: boolean; relax_column_count: boolean; skip_empty_lines: boolean;
  to?: number; max_record_size?: number; on_record?: (record: unknown) => string[] | null };
export type CsvRecordParser = (text: string, options: CsvRecordParserOptions) => string[][];
export const validateCsvDelimiter = (delimiter: unknown): string => {
  if (typeof delimiter !== 'string' || ![';', ',', '\t', '|'].includes(delimiter))
    throw new CsvInputError('CSV delimiter must be semicolon, comma, tab or pipe.');
  return delimiter;
};
export function decodeCsvInput(buffer: Uint8Array) {
  const hasBom = buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf;
  try { return { raw: new TextDecoder('utf-8', { fatal: true }).decode(buffer).replace(/^\uFEFF/, ''), hasBom }; }
  catch { throw new CsvInputError('The CSV is not valid UTF-8. Convert its encoding before uploading; no replacement characters have been inserted.'); }
}
export const csvStructuralOptions = (delimiter: string): CsvRecordParserOptions => ({ delimiter, bom: true, relax_column_count: true, skip_empty_lines: false });
export function detectCsvDelimiter(text: string, parse: CsvRecordParser, maximumRecordSize?: number) {
  const scores = [';', ',', '\t', '|'].map(delimiter => {
    try {
      const sample = parse(text, { delimiter, bom: true, relax_column_count: true, skip_empty_lines: true, to: 50,
        ...(maximumRecordSize === undefined ? {} : { max_record_size: maximumRecordSize }) });
      const width = sample[0]?.length ?? 0, matching = sample.filter(row => row.length === width).length;
      return { delimiter, valid: true, multiColumn: width > 1, consistency: matching / Math.max(1, sample.length), width };
    } catch (error) {
      // A bounded browser probe cannot classify a candidate it could not completely sample.
      if (maximumRecordSize !== undefined && error && typeof error === 'object' && 'code' in error && error.code === 'CSV_MAX_RECORD_SIZE') throw error;
      return { delimiter, valid: false, multiColumn: false, consistency: 0, width: 0 };
    }
  });
  return scores.sort((a, b) => Number(b.valid) - Number(a.valid) || Number(b.multiColumn) - Number(a.multiColumn)
    || b.consistency - a.consistency || b.width - a.width)[0]?.delimiter ?? ';';
}
