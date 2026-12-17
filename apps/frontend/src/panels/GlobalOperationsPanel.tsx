import { localeText } from '../i18n.js';
import { useEffect, useRef, useState } from 'react';
import { LOCAL_OPERATION_FILTERS, publicationNeedsInspection, type LocalOperationFilter, type LocalOperationPage } from '../../../../packages/core/src/localOperations.js';
import type { Locale } from '../i18n.js';
import { isLocalOperationPage, operationUuid } from './localOperationObservations.js';
import { stoppedOperationNeedsInspection } from '../../../../packages/core/src/localOperationStop.js';

const words = {
  de: {
    title: 'Aufträge aller Datensätze', intro: 'Metadatenprüfung, RDF-Export und RDF-Zusammenstellungen, Paketaufbau, Archivierung und Portalübertragungen aus der gemeinsamen API-Warteschlange. Die Anzeige liest den gespeicherten Verlauf und führt keine Aufträge aus.',
    refresh: 'Aufträge aktualisieren', loading: 'Aufträge werden gelesen …', failed: 'Der aktuelle Aufgabenstand ist nicht bestätigt. Frühere Beobachtungen bleiben als solche gekennzeichnet.', denied: 'Mindestens die Rolle Auditor ist erforderlich.',
    all: 'Alle Aufträge', pending: 'Wartend oder laufend', 'needs-inspection': 'Prüfung noch zu dokumentieren', filter: 'Auswahl', job: 'Datensatzkennung (optional)', apply: 'Datensatz auswählen', clear: 'Alle Datensätze', invalidJob: 'Bitte eine vollständige kleingeschriebene UUID v4 aus der Datensatzansicht eingeben.',
    counts: 'Zähler für die ausgewählten Datensätze; unabhängig vom Verlaufsfilter.', observed: 'Beobachtet', stale: 'Nicht aktuell bestätigt', retained: 'Aufträge in der gesamten Ablage', queued: 'Wartend', running: 'Laufend', interrupted: 'Abbrüche ohne Sichtung', inspection: 'Ungeklärte Portalversuche',
    overlap: 'Die beiden Prüfbedarfe können denselben Auftrag betreffen. Der Prüffilter zählt ihn einmal.', empty: 'Keine Aufträge in dieser Auswahl.', window: 'Einträge auf dieser Seite', matching: 'Passende Aufträge zum Beobachtungszeitpunkt',
    pagination: 'Bis zu 100 Einträge je Seite, neueste zuerst. Seiten sind einzelne Beobachtungen; neue Aufträge oder Prüfungen können die Auswahl während des Blätterns ändern.', next: 'Ältere Einträge', previous: 'Vorherige Seite', first: 'Neueste Einträge',
    jobLabel: 'Datensatz', operation: 'Auftrag', details: 'Begründung, Schritte und Hinweise', scope: 'Die erste CSV-Verarbeitung besitzt eine eigene Ablaufsteuerung. Zum Steuern oder Prüfen eines Auftrags den zugehörigen Datensatz und dort Hintergrundaufgaben öffnen.',
    stopping: 'Die Warteschlange nimmt keine neuen Aufträge an.', issues: 'Hinweise zur Ablage', inspected: 'Prüfung dokumentiert', openJob: 'Datensatz im Arbeitsbereich öffnen', opened: 'Datensatz ausgewählt. Der Arbeitsbereich zeigt den aktuellen Stand.', missingJob: 'Der aktuelle Datensatz konnte nicht vollständig gelesen werden. Die gespeicherte Auftragsbeobachtung bleibt erhalten.'
  },
  en: {
    title: 'Operations across datasets', intro: 'Metadata validation, RDF export and composition retention, package rebuilding, archiving and portal transfers in the shared API queue. This view reads retained history and never executes operations.',
    refresh: 'Refresh operations', loading: 'Reading operations …', failed: 'Current operation state is unconfirmed. Earlier observations remain labelled as such.', denied: 'At least the Auditor role is required.',
    all: 'All operations', pending: 'Queued or running', 'needs-inspection': 'Inspection not yet recorded', filter: 'Selection', job: 'Dataset identifier (optional)', apply: 'Select dataset', clear: 'All datasets', invalidJob: 'Enter a complete lowercase UUID v4 from the dataset view.',
    counts: 'Counts for the selected datasets, independent of the history filter.', observed: 'Observed', stale: 'Not currently confirmed', retained: 'Operations in the entire store', queued: 'Queued', running: 'Running', interrupted: 'Uninspected interruptions', inspection: 'Unknown portal outcomes',
    overlap: 'Both inspection counts can refer to one operation. The inspection filter counts it once.', empty: 'No operations in this selection.', window: 'Entries on this page', matching: 'Matching operations at observation time',
    pagination: 'Up to 100 entries per page, newest first. Pages are separate observations; new operations or inspections can change the selection while browsing.', next: 'Older entries', previous: 'Previous page', first: 'Newest entries',
    jobLabel: 'Dataset', operation: 'Operation', details: 'Rationale, steps and observations', scope: 'Initial CSV processing has its own coordinator. To control or inspect an operation, open its dataset and Background operations there.',
    stopping: 'The queue is not accepting new operations.', issues: 'Storage observations', inspected: 'Inspection recorded', openJob: 'Open dataset in workbench', opened: 'Dataset selected. The workbench shows its current state.', missingJob: 'The complete current dataset could not be read. The retained operation observation remains available.'
  }
} as const;

