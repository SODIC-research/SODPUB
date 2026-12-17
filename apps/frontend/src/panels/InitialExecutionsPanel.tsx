import { useEffect, useRef, useState } from 'react';
import { INITIAL_EXECUTION_FILTERS, INITIAL_EXECUTION_MONITOR_LIMITS, executionMonitorUuid, isInitialExecutionPage, type InitialExecutionFilter, type InitialExecutionPage } from '../../../../packages/core/src/initialExecutionMonitoring.js';
import { createTranslator, type Locale, type TranslationKey } from '../i18n.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';

const copy = {
  de: {
    title: 'CSV-Verarbeitung aller Datensätze', intro: 'Gespeicherte Anfangsverarbeitung: Upload, Prüfung, Review und erstes Paket. Die API zeigt ihre zuletzt gelesenen oder geschriebenen Journalstände; aktuelle Dateiinhalte werden hier nicht erneut geprüft. Metadatenfreigaben und spätere Aufträge stehen separat darunter.',
    refresh: 'Ausführungen aktualisieren', loading: 'Ausführungen werden gelesen …', failed: 'Die vollständige aktuelle Ausführungssicht ist nicht bestätigt. Eine frühere Beobachtung bleibt ausdrücklich veraltet.', denied: 'Mindestens die Rolle Auditor ist erforderlich.',
    filters: { all: 'Alle Ausführungen', processing: 'Wartend oder in Ausführung', 'awaiting-review': 'Review erforderlich', 'needs-attention': 'Aktion oder Sichtung erforderlich' },
    phases: { queued: 'Wartend', executing: 'Ausführung aufgezeichnet', awaiting_review: 'Review erforderlich', completed: 'Erstes Paket abgeschlossen', failed: 'Fehlgeschlagen', paused: 'Pausiert', cancelled: 'Abgebrochen', legacy: 'Ohne Ausführungsjournal', unknown: 'Ausführung unbekannt' },
    engines: { local: 'Lokale Queue', zeebe: 'Zeebe-Koordination', legacy: 'Älterer Dateistand', unknown: 'Steuerung unbekannt' },
    filter: 'Auswahl', job: 'Datensatzkennung (optional)', apply: 'Datensatz auswählen', clear: 'Alle Datensätze', invalid: 'Eine vollständige kleingeschriebene Datensatz-UUID eingeben.',
    retained: 'Job-Einträge der gesamten Ablage', selected: 'Einträge im ausgewählten Bereich', appliedScope: 'Angewendeter Datensatzbereich', allDatasets: 'Alle Datensätze', matching: 'Davon passend zum Filter', observed: 'Sicht beobachtet', inventory: 'Inventar initialisiert oder ergänzt', stale: 'Nicht aktuell bestätigt',
    counts: 'Die Zähler betreffen den gesamten ausgewählten Bereich vor Filter und Seitenauswahl. Sichtungsbedarf kann mehrere Ursachen haben und zählt jeden Job einmal.',
    countLabels: { processing: 'Wartend/in Ausführung', awaitingReview: 'Review erforderlich', paused: 'Pausiert', failed: 'Fehlgeschlagen', attention: 'Aktion/Sichtung', unavailable: 'Speicher-/Journalhinweise', legacy: 'Ohne Journal', implementationChanged: 'Wiederanlauf durch Codewechsel gesperrt' },
    first: 'Aktuellste Seite', previous: 'Vorherige Seite', next: 'Weitere Einträge', empty: 'Keine Ausführungen in dieser Auswahl.',
    pagination: 'Bis zu 50 Einträge pro Seite: unbekannte Erstellungszeit zuerst, danach neueste Jobs. Jede Seite ist eine eigene Beobachtung; Zustände können sich beim Blättern ändern.',
    unknown: 'Nicht verfügbar', filename: 'Ursprüngliche Datei', shortened: 'Darstellung gekürzt', attempt: 'Versuch', step: 'Letzter aufgezeichneter Schritt', task: 'Zuletzt gebundene Broker-Aufgabe', ready: 'Ergebnisnachweis gespeichert', pending: 'Ergebnis noch offen',
    active: 'API-Ausführungsplatz zugewiesen', queue: 'Queue-Position', broker: 'Wartet auf die gebundene oder nächste Broker-Aufgabe', code: 'Der gespeicherte Code passt nicht zur aktuellen API. Ein Wiederanlauf wird nicht aus dieser Ansicht freigegeben.',
    issue: { 'manifest-unavailable': 'Jobmetadaten sind unlesbar oder nicht unterstützt.', 'execution-unavailable': 'Ausführungsjournal oder Wiederherstellung ist nicht bestätigt; der letzte gültige Stand bleibt historisch.', 'unsafe-storage': 'Der Jobpfad ist nicht sicher lesbar.' },
    updated: 'Gespeicherter Stand', journalObserved: 'Journal zuletzt gelesen oder gespeichert', created: 'Erstellt', preparation: 'Vorbereitung und Analyse', completion: 'Fertigstellung des ersten Pakets', legacyStatus: 'Dateistatus des älteren Jobs', stopping: 'Die API nimmt keine neuen Ausführungen an.',
    json: 'Aktuelle Seite als JSON speichern', exportFailed: 'Die Seite konnte nicht als JSON gespeichert werden.',
    open: 'Datensatz im Arbeitsbereich öffnen', opened: 'Datensatz ausgewählt; der Arbeitsbereich liest seinen aktuellen Stand.', missing: 'Der aktuelle Job konnte nicht vollständig gelesen werden. Die Beobachtung bleibt erhalten.',
    scope: 'Diese Übersicht startet, wiederholt, pausiert oder bestätigt keine Ausführung. Im Datensatz stehen die bestehenden Prüfungen und Rollenaktionen bereit. Ein abgeschlossenes erstes ZIP ist keine Publikationsfreigabe.'
  },
  en: {
    title: 'CSV processing across datasets', intro: 'Retained initial processing: upload, analysis, review and first package. The API projects its last journal reads/writes; current file contents are not reverified here. Metadata approvals and subsequent operations remain separate below.',
    refresh: 'Refresh executions', loading: 'Reading executions …', failed: 'The complete current execution view is unconfirmed. A previous observation remains explicitly stale.', denied: 'At least the Auditor role is required.',
    filters: { all: 'All executions', processing: 'Queued or executing', 'awaiting-review': 'Review required', 'needs-attention': 'Action or inspection required' },
    phases: { queued: 'Queued', executing: 'Execution recorded', awaiting_review: 'Review required', completed: 'Initial package completed', failed: 'Failed', paused: 'Paused', cancelled: 'Cancelled', legacy: 'No execution journal', unknown: 'Execution unknown' },
    engines: { local: 'Local queue', zeebe: 'Zeebe coordination', legacy: 'Legacy file state', unknown: 'Coordinator unknown' },
    filter: 'Selection', job: 'Dataset identifier (optional)', apply: 'Select dataset', clear: 'All datasets', invalid: 'Enter a complete lowercase dataset UUID.',
    retained: 'Job entries in the entire store', selected: 'Entries in selected scope', appliedScope: 'Applied dataset scope', allDatasets: 'All datasets', matching: 'Matching current filter', observed: 'View observed', inventory: 'Inventory initialized or extended', stale: 'Not currently confirmed',
    counts: 'Counts cover the complete selected scope before filtering/paging. Attention can have several causes; each job is counted once.',
    countLabels: { processing: 'Queued/executing', awaitingReview: 'Review required', paused: 'Paused', failed: 'Failed', attention: 'Action/inspection', unavailable: 'Storage/journal observations', legacy: 'Without journal', implementationChanged: 'Replay blocked by code change' },
    first: 'Newest page', previous: 'Previous page', next: 'More entries', empty: 'No executions in this selection.',
    pagination: 'Up to 50 entries per page: unknown creation dates first, then newest jobs. Each page is a separate observation; states may change while paging.',
    unknown: 'Unavailable', filename: 'Original file', shortened: 'Display shortened', attempt: 'Attempt', step: 'Last recorded step', task: 'Most recently bound broker task', ready: 'Result receipt retained', pending: 'Result not yet retained',
    active: 'API execution slot assigned', queue: 'Queue position', broker: 'Waiting for the bound or next broker task', code: 'Retained code differs from the current API. This view does not authorize replay.',
    issue: { 'manifest-unavailable': 'Job metadata is unreadable or unsupported.', 'execution-unavailable': 'Execution journal or recovery is unconfirmed; the last valid observation remains historical.', 'unsafe-storage': 'The job path cannot be safely read.' },
    updated: 'Retained state', journalObserved: 'Journal last read or committed', created: 'Created', preparation: 'Preparation and analysis', completion: 'Initial package completion', legacyStatus: 'Legacy recorded file status', stopping: 'The API is not accepting new executions.',
    json: 'Save current page as JSON', exportFailed: 'The page could not be saved as JSON.',
    open: 'Open dataset in workbench', opened: 'Dataset selected; the workbench reads its current state.', missing: 'The complete current job could not be read. The observation remains available.',
    scope: 'This view never starts, retries, pauses or acknowledges execution. Existing checks and role actions remain in the dataset workbench. A completed first ZIP is not publication approval.'
  }
} as const;
const taskLabels = { precheck: 'execution.step.pre-check', profile: 'execution.step.profiling', validate: 'execution.step.validation', suggest: 'execution.step.best-practice-suggestions', improve: 'execution.step.csv-improvement', metadata: 'execution.step.metadata-generation', provenance: 'execution.step.provenance-generation', report: 'execution.step.report-generation' } as const;

