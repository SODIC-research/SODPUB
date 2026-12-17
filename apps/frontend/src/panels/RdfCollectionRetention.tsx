import { useEffect, useRef, useState } from 'react';
import { normalizeRetainedCollectionSelection, isRetainedCollectionPreview, type RetainedCollectionPreview,
  type RetainedCollectionRequest, type RetainedCollectionDetail } from '../../../../packages/core/src/rdfCollectionRetention.js';
import { ActorInput, useActorState, useAuthenticatedIdentity } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { collectionJson, pendingCollectionKey, readPendingCollection, submitRetainedCollection, reconcileRetainedCollection } from './rdfCollectionRetentionClient.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';
import { saveArchivalBytes } from './archivalDownload.js';
import { workbenchDraftJson } from '../../../../packages/core/src/workbenchDrafts.js';
import { useCollectionInputGuard } from './useCollectionInputGuard.js';

export default function RdfCollectionRetention({ apiBase, headers, entries, disabled, onBusyChange, onDirtyChange, t }: {
  apiBase: string; headers: Record<string, string>; entries: unknown; disabled: boolean; onBusyChange: (busy: boolean) => void; onDirtyChange: (dirty: boolean) => void; t: TFunction;
}) {
  const principal = useAuthenticatedIdentity(), [actor, setActor] = useActorState(), [title, setTitle] = useState(''), [rationale, setRationale] = useState('');
  let selection = null; try { selection = normalizeRetainedCollectionSelection(entries); } catch { /* Incomplete UI selection. */ }
  const key = pendingCollectionKey(apiBase, principal?.principalId), scope = JSON.stringify([apiBase, headers, principal?.principalId, selection]);
  const live = useRef(scope); live.current = scope;
  const [preview, setPreview] = useState<RetainedCollectionPreview | null>(null), [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState<RetainedCollectionRequest | null>(null), [storageError, setStorageError] = useState(false);
  const [result, setResult] = useState<RetainedCollectionDetail | null>(null), [notice, setNotice] = useState<TranslationKey | null>(null);
  const request = useRef<AbortController | null>(null), activity = useModelingDraftActivity(onBusyChange);
  const locked = disabled || activity.busy, canWrite = !principal || principal.roles.some(role => role === 'admin' || role === 'data-steward');
  const identityScope = JSON.stringify([apiBase, headers, principal?.principalId]);
  useEffect(() => { setTitle(''); setRationale(''); setActor(''); }, [identityScope]);
  useCollectionInputGuard(confirmed || Boolean((title || rationale || !principal && actor) && (!result || result.receipt.title !== title.trim() || result.receipt.actor !== actor.trim() || result.receipt.rationale !== rationale.trim())), onDirtyChange);
  useEffect(() => {
    request.current?.abort(); request.current = null; activity.onRequestChange(false); setPreview(null); setConfirmed(false); setResult(null); setNotice(null);
    try { setPending(readPendingCollection(key)); setStorageError(false); } catch { setPending(null); setStorageError(true); }
    return () => { request.current?.abort(); request.current = null; activity.onRequestChange(false); };
  }, [scope, key]);
  const act = async (action: 'preview' | 'retain' | 'reconcile') => {
    if (locked || request.current || !canWrite || action === 'preview' && !selection || action === 'retain' && (!preview || !confirmed || !title.trim() || !actor.trim() || !rationale.trim() || pending || storageError)
      || action === 'reconcile' && !pending) return;
    const controller = new AbortController(), sourceScope = scope; request.current = controller; activity.onRequestChange(true); setNotice(null); setConfirmed(false);
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180_000)]);
    try {
      if (action === 'preview') {
        setPreview(null); setResult(null);
        const value = await collectionJson(await fetch(apiBase + '/api/rdf-collections/preview', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ entries: selection }), cache: 'no-store', redirect: 'error', signal }), signal);
        if (!isRetainedCollectionPreview(value) || workbenchDraftJson(value.entries) !== workbenchDraftJson(selection)) throw new Error('retainedCollection.failed');
        if (signal.aborted || live.current !== sourceScope) return; setPreview(value);
      } else {
        let value: RetainedCollectionDetail;
        if (action === 'retain') {
          const input: RetainedCollectionRequest = { collectionId: crypto.randomUUID(), entries: preview!.entries, previewRevision: preview!.revision,
            title: title.trim(), actor: actor.trim(), rationale: rationale.trim(), confirmed: true };
          // Reload this same ID after any unknown response; never generate another ID automatically.
          sessionStorage.setItem(key, JSON.stringify(input)); setPending(input);
          const submitted = await submitRetainedCollection(apiBase, headers, input, key, signal);
          value = { schemaVersion: 'sodpub-rdf-collection-detail-1', receipt: submitted.receipt, receiptSha256: submitted.receiptSha256 };
          if (!signal.aborted && live.current === sourceScope) setNotice(submitted.auditRecorded === false ? 'retainedCollection.audit' : 'retainedCollection.saved');
        } else value = await reconcileRetainedCollection(apiBase, headers, pending!, signal);
        if (signal.aborted || live.current !== sourceScope) return;
        sessionStorage.removeItem(key); setPending(null); setResult(value); setStorageError(false);
        if (action === 'reconcile') setNotice('retainedCollection.reconciled');
      }
    } catch (failure) {
      if (live.current !== sourceScope || controller.signal.aborted) return;
      const message = failure instanceof Error ? failure.message : '';
      if (message === 'retainedCollection.denied') { setPreview(null); setResult(null); }
      setNotice(['retainedCollection.denied', 'retainedCollection.conflict'].includes(message) ? message as TranslationKey : 'retainedCollection.failed');
    } finally { if (request.current === controller) { request.current = null; activity.onRequestChange(false); } }
  };
  return <details className="rdfCollectionRetention"><summary>{t('retainedCollection.create')}</summary>
    <p>{t('retainedCollection.scope')}</p>
    <button type="button" className="secondaryAction" disabled={locked || !selection || !canWrite || !!pending || storageError} onClick={() => void act('preview')}>{t('retainedCollection.preview')}</button>
    {preview && <div><p>{preview.entries.length} {t('retainedCollection.members')} · {preview.bytes} bytes</p><code>{preview.collectionSha256}</code>
      <fieldset disabled={locked || !!pending || storageError || !canWrite}>
        <label>{t('retainedCollection.name')}<input maxLength={200} value={title} onChange={event => { setTitle(event.target.value); setConfirmed(false); }} /></label>
        <label>{t('retainedCollection.actor')}<ActorInput maxLength={200} value={actor} onChange={event => { setActor(event.target.value); setConfirmed(false); }} /></label>
        <label>{t('retainedCollection.rationale')}<textarea maxLength={2000} value={rationale} onChange={event => { setRationale(event.target.value); setConfirmed(false); }} /></label>
        <label><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />{t('retainedCollection.confirm')}</label>
        <button type="button" className="primaryAction" disabled={!confirmed || !actor.trim() || !title.trim() || !rationale.trim()} onClick={() => void act('retain')}>{t('retainedCollection.retain')}</button>
      </fieldset></div>}
    {(pending || storageError) && <div role="status"><p>{t(storageError ? 'retainedCollection.storage' : 'retainedCollection.pending')}</p>
      {pending && <><code>{pending.collectionId}</code><button type="button" className="secondaryAction" disabled={locked} onClick={() => void act('reconcile')}>{t('retainedCollection.reconcile')}</button>
        <button type="button" className="ghostAction" disabled={locked} onClick={() => saveArchivalBytes(new TextEncoder().encode(JSON.stringify(pending, null, 2) + '\n'), 'sodpub-collection-request-' + pending.collectionId + '.json', 'application/json')}>{t('retainedCollection.saveRequest')}</button></>}
      <button type="button" className="ghostAction" disabled={locked} onClick={() => {
        if (!window.confirm(t('retainedCollection.forgetConfirm'))) return;
        try { sessionStorage.removeItem(key); setPending(null); setStorageError(false); setConfirmed(false); } catch { setStorageError(true); }
      }}>{t('retainedCollection.forget')}</button></div>}
    {result && <p role="status">{t('retainedCollection.id')}: <code>{result.receipt.collectionId}</code><br />{t('retainedCollection.receipt')}: <code>{result.receiptSha256}</code></p>}
    {activity.busy && <button type="button" className="ghostAction" onClick={() => { request.current?.abort(); setConfirmed(false); setNotice('retainedCollection.stopped'); }}>{t('bundle.cancel')}</button>}
    {notice && <p role={['retainedCollection.saved', 'retainedCollection.reconciled', 'retainedCollection.stopped'].includes(notice) ? 'status' : 'alert'}>{t(notice)}</p>}
  </details>;
}
