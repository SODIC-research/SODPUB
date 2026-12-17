import { isVerifiedActor, type VerifiedActor } from './identity.js';
import { nativeStartUuid } from './nativeStartProtocol.js';
import { preservationHash } from './installationPreservationProtocol.js';
import { isCsvOriginalSource, type CsvOriginalSource } from './csvChangeProtocol.js';
import { workbenchDraftJson } from './workbenchDrafts.js';

export const DATASET_VERSION_LINK_LIMITS = { changes: 64, nodes: 64, historyBytes: 8 * 1024 * 1024, responseBytes: 2 * 1024 * 1024,
  requestBytes: 16384, readers: 2, deadlineMs: 120000 } as const;
export type DatasetVersionSource = { jobId: string; csv: { bytes: number; sha256: string }; delimiter: string; descriptorRevision: string; observedAt: string };
export type DatasetVersionNode = { source: DatasetVersionSource; versionLabel: string | null; declaredAt: string | null; actor: string | null; principalId: string | null; requestSha256: string | null };
export type DatasetVersionLinkRequest = { schemaVersion: 'sodpub-dataset-version-link-request-1'; requestId: string; expectedRevision: string; sourceRevision: string;
  parent: { jobId: string; revision: string; sourceRevision: string } | null; versionLabel: string; actor: string; rationale: string; confirmed: true };
export type DatasetVersionLinkRecord = { request: DatasetVersionLinkRequest; requestSha256: string; at: string; source: DatasetVersionSource;
  parent: { revision: string; source: DatasetVersionSource; nodes: DatasetVersionNode[] } | null; verifiedActor?: VerifiedActor; revision: string };
export type DatasetVersionLinksState = { schemaVersion: 'sodpub-dataset-version-links-1'; jobId: string; records: DatasetVersionLinkRecord[] };
export type DatasetVersionLinkReceipt = { schemaVersion: 'sodpub-dataset-version-link-receipt-1'; jobId: string; observedAt: string; revision: string;
  requestId: string; requestSha256: string; committed: boolean; record: DatasetVersionLinkRecord | null };
export type DatasetVersionLinksObservation = { schemaVersion: 'sodpub-dataset-version-links-observation-1'; jobId: string; observedAt: string; revision: string; contentSha256: string;
  source: CsvOriginalSource; chain: DatasetVersionNode[]; changes: number; recent: DatasetVersionLinkRecord[];
  parent: { jobId: string; revision: string; source: CsvOriginalSource; chain: DatasetVersionNode[] } | null;
  result: { requestId: string; requestSha256: string; committed: boolean; reused: boolean; auditRecorded: boolean | null } | null;
  scope: 'declared-predecessor-snapshot-not-published-lineage-or-portal-record-transfer' };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