/** Independent read-only observation; never mount job mutation controls in the global monitor. */
export default function GlobalOperationsPanel({ apiBase, requestHeaders, locale, automatic, refreshKey, navigationBusy = false, onOpenJob }: {
  apiBase: string; requestHeaders: Record<string, string>; locale: Locale; automatic: boolean; refreshKey: number;
  navigationBusy?: boolean; onOpenJob?: (jobId: string) => 'opened' | 'cancelled' | 'unavailable' | Promise<'opened' | 'cancelled' | 'unavailable'>;
}) {
  const text = words[locale], operations = localeText(locale, 'localOperationsText'), stopWords = localeText(locale, 'operationStopText');
  const [jobDraft, setJobDraft] = useState(''), [jobId, setJobId] = useState(''), [invalidJob, setInvalidJob] = useState(false);
  const [filter, setFilter] = useState<LocalOperationFilter>('all'), [cursors, setCursors] = useState<string[]>([]);
  const [reload, setReload] = useState(0), [busy, setBusy] = useState(false), [clock, setClock] = useState(Date.now());
  const [result, setResult] = useState<{ key: string; page: LocalOperationPage; receivedAt: number } | null>(null);
  const [failure, setFailure] = useState<{ key: string; code: 'failed' | 'denied' } | null>(null);
  const [navigationNotice, setNavigationNotice] = useState<'opened' | 'missingJob' | null>(null);
  const headersKey = JSON.stringify(requestHeaders), before = cursors.at(-1);
  const key = JSON.stringify([apiBase, headersKey, jobId, filter, before]);
  const live = useRef<string | null>(key); live.current = key;
  useEffect(() => { live.current = key; return () => { live.current = null; }; }, [key]);
  useEffect(() => setNavigationNotice(null), [key]);
  useEffect(() => {
    let disposed = false, pending = false; let request: AbortController | undefined;
    const load = async () => {
      if (pending || document.hidden) return;
      pending = true; setBusy(true); request = new AbortController();
      try {
        const query = new URLSearchParams({ filter, ...(before ? { before } : {}) });
        const response = await fetch(apiBase + '/api/' + (jobId ? `jobs/${jobId}/operations` : 'operations') + '?' + query,
          { headers: JSON.parse(headersKey), cache: 'no-store', redirect: 'error', signal: AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]) });
        if (!response.ok) {
          if (!disposed) setFailure({ key, code: [401, 403].includes(response.status) ? 'denied' : 'failed' });
          return;
        }
        const page: unknown = await response.json();
        if (!isLocalOperationPage(page) || !page.selection || page.selection.filter !== filter || (jobId && page.items.some(item => item.record.jobId !== jobId))) throw new Error();
        if (!disposed) { const now = Date.now(); setResult({ key, page, receivedAt: now }); setClock(now); setFailure(null); }
      } catch { if (!disposed) setFailure({ key, code: 'failed' }); }
      finally { pending = false; if (!disposed) setBusy(false); }
    };
    setBusy(false); void load();
    const timer = automatic ? window.setInterval(() => { void load(); }, 15000) : undefined;
    const visible = () => { if (automatic && !document.hidden) void load(); };
    document.addEventListener('visibilitychange', visible);
    return () => { disposed = true; request?.abort(); window.clearInterval(timer); document.removeEventListener('visibilitychange', visible); };
  }, [apiBase, headersKey, jobId, filter, before, key, automatic, refreshKey, reload]);
  useEffect(() => { const timer = window.setInterval(() => setClock(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const current = result?.key === key ? result : null, error = failure?.key === key ? failure.code : null;
  const page = current?.page, stale = Boolean(error) || !current || Math.max(0, clock - current.receivedAt) > 30000;
  const format = (value: string) => new Date(value).toLocaleString(locale === 'de' ? 'de-DE' : 'en-GB');
  const label = (key: keyof typeof operations) => operations[key];
  return <section className="globalOperationsPanel serviceAlerts" aria-label={text.title}>
    <div className="sectionHeader"><h3>{text.title}</h3><button type="button" disabled={busy} onClick={() => setReload(value => value + 1)}>{busy ? text.loading : text.refresh}</button></div>
    <p>{text.intro}</p>
    <form className="serviceToolbar" onSubmit={event => {
      event.preventDefault(); const candidate = jobDraft.trim();
      if (candidate && !operationUuid(candidate)) { setInvalidJob(true); return; }
      setInvalidJob(false); setJobId(candidate); setCursors([]); setReload(value => value + 1);
    }}>
      <label>{text.job}<input value={jobDraft} maxLength={36} onChange={event => { setJobDraft(event.target.value); setInvalidJob(false); }} aria-invalid={invalidJob} /></label>
      <button type="submit">{text.apply}</button><button type="button" disabled={!jobId && !jobDraft} onClick={() => { setJobDraft(''); setJobId(''); setCursors([]); setInvalidJob(false); }}>{text.clear}</button>
      <label>{text.filter}<select value={filter} onChange={event => { setFilter(event.target.value as LocalOperationFilter); setCursors([]); }}>{LOCAL_OPERATION_FILTERS.map(value => <option key={value} value={value}>{text[value]}</option>)}</select></label>
    </form>
    {invalidJob && <p role="alert">{text.invalidJob}</p>}{error && <p role="alert">{text[error]}</p>}
    {navigationNotice && <p role={navigationNotice === 'missingJob' ? 'alert' : 'status'}>{text[navigationNotice]}</p>}
    {!page && cursors.length > 0 && <button type="button" onClick={() => setCursors([])}>{text.first}</button>}
    {!page && !error && <p role="status">{text.loading}</p>}
    {page && <>
      <p>{jobId ? <>{text.jobLabel}: <code>{jobId}</code></> : text.clear}</p>
      <p>{text.observed}: <time dateTime={page.observedAt}>{format(page.observedAt)}</time>{stale && <> · <strong>{text.stale}</strong></>}</p>
      {!page.healthy && <p role="alert">{operations['operations.unhealthy']}</p>}{page.healthy && !page.accepting && <p role="status">{text.stopping}</p>}
      <p className="muted">{text.counts}</p>
      {page.stopRequested !== undefined && <p>{stopWords['operationStop.pendingCount']}: {page.stopRequested}</p>}
      {page.stoppedInspectionRequired !== undefined && <p>{stopWords['operationStop.inspectionCount']}: {page.stoppedInspectionRequired}</p>}
      <div className="serviceSummary" aria-live="polite">{([['retained', page.retained], ['queued', page.queued], ['running', page.running], ['interrupted', page.interrupted], ['inspection', page.inspectionRequired ?? 0]] as const).map(([name, amount]) =>
        <span className={`serviceBadge ${stale ? 'stale' : (name === 'inspection' || name === 'interrupted') && amount ? 'degraded' : 'unknown'}`} key={name}>{text[name]}: {amount}</span>)}</div>
      <p className="muted">{text.overlap}</p><p>{text.window}: {page.items.length} · {text.matching}: {page.selection?.matching}</p>
      <p className="muted">{text.pagination}</p>
      <div className="serviceToolbar"><button type="button" disabled={!cursors.length} onClick={() => setCursors([])}>{text.first}</button>
        <button type="button" disabled={!cursors.length} onClick={() => setCursors(value => value.slice(0, -1))}>{text.previous}</button>
        <button type="button" disabled={busy || stale || !page.selection?.hasMore} onClick={() => { const cursor = page.selection?.nextBefore; if (cursor) setCursors(value => [...value, cursor]); }}>{text.next}</button></div>
      {!page.items.length && <p>{text.empty}</p>}
      <div className="globalOperationList">{page.items.map(({ record }) => <article className="serviceCard" key={record.operationId}>
        <h4>{label(('operations.' + record.kind) as keyof typeof operations)}</h4>
        <p><span className={`serviceBadge ${stale ? 'stale' : publicationNeedsInspection(record) || stoppedOperationNeedsInspection(record) || record.phase === 'interrupted' && !record.recoveryAcknowledgement ? 'degraded' : record.phase === 'failed' || record.result?.publication?.outcome === 'rejected' ? 'down' : 'unknown'}`}>{record.stop?.status === 'stopped' ? stopWords['operationStop.status.stopped'] : label(('operations.' + (record.phase === 'failed' ? 'failedPhase' : record.phase)) as keyof typeof operations)}</span> · <time dateTime={record.updatedAt}>{format(record.updatedAt)}</time></p>
        {record.stop && <p>{stopWords[`operationStop.status.${record.stop.status}`]} · <code>{record.stop.controlId}</code></p>}
        {record.phase === 'running' && record.commitFence && <p>{stopWords['operationStop.fenced']}</p>}
        {stoppedOperationNeedsInspection(record) && <p>{stopWords['operationStop.effects']}</p>}
        <p>{text.jobLabel}: <code>{record.jobId}</code><br />{text.operation}: <code>{record.operationId}</code></p>
        {onOpenJob && <button type="button" disabled={navigationBusy} onClick={() => {
          void Promise.resolve(onOpenJob(record.jobId)).then(outcome => { if (live.current === key) setNavigationNotice(outcome === 'opened' ? 'opened' : outcome === 'unavailable' ? 'missingJob' : null); }).catch(() => undefined);
        }}>{text.openJob}</button>}
        {record.result?.publication && <p>{label(('operations.publication.' + record.result.publication.outcome) as keyof typeof operations)}{record.result.publication.httpStatus && <> · HTTP {record.result.publication.httpStatus}</>}</p>}
        {record.result?.archive && <><p>{operations['operations.archiveRetained']}</p><p><code>{record.result.archive.receiptSha256}</code></p></>}
        {record.result?.rdf && <><p>{label(record.result.rdf.alreadyExported ? 'operations.rdfReused' : 'operations.rdfRetained')}</p><p><code>{record.result.rdf.turtleSha256}</code></p></>}
        {record.result?.composition && <><p>{label(record.result.composition.alreadyRetained ? 'operations.compositionReused' : 'operations.compositionRetained')}</p>
          <p>{operations['operations.compositionOriginal']}: {record.result.composition.entry.actor} · {record.result.composition.entry.createdAt}<br /><code>{record.result.composition.entry.receiptSha256}</code></p></>}
        {record.input.composition && <details><summary>{operations['operations.compositionSelection']}</summary><pre>{JSON.stringify({ jobIds: record.input.composition.jobIds, policy: record.input.composition.policy }, null, 2)}</pre></details>}
        {record.result && !record.result.publication && !record.result.archive && !record.result.rdf && !record.result.composition && <p>{label((record.result.metadataConforms ?? record.result.packageValid) === true ? 'operations.valid' : 'operations.invalid')}</p>}
        {publicationNeedsInspection(record) && <p>{operations['operations.inspectionRequired']}</p>}
        <details><summary>{text.details}</summary><p>{record.verifiedActor?.displayName ?? record.actor} · {record.rationale}</p>
          {record.stop && <p>{stopWords['operationStop.actor']}: {record.stop.verifiedActor?.displayName ?? record.stop.actor} · {record.stop.rationale}</p>}
          {record.error && <p><code>{record.error.code}</code></p>}
          {record.publicationInspection && <p>{text.inspected}: {record.publicationInspection.verifiedActor?.displayName ?? record.publicationInspection.actor} · {record.publicationInspection.rationale}</p>}
          {record.recoveryAcknowledgement && <p>{operations['operations.acknowledged']}: {record.recoveryAcknowledgement.rationale}</p>}
          <ul>{record.history.map((step, index) => <li key={index}><time dateTime={step.at}>{format(step.at)}</time> · <code>{step.event}</code></li>)}</ul>
        </details>
      </article>)}</div>
      {page.issues.length > 0 && <details><summary>{text.issues}</summary><ul>{page.issues.map((issue, index) => <li key={index}><code>{issue.code}</code>{issue.operationId && <> · <code>{issue.operationId}</code></>}</li>)}</ul></details>}
    </>}
    <p className="muted">{text.scope}</p>
  </section>;
}
