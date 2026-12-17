import { isPortalRecordBinding, type PortalRecordBinding } from './portalRecordTargets.js';
export const CKAN_OBSERVATION_VERSION = 'sodpub-ckan-observation-2' as const;
export const CKAN_OBSERVATION_LIMITS = { responseBytes: 48 * 1024, remoteJsonBytes: 2 * 1024 * 1024, csvBytes: 64 * 1024 * 1024,
  sourceBytes: 128 * 1024 * 1024, resources: 1000, tags: 1000, extras: 1000, origins: 16, concurrent: 2, deadlineMs: 180_000, apiMs: 15_000, csvMs: 60_000 } as const;
export const CKAN_OBSERVATION_PATHS = ['improved/dataset_improved.csv', 'metadata/csvw-metadata.json', 'metadata/dcat.ttl', 'metadata/dcat-ap-de.ttl', 'provenance/prov-o.ttl', 'report/report.html'] as const;
export type CkanObservationPath = typeof CKAN_OBSERVATION_PATHS[number];
export const CKAN_OBSERVATION_FIELDS = ['name', 'title', 'notes', 'license_id', 'owner_org', 'url', 'maintainer', 'maintainer_email', 'tags',
  'sodpub_job_id', 'sodpub_publisher', 'sodpub_license_uri', 'sodpub_keywords', 'sodpub_themes', 'sodpub_temporal_coverage', 'sodpub_temporal_start', 'sodpub_temporal_end',
  'sodpub_spatial_coverage', 'sodpub_distribution_url', 'sodpub_contact_url', 'sodpub_contact_telephone', 'sodpub_semantic_mapping_revision', 'sodpub_metadata_language', 'sodpub_metadata_translations', 'sodpub_additional_distributions'] as const;
export type CkanObservationField = typeof CKAN_OBSERVATION_FIELDS[number];
export type CkanObservationSource = { capturedAt: string; draftSha256: string; projectionSha256: string; inventorySha256: string;
  files: Array<{ path: CkanObservationPath; bytes: number; sha256: string }> };
export type CkanObservedResource = { path: CkanObservationPath; binding: 'matched' | 'missing' | 'ambiguous' | 'invalid'; remoteId: string | null;
  metadata: 'matched' | 'different' | 'unavailable'; differentFields: Array<'name' | 'description' | 'format' | 'mimetype'>;
  urlState: 'permitted' | 'origin-not-permitted' | 'missing' | 'invalid'; url: string | null };
