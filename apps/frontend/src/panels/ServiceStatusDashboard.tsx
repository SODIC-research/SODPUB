import { localeText } from '../i18n.js';
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import type { Locale } from "../i18n.js";
import { isSemanticComputationQueueStatus } from '../../../../packages/core/src/semanticComputationProtocol.js';
import DataOwnershipPanel from './DataOwnershipPanel.js';
import GlobalOperationsPanel from './GlobalOperationsPanel.js';
import InitialExecutionsPanel from './InitialExecutionsPanel.js';
import BuildIdentityPanel from './BuildIdentityPanel.js';
import PortalStatusPanel from './PortalStatusPanel.js';
import "../service-status.css";
const OperationalAuditPanel = lazy(() => import("./OperationalAuditPanel.js"));

type State = "up" | "down" | "degraded" | "disabled" | "unknown";
type Service = { id: string; status: State; method: string; message: string; checkedAt: string; durationMs: number; httpStatus?: number };
type Event = { id: string; at: string; serviceId: string; level: "error" | "warning" | "info"; message: string; status?: State; httpStatus?: number };
type Alert = { id: string; serviceId: string; status: "down" | "degraded"; message: string; openedAt: string; lastSeenAt: string; httpStatus?: number };
type Snapshot = { schemaVersion: number; checkedAt: string; serverTime: string; startedAt: string; services: Service[]; events: Event[]; activeAlerts?: Alert[]; computation?: unknown; execution?: { pausedCount?: number; cancelledCount?: number; newJobEngine?: string; zeebePendingJobs?: number; engine: string; accepting: boolean; activeJobId: string | null; queuedCount: number; recoveryIssueCount: number }; monitoring?: { backgroundEnabled: boolean; intervalMs: number; persistence: { status: "ok" | "error" | "memory"; recovered: boolean; lastSavedAt?: string } } };
const states: State[] = ["up", "down", "degraded", "disabled", "unknown"];

function ComputationStatus({ value, locale, stale, now }: { value: unknown; locale: Locale; stale: boolean; now: number }) {
  const text = localeText(locale, 'serviceStatusText'), labels = text.computation;
  if (value === undefined) return null;
  if (!isSemanticComputationQueueStatus(value)) return <p className="serviceNotice" role="alert">{labels.unavailable}</p>;
  const at = (time: string) => <time dateTime={time}>{new Date(time).toLocaleString()}</time>;
  const active = value.active;
  const elapsed = active ? Math.max(0, Math.floor(((stale ? Date.parse(value.observedAt) : now) - Date.parse(active.startedAt)) / 1000)) : 0;
  const process = active ? active.process : value.lastCompletion?.process;
  return <section className="serviceCard" aria-labelledby="semantic-computation-title">
    <div className="serviceCardHeading"><h3 id="semantic-computation-title">{labels.title}</h3><span className={`serviceBadge ${stale ? 'stale' : value.queued >= value.limits.waiting ? 'degraded' : 'up'}`}>{stale ? text.stale : active ? labels.working : labels.idle}</span></div>
    <p className="muted">{labels.scope}</p>
    <dl><div><dt>{labels.active}</dt><dd>{active ? 1 : 0} / {value.limits.active}</dd></div><div><dt>{labels.queued}</dt><dd>{value.queued} / {value.limits.waiting}</dd></div></dl>
    {active && <p>{labels.methods[active.method]} · {labels.elapsed}: {elapsed} s</p>}
    {value.oldestQueuedAt && <p>{labels.oldest}: {at(value.oldestQueuedAt)}</p>}
    <p>{labels.observed}: {at(value.observedAt)}</p>
    {value.lastCompletion && <p>{labels.last}: {labels.methods[value.lastCompletion.method]} · {labels.outcomes[value.lastCompletion.outcome]} · {at(value.lastCompletion.finishedAt)}</p>}
    {value.lastRejection && <p role="status">{labels.rejections[value.lastRejection.code]} · {at(value.lastRejection.at)}</p>}
    <details><summary>{labels.details}</summary>
      <p>{labels.waitLimit}: {value.limits.waitingMs / 1000} s. {labels.waitScope}</p>
      {process ? <p>PID <code>{process.pid}</code> · {labels.phases[process.phase]}{process.phase === 'exited' && <> · {labels.exit}: <code>{process.exitCode ?? process.signal}</code></>}</p> : <p>{labels.noProcess}</p>}
      <dl>{(['submitted','started','succeeded','failed','rejected'] as const).map(key => <div key={key}><dt>{labels.counters[key]}</dt><dd>{value.counters[key]}</dd></div>)}</dl>
      <p className="muted">{labels.counterScope}</p>
    </details>
  </section>;
}

