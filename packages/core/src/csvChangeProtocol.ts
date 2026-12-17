import { isCsvIntakeDelimiter, type CsvIntakeDelimiter } from './csvIntake.js';
import { nativeStartUuid } from './nativeStartProtocol.js';
import { preservationHash } from './installationPreservationProtocol.js';
export const CSV_CHANGE_LIMITS = { sourceBytes: 64 * 1024 * 1024, sourceReportBytes: 65536, reportBytes: 2 * 1024 * 1024, copyBytes: 8 * 1024 * 1024,
  columns: 2000, records: 200000, headerCharacters: 1024, headerBytes: 65536, record: 2 * 1024 * 1024,
  canonicalBytes: 64 * 1024 * 1024, keys: 4, readers: 2, readMs: 120000, transferMs: 180000, workerMs: 180000 } as const;
export type CsvChangeProof = { bytes: number; sha256: string };
export type CsvOriginalSource = { schemaVersion: 'sodpub-csv-original-source-1'; observedAt: string; revision: string; jobId: string;
  job: { title: string; originalFileName: string; status: 'awaiting_review' | 'completed' }; csv: CsvChangeProof; manifest: CsvChangeProof;
  dialect: { delimiter: Exclude<CsvIntakeDelimiter, 'auto'>; selection: 'automatic' | 'explicit'; proof: CsvChangeProof };
  scope: 'retained-original-upload-only-no-output-or-approval-assessment' };
export type CsvChangeKey = { baseline: { index: number; label: string }; candidate: { index: number; label: string } };
export type CsvChangeColumn = { index: number; label: string; internalKey: string; empty: number; nonEmpty: number };
export type CsvChangeSchema = { matched: { label: string; baselineIndex: number; candidateIndex: number; moved: boolean }[];
  baselineOnly: number[]; candidateOnly: number[]; baselineAmbiguous: number[]; candidateAmbiguous: number[]; baselineUnnamed: number[]; candidateUnnamed: number[] };
export type CsvChangeReport = { schemaVersion: 'sodpub-csv-change-report-1'; methodVersion: 'sodpub-csv-change-method-1'; observedAt: string; revision: string;
  baseline: CsvOriginalSource; candidate: { source: CsvChangeProof; requestedDelimiter: CsvIntakeDelimiter; delimiter: Exclude<CsvIntakeDelimiter, 'auto'> };
  baselineColumns: CsvChangeColumn[]; candidateColumns: CsvChangeColumn[]; schema: CsvChangeSchema;
  rows: { baseline: number; candidate: number; projection: { status: 'compared' | 'unavailable'; matched: number | null; baselineOnly: number | null; candidateOnly: number | null };
    keys: { selection: CsvChangeKey[]; status: 'not-requested' | 'ambiguous' | 'compared' | 'unavailable'; baselineEmpty: number | null; candidateEmpty: number | null;
      baselineDuplicates: number | null; candidateDuplicates: number | null; added: number | null; removed: number | null; changed: number | null; unchanged: number | null; changedByColumn: number[] } };
  scope: 'original-byte-pair-exact-text-common-unique-labels-no-lineage-or-approval-assertion' };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
