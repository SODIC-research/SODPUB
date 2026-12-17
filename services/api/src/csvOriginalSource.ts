import path from 'node:path';
import { realpath } from 'node:fs/promises';
import { CSV_CHANGE_LIMITS as limits, isCsvOriginalSource, csvOriginalSourceContent, isJobManifest, nativeStartUuid, type CsvOriginalSource } from '@sodpub/core';
import { runtimeDirectory, runtimeFile, runtimeJson, runtimeDigest } from './nodeRuntimeFiles.js';
import { withMetadataLock } from './metadataMutation.js';
export class CsvOriginalSourceError extends Error { constructor(readonly code: string, readonly status = 503) { super(code); } }
/** Caller already holds the same configured-path job metadata lock. */
export async function readCsvOriginalSourceFromLockedJob(dataDir: string, jobId: string, signal: AbortSignal, expectedRevision?: string) {
  if (!nativeStartUuid(jobId)) throw new CsvOriginalSourceError('csv-original-job-invalid', 400);
  const base = await realpath(dataDir); await runtimeDirectory(base); const root = path.join(base, jobId), output = path.join(root, 'sodpub-output');
  {
    signal.throwIfAborted(); await runtimeDirectory(root); await runtimeDirectory(output);
    const manifest = await runtimeJson(path.join(root, 'manifest.json'), signal, 4 * 1024 * 1024), m = manifest.value;
    if (!isJobManifest(m) || m.jobId !== jobId || !['awaiting_review', 'completed'].includes(m.status)) throw new CsvOriginalSourceError('csv-original-preparation-required', 409);
    const dialect = await runtimeJson(path.join(output, 'provenance', 'csv-dialect.json'), signal, 65536), d = dialect.value as Record<string, unknown>;
    if (!d || typeof d !== 'object' || d.schemaVersion !== 'sodpub-csv-dialect-1' || d.encoding !== 'UTF-8'
      || ![';', ',', '\t', '|'].includes(String(d.delimiter)) || !['automatic', 'explicit'].includes(String(d.selection)) || m.csvDelimiter !== d.delimiter)
      throw new CsvOriginalSourceError('csv-original-dialect-unconfirmed');
    const csv = await runtimeFile(path.join(output, 'original', 'dataset.csv'), signal, { maximum: limits.sourceBytes, retain: expectedRevision !== undefined });
    const currentManifest = await runtimeFile(path.join(root, 'manifest.json'), signal, { maximum: 4 * 1024 * 1024 });
    const currentDialect = await runtimeFile(path.join(output, 'provenance', 'csv-dialect.json'), signal, { maximum: 65536 });
    if (currentManifest.sha256 !== manifest.sha256 || currentDialect.sha256 !== dialect.sha256) throw new CsvOriginalSourceError('csv-original-changed', 409);
    const result: CsvOriginalSource = { schemaVersion: 'sodpub-csv-original-source-1', observedAt: new Date().toISOString(), revision: '', jobId,
      job: { title: m.title, originalFileName: m.originalFileName, status: m.status as 'awaiting_review' | 'completed' },
      csv: { bytes: csv.bytes, sha256: csv.sha256 }, manifest: { bytes: manifest.bytes, sha256: manifest.sha256 },
      dialect: { delimiter: d.delimiter as CsvOriginalSource['dialect']['delimiter'], selection: d.selection as 'automatic' | 'explicit', proof: { bytes: dialect.bytes, sha256: dialect.sha256 } },
      scope: 'retained-original-upload-only-no-output-or-approval-assessment' };
    result.revision = runtimeDigest(csvOriginalSourceContent(result));
    if (!isCsvOriginalSource(result) || Buffer.byteLength(JSON.stringify(result)) > limits.sourceReportBytes) throw new CsvOriginalSourceError('csv-original-report-unconfirmed');
    if (expectedRevision !== undefined && expectedRevision !== result.revision) throw new CsvOriginalSourceError('csv-original-changed', 409);
    signal.throwIfAborted(); return { source: result, data: csv.data };
  }
}
export async function readCsvOriginalSource(dataDir: string, jobId: string, signal: AbortSignal, expectedRevision?: string) {
  if (!nativeStartUuid(jobId)) throw new CsvOriginalSourceError('csv-original-job-invalid', 400);
  return withMetadataLock(path.join(path.resolve(dataDir), jobId, 'sodpub-output'), () => readCsvOriginalSourceFromLockedJob(dataDir, jobId, signal, expectedRevision));
}