export default function ServiceStatusDashboard({ apiBase, requestHeaders, locale, navigationBusy, onOpenJob, onClose }: {
  apiBase: string; requestHeaders: Record<string, string>; locale: Locale; navigationBusy?: boolean;
  onOpenJob?: (jobId: string) => 'opened' | 'cancelled' | 'unavailable' | Promise<'opened' | 'cancelled' | 'unavailable'>;
  onClose?: () => void;
}) {
  const text = localeText(locale, 'serviceStatusText');
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [receivedAt, setReceivedAt] = useState(0);
  const [clock, setClock] = useState(Date.now());
  const [automatic, setAutomatic] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<"offline" | "denied" | "invalid" | null>(null);
  const [filter, setFilter] = useState("all");
  const [refresh, setRefresh] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const headers = JSON.stringify(requestHeaders);
  // Opening from the sticky sidebar must also reveal the dashboard after scrolling.
  useEffect(() => { heading.current?.focus(); }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    let disposed = false;
    let pending = false;
    let controller: AbortController | undefined;
    const run = async () => {
      if (pending || document.hidden) return;
      pending = true; setBusy(true);
      controller = new AbortController();
      const timer = window.setTimeout(() => controller?.abort(), 8000);
      try {
        const response = await fetch(`${apiBase}/api/ops/services`, { headers: JSON.parse(headers), signal: controller.signal, cache: "no-store" });
        if (!response.ok) {
          if (!disposed) setFailure(response.status === 401 || response.status === 403 ? "denied" : "offline");
          return;
        }
        const next = await response.json() as Snapshot;
        if (next.schemaVersion !== 1 || !Array.isArray(next.services) || !Array.isArray(next.events) || !Number.isFinite(Date.parse(next.checkedAt)) || !Number.isFinite(Date.parse(next.serverTime)) || next.services.some((service) => !states.includes(service.status))) {
          if (!disposed) setFailure("invalid");
          return;
        }
        if (!disposed) { setSnapshot(next); setReceivedAt(Date.now()); setClock(Date.now()); setFailure(null); }
      } catch { if (!disposed) setFailure("offline"); }
      finally { window.clearTimeout(timer); pending = false; if (!disposed) setBusy(false); }
    };
    void run();
    const timer = automatic ? window.setInterval(() => { void run(); }, 15000) : undefined;
    const onVisible = () => { if (automatic && !document.hidden) void run(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { disposed = true; controller?.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [apiBase, headers, automatic, refresh]);
  const stale = Boolean(failure) || !snapshot || Math.max(0, Date.parse(snapshot.serverTime) - Date.parse(snapshot.checkedAt)) + Math.max(0, clock - receivedAt) > 30000;
  const label = (collection: Record<string, string>, key: string) => collection[key] ?? key;
  const formatTime = (value: string) => new Date(value).toLocaleString(locale === "de" ? "de-DE" : "en-GB");
  return <section className="glassPanel serviceDashboard" aria-labelledby="service-status-title" id="service-status">
    <div className="sectionHeader">
      <div><p className="eyebrow">SODPUB</p><h2 id="service-status-title" ref={heading} tabIndex={-1}>{text.title}</h2><p>{text.intro}</p></div>
      <div className="serviceHeaderActions">
        <button type="button" className="secondaryAction" disabled={busy} onClick={() => setRefresh((value) => value + 1)}>{busy ? text.checking : text.refresh}</button>
        {onClose && <button type="button" className="ghostAction" onClick={onClose}>{text.close}</button>}
      </div>
    </div>
    <div className="serviceToolbar">
      <label><input type="checkbox" checked={automatic} onChange={(event) => setAutomatic(event.target.checked)} /> {text.automatic}</label>
      <span>{snapshot ? `${text.checked}: ${formatTime(snapshot.checkedAt)}` : text.initial}</span>
    </div>
    {failure && <p role="alert" className="serviceNotice">{text[failure]}</p>}
    {!failure && snapshot && stale && <p role="status" className="serviceNotice">{text.expired}</p>}
    {!automatic && <p className="muted">{text.paused}</p>}
    {snapshot && <>
      {snapshot.execution?.newJobEngine && <p className="serviceNotice">{text.brokerEngine}: {snapshot.execution.newJobEngine}. {text.brokerWaiting}: {snapshot.execution.zeebePendingJobs ?? 0}. {text.pausedJobs}: {snapshot.execution.pausedCount ?? 0}. {text.cancelledJobs}: {snapshot.execution.cancelledCount ?? 0}.</p>}
      {snapshot.execution && <p className="serviceNotice">{text.localQueue}: {snapshot.execution.queuedCount} {text.localQueueWaiting}; {snapshot.execution.activeJobId ? `${text.localQueueActive} ${snapshot.execution.activeJobId}` : text.localQueueIdle}{stale ? ` (${text.stale})` : ""}.</p>}
      <ComputationStatus value={snapshot.computation} locale={locale} stale={stale} now={clock} />
      {snapshot.monitoring && <p className="muted" data-testid="monitoring-mode">{snapshot.monitoring.backgroundEnabled ? `${text.background} ${snapshot.monitoring.intervalMs / 1000} s.` : text.onDemand} {snapshot.monitoring.persistence.status === "ok" ? text.persisted : snapshot.monitoring.persistence.status === "memory" ? text.memory : ""}</p>}
      {snapshot.monitoring?.persistence.status === "error" && <p role="alert" className="serviceNotice">{text.historyError}</p>}
      {snapshot.monitoring?.persistence.recovered && <p role="status" className="serviceNotice">{text.historyRecovered}</p>}
      <div className="serviceSummary" aria-live="polite">
        {stale ? <span className="serviceBadge stale">{text.stale}</span> : states.map((status) => <span key={status} className={`serviceBadge ${status}`}>{text.statuses[status]}: {snapshot.services.filter((service) => service.status === status).length}</span>)}
      </div>
      <section className="serviceAlerts" aria-labelledby="service-alerts-title">
        <h3 id="service-alerts-title">{stale ? text.previousAlerts : text.alerts}</h3>
        <p className="muted">{text.alertPolicy}</p>
        {snapshot.activeAlerts?.length ? snapshot.activeAlerts.map((alert) => <article key={alert.id} className="serviceNotice" data-testid={`service-alert-${alert.serviceId}`}>
          <strong>{label(text.services, alert.serviceId)}</strong><p>{label(text.details, alert.message)}{alert.httpStatus ? ` (${text.http}: ${alert.httpStatus})` : ""}</p>
          <small>{text.since}: {formatTime(alert.openedAt)} · {text.lastConfirmed}: {formatTime(alert.lastSeenAt)}</small>
          {(stale || !["down", "degraded"].includes(snapshot.services.find((service) => service.id === alert.serviceId)?.status ?? "unknown")) && <p>{text.unconfirmed}</p>}
        </article>) : <p>{stale ? text.alertsUnknown : text.noAlerts}</p>}
      </section>
      <div className="serviceGrid">
        {snapshot.services.map((service) => <article className="serviceCard" key={service.id} aria-label={label(text.services, service.id)}>
          <div className="serviceCardHeading"><h3>{label(text.services, service.id)}</h3><span className={`serviceBadge ${stale ? "stale" : service.status}`} data-testid={`service-state-${service.id}`}>{stale ? text.stale : text.statuses[service.status]}</span></div>
          {stale && <p className="muted">{text.observed}: {text.statuses[service.status]}</p>}
          <p>{label(text.details, service.message)}{service.httpStatus ? ` (${text.http}: ${service.httpStatus})` : ""}</p>
          <dl><div><dt>{text.method}</dt><dd>{label(text.methods, service.method)}</dd></div><div><dt>{text.checked}</dt><dd>{formatTime(service.checkedAt)}</dd></div><div><dt>{text.duration}</dt><dd>{service.method === "configuration" ? "—" : `${service.durationMs} ms`}</dd></div></dl>
        </article>)}
      </div>
      <div className="sectionHeader serviceHistoryHeading"><h3>{text.messages}</h3><label>{text.filter} <select value={filter} onChange={(event) => setFilter(event.target.value)}>{(["all", "error", "warning", "info"] as const).map((value) => <option value={value} key={value}>{text[value]}</option>)}</select></label></div>
      <ol className="serviceEvents">
        {snapshot.events.filter((event) => filter === "all" || filter === event.level).map((event) => <li key={event.id}>
          <span className={`serviceBadge event-${event.level}`}>{text[event.level]}</span><time dateTime={event.at}>{formatTime(event.at)}</time>
          <div><strong>{label(text.services, event.serviceId)}</strong>{event.status && <span> · {text.statuses[event.status]}</span>}<p>{label(text.details, event.message)}{event.httpStatus ? ` (${text.http}: ${event.httpStatus})` : ""}</p></div>
        </li>)}
      </ol>
      {!snapshot.events.some((event) => filter === "all" || filter === event.level) && <p>{text.empty}</p>}
      <p className="muted">{text.uptime}: {formatTime(snapshot.startedAt)}</p>
    </>}
    <p className="muted">{text.browser}</p><p className="muted">{text.scope}</p>
    <PortalStatusPanel apiBase={apiBase} requestHeaders={requestHeaders} locale={locale} automatic={automatic} refreshKey={refresh} />
    <DataOwnershipPanel apiBase={apiBase} requestHeaders={requestHeaders} locale={locale} automatic={automatic} refreshKey={refresh} />
    <BuildIdentityPanel apiBase={apiBase} requestHeaders={requestHeaders} locale={locale} />
    <InitialExecutionsPanel apiBase={apiBase} requestHeaders={requestHeaders} locale={locale} automatic={automatic} refreshKey={refresh} navigationBusy={navigationBusy} onOpenJob={onOpenJob} />
    <GlobalOperationsPanel apiBase={apiBase} requestHeaders={requestHeaders} locale={locale} automatic={automatic} refreshKey={refresh} navigationBusy={navigationBusy} onOpenJob={onOpenJob} />
    <Suspense fallback={<p role="status">{text.initial}</p>}><OperationalAuditPanel apiBase={apiBase} requestHeaders={requestHeaders} locale={locale} /></Suspense>
  </section>;
}
