import { decodeCsvInput, detectCsvDelimiter, csvStructuralOptions, validateCsvDelimiter, type CsvRecordParser } from './csvDialect.js';
import { uniqueNames } from './naming.js';
import { isCsvIntakeDelimiter, type CsvIntakeDelimiter } from './csvIntake.js';
import { CSV_CHANGE_LIMITS as limits, isCsvOriginalSource, isCsvChangeKeys, isCsvChangeReport, csvOriginalSourceContent, csvChangeContent, classifyCsvChangeColumns,
  type CsvOriginalSource, type CsvChangeKey, type CsvChangeColumn, type CsvChangeReport } from './csvChangeProtocol.js';
export class CsvChangeError extends Error { constructor(readonly code: 'invalid' | 'limit' | 'changed' | 'contract', message: string) { super(message); } }
export type CsvChangeDigest = (bytes: Uint8Array) => Promise<string>;
const encode = (value: string) => new TextEncoder().encode(value);
function fail(code: CsvChangeError['code'], detail: string): never { throw new CsvChangeError(code, detail); }
export async function compareCsvChange(input: { baseline: CsvOriginalSource; baselineBytes: Uint8Array; candidateBytes: Uint8Array;
  candidateDelimiter: CsvIntakeDelimiter; keys: CsvChangeKey[] }, parse: CsvRecordParser, digest: CsvChangeDigest): Promise<CsvChangeReport> {
  if (!isCsvOriginalSource(input.baseline) || !isCsvIntakeDelimiter(input.candidateDelimiter) || !isCsvChangeKeys(input.keys)) fail('contract', 'Unsupported comparison input.');
  if (input.baselineBytes.length > limits.sourceBytes || input.candidateBytes.length > limits.sourceBytes) fail('limit', 'Source byte limit exceeded.');
  if (input.baselineBytes.length !== input.baseline.csv.bytes || await digest(input.baselineBytes) !== input.baseline.csv.sha256
    || await digest(encode(csvOriginalSourceContent(input.baseline))) !== input.baseline.revision) fail('changed', 'Original baseline bytes or descriptor do not match.');
  const candidateSource = { bytes: input.candidateBytes.length, sha256: await digest(input.candidateBytes) };
  const prepare = (bytes: Uint8Array, selected: CsvIntakeDelimiter) => {
    const decoded = decodeCsvInput(bytes), delimiter = selected === 'auto' ? detectCsvDelimiter(decoded.raw, parse, limits.record) : validateCsvDelimiter(selected);
    const first = parse(decoded.raw, { ...csvStructuralOptions(delimiter), max_record_size: limits.record, to: 1 })[0];
    if (!first || !first.length) fail('invalid', 'A CSV header is required.');
    if (first.length > limits.columns || first.some(label => label.length > limits.headerCharacters) || encode(JSON.stringify(first)).length > limits.headerBytes)
      fail('limit', 'Complete source headers exceed the comparison bounds.');
    const internal = uniqueNames(first);
    return { raw: decoded.raw, delimiter: delimiter as Exclude<CsvIntakeDelimiter, 'auto'>, header: first,
      columns: first.map((label, index): CsvChangeColumn => ({ index, label, internalKey: internal[index], empty: 0, nonEmpty: 0 })) };
  };
  try {
    const baseline = prepare(input.baselineBytes, input.baseline.dialect.delimiter), candidate = prepare(input.candidateBytes, input.candidateDelimiter);
    const schema = classifyCsvChangeColumns(baseline.header, candidate.header);
    for (const key of input.keys) if (baseline.header[key.baseline.index] !== key.baseline.label || candidate.header[key.candidate.index] !== key.candidate.label)
      fail('changed', 'Selected key columns no longer match the original header positions.');
    let retainedBytes = 0;
    const reserve = (text: string) => { retainedBytes += encode(text).length; if (retainedBytes > limits.canonicalBytes) fail('limit', 'Retained canonical comparison text exceeds its complete-data budget.'); };
    const scan = (source: typeof baseline, common: number[], keys: number[]) => {
      let records = -1, emptyKeys = 0, duplicateKeys = 0, wrong: { record: number; width: number } | null = null;
      const tuples = new Map<string, number>(), keyed = new Map<string, string>();
      parse(source.raw, { ...csvStructuralOptions(source.delimiter), max_record_size: limits.record, on_record: record => {
        if (!Array.isArray(record) || !record.every(value => typeof value === 'string')) fail('contract', 'Unexpected CSV parser record.');
        records++; if (records === 0) { if (JSON.stringify(record) !== JSON.stringify(source.header)) fail('contract', 'CSV header interpretation changed.'); return null; }
        if (records > limits.records || record.length > limits.columns) fail('limit', 'Complete record/column comparison limit exceeded.');
        if (record.length !== source.header.length && wrong === null) wrong = { record: records + 1, width: record.length };
        source.columns.forEach(column => { if (record[column.index] === '') column.empty++; else column.nonEmpty++; });
        const tuple = common.length ? JSON.stringify(common.map(index => record[index])) : '';
        if (common.length) { const count = tuples.get(tuple); if (count === undefined) reserve(tuple); tuples.set(tuple, (count ?? 0) + 1); }
        if (keys.length) {
          const values = keys.map(index => record[index]);
          if (values.some(value => value === '')) emptyKeys++;
          else { const key = JSON.stringify(values); if (keyed.has(key)) duplicateKeys++; else { reserve(key); reserve(tuple); keyed.set(key, tuple); } }
        }
        return null;
      } });
      const malformed = wrong as { record: number; width: number } | null;
      if (malformed) fail('invalid', `CSV record ${malformed.record} has ${malformed.width} fields instead of ${source.header.length}.`);
      if (records < 0) fail('invalid', 'A complete CSV header is required.');
      source.raw = ''; return { records, tuples, keyed, emptyKeys, duplicateKeys };
    };
    const old = scan(baseline, schema.matched.map(m => m.baselineIndex), input.keys.map(k => k.baseline.index));
    const next = scan(candidate, schema.matched.map(m => m.candidateIndex), input.keys.map(k => k.candidate.index));
    let same = 0; if (schema.matched.length) for (const [tuple, count] of old.tuples) same += Math.min(count, next.tuples.get(tuple) ?? 0);
    const projection: CsvChangeReport['rows']['projection'] = schema.matched.length ? { status: 'compared', matched: same, baselineOnly: old.records - same, candidateOnly: next.records - same }
      : { status: 'unavailable', matched: null, baselineOnly: null, candidateOnly: null };
    const keys: CsvChangeReport['rows']['keys'] = { selection: input.keys, status: !input.keys.length ? 'not-requested' : old.emptyKeys || next.emptyKeys || old.duplicateKeys || next.duplicateKeys ? 'ambiguous'
      : !schema.matched.length ? 'unavailable' : 'compared', baselineEmpty: input.keys.length ? old.emptyKeys : null, candidateEmpty: input.keys.length ? next.emptyKeys : null,
      baselineDuplicates: input.keys.length ? old.duplicateKeys : null, candidateDuplicates: input.keys.length ? next.duplicateKeys : null,
      added: null, removed: null, changed: null, unchanged: null, changedByColumn: schema.matched.map(() => 0) };
    if (keys.status === 'compared') {
      keys.added = 0; keys.removed = 0; keys.changed = 0; keys.unchanged = 0;
      for (const [key, tuple] of old.keyed) {
        if (!next.keyed.has(key)) { keys.removed++; continue; }
        const other = next.keyed.get(key)!;
        if (tuple === other) { keys.unchanged++; continue; }
        keys.changed++; const before: string[] = JSON.parse(tuple), after: string[] = JSON.parse(other);
        before.forEach((value, i) => { if (value !== after[i]) keys.changedByColumn[i]++; });
      }
      for (const key of next.keyed.keys()) if (!old.keyed.has(key)) keys.added++;
    }
    const report: CsvChangeReport = { schemaVersion: 'sodpub-csv-change-report-1', methodVersion: 'sodpub-csv-change-method-1', observedAt: new Date().toISOString(), revision: '',
      baseline: input.baseline, candidate: { source: candidateSource, requestedDelimiter: input.candidateDelimiter, delimiter: candidate.delimiter },
      baselineColumns: baseline.columns, candidateColumns: candidate.columns, schema, rows: { baseline: old.records, candidate: next.records, projection, keys },
      scope: 'original-byte-pair-exact-text-common-unique-labels-no-lineage-or-approval-assertion' };
    report.revision = await digest(encode(csvChangeContent(report)));
    if (!isCsvChangeReport(report) || encode(JSON.stringify(report)).length > limits.reportBytes) fail('contract', 'Complete comparison report exceeds or violates its contract.');
    return report;
  } catch (error) {
    if (error instanceof CsvChangeError) throw error;
    if (error && typeof error === 'object' && 'code' in error && error.code === 'CSV_MAX_RECORD_SIZE') fail('limit', 'Logical-record or delimiter-sample budget exceeded.');
    return fail('invalid', error instanceof Error ? error.message.slice(0, 2000) : 'CSV input could not be read.');
  }
}
