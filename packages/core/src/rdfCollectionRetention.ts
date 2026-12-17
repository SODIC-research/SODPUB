import { isComposedRdfJobId as uuid } from './composedRdfContract.js';
import { isComposedRdfBundleHash as hash } from './composedRdfBundleContract.js';
import { RDF_COLLECTION_LIMITS, RDF_COLLECTION_VERSION, RDF_MULTI_ANCHOR_COLLECTION_VERSION, type PortableRdfCollectionInspection } from './rdfCollectionContract.js';
import { isVerifiedActor, principalActor, type VerifiedActor } from './identity.js';
import { workbenchDraftJson } from './workbenchDrafts.js';

export const RDF_COLLECTION_RETENTION_LIMITS = { entries: 20, receiptBytes: 64 * 1024, historyBytes: 256 * 1024 } as const;
export type RetainedCollectionSelection = { jobId: string; revision: string; receiptSha256: string }[];
export type RetainedCollectionPreview = {
  schemaVersion: 'sodpub-rdf-collection-retention-preview-1'; revision: string; entries: RetainedCollectionSelection;
  format: typeof RDF_COLLECTION_VERSION | typeof RDF_MULTI_ANCHOR_COLLECTION_VERSION;
  collectionSha256: string; manifestSha256: string; bytes: number;
  semantics: { sourceStatus: 'historical-not-revalidated'; approval: 'not-granted'; graphMerge: 'not-performed'; signature: 'not-provided' };
};
export type RetainedCollectionRequest = { collectionId: string; entries: RetainedCollectionSelection; previewRevision: string;
  title: string; actor: string; rationale: string; confirmed: true };
