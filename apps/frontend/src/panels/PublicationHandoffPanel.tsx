import { useEffect, useRef, useState } from 'react';
import { PUBLICATION_HANDOFF_LIMITS as limits, isPublicationHandoff, publicationHandoffContent, publicationPayloadContent,
  type PublicationHandoff, type PublicationHandoffOperation } from '../../../../packages/core/src/publicationHandoff.js';
import type { PublicationWorkflowDestination } from '../../../../packages/core/src/publicationWorkflow.js';
import { useStewardAccess } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { downloadMappingSnapshot } from './downloadMappingSnapshot.js';
import { createPublicationHandoffReport, publicationHandoffReasonKey } from './publicationHandoffReport.js';
import { saveArchivalBytes } from './archivalDownload.js';
const digest = async (content: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content)))).map(b => b.toString(16).padStart(2, '0')).join('');
type Failure = 'failed' | 'denied' | 'busy' | 'cancelled' | 'changed' | 'report-failed';
export default function PublicationHandoffPanel({ jobBase, headers, refreshKey, dirty, busy, completed, t, onNavigate }: {
  jobBase: string; headers: Record<string, string>; refreshKey: string; dirty: boolean; busy: boolean; completed: boolean; t: TFunction;
  onNavigate: (destination: PublicationWorkflowDestination) => void;
}) {
  const allowed = useStewardAccess(), key = JSON.stringify([jobBase, headers, refreshKey]);
  const [loaded, setLoaded] = useState<{ key: string; value: PublicationHandoff } | null>(null), [loading, setLoading] = useState(false), [error, setError] = useState<Failure | null>(null);
  const controller = useRef<AbortController | null>(null), generation = useRef(0), alive = useRef(false), context = useRef(key); context.current = key;
  const exportController = useRef<AbortController | null>(null), [exporting, setExporting] = useState(false);
  const disabled = dirty || busy || !allowed || !completed, report = loaded?.key === key && !disabled ? loaded.value : null;
  const currentDisabled = useRef(disabled); currentDisabled.current = disabled;
  const text = (suffix: string) => t(('delivery.' + suffix) as TranslationKey);
  const cancelExport = () => { exportController.current?.abort(); exportController.current = null; if (alive.current) setExporting(false); };
  useEffect(() => { alive.current = true; return () => { alive.current = false; generation.current++; controller.current?.abort(); cancelExport(); }; }, []);
  useEffect(() => { generation.current++; controller.current?.abort(); cancelExport(); setLoaded(null); setLoading(false); setError(null); }, [key]);
  useEffect(() => { if (disabled) { generation.current++; controller.current?.abort(); cancelExport(); setLoaded(null); setLoading(false); setError(dirty ? 'changed' : null); } }, [disabled, dirty]);
  const load = async () => {
    if (disabled || loading || exportController.current) return;
    const id = ++generation.current, current = new AbortController(); controller.current?.abort(); controller.current = current;
    const signal = AbortSignal.any([current.signal, AbortSignal.timeout(limits.deadlineMs)]); setLoaded(null); setLoading(true); setError(null);
    try {
      const response = await fetch(jobBase + '/workflow/publication', { headers, cache: 'no-store', redirect: 'error', signal });
      if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new Error([401, 403].includes(response.status) ? 'denied' : response.status === 429 ? 'busy' : 'failed'); }
      const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, limits.responseBytes, signal)));
      if (!isPublicationHandoff(value) || value.jobId !== jobBase.split('/').at(-1) || await digest(publicationHandoffContent(value)) !== value.revision
        || value.source && await digest(publicationPayloadContent(value.source)) !== value.source.sha256) throw new Error('failed');
      signal.throwIfAborted(); if (alive.current && generation.current === id && context.current === key) setLoaded({ key, value });
    } catch (failure) { if (alive.current && generation.current === id && context.current === key) setError(signal.aborted ? 'cancelled' : failure instanceof Error && ['denied', 'busy'].includes(failure.message) ? failure.message as Failure : 'failed'); }
    finally { if (alive.current && generation.current === id) setLoading(false); }
  };
  const close = (cancelled: boolean) => { generation.current++; controller.current?.abort(); cancelExport(); setLoaded(null); setLoading(false); setError(cancelled ? 'cancelled' : null); };
  const reason = (code: string) => t(publicationHandoffReasonKey(code));
  const downloadReport = async () => {
    if (!report || disabled || loading || exportController.current) return;
    const current = new AbortController(), id = generation.current; exportController.current = current; setExporting(true); setError(null);
    const signal = AbortSignal.any([current.signal, AbortSignal.timeout(30000)]);
    try {
      const artifact = await createPublicationHandoffReport(report, t, document.documentElement.lang === 'de' ? 'de' : 'en', signal);
      if (alive.current && exportController.current === current && generation.current === id && context.current === key && !currentDisabled.current && !signal.aborted)
        saveArchivalBytes(artifact.bytes, artifact.filename, 'text/html;charset=utf-8');
    } catch { if (alive.current && exportController.current === current && generation.current === id && context.current === key && !current.signal.aborted) setError('report-failed'); }
    finally { if (exportController.current === current) { exportController.current = null; if (alive.current) setExporting(false); } }
  };
  const time = (value: string) => new Date(value).toLocaleString();
  const operation = (o: PublicationHandoffOperation) => <article className="deliveryOperation" key={o.operationId}>
    <strong>{text(o.target)} · {text('phase.' + o.phase)}</strong><p>{text('outcome.' + (o.outcome ?? 'none'))}</p>
    <p>{text('preview.' + o.previewRelation)}</p>{o.inspectionRequired && <p className="serviceNotice">{text('inspection')}</p>}
    {o.publicRdf && <p>{t('rdfDistribution.title')} · <code>{o.publicRdf.selection.exportRevision}</code></p>}
    {o.publicVerification && <p>{text('public.' + o.publicVerification)}</p>}
    <details><summary><code>{o.operationId}</code> · {time(o.updatedAt)}</summary>
      <p>{time(o.createdAt)}</p>{o.attemptId && <code>{o.attemptId}</code>}{o.publicRdf?.sha256 && <p>Turtle · <code>{o.publicRdf.sha256}</code> · {o.publicRdf.bytes} bytes</p>}{o.publicCsvSha256 && <p><code>{o.publicCsvSha256}</code> · {o.publicCsvBytes} bytes</p>}</details>
  </article>;
  return <section className="publicationHandoffCard" aria-labelledby="publication-handoff-title">
    <div className="sectionHeader"><h4 id="publication-handoff-title">{text('title')}</h4><div className="semanticWorkflowActions">
      <button type="button" className="secondaryAction" disabled={disabled || loading || exporting} onClick={() => { void load(); }}>{text('load')}</button>
      {loading && <button type="button" className="ghostAction" onClick={() => close(true)}>{text('cancel')}</button>}
      {report && <><button type="button" className="ghostAction" disabled={exporting} onClick={() => downloadMappingSnapshot(report, `sodpub-publication-handoff-${report.jobId}-${report.revision.slice(0, 12)}.json`)}>{text('download')}</button>
        <button type="button" className="secondaryAction" disabled={exporting} onClick={() => void downloadReport()}>{text('reportDownload')}</button>
        <button type="button" className="ghostAction" onClick={() => close(false)}>{text('close')}</button></>}
    </div></div><p>{text('scope')}</p>
    {!allowed && <p>{text('denied')}</p>}{!completed && <p>{text('completedRequired')}</p>}
    {error && <p role="status">{text(error)}</p>}{loading && <p role="status">{text('loading')}</p>}
    {exporting && <p role="status">{text('reportPreparing')}</p>}
    {report && <>
      <p className="deliveryState" role="status">{text('state.' + report.state)}</p><p className="muted">{text('observed')}: {time(report.observedAt)}</p>
      <p>{text('configuration')}: {text('configuration.' + report.configuration.state)}</p>
      <div className="deliveryTracks">{report.tracks.map(track => <article key={track.id} className="deliveryTrack">
        <div className="sectionHeader"><h5>{text(track.id)}</h5><span className="deliveryTrackState" data-state={report.state === 'pending' || track.id !== 'distribution' && report.configuration.state !== 'matched' ? 'unknown' : track.state}>
          {text('track.' + (report.state === 'pending' || track.id !== 'distribution' && report.configuration.state !== 'matched' ? 'unknown' : track.state))}</span></div>
        <p>{text(track.id === 'distribution' ? 'hostingScope' : track.id === 'ckan' ? 'ckanScope' : 'piveauScope')}</p>
        {track.destination && <dl><dt>{text('profile')}</dt><dd>{track.destination.binding ? <>{track.destination.binding.label} · <code>{track.destination.binding.profileId}</code></> : text('environment')}</dd>
          {track.destination.target && <><dt>{text('target')}</dt><dd><code>{track.destination.target}</code></dd></>}
          {track.destination.catalogue && <><dt>{text('catalogue')}</dt><dd>{track.destination.catalogue}</dd></>}
          {track.destination.binding && <dd><code>{track.destination.binding.configurationSha256}</code></dd>}</dl>}
        {track.publicUrl && <p>{text('url')}: <code>{track.publicUrl}</code></p>}
        {track.reasons.length > 0 && <><p>{Array.from(new Set(track.reasons.map(reason))).join(' ')}</p><details><summary>{text('reasons')}</summary><ul>{track.reasons.map(code => <li key={code}><code>{code}</code></li>)}</ul></details></>}
      </article>)}</div>
      {report.operations.items.some(o => o.inspectionRequired) && <p className="serviceNotice">{text('inspection')}</p>}
      {report.actions.length > 0 && <div className="deliveryActions"><strong>{text('actions')}</strong>{report.actions.map(action => <button type="button" className="secondaryAction" key={action} disabled={disabled || loading} onClick={() => onNavigate(action)}>{text('navigate.' + action)}</button>)}</div>}
      <details><summary>{text('history')} ({report.operations.items.length})</summary><p>{text('historyScope')}</p>
        {report.operations.items.length ? report.operations.items.map(operation) : <p>{report.operations.state === 'available' ? text('noHistory') : text('failed')}</p>}</details>
      {report.source && <details><summary>{text('source')}</summary><p>{text('sourceScope')}</p><p>{report.source.bytes} bytes · <code>{report.source.sha256}</code></p>
        <ul>{report.source.files.map(file => <li key={file.path}><code>{file.path}</code> · {file.bytes} bytes<br /><code>{file.sha256}</code></li>)}
          {report.source.unavailable.map(path => <li key={path}>{text('unavailable')}: <code>{path}</code></li>)}
          {report.source.notRead.map(path => <li key={path}>{text('notRead')}: <code>{path}</code></li>)}</ul></details>}
    </>}
  </section>;
}