const text = (v: unknown, max: number) => typeof v === 'string' && v.trim().length > 0 && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v);
const date = (v: unknown) => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));
const count = (v: unknown, max: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= max;
export function isDatasetVersionSource(v: unknown): v is DatasetVersionSource {
  return object(v) && exact(v, ['jobId', 'csv', 'delimiter', 'descriptorRevision', 'observedAt']) && nativeStartUuid(v.jobId)
    && object(v.csv) && exact(v.csv, ['bytes', 'sha256']) && count(v.csv.bytes, 64 * 1024 * 1024) && preservationHash(v.csv.sha256)
    && typeof v.delimiter === 'string' && [';', ',', '\t', '|'].includes(v.delimiter) && preservationHash(v.descriptorRevision) && date(v.observedAt);
}
export const datasetVersionSource = (source: CsvOriginalSource): DatasetVersionSource => ({ jobId: source.jobId, csv: { ...source.csv },
  delimiter: source.dialect.delimiter, descriptorRevision: source.revision, observedAt: source.observedAt });
export const sameDatasetVersionBytes = (a: DatasetVersionSource, b: DatasetVersionSource) => a.jobId === b.jobId && a.csv.bytes === b.csv.bytes && a.csv.sha256 === b.csv.sha256 && a.delimiter === b.delimiter;
export function isDatasetVersionLinkRequest(v: unknown): v is DatasetVersionLinkRequest {
  return object(v) && exact(v, ['schemaVersion', 'requestId', 'expectedRevision', 'sourceRevision', 'parent', 'versionLabel', 'actor', 'rationale', 'confirmed'])
    && v.schemaVersion === 'sodpub-dataset-version-link-request-1' && nativeStartUuid(v.requestId) && preservationHash(v.expectedRevision) && preservationHash(v.sourceRevision)
    && (v.parent === null || object(v.parent) && exact(v.parent, ['jobId', 'revision', 'sourceRevision']) && nativeStartUuid(v.parent.jobId) && preservationHash(v.parent.revision) && preservationHash(v.parent.sourceRevision))
    && text(v.versionLabel, 200) && text(v.actor, 200) && text(v.rationale, 2000) && v.confirmed === true;
}
export function isDatasetVersionChain(v: unknown): v is DatasetVersionNode[] {
  return Array.isArray(v) && v.length > 0 && v.length <= DATASET_VERSION_LINK_LIMITS.nodes && v.every(n => object(n)
    && exact(n, ['source', 'versionLabel', 'declaredAt', 'actor', 'principalId', 'requestSha256']) && isDatasetVersionSource(n.source)
    && (n.versionLabel === null ? n.declaredAt === null && n.actor === null && n.principalId === null && n.requestSha256 === null
      : text(n.versionLabel, 200) && date(n.declaredAt) && text(n.actor, 200) && (n.principalId === null || nativeStartUuid(n.principalId)) && preservationHash(n.requestSha256)))
    && new Set(v.map(n => n.source.jobId)).size === v.length;
}
export function isDatasetVersionLinkRecord(v: unknown): v is DatasetVersionLinkRecord {
  if (!object(v) || !exact(v, ['request', 'requestSha256', 'at', 'source', 'parent', 'revision', ...(v.verifiedActor === undefined ? [] : ['verifiedActor'])])
    || !isDatasetVersionLinkRequest(v.request) || !preservationHash(v.requestSha256) || !date(v.at) || !isDatasetVersionSource(v.source) || !preservationHash(v.revision)
    || v.source.descriptorRevision !== v.request.sourceRevision || v.verifiedActor !== undefined && (!isVerifiedActor(v.verifiedActor) || v.request.actor !== 'principal:' + v.verifiedActor.principalId)) return false;
  if (v.parent === null) return v.request.parent === null;
  return object(v.parent) && exact(v.parent, ['revision', 'source', 'nodes']) && isDatasetVersionSource(v.parent.source) && isDatasetVersionChain(v.parent.nodes)
    && v.parent.nodes.length < DATASET_VERSION_LINK_LIMITS.nodes && !v.parent.nodes.some(n => n.source.jobId === (v.source as DatasetVersionSource).jobId)
    && v.request.parent !== null && v.parent.revision === v.request.parent.revision && v.parent.source.jobId === v.request.parent.jobId
    && v.parent.source.descriptorRevision === v.request.parent.sourceRevision && sameDatasetVersionBytes(v.parent.source, v.parent.nodes[0].source);
}
export function isDatasetVersionLinksState(v: unknown): v is DatasetVersionLinksState {
  return object(v) && exact(v, ['schemaVersion', 'jobId', 'records']) && v.schemaVersion === 'sodpub-dataset-version-links-1' && nativeStartUuid(v.jobId)
    && Array.isArray(v.records) && v.records.length <= DATASET_VERSION_LINK_LIMITS.changes && v.records.every(r => isDatasetVersionLinkRecord(r) && r.source.jobId === v.jobId)
    && new Set(v.records.map(r => r.request.requestId)).size === v.records.length;
}
export const datasetVersionInitialContent = (jobId: string) => workbenchDraftJson({ schemaVersion: 'sodpub-dataset-version-links-1', jobId, records: [] });
export const datasetVersionRequestContent = (request: DatasetVersionLinkRequest) => workbenchDraftJson(request);
export const datasetVersionRecordContent = (record: DatasetVersionLinkRecord) => { const { revision: _revision, ...content } = record; return workbenchDraftJson(content); };
export const datasetVersionObservationContent = (observation: DatasetVersionLinksObservation) => { const { observedAt: _at, contentSha256: _hash, ...content } = observation; return workbenchDraftJson(content); };
export async function verifyDatasetVersionHistory(value: unknown, digest: (content: string) => Promise<string>, checkpoint: () => void = () => {}): Promise<string> {
  if (!isDatasetVersionLinksState(value)) throw new Error('dataset-version-history-invalid');
  let revision = await digest(datasetVersionInitialContent(value.jobId));
  for (const record of value.records) {
    checkpoint();
    if (record.request.expectedRevision !== revision || record.requestSha256 !== await digest(datasetVersionRequestContent(record.request))
      || record.revision !== await digest(datasetVersionRecordContent(record)) || !sameDatasetVersionBytes(record.source, value.records[0].source)) throw new Error('dataset-version-history-invalid');
    revision = record.revision;
  }
  checkpoint(); return revision;
}
export function isDatasetVersionLinkReceipt(v: unknown): v is DatasetVersionLinkReceipt {
  return object(v) && exact(v, ['schemaVersion', 'jobId', 'observedAt', 'revision', 'requestId', 'requestSha256', 'committed', 'record'])
    && v.schemaVersion === 'sodpub-dataset-version-link-receipt-1' && nativeStartUuid(v.jobId) && date(v.observedAt) && preservationHash(v.revision)
    && nativeStartUuid(v.requestId) && preservationHash(v.requestSha256) && typeof v.committed === 'boolean'
    && (v.record === null ? !v.committed : v.committed && isDatasetVersionLinkRecord(v.record) && v.record.source.jobId === v.jobId
      && v.record.request.requestId === v.requestId && v.record.requestSha256 === v.requestSha256);
}
export function datasetVersionChain(source: DatasetVersionSource, record?: DatasetVersionLinkRecord): DatasetVersionNode[] {
  return record ? [{ source: record.source, versionLabel: record.request.versionLabel, declaredAt: record.at, actor: record.request.actor,
    principalId: record.verifiedActor?.principalId ?? null, requestSha256: record.requestSha256 }, ...(record.parent?.nodes ?? [])]
    : [{ source, versionLabel: null, declaredAt: null, actor: null, principalId: null, requestSha256: null }];
}
export function isDatasetVersionLinksObservation(v: unknown): v is DatasetVersionLinksObservation {
  if (!object(v) || !exact(v, ['schemaVersion', 'jobId', 'observedAt', 'revision', 'contentSha256', 'source', 'chain', 'changes', 'recent', 'parent', 'result', 'scope'])
    || v.schemaVersion !== 'sodpub-dataset-version-links-observation-1' || !nativeStartUuid(v.jobId) || !date(v.observedAt) || !preservationHash(v.revision) || !preservationHash(v.contentSha256)
    || !isCsvOriginalSource(v.source) || v.source.jobId !== v.jobId || !isDatasetVersionChain(v.chain) || v.chain[0].source.jobId !== v.jobId
    || !sameDatasetVersionBytes(datasetVersionSource(v.source), v.chain[0].source) || !count(v.changes, DATASET_VERSION_LINK_LIMITS.changes)
    || !Array.isArray(v.recent) || v.recent.length !== Math.min(Number(v.changes), 5) || !v.recent.every(r => isDatasetVersionLinkRecord(r) && r.source.jobId === v.jobId)) return false;
  const recent = v.recent as DatasetVersionLinkRecord[];
  if (recent.length ? recent[0].revision !== v.revision || workbenchDraftJson(v.chain) !== workbenchDraftJson(datasetVersionChain(datasetVersionSource(v.source), recent[0]))
    : v.chain.length !== 1 || v.chain[0].versionLabel !== null) return false;
  for (let i = 0; i < recent.length - 1; i++) if (recent[i].request.expectedRevision !== recent[i + 1].revision) return false;
  if (v.parent !== null && (!object(v.parent) || !exact(v.parent, ['jobId', 'revision', 'source', 'chain']) || !nativeStartUuid(v.parent.jobId) || v.parent.jobId === v.jobId
    || !preservationHash(v.parent.revision) || !isCsvOriginalSource(v.parent.source) || v.parent.source.jobId !== v.parent.jobId || !isDatasetVersionChain(v.parent.chain)
    || v.parent.chain.length >= DATASET_VERSION_LINK_LIMITS.nodes || !sameDatasetVersionBytes(datasetVersionSource(v.parent.source), v.parent.chain[0].source)
    || v.parent.chain.some(n => n.source.jobId === v.jobId))) return false;
  const result = v.result;
  return (result === null || object(result) && exact(result, ['requestId', 'requestSha256', 'committed', 'reused', 'auditRecorded']) && nativeStartUuid(result.requestId)
    && preservationHash(result.requestSha256) && typeof result.committed === 'boolean' && typeof result.reused === 'boolean' && (result.auditRecorded === null || typeof result.auditRecorded === 'boolean'))
    && v.scope === 'declared-predecessor-snapshot-not-published-lineage-or-portal-record-transfer';
}
