import { useEffect, useRef, useState } from 'react';
import { CKAN_OBSERVATION_LIMITS as limits, ckanObservationContent, isCkanObservation, type CkanObservation } from '../../../../packages/core/src/ckanObservation.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { downloadMappingSnapshot } from './downloadMappingSnapshot.js';

export default function CkanStatus({ jobBase, headers, revision, dirty, busy, t }: {
  jobBase: string; headers: Record<string, string>; revision: number; dirty: boolean; busy: boolean; t: TFunction;
}) {
  const [verifyCsv, setVerifyCsv] = useState(false), [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState<{ key: string; value: CkanObservation } | null>(null), [error, setError] = useState<'failed' | 'denied' | 'busy' | 'cancelled' | null>(null);
  const controller = useRef<AbortController | null>(null), generation = useRef(0), mounted = useRef(false);
  const key = JSON.stringify([jobBase, headers, revision, verifyCsv]), context = useRef(key); context.current = key;
  const report = loaded?.key === key && !dirty && !busy ? loaded.value : null;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; generation.current++; controller.current?.abort(); }; }, []);
  useEffect(() => { generation.current++; controller.current?.abort(); setLoaded(null); setError(null); setLoading(false); }, [key]);
  useEffect(() => { if (dirty || busy) { generation.current++; controller.current?.abort(); setLoaded(null); setLoading(false); } }, [dirty, busy]);
  const load = async () => {
    if (dirty || busy || loading) return;
    const id = ++generation.current, scope = new AbortController(); controller.current?.abort(); controller.current = scope;
    const signal = AbortSignal.any([scope.signal, AbortSignal.timeout(limits.deadlineMs)]);
    setLoading(true); setLoaded(null); setError(null);
    try {
      const response = await fetch(jobBase + '/ckan/status?verifyCsv=' + String(verifyCsv), { headers, cache: 'no-store', redirect: 'error', signal });
      if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new Error([401, 403].includes(response.status) ? 'denied' : response.status === 429 ? 'busy' : 'failed'); }
      const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, limits.responseBytes, signal)));
      if (!isCkanObservation(value) || value.jobId !== jobBase.split('/').at(-1) || value.csv.requested !== verifyCsv) throw new Error('failed');
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ckanObservationContent(value))))).map(v => v.toString(16).padStart(2, '0')).join('');
      signal.throwIfAborted(); if (digest !== value.revision) throw new Error('failed');
      if (mounted.current && generation.current === id && context.current === key) setLoaded({ key, value });
    } catch (failure) {
      if (mounted.current && generation.current === id && context.current === key) setError(signal.aborted ? 'cancelled'
        : failure instanceof Error && ['denied', 'busy'].includes(failure.message) ? failure.message as 'denied' | 'busy' : 'failed');
    } finally { if (mounted.current && generation.current === id) setLoading(false); }
  };
  const label = (suffix: string) => t(('ckanState.' + suffix) as TranslationKey);
  return <section className="ckanState" aria-labelledby="ckan-state-title">
    <h4 id="ckan-state-title">{label('title')}</h4><p>{label('scope')}</p>
    <label className="workflowConfirmation"><input type="checkbox" checked={verifyCsv} disabled={loading || dirty || busy} onChange={event => setVerifyCsv(event.target.checked)} />{label('verifyCsv')}</label>
    <p className="muted">{label('downloadScope')}</p>
    <div className="ckanStateActions"><button type="button" className="secondaryAction" disabled={loading || dirty || busy} onClick={() => { void load(); }}>{label('load')}</button>
      {loading && <button type="button" className="ghostAction" onClick={() => { generation.current++; controller.current?.abort(); setLoading(false); setError('cancelled'); }}>{label('cancel')}</button>}
      {report && <><button type="button" className="ghostAction" onClick={() => { setLoaded(null); setError(null); }}>{label('close')}</button>
        <button type="button" className="ghostAction" onClick={() => { try { downloadMappingSnapshot(report, `sodpub-ckan-observation-${report.jobId}.json`); } catch { setError('failed'); } }}>{label('download')}</button></>}
    </div>
    {dirty && <p>{label('dirty')}</p>}{loading && <p role="status">{label('loading')}</p>}{error && <p role={error === 'failed' || error === 'denied' ? 'alert' : 'status'}>{label(error)}</p>}
    {report && <div data-state={report.status}>
      <p><strong>{label('status.' + report.status)}</strong></p>
      {report.portalTarget && <p>{t('portalTargets.binding')}: {report.portalTarget.label} · <code>{report.portalTarget.profileId}</code></p>}
      {report.downloadPolicy === 'invalid' && <p role="alert">{label('policyInvalid')}</p>}
      <dl><dt>{label('observed')}</dt><dd><time dateTime={report.observedAt}>{new Date(report.observedAt).toLocaleString()}</time></dd>
        <dt>{label('target')}</dt><dd><code>{report.target ?? '—'}</code></dd><dt>{label('identity')}</dt><dd><code>{report.packageName}</code></dd><dt>HTTP</dt><dd>{report.httpStatus ?? '—'}</dd></dl>
      {report.source ? <p className="muted">{label('source')}: <time dateTime={report.source.capturedAt}>{new Date(report.source.capturedAt).toLocaleString()}</time><br /><code>{report.source.draftSha256}</code></p>
        : <p>{label('sourceUnavailable')}</p>}
      {report.package && <>
        <p>{label('binding')}: <strong>{label('binding.' + report.package.binding)}</strong></p>
        <p>{label('fields')}: {report.package.fields.filter(f => f.status === 'matched').length} {label('matched')}, {report.package.fields.filter(f => f.status === 'different').length} {label('different')}, {report.package.fields.filter(f => f.status === 'unavailable').length} {label('unavailable')}</p>
        <details><summary>{label('fieldDetails')}</summary><div className="ckanStateTable"><table><thead><tr><th>{label('field')}</th><th>{label('result')}</th></tr></thead>
          <tbody>{report.package.fields.map(f => <tr key={f.field}><th scope="row">{f.field === 'sodpub_additional_distributions' ? t('metadataDistributions.links') : label('field.' + f.field)}</th><td>{label(f.status)}</td></tr>)}</tbody></table></div>
          <p>{label('ignored')}: {report.package.ignoredExtras} / {report.package.otherResources}</p></details>
      </>}
      {report.resources.length > 0 && <details><summary>{label('resources')}</summary><div className="ckanStateTable"><table><thead><tr><th>{label('file')}</th><th>{label('resourceBinding')}</th><th>{label('resourceMetadata')}</th><th>{label('resourceUrl')}</th></tr></thead>
        <tbody>{report.resources.map(r => <tr key={r.path}><th scope="row"><code>{r.path}</code></th><td>{label('resource.' + r.binding)}{r.remoteId && <><br /><code>{r.remoteId}</code></>}</td>
          <td>{label(r.metadata)}{r.differentFields.length > 0 && <p>{r.differentFields.map(f => label('resourceField.' + f)).join(', ')}</p>}</td>
          <td>{label('url.' + r.urlState)}{r.url && <><br /><code>{r.url}</code></>}</td></tr>)}</tbody></table></div></details>}
      {report.links && <section><h5>{t('metadataDistributions.links')}</h5><p>{t('metadataDistributions.linkScope')}</p><ul>
        {report.links.entries.map(link => <li key={link.distributionId}><code>{link.distributionId}</code> · {link.status === 'different' ? label('different') : label('resource.' + link.status)}
          {link.differentFields.length > 0 && <p>{link.differentFields.map(f => f === 'url' ? label('resourceUrl') : label('resourceField.' + f)).join(', ')}</p>}</li>)}
      </ul><p>{t('metadataDistributions.unselected')}: {report.links.unselected}</p></section>}
      <article className="ckanStateCsv"><h5>{label('csvTitle')}</h5><p>{label('csv.' + report.csv.status)}</p>
        {report.csv.observedAt && <p>{label('csvObserved')}: <time dateTime={report.csv.observedAt}>{new Date(report.csv.observedAt).toLocaleString()}</time> · HTTP {report.csv.httpStatus ?? '—'}</p>}
        {report.csv.sha256 && <p><code>{report.csv.sha256}</code> · {report.csv.bytes?.toLocaleString()} bytes</p>}
        <p className="muted">{label('historical')}</p></article>
      <details><summary>{label('bindings')}</summary><p>{label('limits')}</p><dl><dt>{label('observationHash')}</dt><dd><code>{report.revision}</code></dd>
        <dt>{label('remoteHash')}</dt><dd><code>{report.responseSha256 ?? '—'}</code></dd>
        {report.source && <><dt>{label('projectionHash')}</dt><dd><code>{report.source.projectionSha256}</code></dd><dt>{label('inventoryHash')}</dt><dd><code>{report.source.inventorySha256}</code></dd></>}
      </dl></details>
    </div>}
  </section>;
}
