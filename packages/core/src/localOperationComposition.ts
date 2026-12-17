import { COMPOSED_RDF_LIMITS as limits, COMPOSED_RDF_VERSION, normalizeComposedRdfJobs, normalizeComposedRdfPolicy, isComposedRdfJobId, type ComposedRdfPolicy } from './composedRdfContract.js';
import { isComposedRdfRetainedEntry, type ComposedRdfRetainedEntry } from './composedRdfRetention.js';

export type LocalOperationCompositionSelection = { jobIds: string[]; policy: ComposedRdfPolicy };
export type LocalOperationCompositionInput = LocalOperationCompositionSelection & {
  methodVersion: typeof COMPOSED_RDF_VERSION; revision: string; nquadsSha256: string; bytes: number; statements: number; validationJobIds: string[];
};
export type LocalOperationCompositionResult = { entry: ComposedRdfRetainedEntry; alreadyRetained: boolean; auditRecorded: boolean | null };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, allowed: string[]) => Object.keys(v).every(k => allowed.includes(k));
const hash = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const count = (v: unknown, maximum: number) => Number.isSafeInteger(v) && Number(v) > 0 && Number(v) <= maximum;
export function normalizeLocalOperationCompositionSelection(jobId: string, value: unknown): LocalOperationCompositionSelection {
  if (!object(value) || !keys(value, ['jobIds', 'policy'])) throw new Error('Invalid composition selection');
  return { jobIds: normalizeComposedRdfJobs(jobId, value.jobIds), policy: normalizeComposedRdfPolicy(value.policy) };
}
export function sameLocalOperationCompositionSelection(a: LocalOperationCompositionSelection, b: LocalOperationCompositionSelection) {
  return JSON.stringify(a.jobIds) === JSON.stringify(b.jobIds) && !!a.policy.acyclic === !!b.policy.acyclic && !!a.policy.connected === !!b.policy.connected
    && !!a.policy.closedLocalTargets === !!b.policy.closedLocalTargets;
}
export function isLocalOperationCompositionInput(v: unknown, jobId: string): v is LocalOperationCompositionInput {
  if (!object(v) || !keys(v, ['jobIds', 'policy', 'methodVersion', 'revision', 'nquadsSha256', 'bytes', 'statements', 'validationJobIds'])
    || v.methodVersion !== COMPOSED_RDF_VERSION || !hash(v.revision) || !hash(v.nquadsSha256) || !count(v.bytes, limits.outputBytes) || !count(v.statements, limits.statements)
    || !Array.isArray(v.validationJobIds) || v.validationJobIds.length > limits.lockJobs || !v.validationJobIds.every(isComposedRdfJobId)
    || v.validationJobIds.some((id, i) => i > 0 && (v.validationJobIds as string[])[i - 1] >= id)) return false;
  try {
    const normalized = normalizeLocalOperationCompositionSelection(jobId, { jobIds: v.jobIds, policy: v.policy });
    return JSON.stringify(v.jobIds) === JSON.stringify(normalized.jobIds) && object(v.policy) && Object.values(v.policy).every(flag => flag === true)
      && normalized.jobIds.every(id => (v.validationJobIds as string[]).includes(id));
  } catch { return false; }
}
export function isLocalOperationCompositionResult(v: unknown, input: LocalOperationCompositionInput): v is LocalOperationCompositionResult {
  return object(v) && keys(v, ['entry', 'alreadyRetained', 'auditRecorded']) && isComposedRdfRetainedEntry(v.entry)
    && v.entry.revision === input.revision && v.entry.nquadsSha256 === input.nquadsSha256 && v.entry.bytes === input.bytes && v.entry.statements === input.statements
    && sameLocalOperationCompositionSelection(v.entry, input) && typeof v.alreadyRetained === 'boolean'
    && (v.alreadyRetained ? v.auditRecorded === null : typeof v.auditRecorded === 'boolean');
}
