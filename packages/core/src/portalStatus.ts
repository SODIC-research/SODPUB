import { portalChangeId, portalDigest, portalId, type PortalKind } from './portalTargets.js';

export const PORTAL_STATUS_VERSION = 'sodpub-portal-status-1' as const;
export const PORTAL_STATUS_LIMITS = { identities: 64, current: 16, events: 100, responseBytes: 256 * 1024, registryBytes: 1024 * 1024,
  intervalMs: 30_000, staleAfterMs: 60_000, timeoutMs: 4_000, concurrency: 4, ckanBytes: 64 * 1024 } as const;
export const PORTAL_STATUS_MESSAGES = ['ckan_responded', 'piveau_catalogue_responded', 'no_probe', 'incomplete_configuration',
  'invalid_configuration', 'connection_failed', 'timeout', 'access_denied', 'resource_missing', 'http_error', 'invalid_response'] as const;
export const PORTAL_STATUS_ISSUES = ['configuration-unavailable', 'identity-history-unavailable', 'status-history-unavailable', 'identity-capacity', 'monitor-stopping'] as const;
export type PortalStatusState = 'up' | 'down' | 'degraded' | 'disabled' | 'unknown';
export type PortalStatusSample = { status: PortalStatusState; message: typeof PORTAL_STATUS_MESSAGES[number]; httpStatus: number | null;
  method: 'ckan_status' | 'piveau_catalogue'; checkedAt: string; durationMs: number };
export type PortalStatusTarget = { identitySha256: string; profileId: string; kind: PortalKind; label: string; configurationSha256: string;
  registeredAt: string | null; current: boolean | null; complete: boolean; observation: PortalStatusSample | null };
export type PortalStatusEvent = { id: string; instanceId: string; at: string; serviceId: string; level: 'info' | 'warning' | 'error';
  status: PortalStatusState; message: typeof PORTAL_STATUS_MESSAGES[number]; httpStatus: number | null };
export type PortalStatusAlert = { id: string; serviceId: string; status: 'down' | 'degraded'; message: typeof PORTAL_STATUS_MESSAGES[number];
  httpStatus: number | null; openedAt: string; lastSeenAt: string };
export type PortalStatusObservation = { schemaVersion: typeof PORTAL_STATUS_VERSION; observedAt: string; revision: string; enabled: boolean; running: boolean;
  sampledAt: string | null; catalog: { status: 'not-read' | 'ok' | 'unavailable'; revision: string | null; readAt: string | null };
  persistence: { status: 'not-read' | 'ok' | 'error'; lastSavedAt: string | null }; issue: typeof PORTAL_STATUS_ISSUES[number] | null;
  intervalMs: typeof PORTAL_STATUS_LIMITS.intervalMs; staleAfterMs: typeof PORTAL_STATUS_LIMITS.staleAfterMs; retainedCount: number;
  targets: PortalStatusTarget[]; events: PortalStatusEvent[]; alerts: PortalStatusAlert[];
  scope: { legacyDefaultsIncluded: false; credentialsIncluded: false; writePermissionsVerified: false; publishedDataVerified: false; secretValueChangesIdentified: false } };
export const portalStatusIdentityContent = (v: { id: string; kind: PortalKind; configurationSha256: string }) =>
  JSON.stringify([PORTAL_STATUS_VERSION, v.id, v.kind, v.configurationSha256]);
