import { useEffect, useRef, useState } from 'react';
import { isRetainedCollectionHistory, isRetainedCollectionDetail, isRetainedCollectionAttempt, isRetainedCollectionResult,
  type RetainedCollectionHistory, type RetainedCollectionDetail, type RetainedCollectionAttempt } from '../../../../packages/core/src/rdfCollectionRetention.js';
import { ActorInput, useActorState } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { collectionJson, downloadRetainedCollection, verifyCollectionReceipt } from './rdfCollectionRetentionClient.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';
import { saveArchivalBytes } from './archivalDownload.js';
import { useCollectionInputGuard } from './useCollectionInputGuard.js';
import '../rdf-collections.css';

export default function RetainedRdfCollections({ apiBase, headers, disabled, onBusyChange, onDirtyChange, t }: {
  apiBase: string; headers: Record<string, string>; disabled: boolean; onBusyChange: (busy: boolean) => void; onDirtyChange: (dirty: boolean) => void; t: TFunction;
}) {
  const scope = JSON.stringify([apiBase, headers]), live = useRef(scope); live.current = scope;
  const [history, setHistory] = useState<RetainedCollectionHistory | null>(null), [detail, setDetail] = useState<RetainedCollectionDetail | null>(null);
  const [attempt, setAttempt] = useState<RetainedCollectionAttempt | null>(null), [notice, setNotice] = useState<TranslationKey | null>(null);
  const [actor, setActor, actorDirty] = useActorState(), [rationale, setRationale] = useState(''), [confirmed, setConfirmed] = useState(false);
  const request = useRef<AbortController | null>(null), activity = useModelingDraftActivity(onBusyChange), locked = disabled || activity.busy;
  useCollectionInputGuard(Boolean(rationale || confirmed || actorDirty), onDirtyChange);
  useEffect(() => {
    request.current?.abort(); request.current = null; activity.onRequestChange(false); setHistory(null); setDetail(null); setAttempt(null); setNotice(null); setConfirmed(false); setRationale(''); setActor('');
    return () => { request.current?.abort(); request.current = null; activity.onRequestChange(false); };
  }, [scope]);
  const act = async (action: 'history' | 'detail' | 'download' | 'attempt' | 'finalize', collectionId?: string, receiptSha256?: string) => {
    if (locked || request.current || action === 'download' && !detail || action === 'finalize' && (!attempt?.detail || attempt.state !== 'partial-complete' || !confirmed || !actor.trim() || !rationale.trim())) return;
    const controller = new AbortController(), sourceScope = scope; request.current = controller; activity.onRequestChange(true); setNotice(null); setConfirmed(false);
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180_000)]);
    try {
      if (action === 'download') {
        const bytes = await downloadRetainedCollection(apiBase, headers, detail!, signal);
        if (!signal.aborted && live.current === sourceScope) saveArchivalBytes(bytes, 'sodpub-rdf-collection-' + detail!.receipt.collectionId + '.zip', 'application/zip');
        return;
      }
      const route = '/api/rdf-collections' + (action === 'history' ? '' : '/' + (action === 'finalize' ? attempt!.collectionId + '/finalize' : collectionId + (action === 'attempt' ? '/attempt' : '')));
      const response = await fetch(apiBase + route, { headers: { ...headers, ...(action === 'finalize' ? { 'Content-Type': 'application/json' } : {}) },
        ...(action === 'finalize' ? { method: 'POST', body: JSON.stringify({ actor: actor.trim(), rationale: rationale.trim(), confirmed: true,
          receiptSha256: attempt!.detail!.receiptSha256, requestSha256: attempt!.detail!.receipt.requestSha256 }) } : {}), signal, cache: 'no-store', redirect: 'error' });
      const value = await collectionJson(response, signal);
      if (signal.aborted || live.current !== sourceScope) return;
      if (action === 'history') {
        if (!isRetainedCollectionHistory(value)) throw new Error('retainedCollection.failed');
        setHistory(value); setDetail(null); setAttempt(null);
      } else if (action === 'detail') {
        if (!isRetainedCollectionDetail(value) || value.receipt.collectionId !== collectionId || value.receiptSha256 !== receiptSha256) throw new Error('retainedCollection.failed');
        await verifyCollectionReceipt(value); if (signal.aborted || live.current !== sourceScope) return;
        setDetail(value); setAttempt(null);
      } else if (action === 'attempt') {
        if (!isRetainedCollectionAttempt(value) || value.collectionId !== collectionId) throw new Error('retainedCollection.failed');
        if (value.detail) await verifyCollectionReceipt(value.detail);
        if (signal.aborted || live.current !== sourceScope) return;
        setAttempt(value); setDetail(null);
      } else {
        if (!isRetainedCollectionResult(value) || value.receipt.collectionId !== attempt!.collectionId || value.receiptSha256 !== attempt!.detail!.receiptSha256) throw new Error('retainedCollection.failed');
        await verifyCollectionReceipt(value); if (signal.aborted || live.current !== sourceScope) return;
        setDetail({ schemaVersion: 'sodpub-rdf-collection-detail-1', receipt: value.receipt, receiptSha256: value.receiptSha256 }); setAttempt(null); setHistory(null);
        setRationale(''); setActor('');
        setNotice(value.auditRecorded === false ? 'retainedCollection.audit' : 'retainedCollection.finalized');
      }
    } catch (failure) {
      if (controller.signal.aborted || live.current !== sourceScope) return;
      const message = failure instanceof Error ? failure.message : '';
      if (message === 'retainedCollection.denied') { setHistory(null); setDetail(null); setAttempt(null); }
      setNotice(['retainedCollection.denied', 'retainedCollection.conflict'].includes(message) ? message as TranslationKey : 'retainedCollection.failed');
    } finally { if (request.current === controller) { request.current = null; activity.onRequestChange(false); } }
  };
  const receiptView = (value: RetainedCollectionDetail) => <>
    <h4>{value.receipt.title}</h4><code>{value.receipt.collectionId}</code>
    <p>{value.receipt.actor} · {value.receipt.createdAt}</p>
    <p>{t(value.receipt.verifiedActor ? 'composed.identityAuthenticated' : 'composed.identityAsserted')}</p><p>{value.receipt.rationale}</p>
    <p>{t('retainedCollection.zipHash')}: <code>{value.receipt.preview.collectionSha256}</code></p>
    <p>{t('retainedCollection.receipt')}: <code>{value.receiptSha256}</code></p>
    <p>{value.receipt.preview.bytes} bytes · {value.receipt.preview.entries.length} {t('retainedCollection.members')}</p>
    <ul>{value.receipt.preview.entries.map(entry => <li key={entry.jobId + entry.revision}><code>{entry.jobId}</code><br /><code>{entry.revision}</code></li>)}</ul>
  </>;
  return <section className="retainedRdfCollections" aria-label={t('retainedCollection.library')}>
    <h3>{t('retainedCollection.library')}</h3><p>{t('retainedCollection.libraryScope')}</p>
    <button type="button" className="secondaryAction" disabled={locked} onClick={() => void act('history')}>{t('retainedCollection.load')}</button>
    {history && <><p>{t('composed.historyObserved')}: {new Date(history.observedAt).toLocaleString()} · {history.entries.length + history.incomplete.length} / {history.limit}</p>
      {!history.entries.length && !history.incomplete.length && <p>{t('retainedCollection.empty')}</p>}
      <ul>{history.entries.map(entry => <li key={entry.collectionId}>
        <code>{entry.collectionId}</code>{entry.status === 'verified' ? <><h4>{entry.title}</h4><p>{entry.actor} · {entry.createdAt} · {entry.preview.entries.length} {t('retainedCollection.members')}</p>
          <p>{t(entry.identity === 'authenticated' ? 'composed.identityAuthenticated' : 'composed.identityAsserted')}</p>
          <button type="button" className="secondaryAction" disabled={locked} onClick={() => { setDetail(null); void act('detail', entry.collectionId, entry.receiptSha256); }}>{t('retainedCollection.open')}</button></> : <p>{t('composed.historicalDamaged')}</p>}
      </li>)}</ul>
      {history.incomplete.map(id => <p key={id}><code>{id}</code> · {t('retainedCollection.incomplete')} <button type="button" className="ghostAction" disabled={locked} onClick={() => { setAttempt(null); void act('attempt', id); }}>{t('retainedCollection.inspectAttempt')}</button></p>)}</>}
    {detail && <div data-collection-id={detail.receipt.collectionId}>{receiptView(detail)}
      <div className="retainedCollectionActions"><button type="button" className="primaryAction" disabled={locked} onClick={() => void act('download')}>{t('retainedCollection.download')}</button>
      <button type="button" className="secondaryAction" disabled={locked} onClick={() => saveArchivalBytes(new TextEncoder().encode(JSON.stringify(detail, null, 2) + '\n'), 'sodpub-collection-receipt-' + detail.receipt.collectionId + '.json', 'application/json')}>{t('retainedCollection.saveReceipt')}</button>
      </div>
    </div>}
    {attempt && <div role="status"><p>{t('retainedCollection.attemptState')}: {t(({ absent: 'retainedCollection.stateAbsent', retained: 'retainedCollection.stateRetained',
      'partial-complete': 'retainedCollection.stateComplete', 'partial-incomplete': 'retainedCollection.stateIncomplete', damaged: 'retainedCollection.stateDamaged' } as const)[attempt.state])}</p><code>{attempt.collectionId}</code>
      {attempt.detail && receiptView(attempt.detail)}
      {attempt.state === 'partial-complete' && <fieldset disabled={locked}>
        <p>{t('retainedCollection.finalizeScope')}</p>
        <label>{t('retainedCollection.actor')}<ActorInput value={actor} maxLength={200} onChange={event => { setActor(event.target.value); setConfirmed(false); }} /></label>
        <label>{t('retainedCollection.rationale')}<textarea value={rationale} maxLength={2000} onChange={event => { setRationale(event.target.value); setConfirmed(false); }} /></label>
        <label><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />{t('retainedCollection.finalizeConfirm')}</label>
        <button type="button" className="primaryAction" disabled={!confirmed || !actor.trim() || !rationale.trim()} onClick={() => void act('finalize')}>{t('retainedCollection.finalize')}</button>
      </fieldset>}</div>}
    {activity.busy && <button type="button" className="ghostAction" onClick={() => { request.current?.abort(); setConfirmed(false); setNotice('retainedCollection.stopped'); }}>{t('bundle.cancel')}</button>}
    {notice && <p role={notice === 'retainedCollection.finalized' || notice === 'retainedCollection.stopped' ? 'status' : 'alert'}>{t(notice)}</p>}
  </section>;
}
