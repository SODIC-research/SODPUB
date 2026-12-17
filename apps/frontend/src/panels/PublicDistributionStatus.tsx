import { useEffect, useRef, useState } from 'react';
import { PUBLIC_DISTRIBUTION_OBSERVATION_LIMITS as limits, isPublicDistributionObservation, publicDistributionObservationContent,
  type PublicDistributionObservation } from '../../../../packages/core/src/publicDistributionObservation.js';
import { useStewardAccess } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import type { PublicationMetadataResponse } from './PublicationMetadataEditor.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';

export default function PublicDistributionStatus({ jobBase, headers, refreshKey, disabled, metadata, t }: {
  jobBase: string; headers: Record<string, string>; refreshKey: string; disabled: boolean; metadata: PublicationMetadataResponse | null; t: TFunction;
}) {
  const allowed = useStewardAccess(), [distributionId, setDistributionId] = useState('');
  const [loaded, setLoaded] = useState<{ key: string; value: PublicDistributionObservation } | null>(null);
  const [loading, setLoading] = useState(false), [notice, setNotice] = useState<string | null>(null);
  const alive = useRef(false), generation = useRef(0), request = useRef<AbortController | null>(null);
  const key = JSON.stringify([jobBase, headers, refreshKey, metadata?.draftRevision, distributionId, disabled, allowed]);
  const context = useRef(key); context.current = key;
  const value = loaded?.key === key && allowed && !disabled ? loaded.value : null;
  const choices = (metadata?.draft.additionalDistributions ?? []).filter(entry => ['CSV', 'RDF_TURTLE'].includes(entry.format));
  const label = (name: string) => t(('distributionObservation.' + name) as TranslationKey);
  useEffect(() => { alive.current = true; return () => { alive.current = false; generation.current++; request.current?.abort(); }; }, []);
  useEffect(() => { generation.current++; request.current?.abort(); request.current = null; setLoaded(null); setLoading(false); setNotice(null); }, [key]);
  const load = async () => {
    if (!allowed || disabled || !metadata || request.current || distributionId && !choices.some(entry => entry.id === distributionId)) return;
    const controller = new AbortController(), id = ++generation.current; request.current = controller;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(limits.deadlineMs)]);
    setLoading(true); setLoaded(null); setNotice(null);
    try {
      const response = await fetch(jobBase + '/distribution/status' + (distributionId ? '?distributionId=' + encodeURIComponent(distributionId) : ''),
        { headers, cache: 'no-store', redirect: 'error', signal });
      if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new Error(response.status === 429 ? 'busy' : [401, 403].includes(response.status) ? 'denied' : 'failed'); }
      const observation: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, limits.responseBytes, signal)));
      if (!isPublicDistributionObservation(observation) || observation.jobId !== jobBase.split('/').at(-1)
        || observation.selection.distributionId !== (distributionId || null) || observation.context.draftRevision !== metadata.draftRevision) throw new Error('failed');
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(publicDistributionObservationContent(observation))))).map(byte => byte.toString(16).padStart(2, '0')).join('');
      signal.throwIfAborted(); if (digest !== observation.revision) throw new Error('failed');
      if (alive.current && id === generation.current && context.current === key) setLoaded({ key, value: observation });
    } catch (error) {
      if (alive.current && id === generation.current && context.current === key) setNotice(signal.aborted ? 'cancelled'
        : error instanceof Error && ['busy', 'denied'].includes(error.message) ? error.message : 'failed');
    } finally {
      if (request.current === controller) request.current = null;
      if (alive.current && id === generation.current) setLoading(false);
    }
  };
  const download = async () => {
    if (!value) return;
    const id = generation.current;
    try {
      const { downloadMappingSnapshot } = await import('./downloadMappingSnapshot.js');
      if (alive.current && id === generation.current && context.current === key) downloadMappingSnapshot(value,
        `sodpub-public-distribution-${value.selection.distributionId ?? 'primary'}-${value.revision}.json`);
    } catch { if (alive.current && id === generation.current && context.current === key) setNotice('downloadFailed'); }
  };
  const result = !value?.observation ? 'notChecked' : value.contextStatus === 'changed' ? 'contextChanged'
    : value.contextStatus === 'unavailable' ? 'contextUnavailable' : value.observation.status;
  return <article className="publicDistributionPanel" aria-label={label('title')}>
    <h4>{label('title')}</h4><p>{label('scope')}</p>
    {!allowed && <p>{label('denied')}</p>}{!metadata && <p>{label('metadataRequired')}</p>}
    <label>{label('representation')}<select value={distributionId} disabled={disabled || !allowed || !metadata || loading}
      onChange={event => setDistributionId(event.target.value)}><option value="">{label('primary')}</option>
      {choices.map(entry => <option key={entry.id} value={entry.id}>{entry.title} · {entry.format}</option>)}
      {distributionId && !choices.some(entry => entry.id === distributionId) && <option value={distributionId}>{label('missingChoice')}</option>}
    </select></label>
    <div className="publicDistributionActions">
      <button type="button" className="secondaryAction" disabled={disabled || !allowed || !metadata || loading || !!distributionId && !choices.some(entry => entry.id === distributionId)} onClick={() => void load()}>{label(loading ? 'checking' : 'check')}</button>
      {loading && <button type="button" className="ghostAction" onClick={() => request.current?.abort()}>{label('cancel')}</button>}
      {value && <><button type="button" className="ghostAction" onClick={() => void download()}>{label('download')}</button>
        <button type="button" className="ghostAction" onClick={() => { generation.current++; setLoaded(null); setNotice(null); }}>{label('close')}</button></>}
    </div>
    {notice && <p role="status">{label(notice)}</p>}
    {value && <div><p role="status"><strong>{label(result)}</strong></p>
      {value.reason && <p>{label('reason.' + value.reason)}</p>}
      <dl><dt>{label('observedAt')}</dt><dd>{value.observation?.observedAt ?? value.observedAt}</dd>
        <dt>{label('url')}</dt><dd><code>{value.declaration.url ?? '—'}</code></dd>
        {value.observation && <><dt>{label('httpStatus')}</dt><dd>{value.observation.httpStatus ?? '—'}</dd>
          <dt>{label('expected')}</dt><dd>{value.historical.proof?.bytes.toLocaleString()} bytes · SHA-256: <code>{value.historical.proof?.sha256}</code></dd>
          <dt>{label('actual')}</dt><dd>{value.observation.bytes?.toLocaleString() ?? '—'} bytes · SHA-256: <code>{value.observation.sha256 ?? '—'}</code></dd></>}
      </dl>
      <h5>{label('historicalTitle')}</h5><p>{label('history.' + value.historical.status)}</p><p>{label('historicalScope')}</p>
      {value.historical.proof && <dl><dt>{label('uploadStatus')}</dt><dd>{label('upload.' + value.historical.proof.uploadStatus)} · HTTP {value.historical.proof.uploadHttpStatus ?? '—'}</dd>
        <dt>{label('historicalVerifiedAt')}</dt><dd>{value.historical.proof.verifiedAt}</dd></dl>}
      <details><summary>{label('proofTitle')}</summary><pre>{JSON.stringify(value, null, 2)}</pre></details>
    </div>}
  </article>;
}
