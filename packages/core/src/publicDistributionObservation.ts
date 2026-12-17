import { distributionHttpUrl } from './publicDistribution.js';
import { isPublicRdfSelection, type PublicRdfSelection } from './publicRdfDistribution.js';

export const PUBLIC_DISTRIBUTION_OBSERVATION_VERSION = 'sodpub-public-distribution-observation-1' as const;
export const PUBLIC_DISTRIBUTION_OBSERVATION_LIMITS = { responseBytes: 32 * 1024, deadlineMs: 180000, publicReadMs: 60000, readers: 2 } as const;
export type ManagedDistributionEvidenceStatus = 'external' | 'public-verified-retained' | 'public-rdf-verified-retained' | 'missing' | 'unavailable' | 'stale-url';
/** Original private receipt fingerprints, without operator identity, credentials or file content. */
export type PublicDistributionProof = {
  kind: 'csv' | 'rdf'; filename: 'dataset.csv' | 'instances.ttl'; bytes: number; sha256: string;
  attemptId: string; requestSha256: string; resultSha256: string; publicationRevision: string;
  uploadStatus: 'accepted' | 'rejected' | 'uncertain'; uploadHttpStatus: number | null; verifiedAt: string; selection?: PublicRdfSelection;
};
export type PublicDistributionByteObservation = {
  status: 'matched' | 'different' | 'unavailable'; observedAt: string; httpStatus: number | null; bytes: number | null; sha256: string | null;
};
export type PublicDistributionObservation = {
  schemaVersion: typeof PUBLIC_DISTRIBUTION_OBSERVATION_VERSION; jobId: string; observedAt: string; revision: string;
  selection: { distributionId: string | null };
  context: { draftRevision: string; bindingRevision: string };
  declaration: { id: string | null; title: string; url: string | null; format: string };
  historical: { status: ManagedDistributionEvidenceStatus; proof: PublicDistributionProof | null };
  observation: PublicDistributionByteObservation | null;
  contextStatus: 'not-assessed' | 'unchanged' | 'changed' | 'unavailable';
  reason: 'url-required' | 'external-url-not-probed' | 'historical-proof-required' | 'representation-format-mismatch' | null;
  scope: 'manual-managed-current-byte-observation-original-upload-unchanged-no-approval';
};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const sha = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
const date = (v: unknown): v is string => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));
const count = (v: unknown, max: number): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max;
const http = (v: unknown) => v === null || count(v, 599) && v >= 100;
const proofKeys = ['kind', 'filename', 'bytes', 'sha256', 'attemptId', 'requestSha256', 'resultSha256', 'publicationRevision', 'uploadStatus', 'uploadHttpStatus', 'verifiedAt'];
export function isPublicDistributionProof(v: unknown): v is PublicDistributionProof {
  if (!object(v) || !exact(v, [...proofKeys, ...(v.kind === 'rdf' ? ['selection'] : [])]) || !['csv', 'rdf'].includes(String(v.kind))
    || v.filename !== (v.kind === 'csv' ? 'dataset.csv' : 'instances.ttl') || !count(v.bytes, (v.kind === 'csv' ? 64 : 16) * 1024 * 1024)
    || ![v.sha256, v.requestSha256, v.resultSha256, v.publicationRevision].every(sha) || !uuid(v.attemptId) || !date(v.verifiedAt)
    || !['accepted', 'rejected', 'uncertain'].includes(String(v.uploadStatus)) || !http(v.uploadHttpStatus)
    || v.uploadStatus === 'accepted' && !(typeof v.uploadHttpStatus === 'number' && v.uploadHttpStatus >= 200 && v.uploadHttpStatus < 300)
    || v.uploadStatus === 'rejected' && !(typeof v.uploadHttpStatus === 'number' && v.uploadHttpStatus >= 400 && v.uploadHttpStatus < 500)) return false;
  return v.kind !== 'rdf' || isPublicRdfSelection(v.selection) && v.selection.turtleSha256 === v.sha256;
}
/** Full point-in-time observation, including its timestamp, is bound by the revision. */
export function publicDistributionObservationContent(value: PublicDistributionObservation): string {
  const { revision: _revision, ...content } = value; return JSON.stringify(content);
}
export function isPublicDistributionObservation(v: unknown): v is PublicDistributionObservation {
  if (!object(v) || !exact(v, ['schemaVersion', 'jobId', 'observedAt', 'revision', 'selection', 'context', 'declaration', 'historical', 'observation', 'contextStatus', 'reason', 'scope'])
    || v.schemaVersion !== PUBLIC_DISTRIBUTION_OBSERVATION_VERSION || !uuid(v.jobId) || !date(v.observedAt) || !sha(v.revision)
    || !object(v.selection) || !exact(v.selection, ['distributionId']) || !(v.selection.distributionId === null || uuid(v.selection.distributionId))
    || !object(v.context) || !exact(v.context, ['draftRevision', 'bindingRevision']) || !sha(v.context.draftRevision) || !sha(v.context.bindingRevision)
    || !object(v.declaration) || !exact(v.declaration, ['id', 'title', 'url', 'format']) || v.declaration.id !== v.selection.distributionId
    || typeof v.declaration.title !== 'string' || v.declaration.title.length > 1000 || !(v.declaration.url === null || distributionHttpUrl(v.declaration.url))
    || typeof v.declaration.format !== 'string' || v.declaration.format.length > 40 || v.declaration.id === null && v.declaration.format !== 'CSV'
    || !object(v.historical) || !exact(v.historical, ['status', 'proof']) || !['external', 'public-verified-retained', 'public-rdf-verified-retained', 'missing', 'unavailable', 'stale-url'].includes(String(v.historical.status))
    || !(v.historical.proof === null || isPublicDistributionProof(v.historical.proof))
    || ['public-verified-retained', 'public-rdf-verified-retained'].includes(String(v.historical.status)) !== (v.historical.proof !== null)
    || !['not-assessed', 'unchanged', 'changed', 'unavailable'].includes(String(v.contextStatus))
    || ![null, 'url-required', 'external-url-not-probed', 'historical-proof-required', 'representation-format-mismatch'].includes(v.reason as null | string)
    || v.scope !== 'manual-managed-current-byte-observation-original-upload-unchanged-no-approval') return false;
  const proof = v.historical.proof;
  if (proof && (v.historical.status !== (proof.kind === 'csv' ? 'public-verified-retained' : 'public-rdf-verified-retained')
    || proof.selection && proof.selection.distributionId !== v.selection.distributionId)) return false;
  const expectedReason = v.declaration.url === null ? 'url-required' : v.historical.status === 'external' ? 'external-url-not-probed'
    : !proof ? 'historical-proof-required' : v.declaration.format !== (proof.kind === 'csv' ? 'CSV' : 'RDF_TURTLE') ? 'representation-format-mismatch' : null;
  if (v.reason !== expectedReason) return false;
  if (v.observation === null) return v.contextStatus === 'not-assessed' && v.reason !== null;
  const observed = v.observation;
  if (!object(observed) || !exact(observed, ['status', 'observedAt', 'httpStatus', 'bytes', 'sha256']) || !['matched', 'different', 'unavailable'].includes(String(observed.status))
    || !date(observed.observedAt) || !http(observed.httpStatus) || !(observed.bytes === null || count(observed.bytes, proof?.kind === 'csv' ? 64 * 1024 * 1024 : 16 * 1024 * 1024))
    || !(observed.sha256 === null || sha(observed.sha256)) || (observed.bytes === null) !== (observed.sha256 === null)
    || !proof || v.declaration.url === null || v.reason !== null || v.contextStatus === 'not-assessed' || v.declaration.format !== (proof.kind === 'csv' ? 'CSV' : 'RDF_TURTLE')
    || observed.status !== 'unavailable' && observed.httpStatus !== 200
    || observed.status === 'unavailable' && observed.sha256 !== null
    || observed.status === 'different' && observed.bytes === proof.bytes && observed.sha256 === proof.sha256) return false;
  return observed.status !== 'matched' || observed.httpStatus === 200 && observed.bytes === proof.bytes && observed.sha256 === proof.sha256;
}
