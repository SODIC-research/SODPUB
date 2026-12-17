import path from 'node:path';
import { lstat, mkdir } from 'node:fs/promises';
import { PORTAL_STATUS_VERSION as version, PORTAL_STATUS_LIMITS as limits, PORTAL_STATUS_MESSAGES, isPortalProfile, portalProfileContent, portalStatusIdentityContent,
  portalStatusContent, isPortalStatusObservation, type PortalProfile, type PortalStatusObservation, type PortalStatusTarget,
  type PortalStatusSample, type PortalStatusEvent, type PortalStatusAlert } from '@sodpub/core';
import { archiveDigest as digest, readArchiveJson, requireArchiveDirectory } from './archivalFiles.js';
import { writeDurableJson } from './durableJson.js';
import { capturePortalCatalog } from './portalTargets.js';
import { createServiceMonitor, type ServiceProbe, type ProbeResult } from './serviceStatus.js';

type Entry = Awaited<ReturnType<typeof capturePortalCatalog>>['entries'][number];
type Identity = { identitySha256: string; registeredAt: string; profile: PortalProfile };
type Registry = { schemaVersion: typeof version; entries: Identity[] };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(k => keys.includes(k));
const identity = (p: PortalProfile) => digest(portalStatusIdentityContent(p));
const scope: PortalStatusObservation['scope'] = { legacyDefaultsIncluded: false, credentialsIncluded: false, writePermissionsVerified: false,
  publishedDataVerified: false, secretValueChangesIdentified: false };
const stamp = () => new Date().toISOString();

/** CKAN public status / authenticated piveau catalogue HEAD only. Never publish, retry, follow redirects or retain response prose. */
async function probe(entry: Entry, signal: AbortSignal): Promise<ProbeResult> {
  if (!entry.profile.complete) return { status: 'unknown', message: 'incomplete_configuration' };
  let response: Response | undefined;
  try {
    const ckan = entry.profile.kind === 'ckan';
    const endpoint = ckan ? entry.ckan!.baseUrl + '/api/3/action/status_show'
      : entry.piveau!.baseUrl + '/catalogues/' + encodeURIComponent(entry.piveau!.catalogue);
    response = await fetch(endpoint, { method: ckan ? 'GET' : 'HEAD', redirect: 'error', signal,
      headers: ckan ? { Accept: 'application/json' } : { Accept: 'text/turtle', 'X-API-Key': entry.piveau!.apiKey } });
    const httpStatus = response.status;
    if ([401, 403].includes(httpStatus)) return { status: 'degraded', message: 'access_denied', httpStatus };
    if (httpStatus === 404) return { status: 'degraded', message: 'resource_missing', httpStatus };
    if (httpStatus !== 200) return { status: httpStatus >= 500 ? 'down' : 'degraded', message: 'http_error', httpStatus };
    if (!ckan) return response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() === 'text/turtle'
      ? { status: 'up', message: 'piveau_catalogue_responded', httpStatus } : { status: 'degraded', message: 'invalid_response', httpStatus };
    const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if (type !== 'application/json' || !response.body) return { status: 'degraded', message: 'invalid_response', httpStatus };
    const reader = response.body.getReader(), chunks: Uint8Array[] = []; let bytes = 0;
    try {
      for (;;) {
        signal.throwIfAborted(); const part = await reader.read(); if (part.done) break;
        bytes += part.value.length; if (bytes > limits.ckanBytes) { await reader.cancel(); return { status: 'degraded', message: 'invalid_response', httpStatus }; }
        chunks.push(part.value);
      }
    } finally { reader.releaseLock(); }
    let value: unknown;
    try { value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))); }
    catch { return { status: 'degraded', message: 'invalid_response', httpStatus }; }
    return object(value) && value.success === true && object(value.result) ? { status: 'up', message: 'ckan_responded', httpStatus }
      : { status: 'degraded', message: 'invalid_response', httpStatus };
  } catch { return { status: 'down', message: signal.aborted ? 'timeout' : 'connection_failed' }; }
  finally { await response?.body?.cancel().catch(() => undefined); }
}

export function disabledPortalStatus(): PortalStatusObservation {
  const value: PortalStatusObservation = { schemaVersion: version, observedAt: stamp(), revision: '', enabled: false, running: false, sampledAt: null,
    catalog: { status: 'not-read', revision: null, readAt: null }, persistence: { status: 'not-read', lastSavedAt: null }, issue: null,
    intervalMs: limits.intervalMs, staleAfterMs: limits.staleAfterMs, retainedCount: 0, targets: [], events: [], alerts: [], scope: { ...scope } };
  value.revision = digest(portalStatusContent(value)); return value;
}

