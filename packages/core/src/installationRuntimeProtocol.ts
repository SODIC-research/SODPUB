import { deploymentImageContext, deploymentImageId } from './deploymentImageProtocol.js';
import { preservationHash, preservationId, preservationText } from './installationPreservationProtocol.js';

/** Explicit first-start inputs, not an automatic migration of saved Compose files or a readiness verdict. */
export const INSTALLATION_RUNTIME_LIMITS = { requestBytes: 256 * 1024, metadataBytes: 4 * 1024 * 1024, services: 16,
  environment: 128, mounts: 64, ports: 64, arguments: 128, commandMs: 60000, operationMs: 3600000 } as const;
export type RuntimeMountSource = { kind: 'api-data' } | { kind: 'profile' | 'configuration'; id: string }
  | { kind: 'new-directory'; id: string } | { kind: 'external-volume'; name: string }
  | { kind: 'host-file'; path: string; sha256: string } | { kind: 'host-directory'; path: string };
export type RuntimeMount = { target: string; readOnly: boolean; source: RuntimeMountSource };
export type RuntimeService = { name: string; role: 'api' | 'frontend' | 'worker' | 'monitor' | 'dependency'; imageId: string;
  environment: Record<string, string>; command: string[] | null; entrypoint: string[] | null; user: string | null; workingDirectory: string | null;
  readOnly: boolean; restart: 'no' | 'always' | 'unless-stopped' | 'on-failure'; stopGraceSeconds: number; tmpfsMiB: number;
  mounts: RuntimeMount[]; ports: Array<{ target: number; published: number; hostIp: string; protocol: 'tcp' | 'udp' }>;
  dependsOn: Array<{ service: string; condition: 'service_started' | 'service_healthy' | 'service_completed_successfully' }>;
  healthcheck: { test: string[]; intervalSeconds: number; timeoutSeconds: number; retries: number; startPeriodSeconds: number } | null };
export type InstallationRuntimeRequest = { schemaVersion: 'sodpub-installation-runtime-request-1';
  installation: { directory: string; manifestSha256: string }; dockerContext: string; expectedEngineId: string; projectName: string;
  actor: string; rationale: string; services: RuntimeService[] };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: readonly string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const integer = (v: unknown, min: number, max: number) => Number.isSafeInteger(v) && Number(v) >= min && Number(v) <= max;
const args = (v: unknown): v is string[] => Array.isArray(v) && v.length <= INSTALLATION_RUNTIME_LIMITS.arguments && v.every(x => preservationText(x, 4096, true));
const nullable = (v: unknown, max: number) => v === null || preservationText(v, max);
export const runtimeContainerPath = (v: unknown): v is string => typeof v === 'string' && v.startsWith('/') && v.length <= 512
  && v !== '/' && !v.includes('\\') && !/[\x00-\x20\x7f$]/.test(v) && v.slice(1).split('/').every(x => x !== '' && x !== '.' && x !== '..');
