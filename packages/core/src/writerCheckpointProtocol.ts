import { PIPELINE_ARTIFACT_GROUPS } from './pipelineArtifactProgress.js';
export const WRITER_CHECKPOINT_PROTOCOL = 'sodpub-evidence-writers-1' as const;
export const WRITER_CHECKPOINT_STEPS = ['reports', ...PIPELINE_ARTIFACT_GROUPS.map(group => group.id)] as const;
export type WriterCheckpointStep = typeof WRITER_CHECKPOINT_STEPS[number];
export const WRITER_CHECKPOINT_LIMITS = { journalBytes: 8 * 1024 * 1024, valueBytes: 128 * 1024 * 1024, fileBytes: 512 * 1024 * 1024,
  totalBytes: 2 * 1024 * 1024 * 1024, files: 10000, directories: 4096, pathLength: 512 } as const;
export type WriterCheckpointObservation = {
  schemaVersion: 'sodpub-writer-observation-1'; methodVersion: typeof WRITER_CHECKPOINT_PROTOCOL;
  jobId: string; sourceSha256: string; implementation: string; submissionSha256: string; completionHeadSha256: string;
  bindingSha256: string; completedSteps: WriterCheckpointStep[]; receiptSha256s: string[]; headSha256: string | null;
  complete: boolean; outputFilesVerified: number; outputBytes: number; workingFilesVerified: boolean; observedAt: string;
};
const hash = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
export function isWriterCheckpointObservation(value: unknown, inspection = false): value is WriterCheckpointObservation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as WriterCheckpointObservation;
  const keys = ['schemaVersion', 'methodVersion', 'jobId', 'sourceSha256', 'implementation', 'submissionSha256', 'completionHeadSha256', 'bindingSha256', 'completedSteps', 'receiptSha256s', 'headSha256', 'complete', 'outputFilesVerified', 'outputBytes', 'workingFilesVerified', 'observedAt', ...(inspection ? ['currentImplementation'] : [])];
  return Object.keys(item).every(key => keys.includes(key)) && item.schemaVersion === 'sodpub-writer-observation-1' && item.methodVersion === WRITER_CHECKPOINT_PROTOCOL
    && typeof item.jobId === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(item.jobId)
    && [item.sourceSha256, item.implementation, item.submissionSha256, item.completionHeadSha256, item.bindingSha256].every(hash)
    && Array.isArray(item.completedSteps) && item.completedSteps.length <= WRITER_CHECKPOINT_STEPS.length && item.completedSteps.every((step, index) => step === WRITER_CHECKPOINT_STEPS[index])
    && Array.isArray(item.receiptSha256s) && item.receiptSha256s.length === item.completedSteps.length && item.receiptSha256s.every(hash)
    && item.headSha256 === (item.receiptSha256s.at(-1) ?? null) && item.complete === (item.completedSteps.length === WRITER_CHECKPOINT_STEPS.length)
    && Number.isSafeInteger(item.outputFilesVerified) && item.outputFilesVerified >= 0 && item.outputFilesVerified <= WRITER_CHECKPOINT_LIMITS.files
    && Number.isSafeInteger(item.outputBytes) && item.outputBytes >= 0 && item.outputBytes <= WRITER_CHECKPOINT_LIMITS.totalBytes
    && (item.completedSteps.length > 0 || item.outputFilesVerified === 0 && item.outputBytes === 0) && typeof item.workingFilesVerified === 'boolean'
    && typeof item.observedAt === 'string' && Number.isFinite(Date.parse(item.observedAt));
}
