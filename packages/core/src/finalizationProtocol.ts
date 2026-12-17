export const FINALIZATION_PROTOCOL = 'sodpub-finalization-1' as const;
export const FINALIZATION_LIMITS = { journalBytes: 8 * 1024 * 1024, resultBytes: 128 * 1024 * 1024,
  fileBytes: 512 * 1024 * 1024, totalBytes: 2 * 1024 * 1024 * 1024, files: 10000, directories: 4096, pathLength: 512 } as const;
export type FinalizationObservation = {
  schemaVersion: 'sodpub-finalization-observation-1'; methodVersion: typeof FINALIZATION_PROTOCOL;
  jobId: string; sourceSha256: string; implementation: string; submissionSha256: string; bindingSha256: string;
  phase: 'pending' | 'generated' | 'packaged'; completionHeadSha256: string | null; generationSha256: string | null; packageReceiptSha256: string | null;
  outputFilesVerified: number; outputBytes: number; workingFilesVerified: boolean;
  initialArchiveSha256: string | null; initialArchiveBytes: number | null; initialArchiveVerified: boolean; observedAt: string;
};
const hash = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
export function isFinalizationObservation(value: unknown, inspection = false): value is FinalizationObservation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as FinalizationObservation, keys = ['schemaVersion', 'methodVersion', 'jobId', 'sourceSha256', 'implementation', 'submissionSha256', 'bindingSha256', 'phase', 'completionHeadSha256', 'generationSha256', 'packageReceiptSha256', 'outputFilesVerified', 'outputBytes', 'workingFilesVerified', 'initialArchiveSha256', 'initialArchiveBytes', 'initialArchiveVerified', 'observedAt', ...(inspection ? ['currentImplementation'] : [])];
  if (!Object.keys(item).every(key => keys.includes(key)) || item.schemaVersion !== 'sodpub-finalization-observation-1' || item.methodVersion !== FINALIZATION_PROTOCOL
    || !/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(item.jobId)
    || ![item.sourceSha256, item.implementation, item.submissionSha256, item.bindingSha256].every(hash)
    || !['pending', 'generated', 'packaged'].includes(item.phase) || typeof item.workingFilesVerified !== 'boolean'
    || !Number.isSafeInteger(item.outputFilesVerified) || item.outputFilesVerified < 0 || item.outputFilesVerified > FINALIZATION_LIMITS.files
    || !Number.isSafeInteger(item.outputBytes) || item.outputBytes < 0 || item.outputBytes > FINALIZATION_LIMITS.totalBytes
    || typeof item.observedAt !== 'string' || !Number.isFinite(Date.parse(item.observedAt))) return false;
  if (item.phase === 'pending') return item.completionHeadSha256 === null && item.generationSha256 === null && item.packageReceiptSha256 === null
    && item.outputFilesVerified === 0 && item.outputBytes === 0 && item.initialArchiveSha256 === null && item.initialArchiveBytes === null && item.initialArchiveVerified === false;
  if (!hash(item.completionHeadSha256) || !hash(item.generationSha256) || item.outputFilesVerified === 0) return false;
  return item.phase === 'generated' ? item.packageReceiptSha256 === null && item.initialArchiveSha256 === null && item.initialArchiveBytes === null && item.initialArchiveVerified === false
    : hash(item.packageReceiptSha256) && hash(item.initialArchiveSha256) && Number.isSafeInteger(item.initialArchiveBytes)
      && item.initialArchiveBytes! > 0 && item.initialArchiveBytes! <= FINALIZATION_LIMITS.fileBytes && item.initialArchiveVerified === true;
}