const overlaps = (paths: string[]) => paths.some((a, i) => paths.some((b, j) => i !== j && (a === b || a.startsWith(b + '/'))));
const ip = (v: unknown) => typeof v === 'string' && (v === '::' || v === '::1' || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(v) && v.split('.').every(p => Number(p) <= 255 && String(Number(p)) === p));
const volumeName = (v: unknown): v is string => typeof v === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/.test(v);
function mount(v: unknown): v is RuntimeMount {
  if (!object(v) || !exact(v, ['target', 'readOnly', 'source']) || !runtimeContainerPath(v.target) || typeof v.readOnly !== 'boolean' || !object(v.source)) return false;
  const s = v.source;
  if (s.kind === 'api-data') return exact(s, ['kind']) && !v.readOnly && v.target === '/app/data';
  if (s.kind === 'profile' || s.kind === 'configuration') return exact(s, ['kind', 'id']) && preservationId(s.id) && v.readOnly;
  if (s.kind === 'new-directory') return exact(s, ['kind', 'id']) && preservationId(s.id);
  if (s.kind === 'external-volume') return exact(s, ['kind', 'name']) && volumeName(s.name);
  if (s.kind === 'host-file') return exact(s, ['kind', 'path', 'sha256']) && preservationText(s.path) && preservationHash(s.sha256) && v.readOnly;
  return s.kind === 'host-directory' && exact(s, ['kind', 'path']) && preservationText(s.path);
}
function service(v: unknown): v is RuntimeService {
  if (!object(v) || !exact(v, ['name', 'role', 'imageId', 'environment', 'command', 'entrypoint', 'user', 'workingDirectory', 'readOnly', 'restart',
    'stopGraceSeconds', 'tmpfsMiB', 'mounts', 'ports', 'dependsOn', 'healthcheck']) || !preservationId(v.name)
    || !['api', 'frontend', 'worker', 'monitor', 'dependency'].includes(String(v.role)) || !deploymentImageId(v.imageId)
    || !object(v.environment) || Object.keys(v.environment).length > INSTALLATION_RUNTIME_LIMITS.environment
    || !Object.entries(v.environment).every(([k, value]) => /^[A-Za-z_][A-Za-z0-9_]{0,127}$/.test(k) && preservationText(value, 8192, true))
    || !(v.command === null || args(v.command)) || !(v.entrypoint === null || args(v.entrypoint)) || !nullable(v.user, 128)
    || !(v.workingDirectory === null || runtimeContainerPath(v.workingDirectory)) || typeof v.readOnly !== 'boolean'
    || !['no', 'always', 'unless-stopped', 'on-failure'].includes(String(v.restart)) || !integer(v.stopGraceSeconds, 1, 600)
    || !integer(v.tmpfsMiB, 0, 4096) || !Array.isArray(v.mounts) || v.mounts.length > INSTALLATION_RUNTIME_LIMITS.mounts || !v.mounts.every(mount)
    || overlaps(v.mounts.map(m => m.target)) || Number(v.tmpfsMiB) > 0 && v.mounts.some(m => m.target === '/tmp' || m.target.startsWith('/tmp/') || '/tmp'.startsWith(m.target + '/'))
    || !Array.isArray(v.ports) || v.ports.length > INSTALLATION_RUNTIME_LIMITS.ports || !v.ports.every(p => object(p) && exact(p, ['target', 'published', 'hostIp', 'protocol'])
      && integer(p.target, 1, 65535) && integer(p.published, 1, 65535) && ip(p.hostIp) && (p.protocol === 'tcp' || p.protocol === 'udp'))
    || !Array.isArray(v.dependsOn) || v.dependsOn.length > INSTALLATION_RUNTIME_LIMITS.services || !v.dependsOn.every(d => object(d) && exact(d, ['service', 'condition'])
      && preservationId(d.service) && ['service_started', 'service_healthy', 'service_completed_successfully'].includes(String(d.condition)))
    || new Set(v.dependsOn.map(d => d.service)).size !== v.dependsOn.length) return false;
  const h = v.healthcheck;
  return h === null || object(h) && exact(h, ['test', 'intervalSeconds', 'timeoutSeconds', 'retries', 'startPeriodSeconds']) && args(h.test)
    && h.test.length > 1 && (h.test[0] === 'CMD' || h.test[0] === 'CMD-SHELL' && h.test.length === 2)
    && integer(h.intervalSeconds, 1, 3600) && integer(h.timeoutSeconds, 1, 600) && integer(h.retries, 1, 100) && integer(h.startPeriodSeconds, 0, 3600);
}
export function isInstallationRuntimeRequest(v: unknown): v is InstallationRuntimeRequest {
  if (!object(v) || !exact(v, ['schemaVersion', 'installation', 'dockerContext', 'expectedEngineId', 'projectName', 'actor', 'rationale', 'services'])
    || v.schemaVersion !== 'sodpub-installation-runtime-request-1' || !object(v.installation) || !exact(v.installation, ['directory', 'manifestSha256'])
    || !preservationText(v.installation.directory) || !preservationHash(v.installation.manifestSha256) || !deploymentImageContext(v.dockerContext)
    || !preservationText(v.expectedEngineId, 128) || !preservationId(v.projectName) || !preservationText(v.actor, 200) || v.actor.trim() !== v.actor
    || !preservationText(v.rationale, 2000) || v.rationale.trim() !== v.rationale || !Array.isArray(v.services)
    || v.services.length < 2 || v.services.length > INSTALLATION_RUNTIME_LIMITS.services || !v.services.every(service)) return false;
  const services = v.services as RuntimeService[], names = new Set(services.map(s => s.name));
  if (names.size !== services.length || services.filter(s => s.role === 'api').length !== 1 || services.filter(s => s.role === 'frontend').length !== 1
    || services.filter(s => s.role === 'worker').length > 1 || services.filter(s => s.role === 'monitor').length > 1) return false;
  const published = services.flatMap(s => s.ports);
  if (published.some((a, i) => published.some((b, j) => j !== i && a.protocol === b.protocol && a.published === b.published
    && (a.hostIp === b.hostIp || a.hostIp === '0.0.0.0' && b.hostIp.includes('.') || b.hostIp === '0.0.0.0' && a.hostIp.includes('.') || a.hostIp === '::' || b.hostIp === '::')))) return false;
  const visiting = new Set<string>(), done = new Set<string>();
  const visit = (s: RuntimeService): boolean => {
    if (visiting.has(s.name)) return false; if (done.has(s.name)) return true; visiting.add(s.name);
    for (const d of s.dependsOn) { const target = services.find(x => x.name === d.service); if (!target || !visit(target)) return false; }
    visiting.delete(s.name); done.add(s.name); return true;
  };
  if (!services.every(visit)) return false;
  const api = services.find(s => s.role === 'api')!;
  if (api.name !== 'api' || services.find(s => s.role === 'frontend')!.name !== 'frontend'
    || api.environment.SODPUB_DATA_DIR !== '/app/data' || api.environment.SODPUB_AUTO_APPROVE !== 'false'
    || api.mounts.filter(m => m.target === '/app/data').length !== 1 || !api.readOnly || api.stopGraceSeconds < 5) return false;
  const data = api.mounts.find(m => m.target === '/app/data')!;
  if (data.readOnly || !['api-data', 'new-directory'].includes(data.source.kind)) return false;
  const shutdown = Number(api.environment.SODPUB_SHUTDOWN_TIMEOUT_MS ?? '30000');
  if (!/^\d+$/.test(api.environment.SODPUB_SHUTDOWN_TIMEOUT_MS ?? '30000') || !integer(shutdown, 1000, 300000) || api.stopGraceSeconds * 1000 < shutdown + 5000) return false;
  for (const s of services) for (const m of s.mounts) {
    if (m.source.kind === 'api-data' && s.role !== 'api') return false;
    if (data.source.kind === 'new-directory' && m.source.kind === 'new-directory' && m.source.id === data.source.id && (s !== api || m !== data)) return false;
  }
  return true;
}

/** Compose interpolates values even in JSON; doubling every dollar preserves the explicitly supplied literal. */
export function escapeRuntimeComposeValues(value: unknown): unknown {
  if (typeof value === 'string') return value.replace(/\$/g, '$$$$');
  if (Array.isArray(value)) return value.map(escapeRuntimeComposeValues);
  if (object(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, escapeRuntimeComposeValues(v)]));
  return value;
}
