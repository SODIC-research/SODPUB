/** Public CSV hosting is separate from private evidence backup and portal metadata transfer. */
export const PUBLIC_DISTRIBUTION_VERSION = 'sodpub-public-distribution-1' as const;
export const PUBLIC_DISTRIBUTION_LIMITS = { csvBytes: 64 * 1024 * 1024, responseBytes: 32 * 1024, uploadMs: 120_000, publicReadMs: 60_000 } as const;
export type PublicDistributionTarget = {
  endpoint: string; bucket: string; region: string; forcePathStyle: boolean; prefix: string;
  publicBaseUrl: string; key: string; publicUrl: string;
};
export type PublicDistributionPreview = {
  schemaVersion: typeof PUBLIC_DISTRIBUTION_VERSION; jobId: string; observedAt: string; revision: string;
  source: { path: 'improved/dataset_improved.csv'; bytes: number; sha256: string; csvwSha256: string };
  draftRevision: string; draftSha256: string; signoffsSha256: string;
  metadataUrl: string | null; target: PublicDistributionTarget | null;
  readyForPublication: boolean; blockingReasons: string[];
  scope: { fileCount: 1; approvalRequired: true; privateEvidenceIncluded: false; publicAccess: 'operator-configured-not-checked';
    overwrite: 'conditional-create-only'; publicRead: 'one-explicit-post-put-byte-check'; portalMetadataTransferred: false; publicBytesVerified: false };
};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && Object.keys(v).every(k => names.includes(k));
const sha = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
export function distributionHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value || value.length > 2000 || /[\u0000-\u0020\u007f]/.test(value)) return false;
  try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password && !u.search && !u.hash; } catch { return false; }
}
export function distributionObjectKey(prefix: string, jobId: string, csvSha256: string, filename: 'dataset.csv' | 'instances.ttl' = 'dataset.csv') {
  return `${prefix ? prefix + '/' : ''}${jobId}/${csvSha256}/${filename}`;
}
export function distributionPublicUrl(base: string, key: string) {
  return new URL(key.split('/').map(encodeURIComponent).join('/'), base.replace(/\/+$/, '') + '/').href;
}
export function isPublicDistributionTarget(value: unknown, jobId: string, csvSha256: string, filename: 'dataset.csv' | 'instances.ttl' = 'dataset.csv'): value is PublicDistributionTarget {
  if (!object(value) || !keys(value, ['endpoint', 'bucket', 'region', 'forcePathStyle', 'prefix', 'publicBaseUrl', 'key', 'publicUrl']) || !distributionHttpUrl(value.endpoint) || !distributionHttpUrl(value.publicBaseUrl)
    || typeof value.bucket !== 'string' || !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(value.bucket) || value.bucket.includes('..')
    || typeof value.region !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(value.region) || typeof value.forcePathStyle !== 'boolean'
    || typeof value.prefix !== 'string' || value.prefix.length > 256 || !/^(?:[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*)?$/.test(value.prefix)
    || value.key !== distributionObjectKey(value.prefix, jobId, csvSha256, filename) || !distributionHttpUrl(value.publicUrl)) return false;
  return value.publicUrl === distributionPublicUrl(value.publicBaseUrl, value.key as string);
}
/** Content identity is an observation binding, never proof that an object is publicly readable. */
export function publicDistributionContent(value: PublicDistributionPreview) {
  const { revision: _revision, observedAt: _observedAt, ...content } = value; return JSON.stringify(content);
}
export function isPublicDistributionPreview(value: unknown): value is PublicDistributionPreview {
  if (!object(value) || !keys(value, ['schemaVersion', 'jobId', 'observedAt', 'revision', 'source', 'draftRevision', 'draftSha256', 'signoffsSha256', 'metadataUrl', 'target', 'readyForPublication', 'blockingReasons', 'scope'])
    || value.schemaVersion !== PUBLIC_DISTRIBUTION_VERSION || !uuid(value.jobId) || !sha(value.revision)
    || typeof value.observedAt !== 'string' || value.observedAt.length > 40 || !Number.isFinite(Date.parse(value.observedAt))
    || !object(value.source) || !keys(value.source, ['path', 'bytes', 'sha256', 'csvwSha256']) || value.source.path !== 'improved/dataset_improved.csv' || !sha(value.source.sha256) || !sha(value.source.csvwSha256)
    || typeof value.source.bytes !== 'number' || !Number.isSafeInteger(value.source.bytes) || value.source.bytes < 0 || value.source.bytes > PUBLIC_DISTRIBUTION_LIMITS.csvBytes
    || ![value.draftRevision, value.draftSha256, value.signoffsSha256].every(sha)
    || !(value.metadataUrl === null || typeof value.metadataUrl === 'string' && value.metadataUrl.length <= 2000)
    || !(value.target === null || isPublicDistributionTarget(value.target, value.jobId, value.source.sha256))
    || typeof value.readyForPublication !== 'boolean' || !Array.isArray(value.blockingReasons) || value.blockingReasons.length > 100
    || !value.blockingReasons.every(v => typeof v === 'string' && !!v && v.length <= 2000) || new Set(value.blockingReasons).size !== value.blockingReasons.length
    || value.readyForPublication !== (value.blockingReasons.length === 0) || !object(value.scope)) return false;
  const scope = value.scope;
  return keys(scope, ['fileCount', 'approvalRequired', 'privateEvidenceIncluded', 'publicAccess', 'overwrite', 'publicRead', 'portalMetadataTransferred', 'publicBytesVerified'])
    && scope.fileCount === 1 && scope.approvalRequired === true && scope.privateEvidenceIncluded === false && scope.publicAccess === 'operator-configured-not-checked'
    && scope.overwrite === 'conditional-create-only' && scope.publicRead === 'one-explicit-post-put-byte-check' && scope.portalMetadataTransferred === false && scope.publicBytesVerified === false
    && (!value.readyForPublication || value.target !== null && value.metadataUrl === value.target.publicUrl);
}
