import { localeText } from '../i18n.js';
import { ActorInput, useActorState } from "../authentication.js";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "../i18n.js";
import ProcessEventCollectionPanel from './ProcessEventCollectionPanel.js';
import { isProcessAuditSnapshot, processCaseUuid, PROCESS_EVENT_EXPORT_FORMATS, type ProcessEventExportFormat } from '../../../../packages/core/src/processEventCollections.js';
import { readProcessExport, ProcessExportError } from './processExportClient.js';
import { saveArchivalBytes } from './archivalDownload.js';

type Binding = { target: { label: string; fingerprint: string }; boundAt: string; mode: string; startSequence: number; actor?: string; rationale?: string };
type Summary = {
  schemaVersion: string; enabled: boolean; localEnabled: boolean;
  local: { healthy: boolean; error?: string; retainedCount: number; retainedBytes: number; capacityBytes: number; pendingCount: number;
    oldestPendingAt?: string; lastDeliveredAt?: string; deliveredThrough: number; headSequence: number; headSha256: string | null;
    revision: string; storeId?: string; binding?: Binding; bindingHistory: Binding[] };
  destination: { label: string; fingerprint: string } | null;
  delivery: { mode: string; active: boolean; targetMatches: boolean; error?: string; currentTargetStartSequence: number | null };
};
type Header = { id: string; sequence: number; sha256: string; recordedAt: string; kind: "job" | "event" | "review"; jobId?: string; eventType?: string };
type Page = { items: Header[]; hasMore: boolean; nextBefore: number | null };
type Detail = { record: { id: string; [key: string]: unknown }; sha256: string };

