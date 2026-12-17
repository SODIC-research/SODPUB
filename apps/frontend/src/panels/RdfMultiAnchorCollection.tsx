import { useEffect, useRef, useState } from 'react';
import { isComposedRdfJobId } from '../../../../packages/core/src/composedRdfContract.js';
import type { ComposedRdfHistory } from '../../../../packages/core/src/composedRdfRetention.js';
import { RDF_COLLECTION_LIMITS, RDF_MULTI_ANCHOR_COLLECTION_VERSION, isRdfMultiAnchorCollectionInspection,
  normalizeRdfMultiAnchorCollectionSelection, type RdfMultiAnchorCollectionSelection } from '../../../../packages/core/src/rdfCollectionContract.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { readRetainedCompositionHistory } from './composedRdfRetentionClient.js';
import { inspectPortableRdfCollectionInWorker } from './composedRdfBundleClient.js';
import { digestArchivalBytes, saveArchivalBytes } from './archivalDownload.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';
import '../rdf-collections.css';
import RdfCollectionRetention from './RdfCollectionRetention.js';

type Job = { jobId: string; title: string; status: string; originalFileName?: string };
type Row = { history: ComposedRdfHistory } | { failed: true };
export default function RdfMultiAnchorCollection({ apiBase, jobs, headers, disabled, onBusyChange, onDirtyChange, t }: {
  apiBase: string; jobs: Job[]; headers: Record<string, string>; disabled: boolean; onBusyChange: (busy: boolean) => void; onDirtyChange: (dirty: boolean) => void; t: TFunction;
}) {
  const [anchors, setAnchors] = useState<string[]>([]);
  const available = [...new Map(jobs.filter(job => isComposedRdfJobId(job.jobId) && job.status === 'completed').map(job => [job.jobId, job])).values()]
    .sort((a, b) => a.jobId.localeCompare(b.jobId));
  const scope = JSON.stringify([apiBase, headers, anchors.map(id => [id, available.some(job => job.jobId === id)])]);
  const live = useRef(scope); live.current = scope;
  const [snapshot, setSnapshot] = useState<{ scope: string; rows: Record<string, Row> } | null>(null);
  const [choices, setChoices] = useState<{ scope: string; entries: RdfMultiAnchorCollectionSelection; confirmed: boolean } | null>(null);
  const [notice, setNotice] = useState<{ scope: string; key: TranslationKey } | null>(null);
  const request = useRef<AbortController | null>(null), activity = useModelingDraftActivity(onBusyChange);
  const rows = snapshot?.scope === scope ? snapshot.rows : {}, selected = choices?.scope === scope ? choices.entries : [];
  const confirmed = choices?.scope === scope && choices.confirmed, locked = disabled || activity.busy;
  useEffect(() => {
    request.current?.abort(); request.current = null; activity.onRequestChange(false);
    return () => { request.current?.abort(); request.current = null; activity.onRequestChange(false); };
  }, [scope]);
  const load = async () => {
    if (locked || request.current || anchors.length < 1 || anchors.some(id => !available.some(job => job.jobId === id))) return;
    const controller = new AbortController(), sourceScope = scope; request.current = controller;
    activity.onRequestChange(true); setSnapshot({ scope, rows: {} }); setChoices(null); setNotice(null);
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(90_000)]); let next = 0;
    try {
      const worker = async () => {
        while (next < anchors.length && !signal.aborted) {
          const id = anchors[next++]; let row: Row;
          try { row = { history: await readRetainedCompositionHistory(`${apiBase}/api/jobs/${id}`, headers, AbortSignal.any([signal, AbortSignal.timeout(30_000)])) }; }
          catch (failure) {
            if (signal.aborted || live.current !== sourceScope) return;
            if (failure instanceof Error && failure.message === 'composed.historyDenied') {
              controller.abort(); setSnapshot(null); setChoices(null); setNotice({ scope: sourceScope, key: 'multiCollection.denied' }); return;
            }
            row = { failed: true };
          }
          if (signal.aborted || live.current !== sourceScope) return;
          setSnapshot(previous => previous?.scope === sourceScope ? { ...previous, rows: { ...previous.rows, [id]: row } } : previous);
        }
      };
      await Promise.all(Array.from({ length: Math.min(3, anchors.length) }, worker));
      if (!controller.signal.aborted && signal.aborted && live.current === sourceScope) setNotice({ scope: sourceScope, key: 'multiCollection.stopped' });
    } finally { if (request.current === controller) { request.current = null; activity.onRequestChange(false); } }
  };
  const cancel = () => {
    request.current?.abort(); request.current = null; activity.onRequestChange(false);
    setChoices(null); setNotice({ scope, key: 'multiCollection.stopped' });
  };
  const download = async () => {
    if (locked || request.current || !confirmed) return;
    const controller = new AbortController(), sourceScope = scope; request.current = controller; activity.onRequestChange(true); setNotice(null);
    setChoices({ scope, entries: selected, confirmed: false });
    try {
      const selection = normalizeRdfMultiAnchorCollectionSelection(selected), signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180_000)]);
      const response = await fetch(apiBase + '/api/composed-rdf/collection', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries: selection, confirmed: true }), cache: 'no-store', redirect: 'error', signal });
      if (response.status === 401 || response.status === 403) {
        await response.body?.cancel().catch(() => undefined);
        if (live.current === sourceScope && !controller.signal.aborted) { setSnapshot(null); setChoices(null); setNotice({ scope: sourceScope, key: 'multiCollection.denied' }); }
        return;
      }
      const length = response.headers.get('Content-Length') ?? '', hash = response.headers.get('X-SODPUB-Collection-SHA256') ?? '';
      if (!response.ok || !/^[1-9]\d*$/.test(length) || Number(length) > RDF_COLLECTION_LIMITS.bytes || !/^[a-f0-9]{64}$/.test(hash)
        || response.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/zip'
        || response.headers.get('X-SODPUB-Collection-Version') !== RDF_MULTI_ANCHOR_COLLECTION_VERSION
        || response.headers.get('X-SODPUB-Composition-Source-Status') !== 'historical-not-revalidated') {
        await response.body?.cancel().catch(() => undefined); throw new Error();
      }
      const bytes = await readWorkbenchDraftBytes(response, Number(length), signal);
      if (bytes.length !== Number(length) || await digestArchivalBytes(bytes) !== hash) throw new Error();
      const report = await inspectPortableRdfCollectionInWorker(Uint8Array.from(bytes).buffer, hash, signal);
      if (!isRdfMultiAnchorCollectionInspection(report) || report.manifestSha256 !== response.headers.get('X-SODPUB-Collection-Manifest-SHA256')
        || JSON.stringify(report.manifest.members.map(item => ({ jobId: item.jobId, revision: item.revision, receiptSha256: item.receiptSha256 }))) !== JSON.stringify(selection)) throw new Error();
      if (signal.aborted || live.current !== sourceScope) return;
      saveArchivalBytes(bytes, 'sodpub-rdf-multi-anchor-' + hash.slice(0, 12) + '.zip', 'application/zip');
      setNotice({ scope: sourceScope, key: 'collection.started' });
    } catch { if (!controller.signal.aborted && live.current === sourceScope) setNotice({ scope: sourceScope, key: 'multiCollection.error' }); }
    finally { if (request.current === controller) { request.current = null; activity.onRequestChange(false); } }
  };
  const anchorCount = new Set(selected.map(item => item.jobId)).size;
  return <section className="rdfMultiAnchorCollection" aria-label={t('multiCollection.title')}>
    <h3>{t('multiCollection.title')}</h3><p>{t('multiCollection.scope')}</p>
    <fieldset disabled={locked}>
      <legend>{t('multiCollection.jobs')}</legend>
      <label>{t('multiCollection.choose')}<select value="" disabled={anchors.length >= RDF_COLLECTION_LIMITS.members} onChange={event => {
        if (event.target.value) { setAnchors([...anchors, event.target.value]); setChoices(null); setNotice(null); }
      }}><option value="">{t('multiCollection.choose')}</option>{available.filter(job => !anchors.includes(job.jobId)).map(job => <option key={job.jobId} value={job.jobId}>{job.title || job.originalFileName} · {job.jobId}</option>)}</select></label>
      <ul>{anchors.map(id => <li key={id}>{available.find(job => job.jobId === id)?.title || id}<code>{id}</code>
        <button type="button" className="ghostAction" onClick={() => { setAnchors(anchors.filter(item => item !== id)); setChoices(null); setNotice(null); }}>{t('multiCollection.remove')}</button></li>)}</ul>
      <button type="button" className="secondaryAction" disabled={anchors.length < 1 || anchors.some(id => !available.some(job => job.jobId === id))} onClick={() => void load()}>{t('multiCollection.load')}</button>
    </fieldset>
    {anchors.map(id => {
      const row = rows[id];
      if (!row) return <p key={id}>{id}: {t('multiCollection.unknown')}</p>;
      if ('failed' in row) return <p key={id} role="status">{id}: {t('multiCollection.failed')}</p>;
      const history = row.history;
      return <section key={id} data-anchor-job-id={id}><h4>{available.find(job => job.jobId === id)?.title || id}</h4>
        <code>{id}</code><p>{t('composed.historyObserved')}: {new Date(history.observedAt).toLocaleString()}</p>
        <p>{history.entries.filter(item => item.status === 'damaged').length} {t('multiCollection.damaged')} · {history.incomplete.length} {t('multiCollection.incomplete')}</p>
        {!history.entries.length && <p>{t('composed.historyEmpty')}</p>}
        {history.entries.map(entry => entry.status === 'verified' ? <label key={entry.revision}>
          <input type="checkbox" disabled={locked || selected.length >= RDF_COLLECTION_LIMITS.members && !selected.some(item => item.jobId === id && item.revision === entry.revision)}
            checked={selected.some(item => item.jobId === id && item.revision === entry.revision)} onChange={event => {
              const rest = selected.filter(item => item.jobId !== id || item.revision !== entry.revision);
              setChoices({ scope, entries: event.target.checked ? [...rest, { jobId: id, revision: entry.revision, receiptSha256: entry.receiptSha256 }] : rest, confirmed: false }); setNotice(null);
            }} />
          <span><code>{entry.revision}</code><br />{entry.actor} · {entry.createdAt}<br />{t('bundle.jobs')}: {entry.jobIds.join(', ')}</span>
        </label> : <p key={entry.revision}>{t('composed.historicalDamaged')}: <code>{entry.revision}</code></p>)}
      </section>;
    })}
    <p>{t('collection.count')}: {selected.length} / {RDF_COLLECTION_LIMITS.members} · {anchorCount} {t('multiCollection.anchors')}</p>
    <label><input type="checkbox" disabled={locked || selected.length < 2 || anchorCount < 2} checked={!!confirmed} onChange={event => setChoices({ scope, entries: selected, confirmed: event.target.checked })} />{t('multiCollection.confirm')}</label>
    <button type="button" className="primaryAction" disabled={locked || !confirmed || anchorCount < 2} onClick={() => void download()}>{t('multiCollection.download')}</button>
    {activity.busy && <><p role="status">{t('multiCollection.busy')}</p><button type="button" className="ghostAction" onClick={cancel}>{t('bundle.cancel')}</button></>}
    {notice?.scope === scope && <p role={['multiCollection.error', 'multiCollection.denied'].includes(notice.key) ? 'alert' : 'status'}>{t(notice.key)}</p>}
    <RdfCollectionRetention apiBase={apiBase} headers={headers} entries={selected} disabled={locked} onBusyChange={onBusyChange} onDirtyChange={onDirtyChange} t={t} />
  </section>;
}
