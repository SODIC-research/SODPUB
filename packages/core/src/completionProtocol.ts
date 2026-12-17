/** Browser-safe vocabulary for the three sealed handoffs before report/ZIP generation. */
export const COMPLETION_PROTOCOL = 'sodpub-completion-stages-1' as const;
export const COMPLETION_STEPS = ['improve', 'metadata', 'provenance'] as const;
export type CompletionStep = typeof COMPLETION_STEPS[number];
export const COMPLETION_LIMITS = { journalBytes: 256 * 1024, valueBytes: 128 * 1024 * 1024 } as const;
export const COMPLETION_OUTPUTS = {
  improve: ['improved/dataset_improved.csv', 'provenance/review-decision-ledger.json'],
  metadata: [
    ...['data-preview-sample', 'column-profile-index', 'transformation-preview', 'data-dictionary-draft', 'column-issue-index', 'preview-api-contract'].map(name => `preview/${name}.json`),
    ...['data-dictionary-stewardship-plan', 'controlled-vocabulary-hint-index', 'data-dictionary-completeness-report', 'data-dictionary-approval-state', 'data-dictionary-change-template', 'data-dictionary-api-contract', 'data-dictionary-change-log'].map(name => `dictionary/${name}.json`),
    ...['publication-metadata-draft', 'metadata-stewardship-plan', 'dcat-field-editor-schema', 'metadata-completeness-report', 'metadata-approval-state', 'metadata-change-template', 'metadata-change-log', 'metadata-api-contract', 'metadata-materialization-plan', 'metadata-materialization-readiness', 'metadata-materialization-report', 'metadata-sync-status', 'metadata-materialization-api-contract'].map(name => `metadata-stewardship/${name}.json`),
    'metadata/csvw-metadata.json', 'metadata/dcat.ttl', 'metadata/dcat-ap-de.ttl'
  ],
  provenance: ['provenance/prov-o.ttl', 'provenance/review-decisions.json', 'provenance/changeset.json']
} satisfies Record<CompletionStep, string[]>;
export type CompletionObservation = {
  schemaVersion: 'sodpub-completion-observation-1'; methodVersion: typeof COMPLETION_PROTOCOL;
  jobId: string; sourceSha256: string; implementation: string; bindingSha256: string; preparationHeadSha256: string; submissionSha256: string;
  completedSteps: CompletionStep[]; receiptSha256s: string[]; headSha256: string | null; complete: boolean;
  outputFilesVerified: number; workingFilesVerified: boolean; observedAt: string;
};
const hash = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
export function isCompletionObservation(value: unknown, allowCurrentImplementation = false): value is CompletionObservation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as CompletionObservation;
  const keys = ['schemaVersion', 'methodVersion', 'jobId', 'sourceSha256', 'implementation', 'bindingSha256', 'preparationHeadSha256', 'submissionSha256', 'completedSteps', 'receiptSha256s', 'headSha256', 'complete', 'outputFilesVerified', 'workingFilesVerified', 'observedAt', ...(allowCurrentImplementation ? ['currentImplementation'] : [])];
  return Object.keys(item).every(key => keys.includes(key)) && item.schemaVersion === 'sodpub-completion-observation-1' && item.methodVersion === COMPLETION_PROTOCOL
    && typeof item.jobId === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(item.jobId)
    && [item.sourceSha256, item.implementation, item.bindingSha256, item.preparationHeadSha256, item.submissionSha256].every(hash)
    && Array.isArray(item.completedSteps) && item.completedSteps.length <= COMPLETION_STEPS.length && item.completedSteps.every((step, index) => step === COMPLETION_STEPS[index])
    && Array.isArray(item.receiptSha256s) && item.receiptSha256s.length === item.completedSteps.length && item.receiptSha256s.every(hash)
    && item.headSha256 === (item.receiptSha256s.at(-1) ?? null) && item.complete === (item.completedSteps.length === COMPLETION_STEPS.length)
    && item.outputFilesVerified === item.completedSteps.reduce((sum, step) => sum + COMPLETION_OUTPUTS[step].length, 0)
    && typeof item.workingFilesVerified === 'boolean' && typeof item.observedAt === 'string' && Number.isFinite(Date.parse(item.observedAt));
}
