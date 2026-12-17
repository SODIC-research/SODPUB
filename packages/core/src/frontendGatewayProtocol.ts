import { preservationHash, preservationText, preservationId, type PreservationProof } from './installationPreservationProtocol.js';
import { nativeStartUuid } from './nativeStartProtocol.js';

export const FRONTEND_GATEWAY_LIMITS = { configBytes: 65536, requestBytes: 16384, recordBytes: 16384, generations: 256, statusBytes: 65536,
  activeRequests: 128, bodyBytes: 100 * 1024 * 1024, requestMs: 300000, pollMs: 1000 } as const;
export type GatewayConfig = { schemaVersion: 'sodpub-frontend-gateway-config-1'; gatewayId: string; publicOrigin: string;
  listen: { host: string; port: number }; controlOrigin: string; controlKeyEnv: string; targets: Array<{ id: string; origin: string }> };
export type GatewayHead = { sequence: number; sha256: string };
export type GatewaySelection = { mode: 'maintenance' | 'serving'; targetId: string | null };
export type GatewayChange = { schemaVersion: 'sodpub-frontend-gateway-change-1'; gatewayId: string; configSha256: string; changeId: string; expectedHead: GatewayHead;
  requestedAt: string; actor: string; rationale: string; action: 'maintenance' | 'activate'; targetId: string | null;
  acknowledgements: { exclusiveRoutingControl: true; externalDependenciesReviewed: true } };
export type GatewayRecord = { schemaVersion: 'sodpub-frontend-gateway-record-1'; gatewayId: string; configSha256: string; sequence: number; previous: GatewayHead | null;
  request: PreservationProof | null; admission: PreservationProof | null; changeId: string | null; requestedAt: string; actor: string; rationale: string; selection: GatewaySelection };
export type GatewayStatus = { schemaVersion: 'sodpub-frontend-gateway-status-1'; gatewayId: string; configSha256: string; instanceId: string; startedAt: string; observedAt: string; adoptedAt: string;
  head: GatewayHead; selection: GatewaySelection; acceptingNew: boolean; drained: boolean; stopping: boolean; configuration: 'ok' | 'unavailable';
  active: Array<{ head: GatewayHead; requests: number }>; scope: 'same-process-routing-only-not-upstream-or-external-readiness' };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const integer = (v: unknown, min: number, max: number) => Number.isSafeInteger(v) && Number(v) >= min && Number(v) <= max;
const date = (v: unknown) => preservationText(v, 40) && Number.isFinite(Date.parse(v));
const identity = (v: Record<string, unknown>) => preservationText(v.actor, 200) && v.actor.trim() === v.actor && preservationText(v.rationale, 2000) && v.rationale.trim() === v.rationale;
export function gatewayOrigin(value: unknown): value is string {
  if (!preservationText(value, 2048)) return false;
  try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol) && u.origin === value && !u.username && !u.password && u.pathname === '/' && !u.search && !u.hash; } catch { return false; }
}
export function isGatewayConfig(v: unknown): v is GatewayConfig {
  if (!object(v) || !exact(v, ['schemaVersion', 'gatewayId', 'publicOrigin', 'listen', 'controlOrigin', 'controlKeyEnv', 'targets']) || v.schemaVersion !== 'sodpub-frontend-gateway-config-1'
    || !nativeStartUuid(v.gatewayId) || !gatewayOrigin(v.publicOrigin) || !object(v.listen) || !exact(v.listen, ['host', 'port']) || !preservationText(v.listen.host, 128)
    || !integer(v.listen.port, 1, 65535) || !gatewayOrigin(v.controlOrigin) || !preservationText(v.controlKeyEnv, 128) || !/^SODPUB_[A-Z0-9_]+$/.test(v.controlKeyEnv)
    || !Array.isArray(v.targets) || !v.targets.length || v.targets.length > 16 || !v.targets.every(t => object(t) && exact(t, ['id', 'origin']) && preservationId(t.id) && gatewayOrigin(t.origin))
    || new Set(v.targets.map(t => t.id)).size !== v.targets.length || new Set(v.targets.map(t => t.origin)).size !== v.targets.length) return false;
  const control = new URL(v.controlOrigin);
  const ipv4 = ['127.0.0.1', '0.0.0.0'].includes(v.listen.host), ipv6 = ['::1', '::'].includes(v.listen.host);
  return control.protocol === 'http:' && (ipv4 && control.hostname === '127.0.0.1' || ipv6 && control.hostname === '[::1]') && Number(control.port || 80) === v.listen.port;
}
export function isGatewayHead(v: unknown): v is GatewayHead { return object(v) && exact(v, ['sequence', 'sha256']) && integer(v.sequence, 0, FRONTEND_GATEWAY_LIMITS.generations - 1) && preservationHash(v.sha256); }
export function isGatewaySelection(v: unknown): v is GatewaySelection { return object(v) && exact(v, ['mode', 'targetId'])
  && (v.mode === 'maintenance' && v.targetId === null || v.mode === 'serving' && preservationId(v.targetId)); }
