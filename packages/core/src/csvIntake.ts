import { CsvInputError, decodeCsvInput, detectCsvDelimiter, csvStructuralOptions, validateCsvDelimiter, type CsvRecordParser } from './csvDialect.js';
import { uniqueNames } from './naming.js';

export const CSV_INTAKE_VERSION = 'sodpub-csv-intake-inspection-1' as const;
export const CSV_INTAKE_LIMITS = { bytes: 64 * 1024 * 1024, record: 2 * 1024 * 1024, columns: 2000, records: 1000000,
  shownColumns: 20, sampleRows: 10, cellCharacters: 128, headerCharacters: 96, responseBytes: 256 * 1024, deadlineMs: 120000 } as const;
export type CsvIntakeDelimiter = 'auto' | ',' | ';' | '\t' | '|';
export type CsvIntakeText = { text: string; originalLength: number; shortened: boolean };
export type CsvIntakeStructure = { encoding: 'UTF-8'; hasBom: boolean; delimiter: Exclude<CsvIntakeDelimiter, 'auto'>; columns: number; dataRecords: number;
  duplicateHeaders: number; emptyHeaders: number; header: CsvIntakeText[]; internalKeys: CsvIntakeText[]; sampleRows: CsvIntakeText[][] };
export type CsvIntakeFailure = 'utf8' | 'syntax' | 'width' | 'empty' | 'record-limit' | 'column-limit' | 'row-limit' | 'parser-contract';
export type CsvIntakeInspection = { schemaVersion: typeof CSV_INTAKE_VERSION; observedAt: string; requestedDelimiter: CsvIntakeDelimiter;
  source: { bytes: number; sha256: string } } & ({ status: 'valid'; structure: CsvIntakeStructure } | { status: 'invalid' | 'limited'; code: CsvIntakeFailure; detail: string });