/** Construct only after explicit operator opt-in. All files remain inside the API-owned data namespace. */
export function createPortalStatusMonitor(dataDir: string) {
  const directory = path.join(dataDir, '.monitoring'), registryFile = path.join(directory, 'portal-target-identities.json'), historyFile = path.join(directory, 'portal-target-status.json');
  let registry: Registry = { schemaVersion: version, entries: [] }, engine: ReturnType<typeof createServiceMonitor> | undefined;
  const probes: ServiceProbe[] = []; let active = new Map<string, Entry>(), current: PortalProfile[] = [];
  let catalog: PortalStatusObservation['catalog'] = { status: 'not-read', revision: null, readAt: null }, issue: PortalStatusObservation['issue'] = null;
  let blocked = false, stopping = false, background = false, lastCycle = -Infinity, sampledAt: string | null = null;
  let cycle: Promise<void> | undefined, timer: ReturnType<typeof setTimeout> | undefined;
  const appendProbe = (entry: Identity) => probes.push({ id: entry.identitySha256, method: entry.profile.kind === 'ckan' ? 'ckan_status' : 'piveau_catalogue',
    async run(signal) { const target = active.get(entry.identitySha256); return target ? probe(target, signal) : { status: 'unknown', message: 'no_probe' }; } });
  const ready = (async () => {
    try {
      await mkdir(directory, { recursive: true }); await requireArchiveDirectory(directory);
      let missing = false;
      try {
        if ((await lstat(registryFile)).nlink !== 1) throw new Error();
        const value = (await readArchiveJson(registryFile, limits.registryBytes)).value;
        if (!object(value) || !exact(value, ['schemaVersion', 'entries']) || value.schemaVersion !== version || !Array.isArray(value.entries) || value.entries.length > limits.identities) throw new Error();
        const seen = new Set<string>();
        for (const e of value.entries) {
          if (!object(e) || !exact(e, ['identitySha256', 'registeredAt', 'profile']) || !isPortalProfile(e.profile) || e.profile.source !== 'operator-file' || e.profile.id.startsWith('legacy-')
            || e.profile.configurationSha256 !== digest(portalProfileContent(e.profile)) || e.identitySha256 !== identity(e.profile) || seen.has(String(e.identitySha256))
            || typeof e.registeredAt !== 'string' || e.registeredAt.length > 30 || !Number.isFinite(Date.parse(e.registeredAt))) throw new Error();
          seen.add(String(e.identitySha256));
        }
        registry = value as Registry;
      } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') missing = true; else throw error; }
      // A lost identity table cannot relabel or reset an existing incident history.
      if (missing) { try { await lstat(historyFile); throw new Error('Missing identity table'); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; } }
      registry.entries.forEach(appendProbe);
    } catch { blocked = true; issue = 'identity-history-unavailable'; return; }
    try {
      engine = createServiceMonitor(probes, { historyFile, intervalMs: 0, cacheMs: 0, timeoutMs: limits.timeoutMs,
        preserveInvalidHistory: true, historyMessageCodes: PORTAL_STATUS_MESSAGES, concurrency: limits.concurrency, drainTimedOutProbes: true });
      await engine.init(); if ((await engine.readSnapshot()).monitoring.persistence.status === 'error') { blocked = true; issue = 'status-history-unavailable'; }
    } catch { blocked = true; issue = 'status-history-unavailable'; }
  })();
  const run = async () => {
    await ready;
    if (stopping || blocked || !engine) return;
    let captured: Awaited<ReturnType<typeof capturePortalCatalog>>;
    try { captured = await capturePortalCatalog(); }
    catch { catalog = { status: 'unavailable', revision: null, readAt: stamp() }; current = []; issue = 'configuration-unavailable'; return; }
    if (stopping) return;
    catalog = { status: 'ok', revision: captured.revision, readAt: stamp() };
    const entries = captured.entries.filter(e => e.profile.source === 'operator-file'); current = entries.map(e => e.profile);
    const known = new Set(registry.entries.map(e => e.identitySha256));
    const added: Identity[] = entries.filter(e => !known.has(identity(e.profile))).map(e => ({ identitySha256: identity(e.profile), registeredAt: stamp(), profile: e.profile }));
    const next: Registry = { schemaVersion: version, entries: [...registry.entries, ...added] };
    const capacity = next.entries.length > limits.identities || Buffer.byteLength(JSON.stringify(next)) > limits.registryBytes;
    issue = capacity ? 'identity-capacity' : null;
    if (added.length && !capacity) {
      try {
        await requireArchiveDirectory(directory);
        try { const info = await lstat(registryFile); if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1) throw new Error(); }
        catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
        // Persist complete original nonsecret identities before any event can refer to them.
        await writeDurableJson(registryFile, next); registry = next; added.forEach(appendProbe);
      } catch { blocked = true; issue = 'identity-history-unavailable'; return; }
    }
    if (stopping) return;
    const retained = new Set(registry.entries.map(e => e.identitySha256));
    active = new Map(entries.filter(e => retained.has(identity(e.profile))).map(e => [identity(e.profile), e]));
    try {
      const checked = await engine.snapshot(); sampledAt = checked.checkedAt || null;
      if (checked.monitoring.persistence.status === 'error') { blocked = true; issue = 'status-history-unavailable'; }
    } catch { blocked = true; issue = 'status-history-unavailable'; }
    finally { active.clear(); }
  };
  const check = async () => {
    await ready;
    if (!cycle && !stopping && !blocked && Date.now() - lastCycle >= 5000) {
      lastCycle = Date.now(); cycle = run().finally(() => { cycle = undefined; });
    }
    await cycle;
  };
  const tick = async () => {
    try { await check(); }
    finally { if (background && !stopping) { timer = setTimeout(() => { void tick().catch(() => undefined); }, limits.intervalMs); timer.unref(); } }
  };
  return {
    init: () => ready,
    async start() { await ready; if (stopping || background) return; background = true; await tick(); },
    check,
    async close() { stopping = true; background = false; clearTimeout(timer); await ready; await cycle; await engine?.close(); active.clear(); },
    async snapshot(): Promise<PortalStatusObservation> {
      await ready;
      const retained = await engine?.readSnapshot(), samples = new Map(retained?.services.map(s => [s.id, s]) ?? []);
      const persistence = retained?.monitoring.persistence;
      const currentIdentities = new Set(current.map(identity));
      const targets: PortalStatusTarget[] = registry.entries.map(e => {
        const isCurrent = catalog.status === 'ok' ? currentIdentities.has(e.identitySha256) : null;
        const s = isCurrent === false ? undefined : samples.get(e.identitySha256);
        return { identitySha256: e.identitySha256, profileId: e.profile.id, kind: e.profile.kind, label: e.profile.label, configurationSha256: e.profile.configurationSha256,
          registeredAt: e.registeredAt, current: isCurrent, complete: e.profile.complete,
          observation: s ? { status: s.status, message: s.message as PortalStatusSample['message'], method: s.method as PortalStatusSample['method'],
            checkedAt: s.checkedAt, durationMs: s.durationMs, httpStatus: s.httpStatus ?? null } : null };
      });
      const known = new Set(targets.map(t => t.identitySha256));
      if (catalog.status === 'ok') for (const p of current) if (!known.has(identity(p))) targets.push({ identitySha256: identity(p), profileId: p.id, kind: p.kind,
        label: p.label, configurationSha256: p.configurationSha256, registeredAt: null, current: true, complete: p.complete, observation: null });
      const value: PortalStatusObservation = { schemaVersion: version, observedAt: stamp(), revision: '', enabled: true, running: !!cycle, sampledAt, catalog: { ...catalog },
        persistence: { status: blocked || persistence?.status === 'error' ? 'error' : 'ok', lastSavedAt: persistence && 'lastSavedAt' in persistence ? persistence.lastSavedAt ?? null : null },
        issue: stopping ? 'monitor-stopping' : issue, intervalMs: limits.intervalMs, staleAfterMs: limits.staleAfterMs, retainedCount: registry.entries.length, targets,
        events: (retained?.events ?? []).map(e => ({ ...e, status: e.status as PortalStatusEvent['status'], message: e.message as PortalStatusEvent['message'], httpStatus: e.httpStatus ?? null })),
        alerts: (retained?.activeAlerts ?? []).map(a => ({ ...a, message: a.message as PortalStatusAlert['message'], httpStatus: a.httpStatus ?? null })), scope: { ...scope } };
      value.revision = digest(portalStatusContent(value));
      if (!isPortalStatusObservation(value) || Buffer.byteLength(JSON.stringify(value)) > limits.responseBytes) throw new Error('Portal status unavailable');
      return value;
    }
  };
}
