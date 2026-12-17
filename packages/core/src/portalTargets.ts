export const PORTAL_TARGETS_VERSION = 'sodpub-portal-targets-1' as const;
export const PORTAL_TARGET_LIMITS = { profiles: 16, configBytes: 64 * 1024, changes: 50, stateBytes: 1024 * 1024, responseBytes: 256 * 1024, visibleChanges: 5, licenseMappings: 8, origins: 16 } as const;
export type PortalKind = 'ckan' | 'piveau';
export type PortalLicenseMapping = { uri: string; id: string };
export type PortalProfile = { id: string; label: string; kind: PortalKind; target: string | null; ownerOrg: string | null; catalogue: string | null;
  licenseMappings: PortalLicenseMapping[]; downloadOrigins: string[]; credentialReferenceSha256: string; keyConfigured: boolean; complete: boolean; configurationSha256: string; source: 'environment' | 'operator-file' };
export type PortalChoice = { profileId: string; configurationSha256: string };
export type PortalTargetBinding = PortalChoice & { selectionRevision: string; label: string };
export type PortalTargetChange = { changeId: string; expectedRevision: string; catalogRevision: string; kind: PortalKind; profileId: string; configurationSha256: string; actor: string; rationale: string; confirmed: true };
export type PortalTargetChangeSummary = { changeId: string; at: string; kind: PortalKind; profileId: string; configurationSha256: string; label: string; target: string | null; actor: string; rationale: string; requestSha256: string };
export type PortalTargetsObservation = { schemaVersion: typeof PORTAL_TARGETS_VERSION; jobId: string; observedAt: string; revision: string;
  catalogRevision: string; profiles: PortalProfile[]; selectionRevision: string; choices: Record<PortalKind, PortalChoice | null>;
  changes: number; recent: PortalTargetChangeSummary[]; result: { changeId: string; requestSha256: string; reused: boolean; auditRecorded: boolean | null } | null;
  scope: { portalRequests: false; credentialsIncluded: false; metadataEdited: false; approvalsGranted: false; monitoring: 'default-environment-only' } };