export class CsvIntakeError extends Error { constructor(readonly code: CsvIntakeFailure, message: string) { super(message); } }
export const isCsvIntakeDelimiter = (value: unknown): value is CsvIntakeDelimiter => typeof value === 'string' && ['auto', ',', ';', '\t', '|'].includes(value);
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
const count = (v: unknown, maximum: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= maximum;
export function csvIntakeText(text: string, maximum: number): CsvIntakeText {
  let end = Math.min(text.length, maximum);
  if (end < text.length && end > 0 && /[\uD800-\uDBFF]/.test(text[end - 1]) && /[\uDC00-\uDFFF]/.test(text[end])) end--;
  return { text: text.slice(0, end), originalLength: text.length, shortened: end < text.length };
}
export function inspectCsvIntakeStructure(buffer: Uint8Array, requested: CsvIntakeDelimiter, parse: CsvRecordParser): CsvIntakeStructure {
  if (buffer.byteLength > CSV_INTAKE_LIMITS.bytes || !isCsvIntakeDelimiter(requested)) throw new CsvIntakeError('parser-contract', 'Unsupported inspection request.');
  let decoded: ReturnType<typeof decodeCsvInput>;
  try { decoded = decodeCsvInput(buffer); } catch (error) { if (error instanceof CsvInputError) throw new CsvIntakeError('utf8', error.message); throw error; }
  let delimiter: string;
  try { delimiter = requested === 'auto' ? detectCsvDelimiter(decoded.raw, parse, CSV_INTAKE_LIMITS.record) : validateCsvDelimiter(requested); }
  catch (error) {
    if (object(error) && error.code === 'CSV_MAX_RECORD_SIZE') throw new CsvIntakeError('record-limit', 'Delimiter sampling reached the local logical-record budget.');
    throw new CsvIntakeError('parser-contract', 'Delimiter sampling could not be completed.');
  }
  let header: string[] | null = null, records = 0, malformed: { record: number; width: number } | null = null;
  const sampleRows: CsvIntakeText[][] = [];
  try {
    parse(decoded.raw, { ...csvStructuralOptions(delimiter), max_record_size: CSV_INTAKE_LIMITS.record, on_record: record => {
      if (!Array.isArray(record) || !record.every(value => typeof value === 'string')) throw new CsvIntakeError('parser-contract', 'Unexpected CSV parser record.');
      if (record.length > CSV_INTAKE_LIMITS.columns) throw new CsvIntakeError('column-limit', 'The local preview column limit was reached.');
      if (header === null) { header = record; return null; }
      records++; if (records > CSV_INTAKE_LIMITS.records) throw new CsvIntakeError('row-limit', 'The local preview record limit was reached.');
      if (record.length !== header.length && malformed === null) malformed = { record: records + 1, width: record.length };
      if (sampleRows.length < CSV_INTAKE_LIMITS.sampleRows) sampleRows.push(record.slice(0, CSV_INTAKE_LIMITS.shownColumns).map(value => csvIntakeText(value, CSV_INTAKE_LIMITS.cellCharacters)));
      return null; // Validate every logical record without retaining the complete row array.
    } });
  } catch (error) {
    if (error instanceof CsvIntakeError) throw error;
    if (object(error) && error.code === 'CSV_MAX_RECORD_SIZE') throw new CsvIntakeError('record-limit', 'The local preview logical-record limit was reached.');
    throw new CsvIntakeError('syntax', error instanceof Error ? error.message.slice(0, 2000) : 'Invalid CSV syntax.');
  }
  // The parser invokes the callback synchronously; retain a local view after complete settlement.
  const labels = header as string[] | null, wrong = malformed as { record: number; width: number } | null;
  if (labels === null) throw new CsvIntakeError('empty', 'The CSV is empty; a header record is required.');
  if (wrong) throw new CsvIntakeError('width', `CSV record ${wrong.record} has ${wrong.width} fields; the header has ${labels.length}.`);
  return { encoding: 'UTF-8', hasBom: decoded.hasBom, delimiter: delimiter as Exclude<CsvIntakeDelimiter, 'auto'>, columns: labels.length, dataRecords: records,
    duplicateHeaders: labels.length - new Set(labels).size, emptyHeaders: labels.filter(value => value.length === 0).length,
    header: labels.slice(0, CSV_INTAKE_LIMITS.shownColumns).map(value => csvIntakeText(value, CSV_INTAKE_LIMITS.headerCharacters)),
    internalKeys: uniqueNames(labels).slice(0, CSV_INTAKE_LIMITS.shownColumns).map(value => csvIntakeText(value, CSV_INTAKE_LIMITS.headerCharacters)), sampleRows };
}
export function isCsvIntakeInspection(v: unknown): v is CsvIntakeInspection {
  if (!object(v) || v.schemaVersion !== CSV_INTAKE_VERSION || typeof v.observedAt !== 'string' || v.observedAt.length > 40 || !Number.isFinite(Date.parse(v.observedAt))
    || !isCsvIntakeDelimiter(v.requestedDelimiter) || !object(v.source) || !exact(v.source, ['bytes', 'sha256']) || !count(v.source.bytes, CSV_INTAKE_LIMITS.bytes)
    || typeof v.source.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(v.source.sha256)) return false;
  if (v.status !== 'valid') return exact(v, ['schemaVersion', 'observedAt', 'requestedDelimiter', 'source', 'status', 'code', 'detail'])
    && typeof v.status === 'string' && ['invalid', 'limited'].includes(v.status) && typeof v.code === 'string' && ['utf8', 'syntax', 'width', 'empty', 'record-limit', 'column-limit', 'row-limit', 'parser-contract'].includes(v.code)
    && (v.status === 'limited') === ['record-limit', 'column-limit', 'row-limit', 'parser-contract'].includes(v.code) && typeof v.detail === 'string' && v.detail.length <= 2000;
  if (!exact(v, ['schemaVersion', 'observedAt', 'requestedDelimiter', 'source', 'status', 'structure']) || !object(v.structure)) return false;
  const s = v.structure, text = (value: unknown, maximum: number) => object(value) && exact(value, ['text', 'originalLength', 'shortened'])
    && typeof value.text === 'string' && value.text.length <= maximum && count(value.originalLength, CSV_INTAKE_LIMITS.bytes)
    && Number(value.originalLength) >= value.text.length && value.shortened === (value.text.length < Number(value.originalLength));
  return exact(s, ['encoding', 'hasBom', 'delimiter', 'columns', 'dataRecords', 'duplicateHeaders', 'emptyHeaders', 'header', 'internalKeys', 'sampleRows'])
    && s.encoding === 'UTF-8' && typeof s.hasBom === 'boolean' && isCsvIntakeDelimiter(s.delimiter) && s.delimiter !== 'auto'
    && (v.requestedDelimiter === 'auto' || v.requestedDelimiter === s.delimiter) && count(s.columns, CSV_INTAKE_LIMITS.columns) && Number(s.columns) > 0
    && count(s.dataRecords, CSV_INTAKE_LIMITS.records) && count(s.duplicateHeaders, Number(s.columns)) && count(s.emptyHeaders, Number(s.columns))
    && Array.isArray(s.header) && s.header.length === Math.min(Number(s.columns), CSV_INTAKE_LIMITS.shownColumns) && s.header.every(value => text(value, CSV_INTAKE_LIMITS.headerCharacters))
    && Array.isArray(s.internalKeys) && s.internalKeys.length === s.header.length && s.internalKeys.every(value => text(value, CSV_INTAKE_LIMITS.headerCharacters))
    && Array.isArray(s.sampleRows) && s.sampleRows.length === Math.min(Number(s.dataRecords), CSV_INTAKE_LIMITS.sampleRows)
    && s.sampleRows.every(row => Array.isArray(row) && row.length === Math.min(Number(s.columns), CSV_INTAKE_LIMITS.shownColumns) && row.every(value => text(value, CSV_INTAKE_LIMITS.cellCharacters)));
}
