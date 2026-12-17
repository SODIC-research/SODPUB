import { useEffect, useRef, useState } from 'react';
import { PROCESS_EVENT_COLLECTION_LIMITS as limits, PROCESS_EVENT_EXPORT_FORMATS, isProcessAuditSnapshot, isProcessEventSelection, processCaseUuid, type ProcessEventExportFormat, type ProcessAuditSnapshot, type ProcessEventSelection } from '../../../../packages/core/src/processEventCollections.js';
import type { Locale } from '../i18n.js';
import { readProcessExport, ProcessExportError } from './processExportClient.js';
import { saveArchivalBytes } from './archivalDownload.js';

const words = {
  de: {
    title: 'Prozessereignisse mehrerer Datensätze exportieren',
    intro: 'Wähle 2 bis 50 Fall-UUIDs ausdrücklich aus. Alle Fälle werden bis zu derselben gespeicherten Audit-Grenze exportiert, unabhängig von Seite und Eintragsartfilter. Die Auswahl startet keine Jobs und ändert keine Audit-Einträge.',
    ids: 'Fall-UUIDs (eine pro Zeile oder durch Kommas getrennt)', add: 'Aktuellen Auftragsfilter hinzufügen', capture: 'Auswahl und Audit-Stand festhalten',
    invalid: '2 bis 50 unterschiedliche, vollständige kleingeschriebene UUIDs eingeben. Doppelte Kennungen bitte entfernen.', unavailable: 'Ein aktueller lesbarer Audit-Stand ist erforderlich. Audit-Status aktualisieren.',
    selected: 'Festgehaltene Fälle', pin: 'Gemeinsame Audit-Grenze', hash: 'Hash dieser Audit-Grenze', emptyHead: 'Leeres Audit-Protokoll',
    frozen: 'Die Grenze bleibt beim automatischen Aktualisieren fest. Eine geänderte Auswahl muss erneut festgehalten werden; für neuere Ereignisse den aktuellen Stand erneut übernehmen.',
    json: 'Geprüfte Sammlung als JSON', csv: 'Geprüfte Ereignisse als CSV', busy: 'Vollständige Sammlung wird geprüft …', cancel: 'Export abbrechen', cancelled: 'Export abgebrochen; Verarbeitung und Audit bleiben unverändert.',
    xes: 'Geprüfte Beobachtungen als XES', representation: 'Ein gespeicherter Text ist in XML 1.0 nicht verlustfrei darstellbar. Bitte JSON verwenden; es wurde keine XES-Datei gespeichert.',
    xesScope: 'XES gruppiert jeden ausgewählten Fall als eigenen Trace, auch ohne Ereignisse. Aktivitäten bleiben originale Audit-Ereignistypen; time:timestamp bezeichnet die lokale Audit-Speicherung. Keine erfundenen Start-/Endpaare. Ereignisse bleiben innerhalb jedes Falls in Audit-Reihenfolge; die ursprüngliche globale Sequenz steht am Ereignis. Der Browser prüft Bytes und Quellbindung, nicht das XES-Schema oder einen Analyse-Import.',
    saved: 'Datei nach Prüfung bereitgestellt. SHA-256:', denied: 'Für diesen Export ist mindestens die Rolle Auditor erforderlich.', conflict: 'Ein Export läuft bereits oder die ausgewählte Quelle passt nicht mehr. Nach Prüfung ausdrücklich erneut versuchen.',
    tooLarge: 'Die vollständige Auswahl überschreitet die Exportgrenze. Weniger Fälle auswählen; es wurde kein Teilausschnitt exportiert.', failed: 'Die Sammlung oder ihre Prüfsummen sind nicht bestätigt. Es wurde keine Datei gespeichert.',
    scope: 'JSON hält auch ausdrücklich ausgewählte Fälle ohne Ereignisse fest. CSV enthält nur vorhandene Ereignisse und bei leerer Auswahlhistorie nur die Kopfzeile. Fehlende Ereignisse beweisen weder fehlende Aktivität noch das Fehlen eines Datensatzes. Zeitpunkte sind lokale Speicherbeobachtungen, keine gemessene Bearbeitungsdauer. Keine Personennamen, Begründungen oder Roh-Payloads.',
    bounds: 'Grenzen: 50 Fälle, 20.000 Ereignisse insgesamt, 10.000 pro Fall, 64 MiB ausgewählte Quellprotokolle und 16 MiB Export. Die Prüfsumme bestätigt die geladenen Bytes; sie ist keine digitale Signatur.'
  },
  en: {
    title: 'Export process events across datasets',
    intro: 'Explicitly select 2–50 case UUIDs. All cases use the same retained audit boundary, independently of the visible page and record-kind filter. Selection starts no jobs and changes no audit records.',
    ids: 'Case UUIDs (one per line or comma-separated)', add: 'Add current job filter', capture: 'Pin selection and audit snapshot',
    invalid: 'Enter 2–50 distinct complete lowercase UUIDs. Remove duplicate identifiers.', unavailable: 'A current readable audit observation is required. Refresh audit status.',
    selected: 'Pinned cases', pin: 'Shared audit boundary', hash: 'Audit boundary hash', emptyHead: 'Empty audit ledger',
    frozen: 'The boundary stays fixed during automatic refresh. Changed selections need explicit pinning again; pin the latest observation again to include newer events.',
    json: 'Checked collection as JSON', csv: 'Checked events as CSV', busy: 'Checking complete collection …', cancel: 'Cancel export', cancelled: 'Export cancelled; processing and audit remain unchanged.',
    xes: 'Checked observations as XES', representation: 'A retained text cannot be represented losslessly in XML 1.0. Use JSON; no XES file was saved.',
    xesScope: 'XES groups each selected case into its own trace, including empty cases. Activities remain original audit event types; time:timestamp denotes local audit retention. No invented start/complete pairs. Events retain audit order within each case; their original global sequence is an event attribute. The browser verifies bytes and source binding, not the XES schema or an analysis import.',
    saved: 'File provided after verification. SHA-256:', denied: 'At least the Auditor role is required for this export.', conflict: 'Another export is active or the selected source no longer matches. Inspect and explicitly retry.',
    tooLarge: 'The complete selection exceeds an export limit. Select fewer cases; no partial collection was exported.', failed: 'The collection or its checksums are unconfirmed. No file was saved.',
    scope: 'JSON preserves explicitly selected cases with no retained events. CSV contains only existing events and only a header when no selected events exist. Missing events establish neither missing activity nor dataset absence. Timestamps are local retention observations, not measured task durations. No personal names, rationales or raw payloads.',
    bounds: 'Limits: 50 cases, 20,000 total events, 10,000 per case, 64 MiB selected source records and 16 MiB output. The checksum confirms downloaded bytes; it is not a digital signature.'
  }
} as const;
export default function ProcessEventCollectionPanel({ apiBase, headers, locale, snapshot, available, currentScope }: {
  apiBase: string; headers: Record<string, string>; locale: Locale; snapshot: ProcessAuditSnapshot | null; available: boolean; currentScope: string;
}) {
  const text = words[locale], [draft, setDraft] = useState(''), [invalid, setInvalid] = useState(false);
  const [pinned, setPinned] = useState<{ key: string; selection: ProcessEventSelection } | null>(null);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [error, setError] = useState<keyof typeof text | null>(null);
  const context = JSON.stringify([apiBase, headers, snapshot?.storeId]), key = JSON.stringify([context, draft]);
  const live = useRef(key); live.current = key;
  const controller = useRef<AbortController | null>(null);
  useEffect(() => { setBusy(false); setError(null); setMessage(''); return () => { controller.current?.abort(); controller.current = null; }; }, [key]);
  const selection = pinned?.key === key ? pinned.selection : null;
  const capture = () => {
    const caseIds = draft.trim().split(/[\s,;]+/).filter(Boolean).sort();
    const candidate = snapshot && { caseIds, storeId: snapshot.storeId, through: snapshot.headSequence, headSha256: snapshot.headSha256 };
    if (!candidate || !available || !isProcessAuditSnapshot(snapshot)) { setError('unavailable'); return; }
    if (!isProcessEventSelection(candidate)) { setInvalid(true); return; }
    setPinned({ key, selection: candidate }); setInvalid(false); setError(null); setMessage('');
  };
  const cancel = () => { controller.current?.abort(); controller.current = null; setBusy(false); setError(null); setMessage(text.cancelled); };
  const download = async (format: ProcessEventExportFormat) => {
    if (!selection || busy || !available || controller.current) return;
    const request = new AbortController(), captured = key; controller.current = request; setBusy(true); setError(null); setMessage('');
    try {
      const exported = await readProcessExport({ url: apiBase + '/api/ops/audit/process-log/collection', headers, format, selection,
        snapshot: { storeId: selection.storeId, headSequence: selection.through, headSha256: selection.headSha256 }, signal: AbortSignal.any([request.signal, AbortSignal.timeout(120000)]), maximumBytes: limits.outputBytes });
      if (controller.current !== request || live.current !== captured || request.signal.aborted) return;
      saveArchivalBytes(exported.bytes, `sodpub-process-collection-${exported.selectionSha256}-head-${selection.through}.${format}`, PROCESS_EVENT_EXPORT_FORMATS[format]);
      setMessage(text.saved + ' ' + exported.sha256);
    } catch (failure) { if (controller.current === request && live.current === captured && !request.signal.aborted) setError(failure instanceof ProcessExportError ? failure.code : 'failed'); }
    finally { if (controller.current === request) { controller.current = null; setBusy(false); } }
  };
  return <details className="processCollectionPanel"><summary>{text.title}</summary><p>{text.intro}</p>
    <label>{text.ids}<textarea rows={5} maxLength={4096} value={draft} aria-invalid={invalid} disabled={busy} onChange={event => { setDraft(event.target.value); setInvalid(false); }} /></label>
    <div className="auditFilters"><button type="button" className="ghostAction" disabled={busy || !processCaseUuid(currentScope) || draft.trim().split(/[\s,;]+/).includes(currentScope) || draft.length + 37 > 4096} onClick={() => { setDraft(value => value + (value.trim() ? '\n' : '') + currentScope); setInvalid(false); }}>{text.add}</button>
      <button type="button" className="secondaryAction" disabled={busy || !available} onClick={capture}>{text.capture}</button></div>
    {invalid && <p role="alert">{text.invalid}</p>}{!available && <p>{text.unavailable}</p>}{error && <p role="alert">{text[error]}</p>}{message && <p className="executionHash" role="status">{message}</p>}
    {selection && <><p>{text.selected}: {selection.caseIds.length} · {text.pin}: {selection.through}</p><p>{text.hash}: <code className="executionHash">{selection.headSha256 ?? text.emptyHead}</code></p>
      <details><summary>{text.selected}</summary><ul>{selection.caseIds.map(caseId => <li key={caseId}><code>{caseId}</code></li>)}</ul></details><p>{text.frozen}</p>
      <div className="auditFilters"><button type="button" className="secondaryAction" disabled={busy || !available} onClick={() => void download('json')}>{text.json}</button>
        <button type="button" className="secondaryAction" disabled={busy || !available} onClick={() => void download('csv')}>{text.csv}</button>
        <button type="button" className="secondaryAction" disabled={busy || !available} onClick={() => void download('xes')}>{text.xes}</button>
        {busy && <button type="button" className="ghostAction" onClick={cancel}>{text.cancel}</button>}</div></>}
    {busy && <p role="status">{text.busy}</p>}<p className="muted">{text.scope}</p><p className="muted">{text.xesScope}</p><p className="muted">{text.bounds}</p>
  </details>;
}