export function isGatewayChange(v: unknown): v is GatewayChange {
  return object(v) && exact(v, ['schemaVersion', 'gatewayId', 'configSha256', 'changeId', 'expectedHead', 'requestedAt', 'actor', 'rationale', 'action', 'targetId', 'acknowledgements'])
    && v.schemaVersion === 'sodpub-frontend-gateway-change-1' && nativeStartUuid(v.gatewayId) && preservationHash(v.configSha256) && nativeStartUuid(v.changeId) && isGatewayHead(v.expectedHead)
    && v.expectedHead.sequence < FRONTEND_GATEWAY_LIMITS.generations - 1 && date(v.requestedAt) && identity(v)
    && (v.action === 'maintenance' && v.targetId === null || v.action === 'activate' && preservationId(v.targetId) && v.expectedHead.sequence < FRONTEND_GATEWAY_LIMITS.generations - 2)
    && object(v.acknowledgements) && exact(v.acknowledgements, ['exclusiveRoutingControl', 'externalDependenciesReviewed']) && Object.values(v.acknowledgements).every(x => x === true);
}
export function gatewayChangeRecord(request: GatewayChange, proof: PreservationProof, admission: PreservationProof | null = null): GatewayRecord {
  return { schemaVersion: 'sodpub-frontend-gateway-record-1', gatewayId: request.gatewayId, configSha256: request.configSha256, sequence: request.expectedHead.sequence + 1,
    previous: request.expectedHead, request: { bytes: proof.bytes, sha256: proof.sha256 }, admission, changeId: request.changeId, requestedAt: request.requestedAt, actor: request.actor, rationale: request.rationale,
    selection: { mode: request.action === 'activate' ? 'serving' : 'maintenance', targetId: request.targetId } };
}
export function isGatewayRecord(v: unknown): v is GatewayRecord {
  if (!object(v) || !exact(v, ['schemaVersion', 'gatewayId', 'configSha256', 'sequence', 'previous', 'request', 'admission', 'changeId', 'requestedAt', 'actor', 'rationale', 'selection'])
    || v.schemaVersion !== 'sodpub-frontend-gateway-record-1' || !nativeStartUuid(v.gatewayId) || !preservationHash(v.configSha256) || !integer(v.sequence, 0, FRONTEND_GATEWAY_LIMITS.generations - 1)
    || !date(v.requestedAt) || !identity(v) || !isGatewaySelection(v.selection)) return false;
  const admission = v.admission;
  if (v.selection.mode === 'maintenance' ? admission !== null : !object(admission) || !exact(admission, ['bytes', 'sha256']) || !integer(admission.bytes, 1, FRONTEND_GATEWAY_LIMITS.statusBytes) || !preservationHash(admission.sha256)) return false;
  if (v.sequence === 0) return v.previous === null && v.request === null && v.changeId === null && v.selection.mode === 'maintenance';
  return isGatewayHead(v.previous) && v.previous.sequence === Number(v.sequence) - 1 && nativeStartUuid(v.changeId) && object(v.request) && exact(v.request, ['bytes', 'sha256'])
    && integer(v.request.bytes, 1, FRONTEND_GATEWAY_LIMITS.requestBytes) && preservationHash(v.request.sha256);
}
export function isGatewayStatus(v: unknown): v is GatewayStatus {
  if (!object(v) || !exact(v, ['schemaVersion', 'gatewayId', 'configSha256', 'instanceId', 'startedAt', 'observedAt', 'adoptedAt', 'head', 'selection', 'acceptingNew', 'drained', 'stopping', 'configuration', 'active', 'scope'])
    || v.schemaVersion !== 'sodpub-frontend-gateway-status-1' || !nativeStartUuid(v.gatewayId) || !preservationHash(v.configSha256) || !nativeStartUuid(v.instanceId)
    || !date(v.startedAt) || !date(v.observedAt) || !date(v.adoptedAt) || !isGatewayHead(v.head) || !isGatewaySelection(v.selection)
    || typeof v.acceptingNew !== 'boolean' || typeof v.drained !== 'boolean' || typeof v.stopping !== 'boolean' || !['ok', 'unavailable'].includes(String(v.configuration))
    || !Array.isArray(v.active) || v.active.length > FRONTEND_GATEWAY_LIMITS.activeRequests || !v.active.every(a => object(a) && exact(a, ['head', 'requests']) && isGatewayHead(a.head) && integer(a.requests, 1, FRONTEND_GATEWAY_LIMITS.activeRequests))
    || v.scope !== 'same-process-routing-only-not-upstream-or-external-readiness') return false;
  if (new Set(v.active.map(a => a.head.sha256)).size !== v.active.length || v.active.reduce((n, a) => n + a.requests, 0) > FRONTEND_GATEWAY_LIMITS.activeRequests) return false;
  return v.acceptingNew === (!v.stopping && v.configuration === 'ok' && v.selection.mode === 'serving')
    && v.drained === (!v.stopping && v.configuration === 'ok' && v.selection.mode === 'maintenance' && !v.active.length);
}
