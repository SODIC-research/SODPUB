import { isPublicRdfSelection } from './publicRdfDistribution.js';
import { portalChangeId, portalDigest, portalHttpUrl, isPortalTargetBinding, type PortalTargetBinding } from './portalTargets.js';
import type { PublicationWorkflowDestination } from './publicationWorkflow.js';
export const PUBLICATION_HANDOFF_VERSION = 'sodpub-publication-handoff-1' as const;
export const PUBLICATION_HANDOFF_LIMITS = { responseBytes: 128 * 1024, sourceBytes: 128 * 1024 * 1024, fileBytes: 64 * 1024 * 1024, deadlineMs: 180_000, concurrent: 2, operations: 100 } as const;
export const PUBLICATION_PAYLOAD_PATHS = ['improved/dataset_improved.csv', 'metadata/csvw-metadata.json', 'metadata/dcat.ttl', 'metadata/dcat-ap-de.ttl',
  'provenance/prov-o.ttl', 'report/report.html', 'metadata-stewardship/publication-metadata-draft.json', 'approval/signoff-ledger.json'] as const;
export type PublicationPayloadPath = typeof PUBLICATION_PAYLOAD_PATHS[number];
export type PublicationHandoffTrackId = 'distribution' | 'ckan' | 'piveau';
export type PublicationHandoffTrack = { id: PublicationHandoffTrackId; state: 'not-read' | 'ready' | 'blocked' | 'unknown'; previewRevision: string | null; reasons: string[];
  destination: null | { mode: 'implicit-environment' | 'explicit-profile'; binding: PortalTargetBinding | null; target: string | null; catalogue: string | null };
  publicUrl: string | null; managedDistribution: 'external' | 'public-verified-retained' | 'public-rdf-verified-retained' | 'missing' | 'unavailable' | 'stale-url' | null };
export type PublicationHandoffOperation = { operationId: string; target: PublicationHandoffTrackId; phase: 'queued' | 'running' | 'succeeded' | 'failed' | 'interrupted' | 'cancelled';
  createdAt: string; updatedAt: string; attemptId: string | null; outcome: 'completed' | 'accepted' | 'rejected' | 'uncertain' | null;
  effects: 'not-started' | 'possible' | null; inspectionRequired: boolean; previewRelation: 'matches' | 'differs' | 'not-assessed';
  publicVerification: 'matched' | 'different' | 'unavailable' | null; publicCsvSha256: string | null; publicCsvBytes: number | null; publicRdf?: { selection: import('./publicRdfDistribution.js').PublicRdfSelection; sha256: string | null; bytes: number | null } };
export type PublicationHandoff = { schemaVersion: typeof PUBLICATION_HANDOFF_VERSION; jobId: string; jobStatus: string; observedAt: string; revision: string;
  state: 'waiting' | 'pending' | 'attention' | 'action-available' | 'blocked' | 'unknown'; reasons: string[]; actions: PublicationWorkflowDestination[];
  source: null | { files: Array<{ path: PublicationPayloadPath; bytes: number; sha256: string }>; unavailable: PublicationPayloadPath[]; notRead: PublicationPayloadPath[]; bytes: number; sha256: string };
  configuration: { state: 'not-read' | 'matched' | 'unavailable' | 'changed'; selectionRevision: string | null; catalogRevision: string | null };
  operations: { state: 'not-read' | 'available' | 'unavailable'; observedAt: string | null; accepting: boolean | null; pending: number; dependencies: number; items: PublicationHandoffOperation[] };
  tracks: PublicationHandoffTrack[];
  scope: { optionalTrack: true; approvalsGranted: false; networkRequests: false; filesWritten: false; sourceRowsIncluded: false;
    fileSnapshot: 'eight-publisher-payload-files-only'; preflight: 'existing-publisher-rules'; queueInputCurrency: 'publisher-preview-only';
    history: 'retained-api-publication-operations-only'; publicVerification: 'historical-journal-only-not-current'; ownership: 'cooperating-source-lock' | 'not-read' } };