export default function InitialExecutionsPanel({ apiBase, requestHeaders, locale, automatic, refreshKey, navigationBusy = false, onOpenJob }: {
  apiBase: string; requestHeaders: Record<string, string>; locale: Locale; automatic: boolean; refreshKey: number; navigationBusy?: boolean;
  onOpenJob?: (jobId: string) => 'opened' | 'cancelled' | 'unavailable' | Promise<'opened' | 'cancelled' | 'unavailable'>;
}) {
  const text = copy[locale], t = createTranslator(locale);
  const [jobDraft, setJobDraft] = useState(''), [jobId, setJobId] = useState(''), [invalid, setInvalid] = useState(false);
  const [filter, setFilter] = useState<InitialExecutionFilter>('all'), [cursors, setCursors] = useState<string[]>([]), [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false), [clock, setClock] = useState(Date.now()), [notice, setNotice] = useState<'opened' | 'missing' | 'exportFailed' | null>(null);
  const [result, setResult] = useState<{ key: string; page: InitialExecutionPage; receivedAt: number } | null>(null);
  const [failure, setFailure] = useState<{ key: string; code: 'failed' | 'denied' } | null>(null);
  const headersKey = JSON.stringify(requestHeaders), before = cursors.at(-1), key = JSON.stringify([apiBase, headersKey, jobId, filter, before]);
  const live = useRef<string | null>(key); live.current = key;
  useEffect(() => { live.current = key; return () => { live.current = null; }; }, [key]);
  useEffect(() => setNotice(null), [key]);
  useEffect(() => {
    let disposed = false, pending = false; let request: AbortController | undefined;
    const load = async () => {
      if (pending || document.hidden) return;
      pending = true; setBusy(true); request = new AbortController();
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(15000)]);
      try {
        const query = new URLSearchParams({ filter, ...(jobId ? { jobId } : {}), ...(before ? { before } : {}) });
        const response = await fetch(`${apiBase}/api/execution/jobs?${query}`, { headers: JSON.parse(headersKey), cache: 'no-store', redirect: 'error', signal });
        if (!response.ok) {
          await response.body?.cancel();
          if (!disposed) { const denied = [401, 403].includes(response.status); if (denied) setResult(null); setFailure({ key, code: denied ? 'denied' : 'failed' }); }
          return;
        }
        const page: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, INITIAL_EXECUTION_MONITOR_LIMITS.responseBytes, signal, true)));
        if (!isInitialExecutionPage(page) || page.selection.filter !== filter || page.selection.jobId !== (jobId || null) || page.selection.before !== (before ?? null)) throw new Error();
        if (!disposed) { const now = Date.now(); setResult({ key, page, receivedAt: now }); setClock(now); setFailure(null); }
      } catch { if (!disposed) setFailure({ key, code: 'failed' }); }
      finally { pending = false; if (!disposed) setBusy(false); }
    };
    setBusy(false); void load();
    const interval = automatic ? window.setInterval(() => { void load(); }, 15000) : undefined;
    const visible = () => { if (automatic && !document.hidden) void load(); };
    document.addEventListener('visibilitychange', visible);
    return () => { disposed = true; request?.abort(); window.clearInterval(interval); document.removeEventListener('visibilitychange', visible); };
  }, [apiBase, headersKey, jobId, filter, before, key, automatic, refreshKey, reload]);
  useEffect(() => { const interval = window.setInterval(() => setClock(Date.now()), 1000); return () => window.clearInterval(interval); }, []);
  const current = result?.key === key ? result : null, error = failure?.key === key ? failure.code : null, page = current?.page;
  const stale = Boolean(error) || !current || Math.max(0, clock - current.receivedAt) > 30000;
  const format = (value: string) => new Date(value).toLocaleString(locale === 'de' ? 'de-DE' : 'en-GB');
  const step = (value: string) => t(('execution.step.' + value) as TranslationKey) ?? value;
  return <section className="initialExecutionsPanel serviceAlerts" aria-label={text.title}>
    <div className="sectionHeader"><h3>{text.title}</h3><button type="button" className="secondaryAction" disabled={busy} onClick={() => setReload(value => value + 1)}>{busy ? text.loading : text.refresh}</button></div>
    <p>{text.intro}</p>
    <form className="serviceToolbar" onSubmit={event => {
      event.preventDefault(); const candidate = jobDraft.trim(); if (candidate && !executionMonitorUuid(candidate)) { setInvalid(true); return; }
      setInvalid(false); setJobId(candidate); setCursors([]); setReload(value => value + 1);
    }}>
      <label>{text.job}<input value={jobDraft} maxLength={36} aria-invalid={invalid} onChange={event => { setJobDraft(event.target.value); setInvalid(false); }} /></label>
      <button type="submit" className="secondaryAction">{text.apply}</button><button type="button" className="ghostAction" disabled={!jobDraft && !jobId} onClick={() => { setJobDraft(''); setJobId(''); setCursors([]); setInvalid(false); }}>{text.clear}</button>
      <label>{text.filter}<select value={filter} onChange={event => { setFilter(event.target.value as InitialExecutionFilter); setCursors([]); }}>{INITIAL_EXECUTION_FILTERS.map(item => <option key={item} value={item}>{text.filters[item]}</option>)}</select></label>
    </form>
    {invalid && <p role="alert">{text.invalid}</p>}{error && <p className="serviceNotice" role="alert">{text[error]}</p>}
    {notice && <p role="status">{text[notice]}</p>}
    {page && <>
      <p>{text.observed}: <time dateTime={page.observedAt}>{format(page.observedAt)}</time>{stale && <> · <strong>{text.stale}</strong></>}</p>
      <button type="button" className="ghostAction" disabled={busy || stale} onClick={() => {
        try {
          const bytes = new TextEncoder().encode(JSON.stringify(page));
          if (bytes.byteLength > INITIAL_EXECUTION_MONITOR_LIMITS.responseBytes) throw new Error();
          const url = URL.createObjectURL(new Blob([bytes], { type: 'application/json' }));
          try { const link = document.createElement('a'); link.href = url; link.download = 'sodpub-initial-execution-page.json'; link.click(); }
          finally { window.setTimeout(() => URL.revokeObjectURL(url), 1000); }
          setNotice(null);
        } catch { setNotice('exportFailed'); }
      }}>{text.json}</button>
      <p className="muted">{text.inventory}: <time dateTime={page.inventoryObservedAt}>{format(page.inventoryObservedAt)}</time></p>
      <p>{text.appliedScope}: {page.selection.jobId ? <code>{page.selection.jobId}</code> : text.allDatasets}</p>
      {!page.accepting && <p className="serviceNotice">{text.stopping}</p>}
      <p>{text.retained}: {page.retained} · {text.selected}: {page.selection.total} · {text.matching}: {page.selection.matching}</p>
      <p className="muted">{text.counts}</p><dl className="executionMonitorCounts">{Object.entries(page.counts).map(([name, count]) => <div key={name}><dt>{text.countLabels[name as keyof typeof text.countLabels]}</dt><dd>{count}</dd></div>)}</dl>
      <p className="muted">{text.pagination}</p><div className="publicationActions">
        <button type="button" className="ghostAction" disabled={busy || !cursors.length} onClick={() => setCursors([])}>{text.first}</button>
        <button type="button" className="ghostAction" disabled={busy || !cursors.length} onClick={() => setCursors(value => value.slice(0, -1))}>{text.previous}</button>
        <button type="button" className="secondaryAction" disabled={busy || stale || !page.hasMore} onClick={() => { if (page.nextBefore) setCursors(value => [...value, page.nextBefore!]); }}>{text.next}</button>
      </div>
      {!page.items.length && <p>{text.empty}</p>}
      <div className="initialExecutionList" tabIndex={0} aria-label={text.title}>{page.items.map(row => <article key={row.jobId} className="serviceCard">
        <div className="serviceCardHeading"><h4>{row.title?.text ?? text.unknown}{row.title?.truncated && <> … <small>({text.shortened})</small></>}</h4><span className={'serviceBadge ' + (row.issue !== 'none' || row.phase === 'failed' ? 'down' : 'unknown')}>{text.phases[row.phase]}</span></div>
        <p>{text.filename}: {row.fileName?.text ?? text.unknown}{row.fileName?.truncated && <> … ({text.shortened})</>}</p><p><code>{row.jobId}</code> · {text.engines[row.engine]}{row.protocol && <> · <code>{row.protocol}</code></>}</p>
        {row.managed === false && row.manifestStatus && <p>{text.legacyStatus}: <code>{row.manifestStatus}</code></p>}
        {row.createdAt && <p>{text.created}: <time dateTime={row.createdAt}>{format(row.createdAt)}</time></p>}{row.operation && <p>{row.operation === 'prepare' ? text.preparation : text.completion}</p>}
        {row.active && <p role="status">{text.active}</p>}{row.queuePosition !== null && <p>{text.queue}: {row.queuePosition}</p>}{row.waitingForBroker && <p>{text.broker}</p>}
        {row.attempt !== null && <p>{text.attempt}: {row.attempt}</p>}{row.task && <p>{text.task}: {t(taskLabels[row.task.name])} · {row.task.resultReady ? text.ready : text.pending}</p>}
        {row.progress && <p>{text.step}: {step(row.progress.step)} · {t(('execution.progress.' + row.progress.status) as TranslationKey)} · <time dateTime={row.progress.timestamp}>{format(row.progress.timestamp)}</time></p>}
        {row.updatedAt && <p>{text.updated}: <time dateTime={row.updatedAt}>{format(row.updatedAt)}</time></p>}
        {row.journalObservedAt && <p>{text.journalObserved}: <time dateTime={row.journalObservedAt}>{format(row.journalObservedAt)}</time></p>}
        {row.issue !== 'none' && <p className="serviceNotice">{text.issue[row.issue]}</p>}{row.implementationCurrent === false && !['completed', 'cancelled'].includes(row.phase) && <p>{text.code}</p>}
        {onOpenJob && <button type="button" className="secondaryAction" disabled={navigationBusy} onClick={() => { void Promise.resolve(onOpenJob(row.jobId)).then(outcome => { if (live.current === key) setNotice(outcome === 'opened' ? 'opened' : outcome === 'unavailable' ? 'missing' : null); }).catch(() => undefined); }}>{text.open}</button>}
      </article>)}</div>
    </>}
    <p className="muted">{text.scope}</p>
  </section>;
}