export function portalStatusContent(v: PortalStatusObservation) { const { observedAt: _at, revision: _revision, ...content } = v; return JSON.stringify(content); }
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && Object.keys(v).every(k => names.includes(k));
const date = (v: unknown): v is string => typeof v === 'string' && v.length <= 30 && Number.isFinite(Date.parse(v));
const nullableDate = (v: unknown) => v === null || date(v);
const integer = (v: unknown, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;
const states = ['up', 'down', 'degraded', 'disabled', 'unknown'];
const http = (v: unknown) => v === null || integer(v, 599) && Number(v) >= 100;
const message = (v: unknown) => typeof v === 'string' && (PORTAL_STATUS_MESSAGES as readonly string[]).includes(v);
const sample = (v: unknown): v is PortalStatusSample => object(v) && exact(v, ['status', 'message', 'httpStatus', 'method', 'checkedAt', 'durationMs'])
  && states.includes(String(v.status)) && message(v.message) && http(v.httpStatus) && ['ckan_status', 'piveau_catalogue'].includes(String(v.method))
  && date(v.checkedAt) && integer(v.durationMs, Number.MAX_SAFE_INTEGER);
export function isPortalStatusObservation(v: unknown): v is PortalStatusObservation {
  if (!object(v) || !exact(v, ['schemaVersion', 'observedAt', 'revision', 'enabled', 'running', 'sampledAt', 'catalog', 'persistence', 'issue', 'intervalMs',
    'staleAfterMs', 'retainedCount', 'targets', 'events', 'alerts', 'scope']) || v.schemaVersion !== PORTAL_STATUS_VERSION || !date(v.observedAt) || !portalDigest(v.revision)
    || typeof v.enabled !== 'boolean' || typeof v.running !== 'boolean' || !nullableDate(v.sampledAt) || v.intervalMs !== PORTAL_STATUS_LIMITS.intervalMs
    || v.staleAfterMs !== PORTAL_STATUS_LIMITS.staleAfterMs || !integer(v.retainedCount, PORTAL_STATUS_LIMITS.identities)
    || !(v.issue === null || typeof v.issue === 'string' && (PORTAL_STATUS_ISSUES as readonly string[]).includes(v.issue))
    || !object(v.catalog) || !exact(v.catalog, ['status', 'revision', 'readAt']) || !['not-read', 'ok', 'unavailable'].includes(String(v.catalog.status))
    || !(v.catalog.revision === null || portalDigest(v.catalog.revision)) || !nullableDate(v.catalog.readAt)
    || (v.catalog.status === 'ok' ? v.catalog.revision === null || v.catalog.readAt === null : v.catalog.revision !== null)
    || (v.catalog.status === 'not-read' ? v.catalog.readAt !== null : v.catalog.readAt === null)
    || !object(v.persistence) || !exact(v.persistence, ['status', 'lastSavedAt']) || !['not-read', 'ok', 'error'].includes(String(v.persistence.status))
    || !nullableDate(v.persistence.lastSavedAt) || !Array.isArray(v.targets) || v.targets.length > PORTAL_STATUS_LIMITS.identities + PORTAL_STATUS_LIMITS.current
    || !Array.isArray(v.events) || v.events.length > PORTAL_STATUS_LIMITS.events || !Array.isArray(v.alerts) || v.alerts.length > PORTAL_STATUS_LIMITS.identities) return false;
  const identities = new Set<string>(), retained = new Set<string>(), currentIds = new Set<string>();
  for (const t of v.targets) {
    if (!object(t) || !exact(t, ['identitySha256', 'profileId', 'kind', 'label', 'configurationSha256', 'registeredAt', 'current', 'complete', 'observation'])
      || !portalDigest(t.identitySha256) || identities.has(t.identitySha256) || !portalId(t.profileId) || t.profileId.startsWith('legacy-') || !['ckan', 'piveau'].includes(String(t.kind))
      || typeof t.label !== 'string' || !t.label.trim() || t.label.length > 200 || /[\u0000-\u001f\u007f]/.test(t.label)
      || !portalDigest(t.configurationSha256) || !nullableDate(t.registeredAt) || !(t.current === null || typeof t.current === 'boolean') || typeof t.complete !== 'boolean'
      || !(t.observation === null || sample(t.observation)) || (v.catalog.status === 'ok' ? t.current === null : t.current !== null)
      || t.registeredAt === null && (t.current !== true || t.observation !== null) || t.current === false && t.observation !== null
      || t.observation !== null && t.observation.method !== (t.kind === 'ckan' ? 'ckan_status' : 'piveau_catalogue')) return false;
    identities.add(t.identitySha256); if (t.registeredAt !== null) retained.add(t.identitySha256);
    if (t.current === true) { if (currentIds.has(t.profileId)) return false; currentIds.add(t.profileId); }
  }
  if (retained.size !== v.retainedCount || currentIds.size > PORTAL_STATUS_LIMITS.current) return false;
  const eventIds = new Set<string>(), alertTargets = new Set<string>();
  for (const e of v.events) {
    if (!object(e) || !exact(e, ['id', 'instanceId', 'at', 'serviceId', 'level', 'status', 'message', 'httpStatus']) || !portalChangeId(e.id) || eventIds.has(e.id)
      || !portalChangeId(e.instanceId) || !date(e.at) || typeof e.serviceId !== 'string' || !retained.has(e.serviceId) || !['info', 'warning', 'error'].includes(String(e.level))
      || !states.includes(String(e.status)) || !message(e.message) || !http(e.httpStatus)) return false;
    eventIds.add(e.id);
  }
  for (const a of v.alerts) {
    if (!object(a) || !exact(a, ['id', 'serviceId', 'status', 'message', 'httpStatus', 'openedAt', 'lastSeenAt']) || !portalChangeId(a.id)
      || typeof a.serviceId !== 'string' || !retained.has(a.serviceId) || alertTargets.has(a.serviceId) || !['down', 'degraded'].includes(String(a.status))
      || !message(a.message) || !http(a.httpStatus) || !date(a.openedAt) || !date(a.lastSeenAt) || Date.parse(a.openedAt) > Date.parse(a.lastSeenAt)) return false;
    alertTargets.add(a.serviceId);
  }
  if (!object(v.scope) || !exact(v.scope, ['legacyDefaultsIncluded', 'credentialsIncluded', 'writePermissionsVerified', 'publishedDataVerified', 'secretValueChangesIdentified'])
    || Object.values(v.scope).some(value => value !== false)) return false;
  return v.enabled || !v.running && v.sampledAt === null && v.catalog.status === 'not-read' && v.persistence.status === 'not-read' && v.issue === null
    && v.retainedCount === 0 && v.targets.length === 0 && v.events.length === 0 && v.alerts.length === 0;
}
