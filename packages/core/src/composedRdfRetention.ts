import { COMPOSED_RDF_LIMITS, isComposedRdfJobId, isComposedRdfPreview, type ComposedRdfPolicy, type ComposedRdfPreview } from './composedRdfContract.js';
import { isVerifiedActor, principalActor, type VerifiedActor } from './identity.js';

export const COMPOSED_RDF_RETENTION_LIMITS = { entries: 20, receiptBytes: 512 * 1024, historyBytes: 256 * 1024 } as const;
export type ComposedRdfReceipt = {
  schemaVersion: 'sodpub-composed-rdf-receipt-1'; jobId: string; revision: string; createdAt: string;
  actor: string; rationale: string; verifiedActor?: VerifiedActor; preview: ComposedRdfPreview;
  files: { nquads: { sha256: string; bytes: number }; observation: { sha256: string; bytes: number } };
  semantics: { retention: 'application-append-only'; sourceStatus: 'historical-not-revalidated'; approval: 'not-granted' };
};
export type ComposedRdfRetainedEntry = {
  revision: string; status: 'verified'; createdAt: string; actor: string; identity: 'asserted' | 'authenticated';
  jobIds: string[]; statements: number; subjects: number; policy: ComposedRdfPolicy;
  nquadsSha256: string; bytes: number; receiptSha256: string; receiptBytes: number;
  observationSha256: string; observationBytes: number;
};
export type ComposedRdfHistory = {
  schemaVersion: 'sodpub-composed-rdf-history-1'; jobId: string; observedAt: string;
  sourceStatus: 'historical-not-revalidated'; entries: (ComposedRdfRetainedEntry | { revision: string; status: 'damaged' })[];
  incomplete: string[]; limit: typeof COMPOSED_RDF_RETENTION_LIMITS.entries;
};
export type ComposedRdfRetainedResult = {
  schemaVersion: 'sodpub-composed-rdf-retained-1'; jobId: string; entry: ComposedRdfRetainedEntry;
  alreadyRetained: boolean; auditRecorded: boolean | null;
};

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, allowed: string[]) => Object.keys(v).every(key => allowed.includes(key));
const hash = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const date = (v: unknown) => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));
const count = (v: unknown, max: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= max;
const actor = (v: unknown) => typeof v === 'string' && v.trim() === v && v.length > 0 && v.length <= 200;
const file = (v: unknown, max: number) => object(v) && keys(v, ['sha256', 'bytes']) && hash(v.sha256) && count(v.bytes, max);
const policy = (v: unknown) => object(v) && keys(v, ['acyclic', 'connected', 'closedLocalTargets']) && Object.values(v).every(value => value === true);

/** Stored provenance, never evidence that today's sources still match or that publication is approved. */
export function isComposedRdfReceipt(v: unknown): v is ComposedRdfReceipt {
  if (!object(v) || !keys(v, ['schemaVersion', 'jobId', 'revision', 'createdAt', 'actor', 'rationale', 'verifiedActor', 'preview', 'files', 'semantics'])
    || v.schemaVersion !== 'sodpub-composed-rdf-receipt-1' || !isComposedRdfJobId(v.jobId) || !hash(v.revision) || !date(v.createdAt) || !actor(v.actor)
    || typeof v.rationale !== 'string' || v.rationale !== v.rationale.trim() || !v.rationale.length || v.rationale.length > 2000
    || !isComposedRdfPreview(v.preview) || !v.preview.report.exportable || v.preview.jobId !== v.jobId || v.preview.revision !== v.revision
    || v.verifiedActor !== undefined && (!isVerifiedActor(v.verifiedActor) || v.actor !== principalActor(v.verifiedActor))
    || !object(v.files) || !keys(v.files, ['nquads', 'observation']) || !file(v.files.nquads, COMPOSED_RDF_LIMITS.outputBytes)
    || !file(v.files.observation, COMPOSED_RDF_LIMITS.previewBytes)) return false;
  const nq = v.files.nquads as { sha256: string; bytes: number };
  return nq.sha256 === v.preview.nquadsSha256 && nq.bytes === v.preview.bytes && object(v.semantics)
    && keys(v.semantics, ['retention', 'sourceStatus', 'approval']) && v.semantics.retention === 'application-append-only'
    && v.semantics.sourceStatus === 'historical-not-revalidated' && v.semantics.approval === 'not-granted';
}
export function isComposedRdfRetainedEntry(v: unknown): v is ComposedRdfRetainedEntry {
  return object(v) && keys(v, ['revision', 'status', 'createdAt', 'actor', 'identity', 'jobIds', 'statements', 'subjects', 'policy', 'nquadsSha256', 'bytes', 'receiptSha256', 'receiptBytes', 'observationSha256', 'observationBytes'])
    && hash(v.revision) && v.status === 'verified' && date(v.createdAt) && actor(v.actor) && ['asserted', 'authenticated'].includes(String(v.identity))
    && Array.isArray(v.jobIds) && v.jobIds.length >= 2 && v.jobIds.length <= COMPOSED_RDF_LIMITS.datasets && v.jobIds.every(isComposedRdfJobId)
    && v.jobIds.every((id, i) => i === 0 || (v.jobIds as string[])[i - 1] < id)
    && count(v.statements, COMPOSED_RDF_LIMITS.statements) && count(v.subjects, COMPOSED_RDF_LIMITS.statements) && Number(v.subjects) > 0 && Number(v.subjects) <= Number(v.statements)
    && policy(v.policy) && hash(v.nquadsSha256) && count(v.bytes, COMPOSED_RDF_LIMITS.outputBytes)
    && hash(v.receiptSha256) && count(v.receiptBytes, COMPOSED_RDF_RETENTION_LIMITS.receiptBytes)
    && hash(v.observationSha256) && count(v.observationBytes, COMPOSED_RDF_LIMITS.previewBytes);
}
export function isComposedRdfHistory(v: unknown): v is ComposedRdfHistory {
  if (!object(v) || !keys(v, ['schemaVersion', 'jobId', 'observedAt', 'sourceStatus', 'entries', 'incomplete', 'limit'])
    || v.schemaVersion !== 'sodpub-composed-rdf-history-1' || !isComposedRdfJobId(v.jobId) || !date(v.observedAt)
    || v.sourceStatus !== 'historical-not-revalidated' || v.limit !== COMPOSED_RDF_RETENTION_LIMITS.entries
    || !Array.isArray(v.entries) || !Array.isArray(v.incomplete) || v.entries.length + v.incomplete.length > v.limit
    || !v.entries.every(entry => isComposedRdfRetainedEntry(entry) && entry.jobIds.includes(v.jobId as string)
      || object(entry) && keys(entry, ['revision', 'status']) && hash(entry.revision) && entry.status === 'damaged')
    || !v.incomplete.every(isComposedRdfJobId)) return false;
  return new Set(v.entries.map(entry => entry.revision)).size === v.entries.length && new Set(v.incomplete).size === v.incomplete.length;
}
export function isComposedRdfRetainedResult(v: unknown): v is ComposedRdfRetainedResult {
  return object(v) && keys(v, ['schemaVersion', 'jobId', 'entry', 'alreadyRetained', 'auditRecorded']) && v.schemaVersion === 'sodpub-composed-rdf-retained-1'
    && isComposedRdfJobId(v.jobId) && isComposedRdfRetainedEntry(v.entry) && v.entry.jobIds.includes(v.jobId)
    && typeof v.alreadyRetained === 'boolean' && (v.alreadyRetained ? v.auditRecorded === null : typeof v.auditRecorded === 'boolean');
}