const count = (v: unknown, max: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= max;
const date = (v: unknown) => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));
const proof = (v: unknown, max: number): v is CsvChangeProof => object(v) && exact(v, ['bytes', 'sha256']) && count(v.bytes, max) && preservationHash(v.sha256);
export function isCsvOriginalSource(v: unknown): v is CsvOriginalSource {
  return object(v) && exact(v, ['schemaVersion', 'observedAt', 'revision', 'jobId', 'job', 'csv', 'manifest', 'dialect', 'scope'])
    && v.schemaVersion === 'sodpub-csv-original-source-1' && date(v.observedAt) && preservationHash(v.revision) && nativeStartUuid(v.jobId)
    && object(v.job) && exact(v.job, ['title', 'originalFileName', 'status']) && typeof v.job.title === 'string' && v.job.title.length <= 4096
    && typeof v.job.originalFileName === 'string' && v.job.originalFileName.length <= 1024 && typeof v.job.status === 'string' && ['awaiting_review', 'completed'].includes(v.job.status)
    && proof(v.csv, CSV_CHANGE_LIMITS.sourceBytes) && proof(v.manifest, 4 * 1024 * 1024) && object(v.dialect) && exact(v.dialect, ['delimiter', 'selection', 'proof'])
    && isCsvIntakeDelimiter(v.dialect.delimiter) && v.dialect.delimiter !== 'auto' && typeof v.dialect.selection === 'string' && ['automatic', 'explicit'].includes(v.dialect.selection)
    && proof(v.dialect.proof, 65536) && v.scope === 'retained-original-upload-only-no-output-or-approval-assessment';
}
export const csvOriginalSourceContent = (v: CsvOriginalSource) => { const { observedAt: _at, revision: _revision, ...rest } = v; return JSON.stringify(rest); };
export function isCsvChangeKeys(v: unknown): v is CsvChangeKey[] {
  const endpoint = (e: unknown) => object(e) && exact(e, ['index', 'label']) && count(e.index, CSV_CHANGE_LIMITS.columns - 1)
    && typeof e.label === 'string' && e.label.length <= CSV_CHANGE_LIMITS.headerCharacters;
  return Array.isArray(v) && v.length <= CSV_CHANGE_LIMITS.keys && v.every(k => object(k) && exact(k, ['baseline', 'candidate']) && endpoint(k.baseline) && endpoint(k.candidate))
    && new Set(v.map(k => k.baseline.index)).size === v.length && new Set(v.map(k => k.candidate.index)).size === v.length;
}
export const csvChangeContent = (v: CsvChangeReport) => {
  const { observedAt: _at, revision: _revision, ...rest } = v;
  const { observedAt: _sourceTime, ...baseline } = rest.baseline;
  return JSON.stringify({ ...rest, baseline });
};
/** Exact original labels only; duplicate/empty labels never establish a column correspondence. */
export function classifyCsvChangeColumns(baseline: string[], candidate: string[]): CsvChangeSchema {
  const positions = (labels: string[]) => {
    const found = new Map<string, number[]>();
    labels.forEach((label, index) => { const list = found.get(label) ?? []; list.push(index); found.set(label, list); });
    return found;
  };
  const old = positions(baseline), next = positions(candidate);
  const schema: CsvChangeSchema = { matched: [], baselineOnly: [], candidateOnly: [], baselineAmbiguous: [], candidateAmbiguous: [], baselineUnnamed: [], candidateUnnamed: [] };
  baseline.forEach((label, index) => {
    const other = next.get(label) ?? [];
    if (!label) schema.baselineUnnamed.push(index);
    else if (!other.length) schema.baselineOnly.push(index);
    else if (old.get(label)!.length !== 1 || other.length !== 1) schema.baselineAmbiguous.push(index);
    else schema.matched.push({ label, baselineIndex: index, candidateIndex: other[0], moved: index !== other[0] });
  });
  candidate.forEach((label, index) => {
    const other = old.get(label) ?? [];
    if (!label) schema.candidateUnnamed.push(index);
    else if (!other.length) schema.candidateOnly.push(index);
    else if (next.get(label)!.length !== 1 || other.length !== 1) schema.candidateAmbiguous.push(index);
  });
  return schema;
}
export function isCsvChangeReport(v: unknown): v is CsvChangeReport {
  if (!object(v) || !exact(v, ['schemaVersion', 'methodVersion', 'observedAt', 'revision', 'baseline', 'candidate', 'baselineColumns', 'candidateColumns', 'schema', 'rows', 'scope'])
    || v.schemaVersion !== 'sodpub-csv-change-report-1' || v.methodVersion !== 'sodpub-csv-change-method-1' || !date(v.observedAt) || !preservationHash(v.revision)
    || !isCsvOriginalSource(v.baseline) || !object(v.candidate) || !exact(v.candidate, ['source', 'requestedDelimiter', 'delimiter']) || !proof(v.candidate.source, CSV_CHANGE_LIMITS.sourceBytes)
    || !isCsvIntakeDelimiter(v.candidate.requestedDelimiter) || !isCsvIntakeDelimiter(v.candidate.delimiter) || v.candidate.delimiter === 'auto'
    || v.candidate.requestedDelimiter !== 'auto' && v.candidate.requestedDelimiter !== v.candidate.delimiter
    || !object(v.rows) || !exact(v.rows, ['baseline', 'candidate', 'projection', 'keys']) || !count(v.rows.baseline, CSV_CHANGE_LIMITS.records) || !count(v.rows.candidate, CSV_CHANGE_LIMITS.records)) return false;
  const rowCount = v.rows, columns = (data: unknown, rows: number): data is CsvChangeColumn[] => Array.isArray(data) && data.length > 0 && data.length <= CSV_CHANGE_LIMITS.columns
    && data.every((c, i) => object(c) && exact(c, ['index', 'label', 'internalKey', 'empty', 'nonEmpty']) && c.index === i && typeof c.label === 'string'
      && c.label.length <= CSV_CHANGE_LIMITS.headerCharacters && typeof c.internalKey === 'string' && c.internalKey.length <= CSV_CHANGE_LIMITS.headerCharacters + 12
      && count(c.empty, rows) && count(c.nonEmpty, rows) && Number(c.empty) + Number(c.nonEmpty) === rows);
  if (!columns(v.baselineColumns, Number(rowCount.baseline)) || !columns(v.candidateColumns, Number(rowCount.candidate)) || !object(v.schema)
    || !exact(v.schema, ['matched', 'baselineOnly', 'candidateOnly', 'baselineAmbiguous', 'candidateAmbiguous', 'baselineUnnamed', 'candidateUnnamed']) || !Array.isArray(v.schema.matched)) return false;
  const old = v.baselineColumns, next = v.candidateColumns, schema = v.schema, matched = v.schema.matched;
  if (matched.length > Math.min(old.length, next.length) || !matched.every(m => object(m) && exact(m, ['label', 'baselineIndex', 'candidateIndex', 'moved'])
    && count(m.baselineIndex, old.length - 1) && count(m.candidateIndex, next.length - 1) && typeof m.label === 'string' && m.label.length > 0
    && m.label === old[Number(m.baselineIndex)].label && m.label === next[Number(m.candidateIndex)].label && m.moved === (m.baselineIndex !== m.candidateIndex))) return false;
  for (const [prefix, source] of [['baseline', old], ['candidate', next]] as const) {
    const seen = new Set<number>((matched as { baselineIndex: number; candidateIndex: number }[]).map(m => prefix === 'baseline' ? m.baselineIndex : m.candidateIndex));
    if (seen.size !== matched.length) return false;
    for (const suffix of ['Only', 'Ambiguous', 'Unnamed']) {
      const list = schema[prefix + suffix]; if (!Array.isArray(list) || list.length > source.length) return false;
      for (const index of list) { if (!count(index, source.length - 1) || seen.has(Number(index))) return false; seen.add(Number(index)); }
    }
    if (seen.size !== source.length) return false;
  }
  const expected = classifyCsvChangeColumns(old.map(c => c.label), next.map(c => c.label));
  if (matched.length !== expected.matched.length || matched.some((m, i) => m.baselineIndex !== expected.matched[i].baselineIndex || m.candidateIndex !== expected.matched[i].candidateIndex)) return false;
  for (const name of ['baselineOnly', 'candidateOnly', 'baselineAmbiguous', 'candidateAmbiguous', 'baselineUnnamed', 'candidateUnnamed'] as const)
    if (JSON.stringify(schema[name]) !== JSON.stringify(expected[name])) return false;
  const p = rowCount.projection, k = rowCount.keys, nullable = (x: unknown) => x === null || count(x, CSV_CHANGE_LIMITS.records);
  if (!object(p) || !exact(p, ['status', 'matched', 'baselineOnly', 'candidateOnly']) || typeof p.status !== 'string' || !['compared', 'unavailable'].includes(p.status)
    || ![p.matched, p.baselineOnly, p.candidateOnly].every(nullable) || !object(k) || !exact(k, ['selection', 'status', 'baselineEmpty', 'candidateEmpty', 'baselineDuplicates', 'candidateDuplicates', 'added', 'removed', 'changed', 'unchanged', 'changedByColumn'])
    || !isCsvChangeKeys(k.selection) || typeof k.status !== 'string' || !['not-requested', 'ambiguous', 'compared', 'unavailable'].includes(k.status)
    || ![k.baselineEmpty, k.candidateEmpty, k.baselineDuplicates, k.candidateDuplicates, k.added, k.removed, k.changed, k.unchanged].every(nullable)
    || !Array.isArray(k.changedByColumn) || k.changedByColumn.length !== matched.length || !k.changedByColumn.every(x => count(x, Math.min(Number(rowCount.baseline), Number(rowCount.candidate))))) return false;
  if (p.status === 'compared' ? !matched.length || p.matched === null || p.baselineOnly === null || p.candidateOnly === null
    || Number(p.matched) + Number(p.baselineOnly) !== rowCount.baseline || Number(p.matched) + Number(p.candidateOnly) !== rowCount.candidate
    : matched.length !== 0 || p.matched !== null || p.baselineOnly !== null || p.candidateOnly !== null) return false;
  for (const pair of k.selection) if (old[pair.baseline.index]?.label !== pair.baseline.label || next[pair.candidate.index]?.label !== pair.candidate.label) return false;
  const diagnostics = [k.baselineEmpty, k.candidateEmpty, k.baselineDuplicates, k.candidateDuplicates];
  if (!k.selection.length) { if (diagnostics.some(x => x !== null)) return false; }
  else {
    if (diagnostics.some(x => x === null) || Number(k.baselineEmpty) + Number(k.baselineDuplicates) > Number(rowCount.baseline)
      || Number(k.candidateEmpty) + Number(k.candidateDuplicates) > Number(rowCount.candidate)) return false;
    const ambiguous = diagnostics.some(x => Number(x) > 0);
    if (k.status !== (ambiguous ? 'ambiguous' : matched.length ? 'compared' : 'unavailable')) return false;
  }
  if (k.status === 'compared') {
    if (!k.selection.length || !matched.length || k.baselineEmpty !== 0 || k.candidateEmpty !== 0 || k.baselineDuplicates !== 0 || k.candidateDuplicates !== 0
      || [k.added, k.removed, k.changed, k.unchanged].some(x => x === null) || Number(k.changed) + Number(k.unchanged) + Number(k.removed) !== rowCount.baseline
      || Number(k.changed) + Number(k.unchanged) + Number(k.added) !== rowCount.candidate || k.changedByColumn.some(x => x > Number(k.changed))
      || k.changedByColumn.reduce((sum, x) => sum + x, 0) < Number(k.changed)) return false;
  } else if (k.added !== null || k.removed !== null || k.changed !== null || k.unchanged !== null || k.changedByColumn.some(x => x !== 0)
    || (k.status === 'not-requested') !== (k.selection.length === 0)) return false;
  return v.scope === 'original-byte-pair-exact-text-common-unique-labels-no-lineage-or-approval-assertion';
}
