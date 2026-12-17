import { useEffect, useState } from 'react';
import type { ApiDataOwnershipObservation } from '../../../../packages/core/src/dataOwnership.js';
import type { Locale } from '../i18n.js';

const words = {
  de: {
    title: 'Besitz des Datenverzeichnisses', intro: 'Eine API verwaltet diese Installation. Die Sperre schützt gemeinsame Jobs, Entwürfe, Archive und Audit-Dateien vor einer zweiten gleichzeitig gestarteten API.',
    refresh: 'Besitzstatus prüfen', loading: 'Besitzstatus wird geprüft …', failed: 'Der aktuelle Besitzstatus ist nicht bestätigt. Eine ältere Anzeige ist kein aktueller Nachweis.', denied: 'Für diese Ansicht ist mindestens die Rolle Auditor erforderlich.',
    scope: 'Es gibt keine automatische Übernahme nach Zeitablauf. Nach einem unklaren Abbruch müssen alle API- und Wartungsprozesse beendet und die hinterlassene Sperre ausdrücklich geprüft werden.',
    owner: 'Instanz', host: 'Rechner/Container', pid: 'Prozess', started: 'Gestartet', checked: 'Geprüft', held: 'Sperre bestätigt', closing: 'Wird beendet', lost: 'Sperre verloren oder unlesbar', released: 'Sperre freigegeben', stale: 'Nicht aktuell bestätigt',
    lostHelp: 'Neue fachliche Anfragen sind gesperrt. Diese API nimmt die Sperre nicht selbst wieder auf. Serverzustand prüfen und anschließend geordnet beenden.',
    recovery: 'Wiederherstellung erfolgt ausschließlich am Server mit manageDataOwnership.js. Diese Anzeige entfernt keine Sperre und startet keinen Auftrag.'
  },
  en: {
    title: 'Data directory ownership', intro: 'One API owns this installation. The claim protects shared jobs, drafts, archives and audit files from a second concurrently started API.',
    refresh: 'Inspect ownership', loading: 'Checking ownership …', failed: 'Current ownership is unconfirmed. An earlier observation is not current evidence.', denied: 'This view requires at least the Auditor role.',
    scope: 'There is no automatic takeover after a timeout. After an uncertain interruption, stop all API and maintenance processes and explicitly inspect the retained claim.',
    owner: 'Instance', host: 'Host/container', pid: 'Process', started: 'Started', checked: 'Checked', held: 'Claim confirmed', closing: 'Stopping', lost: 'Claim lost or unreadable', released: 'Claim released', stale: 'Not currently confirmed',
    lostHelp: 'New domain requests are blocked. This API will not reacquire the claim automatically. Inspect server state and then stop it cleanly.',
    recovery: 'Recovery runs only on the server through manageDataOwnership.js. This view removes no claim and starts no job.'
  }
} as const;
function valid(value: ApiDataOwnershipObservation) {
  return value && value.schemaVersion === 'sodpub-api-data-ownership-observation-1' && ['held', 'closing', 'lost', 'released'].includes(value.state)
    && value.owner?.schemaVersion === 'sodpub-api-data-owner-1' && typeof value.owner.id === 'string' && typeof value.owner.hostname === 'string'
    && Number.isSafeInteger(value.owner.pid) && typeof value.owner.startedAt === 'string' && Number.isFinite(Date.parse(value.owner.startedAt))
    && Number.isFinite(Date.parse(value.checkedAt));
}
export default function DataOwnershipPanel({ apiBase, requestHeaders, locale, automatic, refreshKey }: {
  apiBase: string; requestHeaders: Record<string, string>; locale: Locale; automatic: boolean; refreshKey: number;
}) {
  const text = words[locale], headersKey = JSON.stringify(requestHeaders);
  const [state, setState] = useState<ApiDataOwnershipObservation | null>(null), [failure, setFailure] = useState<'failed' | 'denied' | null>(null);
  const [busy, setBusy] = useState(false), [reload, setReload] = useState(0), [clock, setClock] = useState(Date.now()), [received, setReceived] = useState(0);
  useEffect(() => {
    let disposed = false, pending = false; let request: AbortController | undefined;
    const run = async () => {
      if (pending || document.hidden) return;
      pending = true; request = new AbortController(); setBusy(true);
      try {
        const response = await fetch(apiBase + '/api/ops/data-ownership', { headers: JSON.parse(headersKey), cache: 'no-store', redirect: 'error', signal: AbortSignal.any([request.signal, AbortSignal.timeout(8000)]) });
        if (!response.ok) { if (!disposed) setFailure([401, 403].includes(response.status) ? 'denied' : 'failed'); return; }
        const result = await response.json() as ApiDataOwnershipObservation;
        if (!valid(result)) throw new Error();
        if (!disposed) { setState(result); setFailure(null); setReceived(Date.now()); }
      } catch { if (!disposed) setFailure('failed'); }
      finally { pending = false; if (!disposed) setBusy(false); }
    };
    void run();
    const timer = automatic ? window.setInterval(() => { void run(); }, 15000) : undefined;
    const visible = () => { if (automatic && !document.hidden) void run(); };
    document.addEventListener('visibilitychange', visible);
    return () => { disposed = true; request?.abort(); window.clearInterval(timer); document.removeEventListener('visibilitychange', visible); };
  }, [apiBase, headersKey, automatic, refreshKey, reload]);
  useEffect(() => { const timer = window.setInterval(() => setClock(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const stale = Boolean(failure) || clock - received > 30000;
  const format = (value: string) => new Date(value).toLocaleString(locale === 'de' ? 'de-DE' : 'en-GB');
  return <section className="dataOwnershipPanel serviceAlerts" aria-label={text.title}>
    <div className="sectionHeader"><h3>{text.title}</h3><button type="button" disabled={busy} onClick={() => setReload(value => value + 1)}>{busy ? text.loading : text.refresh}</button></div>
    <p>{text.intro}</p>{failure && <p role="alert">{text[failure]}</p>}
    {state && <><p className={`serviceBadge ${stale ? 'unknown' : state.state === 'held' ? 'up' : state.state === 'closing' ? 'degraded' : state.state === 'released' ? 'disabled' : 'down'}`} role="status">{stale ? text.stale : text[state.state]}</p>
      <dl><dt>{text.owner}</dt><dd><code>{state.owner.id}</code></dd><dt>{text.host}</dt><dd>{state.owner.hostname}</dd><dt>{text.pid}</dt><dd>{state.owner.pid}</dd>
        <dt>{text.started}</dt><dd>{format(state.owner.startedAt)}</dd><dt>{text.checked}</dt><dd>{format(state.checkedAt)}</dd></dl>
      {state.state === 'lost' && <p role="alert">{text.lostHelp}</p>}</>}
    <p>{text.scope}</p><p className="muted">{text.recovery}</p>
  </section>;
}
