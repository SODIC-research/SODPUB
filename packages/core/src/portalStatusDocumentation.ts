import { PORTAL_STATUS_VERSION as version, PORTAL_STATUS_LIMITS as limits, PORTAL_STATUS_MESSAGES, PORTAL_STATUS_ISSUES } from './portalStatus.js';
const sha = { type: 'string', pattern: '^[a-f0-9]{64}$' }, date = { type: 'string', format: 'date-time' };
const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const nullable = (v: Record<string, unknown>) => ({ oneOf: [{ type: 'null' }, v] });
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const states = { enum: ['up', 'down', 'degraded', 'disabled', 'unknown'] };
const http = nullable({ type: 'integer', minimum: 100, maximum: 599 }), message = { enum: [...PORTAL_STATUS_MESSAGES] };
const common = { id: { type: 'string', format: 'uuid' }, serviceId: sha, message, httpStatus: http };
export const portalStatusSchemas = {
  PortalStatusSample: object({ status: states, message, httpStatus: http, method: { enum: ['ckan_status', 'piveau_catalogue'] }, checkedAt: date,
    durationMs: { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER } }),
  PortalStatusTarget: { ...object({ identitySha256: sha, profileId: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,79}$' }, label: { type: 'string', minLength: 1, maxLength: 200 },
    kind: { enum: ['ckan', 'piveau'] }, configurationSha256: sha, registeredAt: nullable(date), current: nullable({ type: 'boolean' }), complete: { type: 'boolean' }, observation: nullable(ref('PortalStatusSample')) }),
    description: 'Exact original configuration identity, without endpoint/credential/organization contents. current refers to the last catalog read, null if unreadable/not read. Retired configurations have no current observation. A null registeredAt is a current configuration refused by identity capacity; it is not probed. Completeness is configuration presence, not provider permission. Identity is SHA-256 of JSON [schemaVersion, profileId, kind, configurationSha256].' },
  PortalStatusEvent: object({ ...common, instanceId: { type: 'string', format: 'uuid' }, at: date, level: { enum: ['info', 'warning', 'error'] }, status: states }),
  PortalStatusAlert: object({ ...common, status: { enum: ['down', 'degraded'] }, openedAt: date, lastSeenAt: date }),
  PortalStatusObservation: { ...object({ schemaVersion: { const: version }, observedAt: date, revision: sha, enabled: { type: 'boolean' }, running: { type: 'boolean' }, sampledAt: nullable(date),
    catalog: object({ status: { enum: ['not-read', 'ok', 'unavailable'] }, revision: nullable(sha), readAt: nullable(date) }),
    persistence: object({ status: { enum: ['not-read', 'ok', 'error'] }, lastSavedAt: nullable(date) }), issue: nullable({ enum: [...PORTAL_STATUS_ISSUES] }),
    intervalMs: { const: limits.intervalMs }, staleAfterMs: { const: limits.staleAfterMs }, retainedCount: { type: 'integer', minimum: 0, maximum: limits.identities },
    targets: { type: 'array', maxItems: limits.identities + limits.current, items: ref('PortalStatusTarget') }, events: { type: 'array', maxItems: limits.events, items: ref('PortalStatusEvent') },
    alerts: { type: 'array', maxItems: limits.identities, items: ref('PortalStatusAlert') },
    scope: object({ legacyDefaultsIncluded: { const: false }, credentialsIncluded: { const: false }, writePermissionsVerified: { const: false }, publishedDataVerified: { const: false }, secretValueChangesIdentified: { const: false } }) }),
    description: 'Opt-in named-profile liveness monitor, distinct from default service probes. GET reads only in-memory observations and retained state, never config or remote providers. Disabled means configuration/history not read, not healthy. Operator/steward/admin POST triggers or joins one rate-limited cycle. CKAN unauthenticated status_show GET (64 KiB), piveau authenticated catalogue HEAD; no redirects/retry/publish. 4-second per-probe timeout with actual transport settlement before reuse/shutdown; concurrency 4, background 30 seconds after completion, manual minimum 5 seconds. Two failures open a version-bound alert; only success of the same version closes it. Old unresolved incidents survive changed/removed configurations. Identity registry is append-only to 64 versions / 1 MiB; no partial new batch or automatic pruning/reset. Invalid/missing identity or history blocks checks, preserving original files. Events limited to 100. Response <=256 KiB; revision hashes exact JSON without observedAt and revision, in declared output order. Per-sample checkedAt, not response time, determines freshness. Credential value changes are not fingerprinted. No functional/provider/browser verification claimed.' }
};