export const portalLegacyId = (kind: PortalKind) => 'legacy-' + kind;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && Object.keys(v).every(k => names.includes(k));
export const portalDigest = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
export const portalId = (v: unknown): v is string => typeof v === 'string' && /^[a-z][a-z0-9-]{0,79}$/.test(v);
const text = (v: unknown, max: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
const kind = (v: unknown): v is PortalKind => v === 'ckan' || v === 'piveau';
export const portalChangeId = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
export function portalHttpUrl(v: unknown): v is string {
  if (!text(v, 2000) || /\s/.test(v)) return false;
  try { const u = new URL(v); return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password && !u.search && !u.hash; } catch { return false; }
}
export function portalLicenseUri(v: unknown): v is string {
  if (!text(v, 2000) || /\s/.test(v)) return false;
  try { const u = new URL(v); return ['http:', 'https:', 'urn:'].includes(u.protocol) && !u.username && !u.password; } catch { return false; }
}
const choice = (v: unknown) => v === null || object(v) && exact(v, ['profileId', 'configurationSha256']) && portalId(v.profileId) && portalDigest(v.configurationSha256);
export function isPortalProfile(v: unknown): v is PortalProfile {
  if (!object(v) || !exact(v, ['id', 'label', 'kind', 'target', 'ownerOrg', 'catalogue', 'licenseMappings', 'downloadOrigins', 'credentialReferenceSha256', 'keyConfigured', 'complete', 'configurationSha256', 'source'])
    || !portalId(v.id) || !text(v.label, 200) || !kind(v.kind) || !(v.target === null || portalHttpUrl(v.target))
    || !(v.ownerOrg === null || text(v.ownerOrg, 200)) || !(v.catalogue === null || typeof v.catalogue === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(v.catalogue))
    || !Array.isArray(v.licenseMappings) || v.licenseMappings.length > PORTAL_TARGET_LIMITS.licenseMappings || !v.licenseMappings.every(m => object(m) && exact(m, ['uri', 'id']) && portalLicenseUri(m.uri) && text(m.id, 200))
    || new Set(v.licenseMappings.map(m => m.uri)).size !== v.licenseMappings.length || !Array.isArray(v.downloadOrigins) || v.downloadOrigins.length > PORTAL_TARGET_LIMITS.origins
    || !v.downloadOrigins.every(u => portalHttpUrl(u) && new URL(u).origin === u) || new Set(v.downloadOrigins).size !== v.downloadOrigins.length
    || !portalDigest(v.credentialReferenceSha256) || typeof v.keyConfigured !== 'boolean' || typeof v.complete !== 'boolean' || !portalDigest(v.configurationSha256) || !['environment', 'operator-file'].includes(String(v.source))) return false;
  return (v.kind === 'ckan' ? v.catalogue === null : v.ownerOrg === null && v.licenseMappings.length === 0 && v.downloadOrigins.length === 0)
    && (!v.complete || v.target !== null && v.keyConfigured && (v.kind === 'ckan' ? v.ownerOrg !== null && v.licenseMappings.length > 0 : v.catalogue !== null));
}
export function portalProfileContent(profile: PortalProfile) { const { configurationSha256: _hash, ...content } = profile; return JSON.stringify(content); }
export const portalCatalogContent = (profiles: PortalProfile[]) => JSON.stringify({ schemaVersion: PORTAL_TARGETS_VERSION, profiles });
export function portalTargetChangeContent(v: PortalTargetChange) {
  return JSON.stringify({ changeId: v.changeId, expectedRevision: v.expectedRevision, catalogRevision: v.catalogRevision, kind: v.kind, profileId: v.profileId,
    configurationSha256: v.configurationSha256, actor: v.actor.trim(), rationale: v.rationale.trim(), confirmed: true });
}
export function isPortalTargetChange(v: unknown): v is PortalTargetChange {
  return object(v) && exact(v, ['changeId', 'expectedRevision', 'catalogRevision', 'kind', 'profileId', 'configurationSha256', 'actor', 'rationale', 'confirmed'])
    && portalChangeId(v.changeId) && [v.expectedRevision, v.catalogRevision, v.configurationSha256].every(portalDigest) && kind(v.kind) && portalId(v.profileId)
    && text(v.actor, 200) && text(v.rationale, 2000) && v.confirmed === true;
}
export function isPortalTargetBinding(v: unknown): v is PortalTargetBinding {
  return object(v) && exact(v, ['profileId', 'configurationSha256', 'selectionRevision', 'label']) && portalId(v.profileId)
    && portalDigest(v.configurationSha256) && portalDigest(v.selectionRevision) && text(v.label, 200);
}
export function portalTargetsContent(v: PortalTargetsObservation) { const { revision: _r, observedAt: _o, ...content } = v; return JSON.stringify(content); }
export function isPortalTargetsObservation(v: unknown): v is PortalTargetsObservation {
  if (!object(v) || !exact(v, ['schemaVersion', 'jobId', 'observedAt', 'revision', 'catalogRevision', 'profiles', 'selectionRevision', 'choices', 'changes', 'recent', 'result', 'scope'])
    || v.schemaVersion !== PORTAL_TARGETS_VERSION || !portalChangeId(v.jobId) || typeof v.observedAt !== 'string' || v.observedAt.length > 40 || !Number.isFinite(Date.parse(v.observedAt))
    || ![v.revision, v.catalogRevision, v.selectionRevision].every(portalDigest) || !Array.isArray(v.profiles) || v.profiles.length < 2 || v.profiles.length > PORTAL_TARGET_LIMITS.profiles + 2
    || !v.profiles.every(isPortalProfile) || new Set(v.profiles.map(p => p.id)).size !== v.profiles.length
    || !v.profiles.some(p => p.id === 'legacy-ckan' && p.kind === 'ckan' && p.source === 'environment') || !v.profiles.some(p => p.id === 'legacy-piveau' && p.kind === 'piveau' && p.source === 'environment')
    || !object(v.choices) || !exact(v.choices, ['ckan', 'piveau']) || !choice(v.choices.ckan) || !choice(v.choices.piveau)
    || typeof v.changes !== 'number' || !Number.isInteger(v.changes) || v.changes < 0 || v.changes > PORTAL_TARGET_LIMITS.changes
    || !Array.isArray(v.recent) || v.recent.length !== Math.min(v.changes, PORTAL_TARGET_LIMITS.visibleChanges) || !v.recent.every(r => object(r)
      && exact(r, ['changeId', 'at', 'kind', 'profileId', 'configurationSha256', 'label', 'target', 'actor', 'rationale', 'requestSha256']) && portalChangeId(r.changeId)
      && typeof r.at === 'string' && r.at.length <= 40 && Number.isFinite(Date.parse(r.at)) && kind(r.kind) && portalId(r.profileId)
      && portalDigest(r.configurationSha256) && portalDigest(r.requestSha256) && text(r.label, 200) && (r.target === null || portalHttpUrl(r.target)) && text(r.actor, 200) && text(r.rationale, 2000))
    || new Set(v.recent.map(r => r.changeId)).size !== v.recent.length) return false;
  const result = v.result;
  if (result !== null && (!object(result) || !exact(result, ['changeId', 'requestSha256', 'reused', 'auditRecorded']) || !portalChangeId(result.changeId) || !portalDigest(result.requestSha256)
    || typeof result.reused !== 'boolean' || !(result.auditRecorded === null || typeof result.auditRecorded === 'boolean'))) return false;
  const scope = v.scope;
  return object(scope) && exact(scope, ['portalRequests', 'credentialsIncluded', 'metadataEdited', 'approvalsGranted', 'monitoring']) && scope.portalRequests === false
    && scope.credentialsIncluded === false && scope.metadataEdited === false && scope.approvalsGranted === false && scope.monitoring === 'default-environment-only';
}
