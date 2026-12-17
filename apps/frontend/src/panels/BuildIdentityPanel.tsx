import { useEffect, useRef, useState } from 'react';
import { BUILD_LIMITS, isBuildObservation, isBuildSummary, canonicalBuildIdentity, type BuildObservation, type BuildSummary } from '../../../../packages/core/src/buildIdentityProtocol.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { digestArchivalBytes, saveArchivalBytes } from './archivalDownload.js';
import type { Locale } from '../i18n.js';

const words = {
  de: {
    title: 'Softwarestand und Build-Kennungen', intro: 'Lade die aufgezeichneten Build-Daten. Die vollständige Prüfung der ausgewählten Quell- und Ausgabedateien startet nur ausdrücklich.',
    load: 'Build-Daten laden', verify: 'Dateien aktuell prüfen', cancel: 'Prüfung abbrechen', save: 'Beobachtung als JSON laden', busy: 'Build-Beobachtung wird geladen oder geprüft …',
    denied: 'Mindestens die Rolle Auditor ist erforderlich. Frühere Daten wurden ausgeblendet.', failed: 'Beobachtung nicht aktuell bestätigt. Vorhandene Werte bleiben eine frühere Beobachtung.',
    conflict: 'Eine vollständige Build-Prüfung läuft bereits. Später ausdrücklich erneut versuchen.', cancelled: 'Prüfung abgebrochen; Build und Jobs bleiben unverändert.',
    absent: 'Für diese API wurde noch kein Build protokolliert. Der vollständige Projekt-Build erzeugt lokale Kennungen; Docker-Images erhalten eigene Build-Daten.',
    invalid: 'Das gespeicherte Build-Protokoll ist ungültig oder widersprüchlich.', unavailable: 'Build-Daten beziehungsweise Dateiprüfung sind nicht vollständig verfügbar.',
    recorded: 'Aufgezeichneter Build', identity: 'Build-Kennung', source: 'Quellstand', output: 'Erzeugte API-/Core-Dateien', version: 'Version / Build-Modus',
    builder: 'Build-Node / Plattform / Architektur', runtime: 'Aktuelle API-Laufzeit', execution: 'API-Ausführung', typescript: 'TypeScript-Quellen; kein laufender Docker-Build nachgewiesen', compiled: 'Kompiliertes JavaScript',
    frontendSame: 'Frontend meldet denselben Quellstand wie der API-Build. Die Frontend-Dateien wurden dadurch nicht vollständig geprüft.',
    frontendDifferent: 'Frontend und API melden unterschiedliche Quellstände oder Versionen. Deployment prüfen.', frontendUnknown: 'Frontend-Build-Kennung nicht verfügbar oder noch nicht geladen.',
    versionDifferent: 'Aufgezeichnete und laufende API-Version unterscheiden sich.', notRequested: 'Dateien noch nicht aktuell geprüft.', matched: 'Alle ausgewählten Dateien entsprachen bei der Prüfung dem Build-Protokoll.',
    different: 'Ausgewählte Dateien fehlen, wurden geändert oder sind hinzugekommen.', partial: 'Prüfung unvollständig; Zähler sind nur Teilbeobachtungen.',
    checked: 'Untersuchte Einträge', changed: 'Geändert', missing: 'Fehlend', unexpected: 'Zusätzlich', truncated: 'Weitere Abweichungen sind nicht einzeln aufgeführt.',
    time: 'Beobachtung vom', bases: 'Deklarierte Docker-Basisreferenzen', scope: 'Datei- und Build-Beobachtungen sind keine digitale Signatur oder gemessene Verfügbarkeit. Installierte Abhängigkeitsbytes, reale Image-ID/-Digest, externe Konfiguration, Volumes und Dienste sind damit nicht vollständig nachgewiesen.'
  },
  en: {
    title: 'Software state and build identities', intro: 'Load recorded build data. Complete verification of the selected source/output files requires an explicit request.',
    load: 'Load build data', verify: 'Verify current files', cancel: 'Cancel verification', save: 'Download observation JSON', busy: 'Loading or verifying the build observation …',
    denied: 'At least the Auditor role is required. Previous data was hidden.', failed: 'Observation is not currently confirmed. Retained values describe an earlier observation.',
    conflict: 'A complete build verification is already running. Explicitly try again later.', cancelled: 'Verification cancelled; build and jobs remain unchanged.',
    absent: 'No build has been recorded for this API. The full project build produces local identities; Docker images receive their own build data.',
    invalid: 'The recorded build document is invalid or inconsistent.', unavailable: 'Build data or file verification is not completely available.',
    recorded: 'Recorded build', identity: 'Build identity', source: 'Source identity', output: 'Generated API/core files', version: 'Version / build mode',
    builder: 'Build Node / platform / architecture', runtime: 'Current API runtime', execution: 'API execution', typescript: 'TypeScript sources; no running Docker build established', compiled: 'Compiled JavaScript',
    frontendSame: 'Frontend reports the same source identity as the API build. This does not fully verify frontend files.',
    frontendDifferent: 'Frontend and API report different source identities or versions. Inspect the deployment.', frontendUnknown: 'Frontend build identity unavailable or not loaded yet.',
    versionDifferent: 'Recorded and running API versions differ.', notRequested: 'Current files have not been verified.', matched: 'All selected files matched the recorded build during verification.',
    different: 'Selected files are missing, changed or additional.', partial: 'Verification incomplete; counters are partial observations only.',
    checked: 'Entries examined', changed: 'Changed', missing: 'Missing', unexpected: 'Additional', truncated: 'Further differences are not individually listed.',
    time: 'Observed at', bases: 'Declared Docker base references', scope: 'File/build observations are not a digital signature or measured availability. Installed dependency bytes, real image ID/digest, external configuration, volumes and services are not completely established.'
  }
} as const;
type Failure = 'denied' | 'failed' | 'conflict' | 'cancelled';
class ReadFailure extends Error { constructor(readonly kind: Failure) { super(kind); } }
async function json(response: Response, signal: AbortSignal) {
  if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new ReadFailure([401, 403].includes(response.status) ? 'denied' : response.status === 409 ? 'conflict' : 'failed'); }
  if (response.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') { await response.body?.cancel().catch(() => undefined); throw new ReadFailure('failed'); }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, BUILD_LIMITS.response, signal))) as unknown;
}
const checksum = async (value: BuildSummary) => await digestArchivalBytes(new TextEncoder().encode(canonicalBuildIdentity(value))) === value.identitySha256;
export default function BuildIdentityPanel({ apiBase, requestHeaders, locale }: { apiBase: string; requestHeaders: Record<string, string>; locale: Locale }) {
  const text = words[locale], [observation, setObservation] = useState<BuildObservation | null>(null), [frontend, setFrontend] = useState<BuildSummary | null>(null);
  const [busy, setBusy] = useState(false), [failure, setFailure] = useState<Failure | null>(null);
  const context = JSON.stringify([apiBase, requestHeaders]), live = useRef(context), pending = useRef<AbortController | null>(null); live.current = context;
  useEffect(() => { setObservation(null); setFrontend(null); setFailure(null); setBusy(false); return () => { pending.current?.abort(); pending.current = null; }; }, [context]);
  const load = async (verify: boolean) => {
    if (pending.current) return;
    const controller = new AbortController(), captured = context; pending.current = controller; setBusy(true); setFailure(null);
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]);
    try {
      const value = await json(await fetch(apiBase + '/api/ops/build-identity' + (verify ? '?verify=files' : ''), { headers: requestHeaders, signal, cache: 'no-store', redirect: 'error' }), signal);
      if (!isBuildObservation(value) || value.record && !await checksum(value.record)) throw new ReadFailure('failed');
      let frontendValue: BuildSummary | null = null;
      try {
        const result = await json(await fetch(import.meta.env.BASE_URL + 'sodpub-build.json', { signal, cache: 'no-store', redirect: 'error', credentials: 'omit' }), signal);
        if (isBuildSummary(result) && result.component === 'frontend' && await checksum(result)) frontendValue = result;
      } catch { /* Unrecorded dev frontend is distinct from an invalid API observation. */ }
      if (live.current !== captured || controller.signal.aborted || pending.current !== controller) return;
      setObservation(value); setFrontend(frontendValue);
    } catch (error) {
      if (live.current !== captured || controller.signal.aborted || pending.current !== controller) return;
      const kind = error instanceof ReadFailure ? error.kind : 'failed'; setFailure(kind);
      if (kind === 'denied') { setObservation(null); setFrontend(null); }
    } finally { if (pending.current === controller) { pending.current = null; setBusy(false); } }
  };
  const cancel = () => { pending.current?.abort(); pending.current = null; setBusy(false); setFailure('cancelled'); };
  const record = observation?.record, check = observation?.verification;
  return <details className="buildIdentityPanel"><summary>{text.title}</summary><p>{text.intro}</p>
    <div className="auditFilters"><button type="button" className="secondaryAction" disabled={busy} onClick={() => void load(false)}>{text.load}</button>
      <button type="button" className="secondaryAction" disabled={busy || !record} onClick={() => void load(true)}>{text.verify}</button>
      {busy && <button type="button" className="ghostAction" onClick={cancel}>{text.cancel}</button>}
      {observation && <button type="button" className="secondaryAction" disabled={busy || !!failure} onClick={() => saveArchivalBytes(new TextEncoder().encode(JSON.stringify({ observation, frontend }, null, 2) + '\n'), 'sodpub-build-observation.json', 'application/json')}>{text.save}</button>}</div>
    {busy && <p role="status">{text.busy}</p>}{failure && <p role="alert">{text[failure]}</p>}
    {observation && <><p>{text.time}: {new Date(observation.observedAt).toLocaleString(locale === 'de' ? 'de-DE' : 'en-GB')}</p>
      <p>{text.runtime}: {observation.runtime.node} / {observation.runtime.platform} / {observation.runtime.arch}</p><p>{text.execution}: {observation.executionMode === 'typescript-source' ? text.typescript : text.compiled}</p>
      {observation.recordState !== 'valid' && <p>{text[observation.recordState]}</p>}</>}
    {record && <><h4>{text.recorded}</h4><p>{text.version}: {record.version} / {record.mode}</p>
      {record.version !== observation?.applicationVersion && <p role="alert">{text.versionDifferent}</p>}
      <p>{text.identity}: <code className="executionHash">{record.identitySha256}</code></p><p>{text.source}: <code className="executionHash">{record.source.sha256}</code> ({record.source.fileCount})</p>
      <p>{text.output}: <code className="executionHash">{record.output.sha256}</code> ({record.output.fileCount})</p><p>{text.builder}: {record.builder.node} / {record.builder.platform} / {record.builder.arch}</p>
      <p>{!frontend ? text.frontendUnknown : frontend.source.sha256 === record.source.sha256 && frontend.version === record.version ? text.frontendSame : text.frontendDifferent}</p>
      <details><summary>{text.bases}</summary><ul>{record.baseImages.map(image => <li key={image}><code className="executionHash">{image}</code></li>)}</ul></details></>}
    {check && <><p>{check.state === 'not-requested' ? text.notRequested : check.state === 'matched' ? text.matched : check.state === 'different' ? text.different : text.unavailable}</p>
      {check.state === 'unavailable' && <p>{text.partial}</p>}
      {check.state !== 'not-requested' && <p>{text.checked}: {check.checkedFiles} · {text.changed}: {check.changed} · {text.missing}: {check.missing} · {text.unexpected}: {check.unexpected}</p>}
      <ul>{check.findings.map((finding, index) => <li key={index}><code>{finding.path}</code> · {text[finding.reason]}</li>)}</ul>{check.findingsTruncated && <p>{text.truncated}</p>}</>}
    <p className="muted">{text.scope}</p>
  </details>;
}