export type RetainedCollectionReceipt = {
  schemaVersion: 'sodpub-rdf-collection-receipt-1'; collectionId: string; createdAt: string;
  title: string; actor: string; rationale: string; identityMode: 'local' | 'shared-token' | 'principals'; verifiedActor?: VerifiedActor;
  requestSha256: string; preview: RetainedCollectionPreview;
  retention: 'application-append-only';
};
export type RetainedCollectionDetail = { schemaVersion: 'sodpub-rdf-collection-detail-1'; receipt: RetainedCollectionReceipt; receiptSha256: string };
export type RetainedCollectionResult = Omit<RetainedCollectionDetail, 'schemaVersion'> & {
  schemaVersion: 'sodpub-rdf-collection-retained-1'; alreadyRetained: boolean; auditRecorded: boolean | null;
};
export type RetainedCollectionHistory = { schemaVersion: 'sodpub-rdf-collection-history-1'; observedAt: string; limit: 20;
  entries: ({ collectionId: string; status: 'damaged' } | { collectionId: string; status: 'verified'; title: string; actor: string;
    identity: 'asserted' | 'authenticated'; createdAt: string; receiptSha256: string; preview: RetainedCollectionPreview })[];
  incomplete: string[];
};
export type RetainedCollectionAttempt = { schemaVersion: 'sodpub-rdf-collection-attempt-1'; collectionId: string;
  state: 'absent' | 'retained' | 'partial-complete' | 'partial-incomplete' | 'damaged';
  detail: RetainedCollectionDetail | null;
};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && names.every(name => Object.hasOwn(v, name));
const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v === v.trim() && v.length <= max;
const date = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v) && Number.isFinite(Date.parse(v));
export function normalizeRetainedCollectionSelection(value: unknown): RetainedCollectionSelection {
  if (!Array.isArray(value) || value.length < 2 || value.length > RDF_COLLECTION_LIMITS.members
    || !value.every(item => object(item) && keys(item, ['jobId', 'revision', 'receiptSha256']) && uuid(item.jobId) && hash(item.revision) && hash(item.receiptSha256))
    || new Set(value.map(item => item.jobId + '/' + item.revision)).size !== value.length) throw new Error('Invalid collection selection');
  return value.map(item => ({ jobId: item.jobId as string, revision: item.revision as string, receiptSha256: item.receiptSha256 as string }))
    .sort((a, b) => a.jobId < b.jobId ? -1 : a.jobId > b.jobId ? 1 : a.revision < b.revision ? -1 : a.revision > b.revision ? 1 : 0);
}
export function retainedCollectionPreviewInput(report: PortableRdfCollectionInspection) {
  return { entries: report.manifest.members.map(item => ({ jobId: 'jobId' in item ? item.jobId : 'jobId' in report ? report.jobId : '',
    revision: item.revision, receiptSha256: item.receiptSha256 })), format: report.manifest.schemaVersion,
    collectionSha256: report.collectionSha256, manifestSha256: report.manifestSha256, bytes: report.bytes, semantics: report.manifest.semantics };
}
export function isRetainedCollectionPreview(v: unknown): v is RetainedCollectionPreview {
  if (!object(v) || !keys(v, ['schemaVersion', 'revision', 'entries', 'format', 'collectionSha256', 'manifestSha256', 'bytes', 'semantics'])
    || v.schemaVersion !== 'sodpub-rdf-collection-retention-preview-1' || !hash(v.revision) || !hash(v.collectionSha256) || !hash(v.manifestSha256)
    || !Number.isSafeInteger(v.bytes) || Number(v.bytes) < 1 || Number(v.bytes) > RDF_COLLECTION_LIMITS.bytes) return false;
  try {
    const selection = normalizeRetainedCollectionSelection(v.entries);
    if (workbenchDraftJson(selection) !== workbenchDraftJson(v.entries) || v.format !== (new Set(selection.map(item => item.jobId)).size === 1 ? RDF_COLLECTION_VERSION : RDF_MULTI_ANCHOR_COLLECTION_VERSION)) return false;
  } catch { return false; }
  return object(v.semantics) && keys(v.semantics, ['sourceStatus', 'approval', 'graphMerge', 'signature'])
    && v.semantics.sourceStatus === 'historical-not-revalidated' && v.semantics.approval === 'not-granted'
    && v.semantics.graphMerge === 'not-performed' && v.semantics.signature === 'not-provided';
}
export function isRetainedCollectionRequest(v: unknown): v is RetainedCollectionRequest {
  if (!object(v) || !keys(v, ['collectionId', 'entries', 'previewRevision', 'title', 'actor', 'rationale', 'confirmed'])
    || !uuid(v.collectionId) || !hash(v.previewRevision) || !text(v.title, 200) || !text(v.actor, 200) || !text(v.rationale, 2000) || v.confirmed !== true) return false;
  try { return workbenchDraftJson(normalizeRetainedCollectionSelection(v.entries)) === workbenchDraftJson(v.entries); } catch { return false; }
}
export function retainedCollectionIntent(request: RetainedCollectionRequest, mode: RetainedCollectionReceipt['identityMode'], principalId?: string) {
  return { ...request, identityMode: mode, principalId: principalId ?? null };
}
export function isRetainedCollectionReceipt(v: unknown): v is RetainedCollectionReceipt {
  if (!object(v) || !keys(v, ['schemaVersion', 'collectionId', 'createdAt', 'title', 'actor', 'rationale', 'identityMode', 'requestSha256', 'preview', 'retention', ...(v.verifiedActor === undefined ? [] : ['verifiedActor'])])
    || v.schemaVersion !== 'sodpub-rdf-collection-receipt-1' || !uuid(v.collectionId) || !date(v.createdAt) || !text(v.title, 200) || !text(v.actor, 200)
    || !text(v.rationale, 2000) || !hash(v.requestSha256) || !isRetainedCollectionPreview(v.preview) || v.retention !== 'application-append-only'
    || !['local', 'shared-token', 'principals'].includes(String(v.identityMode))) return false;
  return v.identityMode === 'principals' ? isVerifiedActor(v.verifiedActor) && v.actor === principalActor(v.verifiedActor) : v.verifiedActor === undefined;
}
export function isRetainedCollectionDetail(v: unknown): v is RetainedCollectionDetail {
  return object(v) && keys(v, ['schemaVersion', 'receipt', 'receiptSha256']) && v.schemaVersion === 'sodpub-rdf-collection-detail-1'
    && isRetainedCollectionReceipt(v.receipt) && hash(v.receiptSha256);
}
export function isRetainedCollectionResult(v: unknown): v is RetainedCollectionResult {
  return object(v) && keys(v, ['schemaVersion', 'receipt', 'receiptSha256', 'alreadyRetained', 'auditRecorded'])
    && v.schemaVersion === 'sodpub-rdf-collection-retained-1' && isRetainedCollectionReceipt(v.receipt) && hash(v.receiptSha256)
    && typeof v.alreadyRetained === 'boolean' && (typeof v.auditRecorded === 'boolean' || v.auditRecorded === null);
}
export function isRetainedCollectionHistory(v: unknown): v is RetainedCollectionHistory {
  if (!object(v) || !keys(v, ['schemaVersion', 'observedAt', 'limit', 'entries', 'incomplete']) || v.schemaVersion !== 'sodpub-rdf-collection-history-1'
    || !date(v.observedAt) || v.limit !== RDF_COLLECTION_RETENTION_LIMITS.entries || !Array.isArray(v.entries) || !Array.isArray(v.incomplete)
    || v.entries.length + v.incomplete.length > RDF_COLLECTION_RETENTION_LIMITS.entries || !v.incomplete.every(uuid)) return false;
  const ids: string[] = [];
  for (const entry of v.entries) {
    if (!object(entry) || !uuid(entry.collectionId)) return false;
    ids.push(entry.collectionId);
    if (entry.status === 'damaged' && keys(entry, ['collectionId', 'status'])) continue;
    if (entry.status !== 'verified' || !keys(entry, ['collectionId', 'status', 'title', 'actor', 'identity', 'createdAt', 'receiptSha256', 'preview'])
      || !text(entry.title, 200) || !text(entry.actor, 200) || !['asserted', 'authenticated'].includes(String(entry.identity))
      || !date(entry.createdAt) || !hash(entry.receiptSha256) || !isRetainedCollectionPreview(entry.preview)) return false;
  }
  return new Set([...ids, ...v.incomplete]).size === ids.length + v.incomplete.length
    && JSON.stringify(ids) === JSON.stringify([...ids].sort()) && JSON.stringify(v.incomplete) === JSON.stringify([...v.incomplete].sort());
}
export function isRetainedCollectionAttempt(v: unknown): v is RetainedCollectionAttempt {
  return object(v) && keys(v, ['schemaVersion', 'collectionId', 'state', 'detail']) && v.schemaVersion === 'sodpub-rdf-collection-attempt-1'
    && uuid(v.collectionId) && ['absent', 'retained', 'partial-complete', 'partial-incomplete', 'damaged'].includes(String(v.state))
    && (['retained', 'partial-complete'].includes(String(v.state)) ? isRetainedCollectionDetail(v.detail) && v.detail.receipt.collectionId === v.collectionId : v.detail === null);
}
