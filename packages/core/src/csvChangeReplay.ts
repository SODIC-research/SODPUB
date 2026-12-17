import { createHash } from 'node:crypto';
import { parse } from 'csv-parse/sync';
import { compareCsvChange } from './csvChange.js';
import { CSV_CHANGE_LIMITS as limits, isCsvChangeReport, csvChangeContent } from './csvChangeProtocol.js';
import { preservationHash } from './installationPreservationProtocol.js';
import { checkpointDigest as hash, checkpointFileProof, readCheckpointBytes } from './pipeline/checkpointFiles.js';
import { captureReplaySoftware } from './reviewedReplay.js';
const same = (a: { bytes: number; sha256: string }, b: { bytes: number; sha256: string }) => a.bytes === b.bytes && a.sha256 === b.sha256;
/** Current trusted-code reproduction; original files and API/workspace state are never changed. */
export async function replayCsvChange(input: { report: string; revision: string; baselineCsv: string; candidateCsv: string }, signal = AbortSignal.timeout(300000)) {
  if (!preservationHash(input.revision)) throw new Error('csv-change-replay-revision-required');
  const software = await captureReplaySoftware(() => signal.throwIfAborted());
  const reportBytes = await readCheckpointBytes(input.report, limits.copyBytes), reportFile = { bytes: reportBytes.length, sha256: hash(reportBytes) };
  const parsed: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(reportBytes));
  const container = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  const original = container?.schemaVersion === 'sodpub-csv-change-local-copy-1' ? container.report : parsed;
  if (!isCsvChangeReport(original) || original.revision !== input.revision || hash(csvChangeContent(original)) !== input.revision) throw new Error('csv-change-replay-report-invalid');
  signal.throwIfAborted();
  const oldBytes = await readCheckpointBytes(input.baselineCsv, limits.sourceBytes), newBytes = await readCheckpointBytes(input.candidateCsv, limits.sourceBytes);
  const baseline = { bytes: oldBytes.length, sha256: hash(oldBytes) }, candidate = { bytes: newBytes.length, sha256: hash(newBytes) };
  if (!same(baseline, original.baseline.csv) || !same(candidate, original.candidate.source)) throw new Error('csv-change-replay-original-files-mismatch');
  const current = await compareCsvChange({ baseline: original.baseline, baselineBytes: oldBytes, candidateBytes: newBytes,
    candidateDelimiter: original.candidate.requestedDelimiter, keys: original.rows.keys.selection }, parse,
    async bytes => { signal.throwIfAborted(); return createHash('sha256').update(bytes).digest('hex'); });
  for (const selected of [{ file: input.report, maximum: limits.copyBytes, proof: reportFile }, { file: input.baselineCsv, maximum: limits.sourceBytes, proof: baseline },
    { file: input.candidateCsv, maximum: limits.sourceBytes, proof: candidate }]) {
    signal.throwIfAborted(); if (!same(await checkpointFileProof(selected.file, selected.maximum), selected.proof)) throw new Error('csv-change-replay-input-changed');
  }
  const after = await captureReplaySoftware(() => signal.throwIfAborted());
  if (software.identitySha256 !== after.identitySha256) throw new Error('csv-change-replay-software-changed');
  signal.throwIfAborted();
  return { schemaVersion: 'sodpub-csv-change-replay-1', observedAt: new Date().toISOString(), status: original.revision === current.revision ? 'matched' as const : 'different' as const,
    originalRevision: original.revision, recomputedRevision: current.revision, inputs: { report: reportFile, baseline, candidate },
    software: { identitySha256: software.identitySha256, runtime: software.runtime, files: software.files.map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 })) },
    recomputedRows: current.rows, recomputedSchemaCounts: { matched: current.schema.matched.length, baselineOnly: current.schema.baselineOnly.length, candidateOnly: current.schema.candidateOnly.length,
      baselineAmbiguous: current.schema.baselineAmbiguous.length, candidateAmbiguous: current.schema.candidateAmbiguous.length, baselineUnnamed: current.schema.baselineUnnamed.length, candidateUnnamed: current.schema.candidateUnnamed.length },
    scope: { codeExecution: 'current-trusted-tool-only', originalDescriptors: 'retained-claims-not-live-api-assessment', wrapperUploadAssociation: 'not-assessed', authenticity: 'not-established',
      execution: 'not-performed', publication: 'not-performed', mutation: 'none', executableEnvironment: 'not-fully-preserved' } };
}