export function publicationHandoffContent(v: PublicationHandoff) { const { observedAt: _at, revision: _r, ...content } = v; return JSON.stringify(content); }
export const publicationPayloadContent = (v: NonNullable<PublicationHandoff['source']>) => JSON.stringify({ files: v.files, unavailable: v.unavailable, notRead: v.notRead, bytes: v.bytes });
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const count = (v: unknown, max: number) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max;
const date = (v: unknown) => typeof v === 'string' && v.length <= 30 && Number.isFinite(Date.parse(v));
const codes = (v: unknown): v is string[] => Array.isArray(v) && v.length <= 96 && v.every(s => typeof s === 'string' && /^[a-z0-9][a-z0-9:-]{0,199}$/.test(s)) && new Set(v).size === v.length;
const nullableSha = (v: unknown) => v === null || portalDigest(v);
const path = (v: unknown): v is PublicationPayloadPath => typeof v === 'string' && (PUBLICATION_PAYLOAD_PATHS as readonly string[]).includes(v);
const paths = (v: unknown): v is PublicationPayloadPath[] => Array.isArray(v) && v.length <= PUBLICATION_PAYLOAD_PATHS.length && v.every(path) && new Set(v).size === v.length;
const nullableUrl = (v: unknown) => v === null || portalHttpUrl(v);
export function isPublicationHandoff(v: unknown): v is PublicationHandoff {
  if (!object(v) || !exact(v, ['schemaVersion', 'jobId', 'jobStatus', 'observedAt', 'revision', 'state', 'reasons', 'actions', 'source', 'configuration', 'operations', 'tracks', 'scope'])
    || v.schemaVersion !== PUBLICATION_HANDOFF_VERSION || !portalChangeId(v.jobId) || typeof v.jobStatus !== 'string' || !/^[a-z_]{1,40}$/.test(v.jobStatus) || !date(v.observedAt) || !portalDigest(v.revision)
    || !['waiting', 'pending', 'attention', 'action-available', 'blocked', 'unknown'].includes(String(v.state)) || !codes(v.reasons)
    || !Array.isArray(v.actions) || v.actions.length > 9 || new Set(v.actions).size !== v.actions.length || !v.actions.every(a => ['execution', 'review', 'metadata', 'approvals', 'operations', 'distribution', 'portal-targets', 'ckan', 'piveau'].includes(String(a)))
    || !object(v.configuration) || !exact(v.configuration, ['state', 'selectionRevision', 'catalogRevision']) || !['not-read', 'matched', 'unavailable', 'changed'].includes(String(v.configuration.state))
    || !nullableSha(v.configuration.selectionRevision) || !nullableSha(v.configuration.catalogRevision)
    || (v.configuration.state === 'matched' && (v.configuration.selectionRevision === null || v.configuration.catalogRevision === null))
    || !object(v.operations) || !exact(v.operations, ['state', 'observedAt', 'accepting', 'pending', 'dependencies', 'items'])
    || !['not-read', 'available', 'unavailable'].includes(String(v.operations.state)) || !(v.operations.observedAt === null || date(v.operations.observedAt))
    || !(v.operations.accepting === null || typeof v.operations.accepting === 'boolean') || !count(v.operations.pending, PUBLICATION_HANDOFF_LIMITS.operations) || !count(v.operations.dependencies, 2000)
    || !Array.isArray(v.operations.items) || v.operations.items.length > PUBLICATION_HANDOFF_LIMITS.operations
    || !Array.isArray(v.tracks) || v.tracks.length !== 3 || v.tracks.map(t => object(t) ? t.id : null).join(',') !== 'distribution,ckan,piveau') return false;
  for (const t of v.tracks) {
    if (!object(t) || !exact(t, ['id', 'state', 'previewRevision', 'reasons', 'destination', 'publicUrl', 'managedDistribution'])
      || !['not-read', 'ready', 'blocked', 'unknown'].includes(String(t.state)) || !nullableSha(t.previewRevision) || !codes(t.reasons) || !nullableUrl(t.publicUrl)
      || ![null, 'external', 'public-verified-retained', 'public-rdf-verified-retained', 'missing', 'unavailable', 'stale-url'].includes(t.managedDistribution as null | string)
      || (['ready', 'blocked'].includes(String(t.state)) ? t.previewRevision === null : t.previewRevision !== null)
      || (t.state === 'ready' ? t.reasons.length !== 0 : ['blocked', 'unknown'].includes(String(t.state)) && t.reasons.length === 0)
      || (t.id !== 'piveau' && t.managedDistribution !== null) || (t.id === 'distribution' && t.destination !== null)) return false;
    if (t.destination !== null) {
      const d = t.destination;
      if (!object(d) || !exact(d, ['mode', 'binding', 'target', 'catalogue']) || !['implicit-environment', 'explicit-profile'].includes(String(d.mode))
        || (d.mode === 'explicit-profile' ? !isPortalTargetBinding(d.binding) : d.binding !== null) || !nullableUrl(d.target)
        || !(d.catalogue === null || typeof d.catalogue === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(d.catalogue)) || t.id === 'ckan' && d.catalogue !== null) return false;
    }
    if (t.id !== 'distribution' && ['ready', 'blocked'].includes(String(t.state)) && t.destination === null) return false;
  }
  const ids = new Set<string>();
  for (const o of v.operations.items) {
    if (!object(o) || !exact(o, ['operationId', 'target', 'phase', 'createdAt', 'updatedAt', 'attemptId', 'outcome', 'effects', 'inspectionRequired', 'previewRelation', 'publicVerification', 'publicCsvSha256', 'publicCsvBytes', ...(o.publicRdf !== undefined ? ['publicRdf'] : [])])
      || !portalChangeId(o.operationId) || ids.has(o.operationId) || !['distribution', 'ckan', 'piveau'].includes(String(o.target)) || !['queued', 'running', 'succeeded', 'failed', 'interrupted', 'cancelled'].includes(String(o.phase))
      || !date(o.createdAt) || !date(o.updatedAt) || !(o.attemptId === null || portalChangeId(o.attemptId)) || ![null, 'completed', 'accepted', 'rejected', 'uncertain'].includes(o.outcome as null | string)
      || ![null, 'not-started', 'possible'].includes(o.effects as null | string) || typeof o.inspectionRequired !== 'boolean' || !['matches', 'differs', 'not-assessed'].includes(String(o.previewRelation))
      || ![null, 'matched', 'different', 'unavailable'].includes(o.publicVerification as null | string) || !nullableSha(o.publicCsvSha256)
      || !(o.publicCsvBytes === null || count(o.publicCsvBytes, PUBLICATION_HANDOFF_LIMITS.fileBytes)) || (o.publicCsvSha256 === null) !== (o.publicCsvBytes === null)
      || (o.publicVerification === 'matched' && o.publicCsvSha256 === null && (!object(o.publicRdf) || o.publicRdf.sha256 === null)) || o.target !== 'distribution' && (o.publicVerification !== null || o.publicCsvSha256 !== null)) return false;
    if (o.publicRdf !== undefined && (!object(o.publicRdf) || !exact(o.publicRdf, ['selection', 'sha256', 'bytes']) || !isPublicRdfSelection(o.publicRdf.selection)
      || !nullableSha(o.publicRdf.sha256) || !(o.publicRdf.bytes === null || count(o.publicRdf.bytes, 16 * 1024 * 1024))
      || (o.publicRdf.sha256 === null) !== (o.publicRdf.bytes === null) || o.publicCsvSha256 !== null || o.target !== 'distribution'
      || o.previewRelation !== 'not-assessed' || o.publicVerification === 'matched' && o.publicRdf.sha256 !== o.publicRdf.selection.turtleSha256)) return false;
    const track = v.tracks.find(t => t.id === o.target)!;
    if (o.publicRdf === undefined && (track.previewRevision === null) !== (o.previewRelation === 'not-assessed')) return false;
    ids.add(o.operationId);
  }
  if (v.source !== null) {
    const s = v.source;
    if (!object(s) || !exact(s, ['files', 'unavailable', 'notRead', 'bytes', 'sha256']) || !Array.isArray(s.files) || s.files.length > 8
      || !s.files.every(f => object(f) && exact(f, ['path', 'bytes', 'sha256']) && path(f.path) && count(f.bytes, PUBLICATION_HANDOFF_LIMITS.fileBytes) && portalDigest(f.sha256))
      || !paths(s.unavailable) || !paths(s.notRead) || !count(s.bytes, PUBLICATION_HANDOFF_LIMITS.sourceBytes) || !portalDigest(s.sha256)
      || new Set([...s.files.map(f => f.path), ...s.unavailable, ...s.notRead]).size !== 8
      || s.files.length + s.unavailable.length + s.notRead.length !== 8 || s.files.reduce((n, f) => n + f.bytes, 0) !== s.bytes) return false;
  }
  if (v.state === 'action-available' && (v.jobStatus !== 'completed' || v.source === null || v.configuration.state !== 'matched'
    || v.operations.state !== 'available' || v.operations.accepting !== true || v.operations.pending !== 0 || v.operations.dependencies !== 0
    || !v.tracks.some(t => t.state === 'ready') || v.operations.items.some(o => o.inspectionRequired))) return false;
  if (v.state === 'pending' && (v.operations.state !== 'available' || !v.operations.pending && !v.operations.dependencies)) return false;
  if (v.state === 'attention' && !v.operations.items.some(o => o.inspectionRequired)) return false;
  if (v.source === null && v.tracks.some(t => t.state !== 'not-read')) return false;
  const selectionRevision = v.configuration.selectionRevision;
  if (v.configuration.state === 'matched' && v.tracks.some(t => t.destination?.mode === 'explicit-profile' && t.destination.binding?.selectionRevision !== selectionRevision)) return false;
  const scope = v.scope;
  return object(scope) && exact(scope, ['optionalTrack', 'approvalsGranted', 'networkRequests', 'filesWritten', 'sourceRowsIncluded', 'fileSnapshot', 'preflight', 'queueInputCurrency', 'history', 'publicVerification', 'ownership'])
    && scope.optionalTrack === true && [scope.approvalsGranted, scope.networkRequests, scope.filesWritten, scope.sourceRowsIncluded].every(x => x === false)
    && scope.fileSnapshot === 'eight-publisher-payload-files-only' && scope.preflight === 'existing-publisher-rules' && scope.queueInputCurrency === 'publisher-preview-only'
    && scope.history === 'retained-api-publication-operations-only' && scope.publicVerification === 'historical-journal-only-not-current'
    && ['cooperating-source-lock', 'not-read'].includes(String(scope.ownership)) && (v.source === null) === (scope.ownership === 'not-read');
}
