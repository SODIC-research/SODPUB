import { localeText } from '../i18n.js';
import { useEffect, useRef, useState } from 'react';
import { PORTAL_STATUS_LIMITS as limits, isPortalStatusObservation, portalStatusContent, portalStatusIdentityContent,
  type PortalStatusObservation, type PortalStatusTarget } from '../../../../packages/core/src/portalStatus.js';
import { useOperatorAccess } from '../authentication.js';
import type { Locale } from '../i18n.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { downloadMappingSnapshot } from './downloadMappingSnapshot.js';
const digest = async (content: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content)))).map(b => b.toString(16).padStart(2, '0')).join('');

export default function PortalStatusPanel({ apiBase, requestHeaders, locale, automatic, refreshKey }: {
  apiBase: string; requestHeaders: Record<string, string>; locale: Locale; automatic: boolean; refreshKey: number;
}) {
  const text = localeText(locale, 'portalStatusText'), common = localeText(locale, 'serviceStatusText'), allowed = useOperatorAccess();
  const headers = JSON.stringify(requestHeaders), key = JSON.stringify([apiBase, headers]);
  const [loaded, setLoaded] = useState<{ key: string; value: PortalStatusObservation; receivedAt: number } | null>(null);
  const [error, setError] = useState<{ key: string; code: 'failed' | 'denied' | 'invalid' } | null>(null);
  const [busy, setBusy] = useState(false), [refresh, setRefresh] = useState(0), [clock, setClock] = useState(Date.now());
  const request = useRef<{ controller: AbortController; key: string } | null>(null), generation = useRef(0), alive = useRef(true), context = useRef(key);
  context.current = key;
  useEffect(() => { alive.current = true; return () => { alive.current = false; generation.current++; request.current?.controller.abort(); }; }, []);
  const read = async (check: boolean) => {
    if (request.current || document.hidden) return;
    const id = ++generation.current, controller = new AbortController(); request.current = { controller, key }; setBusy(true);
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)]);
    try {
      const response = await fetch(apiBase + '/api/ops/portal-status' + (check ? '/check' : ''), { method: check ? 'POST' : 'GET',
        headers: JSON.parse(headers), cache: 'no-store', redirect: 'error', signal });
      if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new Error([401, 403].includes(response.status) ? 'denied' : 'failed'); }
      let value: unknown;
      try { value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, limits.responseBytes, signal))); }
      catch { throw new Error('invalid'); }
      if (!isPortalStatusObservation(value) || await digest(portalStatusContent(value)) !== value.revision) throw new Error('invalid');
      for (const target of value.targets) if (await digest(portalStatusIdentityContent({ id: target.profileId, kind: target.kind,
        configurationSha256: target.configurationSha256 })) !== target.identitySha256) throw new Error('invalid');
      signal.throwIfAborted();
      if (alive.current && id === generation.current && context.current === key) {
        setLoaded({ key, value, receivedAt: Date.now() }); setError(null); setClock(Date.now());
      }
    } catch (failure) {
      if (alive.current && id === generation.current && context.current === key && !controller.signal.aborted) setError({ key,
        code: failure instanceof Error && failure.message === 'denied' ? 'denied' : failure instanceof Error && failure.message === 'invalid' ? 'invalid' : 'failed' });
    } finally { if (request.current?.controller === controller) request.current = null; if (alive.current && id === generation.current) setBusy(false); }
  };
  const reader = useRef(read); reader.current = read;
  useEffect(() => {
    generation.current++; request.current?.controller.abort(); request.current = null; setBusy(false);
    void reader.current(false);
    const timer = automatic ? window.setInterval(() => { void reader.current(false); }, 15_000) : undefined;
    const visible = () => { if (automatic && !document.hidden) void reader.current(false); };
    document.addEventListener('visibilitychange', visible);
    return () => { generation.current++; request.current?.controller.abort(); request.current = null; window.clearInterval(timer); document.removeEventListener('visibilitychange', visible); };
  }, [key, automatic, refreshKey, refresh]);
  useEffect(() => { const timer = window.setInterval(() => setClock(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const value = loaded?.key === key ? loaded.value : null, failed = error?.key === key ? error.code : null;
  const time = (v: string) => new Date(v).toLocaleString(locale === 'de' ? 'de-DE' : 'en-GB');
  const stale = (target: PortalStatusTarget) => !!failed || !value || value.catalog.status !== 'ok' || target.current !== true || !target.observation
    || ['identity-history-unavailable', 'status-history-unavailable', 'configuration-unavailable', 'monitor-stopping'].includes(value.issue ?? '')
    || Math.max(0, Date.parse(value.observedAt) - Date.parse(target.observation.checkedAt)) + Math.max(0, clock - (loaded?.receivedAt ?? clock)) > value.staleAfterMs;
  const details = (code: string) => (common.details as Record<string, string>)[code] ?? text.unknown;
  const card = (target: PortalStatusTarget) => <article className="serviceCard portalStatusCard" key={target.identitySha256}>
    <div className="serviceCardHeading"><h4>{target.label} <small>{target.kind}</small></h4><span className={`serviceBadge ${target.observation ? stale(target) ? 'stale' : target.observation.status : 'unknown'}`}>
      {target.observation ? stale(target) ? text.stale : common.statuses[target.observation.status] : text.unknown}</span></div>
    <p>{target.current === true ? text.current : target.current === false ? text.retired : text.currentUnknown}</p>
    {target.observation && <><p>{details(target.observation.message)}{target.observation.httpStatus ? ` (HTTP ${target.observation.httpStatus})` : ''}</p>
      <small>{common.checked}: {time(target.observation.checkedAt)} · {target.observation.durationMs} ms{stale(target) ? ` · ${common.observed}: ${common.statuses[target.observation.status]}` : ''}</small></>}
    {target.registeredAt === null && <p className="serviceNotice">{text.unregistered}</p>}
    <details><summary>{text.configuration}: {target.configurationSha256.slice(0, 12)}…</summary><dl>
      <dt>{text.profile}</dt><dd>{target.profileId}</dd><dt>{text.configuration}</dt><dd><code>{target.configurationSha256}</code></dd>
      <dt>{text.identity}</dt><dd><code>{target.identitySha256}</code></dd></dl></details>
  </article>;
  return <section className="portalStatusPanel" aria-labelledby="portal-status-title">
    <div className="sectionHeader"><div><h3 id="portal-status-title">{text.title}</h3><p>{text.intro}</p></div>
      <div className="serviceHeaderActions"><button type="button" className="ghostAction" disabled={busy} onClick={() => setRefresh(n => n + 1)}>{text.refresh}</button>
        {allowed && value?.enabled && <button type="button" className="secondaryAction" disabled={busy || !!value.issue && value.issue !== 'configuration-unavailable' && value.issue !== 'identity-capacity'} onClick={() => { void read(true); }}>{busy ? text.checking : text.check}</button>}</div></div>
    {failed && <p className="serviceNotice" role="alert">{text[failed]}</p>}
    {!value && !failed && <p role="status">{text.loading}</p>}
    {value && !value.enabled && <p className="muted">{text.disabled}</p>}
    {value?.enabled && <>
      <p className="muted">{text.policy}</p><p className="muted">{text.scope}</p>
      {!allowed && <p>{text.readOnly}</p>}
      {value.issue && <p role="alert" className="serviceNotice">{text.issues[value.issue]}</p>}
      {value.running && <p role="status">{text.checking}</p>}
      {value.catalog.readAt && <p>{text.captured}: {time(value.catalog.readAt)}</p>}
      <div className="serviceGrid">{value.targets.filter(t => t.current === true).map(card)}</div>
      {value.catalog.status === 'ok' && !value.targets.some(t => t.current === true) && <p>{text.empty}</p>}
      <section className="serviceAlerts"><h4>{text.alerts}</h4>{value.alerts.length ? value.alerts.map(alert => {
        const target = value.targets.find(t => t.identitySha256 === alert.serviceId)!;
        return <article key={alert.id} className="serviceNotice"><strong>{target.label} · {target.configurationSha256.slice(0, 12)}…</strong>
          <p>{details(alert.message)}{alert.httpStatus ? ` (HTTP ${alert.httpStatus})` : ''}</p><small>{text.since}: {time(alert.openedAt)} · {text.confirmed}: {time(alert.lastSeenAt)}</small>
          {(stale(target) || !target.observation || !['down', 'degraded'].includes(target.observation.status)) && <p>{text.unconfirmed}</p>}</article>;
      }) : <p>{value.persistence.status === 'ok' && !failed ? text.noAlerts : text.unknown}</p>}</section>
      {value.targets.some(t => t.current !== true) && <details><summary>{text.history} ({value.targets.filter(t => t.current !== true).length})</summary>
        <div className="serviceGrid">{value.targets.filter(t => t.current !== true).map(card)}</div></details>}
      <details><summary>{text.events} ({value.events.length})</summary><ol className="serviceEvents">{value.events.map(event => {
        const target = value.targets.find(t => t.identitySha256 === event.serviceId)!;
        return <li key={event.id}><time dateTime={event.at}>{time(event.at)}</time><div><strong>{target.label} · {target.configurationSha256.slice(0, 12)}…</strong>
          <p>{common.statuses[event.status]} · {details(event.message)}{event.httpStatus ? ` (HTTP ${event.httpStatus})` : ''}</p></div></li>;
      })}</ol></details><p className="muted">{text.persistence}</p><p className="muted">{text.secret}</p>
    </>}
    {value && <button type="button" className="ghostAction" onClick={() => downloadMappingSnapshot(value, 'sodpub-portal-status-' + value.revision.slice(0, 12) + '.json')}>{text.export}</button>}
  </section>;
}