export default function OperationalAuditPanel({ apiBase, requestHeaders, locale }: { apiBase: string; requestHeaders: Record<string, string>; locale: Locale }) {
  const text = localeText(locale, 'operationalAuditText');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [summaryContext, setSummaryContext] = useState('');
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [scopeDraft, setScopeDraft] = useState("");
  const [scope, setScope] = useState("");
  const [kind, setKind] = useState("");
  const [before, setBefore] = useState<number | undefined>();
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [detailError, setDetailError] = useState("");
  const [mode, setMode] = useState("pending");
  const [actor, setActor] = useActorState();
  const [rationale, setRationale] = useState("");
  const actionController = useRef<AbortController | null>(null);
  const exportController = useRef<AbortController | null>(null);
  const requestKey = JSON.stringify(requestHeaders);
  const headers = useMemo(() => JSON.parse(requestKey) as Record<string, string>, [requestKey]);
  const authContext = JSON.stringify([apiBase, requestKey]), exportKey = JSON.stringify([authContext, scope, summary?.local.storeId]);
  const exportLive = useRef(exportKey); exportLive.current = exportKey;
  const processSnapshot = summaryContext === authContext && summary?.local.healthy && isProcessAuditSnapshot(summary.local) ? summary.local : null;
  useEffect(() => {
    setActionMessage(''); setActionError('');
    return () => { const active = exportController.current; exportController.current = null; active?.abort(); if (active) setBusy(false); };
  }, [exportKey]);
  const read = async (response: Response) => {
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? `${text.failed} (${response.status})`);
    return body;
  };
  useEffect(() => {
    let controller: AbortController | undefined;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setError(""); setPage(null);
    const load = async () => {
      controller = new AbortController();
      const timeout = setTimeout(() => controller?.abort(), 15000);
      try {
        const query = new URLSearchParams({ limit: "30", ...(scope ? { jobId: scope } : {}), ...(kind ? { kind } : {}), ...(before ? { before: String(before) } : {}) });
        const [statusResponse, entriesResponse] = await Promise.all([
          fetch(`${apiBase}/api/ops/audit`, { headers, signal: controller.signal, cache: "no-store" }),
          fetch(`${apiBase}/api/ops/audit/entries?${query}`, { headers, signal: controller.signal, cache: "no-store" })
        ]);
        const status = await read(statusResponse) as Summary;
        if (status.schemaVersion !== "sodpub-operational-audit-1") throw new Error(text.failed);
        if (!disposed && !controller.signal.aborted) { setSummary(status); setSummaryContext(authContext); }
        const nextPage = await read(entriesResponse) as Page;
        if (!Array.isArray(nextPage.items)) throw new Error(text.failed);
        if (!disposed && !controller.signal.aborted) { setPage(nextPage); setError(""); }
      } catch (failure) { if (!disposed) setError(failure instanceof Error ? failure.message : text.failed); }
      finally { clearTimeout(timeout); if (!disposed) timer = setTimeout(load, 15000); }
    };
    void load();
    return () => { disposed = true; controller?.abort(); clearTimeout(timer); };
  }, [apiBase, headers, locale, refresh, scope, kind, before]);
  useEffect(() => {
    setDetail(null); setDetailError("");
    if (!selected) return;
    const controller = new AbortController();
    void fetch(`${apiBase}/api/ops/audit/entries/${selected}`, { headers, signal: controller.signal, cache: "no-store" })
      .then(read).then((value: Detail) => { if (!controller.signal.aborted) setDetail(value); })
      .catch(failure => { if (!controller.signal.aborted) setDetailError(failure instanceof Error ? failure.message : text.failed); });
    return () => controller.abort();
  }, [apiBase, headers, selected, refresh, locale]);
  useEffect(() => () => { actionController.current?.abort(); }, []);
  const act = async (bind: boolean) => {
    if (busy || !summary) return;
    if (bind && (!actor.trim() || !rationale.trim() || !summary.destination || !window.confirm(`${text.confirm}\n${summary.destination.label}\n${mode === "all" ? text.confirmAll : text.confirmPending}\n${mode === "all" ? summary.local.retainedCount : summary.local.pendingCount}`))) return;
    const controller = new AbortController(); actionController.current = controller;
    setBusy(true); setActionMessage(""); setActionError("");
    try {
      await fetch(`${apiBase}/api/ops/audit/delivery${bind ? "" : "/retry"}`, {
        method: "POST", headers: { ...headers, "Content-Type": "application/json" }, signal: controller.signal,
        body: JSON.stringify(bind ? { revision: summary.local.revision, confirmed: true, mode, actor, rationale } : {})
      }).then(read);
      if (!controller.signal.aborted) { setActionMessage(bind ? text.applied : text.retryStarted); setRefresh(value => value + 1); }
    } catch (failure) { if (!controller.signal.aborted) { setActionError(failure instanceof Error ? failure.message : text.actionFailed); setRefresh(value => value + 1); } }
    finally { if (!controller.signal.aborted) setBusy(false); }
  };
  const exportProcessLog = async (format: ProcessEventExportFormat) => {
    if (busy || error || !processSnapshot || !processCaseUuid(scope) || exportController.current) return;
    const controller = new AbortController(), captured = exportKey; exportController.current = controller;
    const snapshot = { caseId: scope, storeId: processSnapshot.storeId, headSequence: processSnapshot.headSequence, headSha256: processSnapshot.headSha256 };
    setBusy(true); setActionError(""); setActionMessage("");
    try {
      const query = new URLSearchParams({ jobId: snapshot.caseId, format, through: String(snapshot.headSequence) });
      const exported = await readProcessExport({ url: `${apiBase}/api/ops/audit/process-log?${query}`, headers, format, snapshot, caseId: snapshot.caseId,
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]), maximumBytes: 8 * 1024 * 1024 });
      if (controller.signal.aborted || exportController.current !== controller || exportLive.current !== captured) return;
      saveArchivalBytes(exported.bytes, `sodpub-process-${snapshot.caseId}-store-${snapshot.storeId}-head-${snapshot.headSequence}.${format}`, PROCESS_EVENT_EXPORT_FORMATS[format]);
      setActionMessage(`${text.exportSaved} ${exported.sha256}`);
    } catch (failure) { if (!controller.signal.aborted && exportLive.current === captured) setActionError(failure instanceof ProcessExportError ? failure.code === 'representation' ? text.exportRepresentation : text.exportMismatch : text.exportFailed); }
    finally { if (exportController.current === controller) { exportController.current = null; setBusy(false); } }
  };
  const date = (value: string) => new Date(value).toLocaleString(locale === "de" ? "de-DE" : "en-GB");
  const code = (value: string) => (text.errors as Record<string, string>)[value] ?? value;
  const download = () => {
    if (!detail) return;
    // The displayed checksum covers the canonical retained record, not its API
    // observation wrapper. Export matching bytes for ordinary SHA-256 tools.
    const url = URL.createObjectURL(new Blob([JSON.stringify(detail.record, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = `sodpub-audit-${detail.record.id}.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const detailText = detail ? JSON.stringify(detail, null, 2) : "";
  return <section className="auditPanel" aria-labelledby="operational-audit-title">
    <div className="sectionHeader"><div><h3 id="operational-audit-title">{text.title}</h3><p>{text.intro}</p></div><button type="button" className="secondaryAction" disabled={busy} onClick={() => setRefresh(value => value + 1)}>{text.refresh}</button></div>
    {error && <p role="alert">{error}</p>}{actionError && <p role="alert">{actionError}</p>}{actionMessage && <p role="status">{actionMessage}</p>}
    {!summary && !error && <p role="status">{text.loading}</p>}
    {summary && <>
      <p role="status">{(text.modes as Record<string, string>)[summary.delivery.mode] ?? summary.delivery.mode}</p>
      {summary.local.error && <p role="alert">{code(summary.local.error)}</p>}
      {summary.delivery.error && <p role="alert">{code(summary.delivery.error)}</p>}
      <dl className="executionFacts">
        <div><dt>{text.retained}</dt><dd>{summary.local.retainedCount}</dd></div><div><dt>{text.pending}</dt><dd>{summary.local.pendingCount}</dd></div>
        <div><dt>{text.storage}</dt><dd>{(summary.local.retainedBytes / 1048576).toFixed(2)} / {(summary.local.capacityBytes / 1048576).toFixed(0)} MiB</dd></div>
        {summary.local.oldestPendingAt && <div><dt>{text.oldest}</dt><dd>{date(summary.local.oldestPendingAt)}</dd></div>}
        {summary.local.lastDeliveredAt && <div><dt>{text.lastDelivery}</dt><dd>{date(summary.local.lastDeliveredAt)}</dd></div>}
      </dl>
      {!summary.enabled && <p className="muted">{text.localHelp}</p>}
      {summary.destination && <>
        <h4>{text.destination}</h4><p className="executionHash">{summary.destination.label}</p><p className="muted">{text.destinationHelp}</p>
        {summary.local.binding && <p>{text.currentBinding}: {summary.local.binding.target.label}</p>}
        {Boolean(summary.local.binding && summary.local.binding.startSequence > 1) && <p className="muted">{text.olderBinding}</p>}
        <button type="button" className="secondaryAction" disabled={busy || Boolean(error) || !summary.local.healthy || !summary.delivery.targetMatches} onClick={() => void act(false)}>{text.retry}</button><p className="muted">{text.retryHelp}</p>
        <details><summary>{text.bindTitle}</summary><div className="auditDeliveryForm">
          <label>{text.action}<select value={mode} disabled={busy} onChange={event => setMode(event.target.value)}><option value="pending">{text.pendingChoice}</option><option value="all">{text.allChoice}</option></select></label>
          <p>{text.preserved}</p><label>{text.actor}<ActorInput value={actor} maxLength={200} disabled={busy} onChange={event => setActor(event.target.value)} /></label>
          <label>{text.rationale}<textarea value={rationale} maxLength={2000} disabled={busy} onChange={event => setRationale(event.target.value)} /></label>
          <button type="button" className="primaryAction" disabled={busy || Boolean(error) || !summary.local.healthy || summary.delivery.active || !actor.trim() || !rationale.trim()} onClick={() => void act(true)}>{busy ? text.busy : text.bind}</button>
        </div></details>
      </>}
      <details><summary>{text.technical}</summary><p>{summary.local.storeId}</p><code className="executionHash">{summary.local.headSha256}</code><h4>{text.bindingHistory}</h4>
        {[...summary.local.bindingHistory, ...(summary.local.binding ? [summary.local.binding] : [])].map((binding, index) => <p key={index}>{date(binding.boundAt)} · {binding.target.label} · {binding.mode} · {binding.actor ?? "configuration"}{binding.rationale ? ` · ${binding.rationale}` : ""}</p>)}
      </details>
    </>}
    <h4>{text.history}</h4><form className="auditFilters" onSubmit={event => { event.preventDefault(); setScope(scopeDraft.trim()); setBefore(undefined); setSelected(null); }}>
      <label>{text.scope}<input value={scopeDraft} maxLength={2000} onChange={event => setScopeDraft(event.target.value)} /></label>
      <label>{text.kind}<select value={kind} onChange={event => { setKind(event.target.value); setBefore(undefined); setSelected(null); }}><option value="">{text.all}</option>{(["job", "event", "review"] as const).map(value => <option key={value} value={value}>{text[value]}</option>)}</select></label>
      <button type="submit" className="secondaryAction">{text.filter}</button>
    </form>
    <details><summary>{text.exportTitle}</summary><p>{text.exportHelp}</p>
      <p className="muted">{text.exportScope}</p>
      <p className="muted">{text.exportXesScope}</p>
      <div className="auditFilters">{(["json", "csv", "xes"] as const).map(format => <button type="button" className="secondaryAction" key={format}
        disabled={busy || Boolean(error) || !processSnapshot || !processCaseUuid(scope)} onClick={() => void exportProcessLog(format)}>{format.toUpperCase()}</button>)}</div>
    </details>
    <ProcessEventCollectionPanel apiBase={apiBase} headers={headers} locale={locale} snapshot={processSnapshot} available={Boolean(processSnapshot) && !error} currentScope={scope} />
    {page && <><div className="auditTable"><table><thead><tr><th>{text.sequence}</th><th>{text.time}</th><th>{text.kind}</th><th>{text.action}</th><th /></tr></thead><tbody>{page.items.map(entry => <tr key={entry.id}><td>{entry.sequence}</td><td>{date(entry.recordedAt)}</td><td>{text[entry.kind]}</td><td>{entry.eventType ?? entry.jobId}</td><td><button type="button" className="secondaryAction" onClick={() => setSelected(entry.id)}>{text.detail}</button></td></tr>)}</tbody></table></div>
      {!page.items.length && <p>{text.empty}</p>}
      <div className="auditFilters"><button type="button" className="secondaryAction" disabled={!before} onClick={() => { setBefore(undefined); setSelected(null); }}>{text.newer}</button><button type="button" className="secondaryAction" disabled={!page.hasMore || page.nextBefore === null} onClick={() => { setBefore(page.nextBefore!); setSelected(null); }}>{text.older}</button></div>
    </>}
    {selected && <section><h4>{text.content}</h4><p className="muted">{text.detailHelp}</p>{detailError && <p role="alert">{detailError}</p>}{detail && <><p><code className="executionHash">{detail.sha256}</code></p><button type="button" className="secondaryAction" onClick={download}>{text.download}</button><pre className="auditDetail">{detailText.slice(0, 8000)}</pre>{detailText.length > 8000 && <p>{text.excerpt}</p>}</>}</section>}
  </section>;
}
