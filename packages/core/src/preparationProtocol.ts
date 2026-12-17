export const PREPARATION_PROTOCOL = 'sodpub-preparation-stages-1' as const;
export const PREPARATION_STEPS = ['precheck', 'profile', 'validate', 'suggest'] as const;
export type PreparationStep = typeof PREPARATION_STEPS[number];
export const PREPARATION_LIMITS = { journalBytes: 256 * 1024, valueBytes: 128 * 1024 * 1024 } as const;
export type PreparationObservation = {
  schemaVersion: 'sodpub-preparation-observation-1'; methodVersion: typeof PREPARATION_PROTOCOL;
  jobId: string; sourceSha256: string; implementation: string; bindingSha256: string;
  completedSteps: PreparationStep[]; receiptSha256s: string[]; headSha256: string | null; complete: boolean; outputFilesVerified: number; observedAt: string;
};
const hash = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
export function isPreparationObservation(value: unknown, allowCurrentImplementation = false): value is PreparationObservation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as PreparationObservation;
  const allowed = ['schemaVersion', 'methodVersion', 'jobId', 'sourceSha256', 'implementation', 'bindingSha256', 'completedSteps', 'receiptSha256s', 'headSha256', 'complete', 'outputFilesVerified', 'observedAt', ...(allowCurrentImplementation ? ['currentImplementation'] : [])];
  return Object.keys(item).every(key => allowed.includes(key)) && item.schemaVersion === 'sodpub-preparation-observation-1' && item.methodVersion === PREPARATION_PROTOCOL
    && typeof item.jobId === 'string' && /^[a-f0-9-]{36}$/.test(item.jobId) && hash(item.sourceSha256) && hash(item.implementation) && hash(item.bindingSha256)
    && Array.isArray(item.completedSteps) && item.completedSteps.length <= PREPARATION_STEPS.length
    && item.completedSteps.every((step, index) => step === PREPARATION_STEPS[index])
    && Array.isArray(item.receiptSha256s) && item.receiptSha256s.length === item.completedSteps.length && item.receiptSha256s.every(hash)
    && (item.receiptSha256s.at(-1) ?? null) === item.headSha256
    && (item.completedSteps.length ? hash(item.headSha256) : item.headSha256 === null)
    && item.complete === (item.completedSteps.length === PREPARATION_STEPS.length)
    && item.outputFilesVerified === [2, 1, 1, 3].slice(0, item.completedSteps.length).reduce((sum, count) => sum + count, 0)
    && typeof item.observedAt === 'string' && Number.isFinite(Date.parse(item.observedAt));
}