export const CKAN_CSV_STATES = ['not-requested', 'source-unavailable', 'package-unconfirmed', 'resource-unconfirmed', 'origin-not-permitted', 'url-unavailable', 'matched', 'different', 'unavailable'] as const;
export type CkanObservation = {
  schemaVersion: typeof CKAN_OBSERVATION_VERSION; jobId: string; observedAt: string; revision: string;
  target: string | null; portalTarget: PortalTargetBinding | null; recordTarget?: PortalRecordBinding; packageName: string; status: 'not-configured' | 'available' | 'not-found' | 'unauthorized' | 'unavailable' | 'invalid-response';
  httpStatus: number | null; responseSha256: string | null; downloadPolicy: 'valid' | 'invalid' | 'not-evaluated'; source: CkanObservationSource | null;
  package: { remoteId: string; binding: 'matched' | 'different' | 'unavailable';
    fields: Array<{ field: CkanObservationField; status: 'matched' | 'different' | 'unavailable' }>; ignoredExtras: number; otherResources: number } | null;
  resources: CkanObservedResource[];
  links: null | { unselected: number; entries: Array<{ distributionId: string; status: 'matched' | 'different' | 'missing' | 'ambiguous' | 'invalid'; remoteId: string | null;
    differentFields: Array<'name' | 'description' | 'format' | 'mimetype' | 'url'> }> };
  csv: { requested: boolean; status: typeof CKAN_CSV_STATES[number]; observedAt: string | null; httpStatus: number | null; bytes: number | null; sha256: string | null };
  scope: { observationOnly: true; remoteWrites: false; approvalsGranted: false; attemptsChanged: false; source: 'saved-snapshot-before-network';
    csvAccess: 'unauthenticated-get-no-redirect'; resourceByteScope: 'csv-only-if-requested'; downloadOrigins: 'configured-origin-allowlist' };
};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && Object.keys(v).every(k => names.includes(k));
const sha = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const count = (v: unknown, max = Number.MAX_SAFE_INTEGER): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max;
const at = (v: unknown): v is string => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));
const nullable = (v: unknown, guard: (v: unknown) => boolean) => v === null || guard(v);
const http = (v: unknown) => v === null || count(v, 599) && v >= 100;
const id = (v: unknown): v is string => typeof v === 'string' && !!v.trim() && v.length <= 2000 && !/[\u0000-\u001f\u007f]/.test(v);
export function ckanObservationUrl(v: unknown): v is string {
  if (!id(v) || /\s/.test(v)) return false;
  try { const u = new URL(v); return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password && !u.search && !u.hash; } catch { return false; }
}
export function ckanObservationContent(value: CkanObservation) { const { revision: _r, observedAt: _o, ...content } = value; return JSON.stringify(content); }
export function isCkanObservation(value: unknown): value is CkanObservation {
  if (!object(value) || !exact(value, ['schemaVersion', 'jobId', 'observedAt', 'revision', 'target', 'portalTarget', 'packageName', 'status', 'httpStatus', 'responseSha256', 'downloadPolicy', 'source', 'package', 'resources', 'links', 'csv', 'scope', ...(value.recordTarget === undefined ? [] : ['recordTarget'])])
    || value.schemaVersion !== CKAN_OBSERVATION_VERSION || typeof value.jobId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value.jobId)
    || !at(value.observedAt) || !sha(value.revision) || !nullable(value.target, ckanObservationUrl) || !nullable(value.portalTarget, isPortalTargetBinding)
    || (value.recordTarget === undefined ? value.packageName !== 'sodpub-' + value.jobId : !isPortalRecordBinding(value.recordTarget) || value.recordTarget.jobId !== value.jobId || value.recordTarget.kind !== 'ckan' || value.recordTarget.recordId !== value.packageName)
    || !['not-configured', 'available', 'not-found', 'unauthorized', 'unavailable', 'invalid-response'].includes(String(value.status)) || !http(value.httpStatus) || !nullable(value.responseSha256, sha)
    || !['valid', 'invalid', 'not-evaluated'].includes(String(value.downloadPolicy))) return false;
  const source = value.source;
  if (source !== null && (!object(source) || !exact(source, ['capturedAt', 'draftSha256', 'projectionSha256', 'inventorySha256', 'files']) || !at(source.capturedAt)
    || ![source.draftSha256, source.projectionSha256, source.inventorySha256].every(sha) || !Array.isArray(source.files) || source.files.length !== CKAN_OBSERVATION_PATHS.length
    || !source.files.every((f, i) => object(f) && exact(f, ['path', 'bytes', 'sha256']) && f.path === CKAN_OBSERVATION_PATHS[i] && count(f.bytes, CKAN_OBSERVATION_LIMITS.csvBytes) && sha(f.sha256))
    || source.files.reduce((sum: number, f) => sum + (f as { bytes: number }).bytes, 0) > CKAN_OBSERVATION_LIMITS.sourceBytes)) return false;
  const p = value.package;
  if (p !== null && (!object(p) || !exact(p, ['remoteId', 'binding', 'fields', 'ignoredExtras', 'otherResources']) || !id(p.remoteId)
    || !['matched', 'different', 'unavailable'].includes(String(p.binding)) || !count(p.ignoredExtras, CKAN_OBSERVATION_LIMITS.extras) || !count(p.otherResources, CKAN_OBSERVATION_LIMITS.resources)
    || !Array.isArray(p.fields) || p.fields.length !== CKAN_OBSERVATION_FIELDS.length || !p.fields.every((f, i) => object(f) && exact(f, ['field', 'status'])
      && f.field === CKAN_OBSERVATION_FIELDS[i] && ['matched', 'different', 'unavailable'].includes(String(f.status))))) return false;
  const resources = value.resources;
  if (!Array.isArray(resources) || ![0, CKAN_OBSERVATION_PATHS.length].includes(resources.length) || !resources.every((r, i) => object(r)
    && exact(r, ['path', 'binding', 'remoteId', 'metadata', 'differentFields', 'urlState', 'url']) && r.path === CKAN_OBSERVATION_PATHS[i]
    && ['matched', 'missing', 'ambiguous', 'invalid'].includes(String(r.binding)) && nullable(r.remoteId, id)
    && ['matched', 'different', 'unavailable'].includes(String(r.metadata)) && Array.isArray(r.differentFields) && r.differentFields.length <= 4 && new Set(r.differentFields).size === r.differentFields.length
    && r.differentFields.every(v => ['name', 'description', 'format', 'mimetype'].includes(String(v)))
    && (r.metadata === 'different' ? r.differentFields.length > 0 : r.differentFields.length === 0)
    && ['permitted', 'origin-not-permitted', 'missing', 'invalid'].includes(String(r.urlState)) && nullable(r.url, ckanObservationUrl)
    && (r.urlState === 'permitted' || r.urlState === 'origin-not-permitted' ? r.url !== null : r.url === null)
    && (r.binding === 'matched' ? r.remoteId !== null : r.remoteId === null && r.metadata === 'unavailable' && r.urlState === 'missing'))) return false;
  const csv = value.csv;
  const links = value.links;
  if (links !== null && (!object(links) || !exact(links, ['unselected', 'entries']) || !count(links.unselected, CKAN_OBSERVATION_LIMITS.resources)
    || !Array.isArray(links.entries) || links.entries.length > 5 || new Set(links.entries.map(e => e?.distributionId)).size !== links.entries.length
    || !links.entries.every(e => object(e) && exact(e, ['distributionId', 'status', 'remoteId', 'differentFields'])
      && typeof e.distributionId === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(e.distributionId)
      && ['matched', 'different', 'missing', 'ambiguous', 'invalid'].includes(String(e.status)) && nullable(e.remoteId, id)
      && Array.isArray(e.differentFields) && e.differentFields.length <= 5 && new Set(e.differentFields).size === e.differentFields.length
      && e.differentFields.every(f => ['name', 'description', 'format', 'mimetype', 'url'].includes(String(f)))
      && (e.status === 'matched' || e.status === 'different' ? e.remoteId !== null : e.remoteId === null)
      && (e.status === 'different' ? e.differentFields.length > 0 : e.differentFields.length === 0)))) return false;
  if (links !== null && (source === null || value.status !== 'available') || source !== null && value.status === 'available' && links === null) return false;
  if (!object(csv) || !exact(csv, ['requested', 'status', 'observedAt', 'httpStatus', 'bytes', 'sha256']) || typeof csv.requested !== 'boolean'
    || !CKAN_CSV_STATES.includes(csv.status as CkanObservation['csv']['status']) || !nullable(csv.observedAt, at) || !http(csv.httpStatus)
    || !nullable(csv.bytes, v => count(v, CKAN_OBSERVATION_LIMITS.csvBytes)) || !nullable(csv.sha256, sha) || (csv.bytes === null) !== (csv.sha256 === null)
    || csv.requested === (csv.status === 'not-requested')) return false;
  if (csv.status === 'matched' && (value.downloadPolicy !== 'valid' || !object(source) || !object(p) || p.binding !== 'matched' || csv.httpStatus !== 200 || !at(csv.observedAt)
    || !Array.isArray(source.files) || !object(source.files[0]) || csv.bytes !== source.files[0].bytes || csv.sha256 !== source.files[0].sha256
    || !resources[0] || resources[0].binding !== 'matched' || resources[0].urlState !== 'permitted')) return false;
  if (value.status !== 'available' && (p !== null || resources.length !== 0) || p !== null && resources.length !== CKAN_OBSERVATION_PATHS.length
    || value.status === 'available' && p === null || value.status === 'not-configured' && value.target !== null) return false;
  if (value.status === 'not-configured' ? value.downloadPolicy !== 'not-evaluated' || value.httpStatus !== null || value.responseSha256 !== null || source !== null
    : value.target === null || value.downloadPolicy === 'not-evaluated') return false;
  if (value.status === 'available' && (!count(value.httpStatus, 299) || value.httpStatus < 200 || !sha(value.responseSha256))) return false;
  if (object(p) && p.binding === 'matched') {
    const fieldStates = p.fields;
    if (source === null || !Array.isArray(fieldStates) || !['name', 'sodpub_job_id', 'owner_org'].every(field => fieldStates.some(f => object(f) && f.field === field && f.status === 'matched'))) return false;
  }
  if (source === null && (object(p) && Array.isArray(p.fields) && p.fields.some(f => object(f) && f.status !== 'unavailable') || resources.some(r => r.metadata !== 'unavailable'))) return false;
  if (value.downloadPolicy !== 'valid' && resources.some(r => r.urlState === 'permitted')) return false;
  const attempted = ['matched', 'different', 'unavailable'].includes(String(csv.status));
  if (attempted ? !at(csv.observedAt) : csv.observedAt !== null || csv.httpStatus !== null || csv.bytes !== null || csv.sha256 !== null) return false;
  const scope = value.scope;
  return object(scope) && exact(scope, ['observationOnly', 'remoteWrites', 'approvalsGranted', 'attemptsChanged', 'source', 'csvAccess', 'resourceByteScope', 'downloadOrigins'])
    && scope.observationOnly === true && scope.remoteWrites === false && scope.approvalsGranted === false && scope.attemptsChanged === false && scope.source === 'saved-snapshot-before-network'
    && scope.csvAccess === 'unauthenticated-get-no-redirect' && scope.resourceByteScope === 'csv-only-if-requested' && scope.downloadOrigins === 'configured-origin-allowlist';
}
import { isPortalTargetBinding, type PortalTargetBinding } from './portalTargets.js';
