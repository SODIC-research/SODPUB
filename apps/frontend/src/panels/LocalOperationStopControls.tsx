import { useEffect, useRef, useState } from 'react';
import { ActorInput, useActorState, useAuthenticatedIdentity } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import type { LocalOperation, LocalOperationPage } from '../../../../packages/core/src/localOperations.js';
import { stoppedOperationNeedsInspection } from '../../../../packages/core/src/localOperationStop.js';
import { lookupOperationStop, operationStopKey, prepareOperationStop, readPendingOperationStop, sendOperationStop, type PendingOperationStop } from './operationStopClient.js';

export function OperationStopObservation({ record, t }: { record: LocalOperation; t: TFunction }) {
  const stop = record.stop;
  if (!stop && !(record.phase === 'running' && record.commitFence)) return null;
  return <div>
    {stop && <><p role={stop.status === 'requested' ? 'status' : undefined}>{t(`operationStop.status.${stop.status}`)}</p>
      <p>{t('operationStop.actor')}: {stop.verifiedActor?.displayName ?? stop.actor} · <time dateTime={stop.at}>{new Date(stop.at).toLocaleString()}</time></p>
      <p>{stop.rationale}</p><details><summary>{t('operationStop.details')}</summary><p>{t('operationStop.id')}: <code>{stop.controlId}</code></p><pre>{JSON.stringify({ stop, commitFence: record.commitFence }, null, 2)}</pre></details></>}
    {record.phase === 'running' && record.commitFence && <p>{t('operationStop.fenced')}</p>}
    {stoppedOperationNeedsInspection(record) && <p role="alert">{t('operationStop.effects')}</p>}
  </div>;
}

export default function LocalOperationStopControls({ jobBase, headers, page, disabled, canWrite, onRefresh, onBusyChange, onDirtyChange, t }: {
  jobBase: string; headers: Record<string, string>; page: LocalOperationPage | null; disabled: boolean; canWrite: boolean;
  onRefresh: () => void; onBusyChange: (busy: boolean) => void; onDirtyChange: (dirty: boolean) => void; t: TFunction;
}) {
  const principal = useAuthenticatedIdentity(), principalId = principal?.principalId;
  const [actor, setActor, actorDirty] = useActorState(), [rationale, setRationale] = useState(''), [selected, setSelected] = useState(''), [confirmation, setConfirmation] = useState('');
  const key = operationStopKey(jobBase, principalId), scope = JSON.stringify([key, headers, principal?.roles, canWrite]);
  const live = useRef(scope); live.current = scope;
  const [pendingState, setPending] = useState<{ key: string; value: PendingOperationStop | null; storageError: boolean } | null>(null);
  const pending = pendingState?.key === key ? pendingState.value : null, storageError = pendingState?.key === key && pendingState.storageError;
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState<{ scope: string; key: TranslationKey } | null>(null), [retryAvailable, setRetryAvailable] = useState(false);
  const request = useRef<AbortController | null>(null), callbacks = useRef({ onBusyChange, onRefresh, onDirtyChange }); callbacks.current = { onBusyChange, onRefresh, onDirtyChange };
  const candidates = page?.items.filter(item => ['queued', 'running'].includes(item.record.phase) && !item.record.stop) ?? [];
  const current = candidates.find(item => item.record.operationId === selected) ?? (selected === '' ? candidates[0] : undefined);
  const confirmationKey = pending?.request.controlId ?? (current ? current.record.operationId + ':' + current.record.requestSha256 : '');
  const confirmed = !!confirmationKey && confirmation === confirmationKey;
  const setConfirmed = (enabled: boolean) => setConfirmation(enabled ? confirmationKey : '');
  useEffect(() => {
    setActor(''); setRationale(''); setSelected(''); setConfirmed(false); setNotice(null); setRetryAvailable(false); setBusy(false);
    try { setPending({ key, value: readPendingOperationStop(jobBase, principalId), storageError: false }); }
    catch { setPending({ key, value: null, storageError: true }); }
    return () => { const active = request.current; request.current = null; active?.abort(); if (active) callbacks.current.onBusyChange(false); };
  }, [scope]);
  useEffect(() => { callbacks.current.onDirtyChange(Boolean(actorDirty || rationale || confirmed)); return () => callbacks.current.onDirtyChange(false); }, [actorDirty, rationale, confirmed]);
  const perform = async (action: 'new' | 'lookup' | 'repeat') => {
    if (disabled || (action !== 'lookup' && !canWrite) || request.current || !pendingState || storageError
      || (action === 'new' && (!current || pending || !actor.trim() || !rationale.trim() || !confirmed))
      || (action !== 'new' && !pending) || (action === 'repeat' && (!retryAvailable || !confirmed))) return;
    const controller = new AbortController(), captured = scope; request.current = controller; setBusy(true); callbacks.current.onBusyChange(true); setNotice(null); setRetryAvailable(false);
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]);
      let retained = pending;
      if (action === 'new') {
        retained = prepareOperationStop(jobBase, principalId, current!, actor, rationale);
        setPending({ key, value: retained, storageError: false });
        setActor(''); setRationale(''); setConfirmed(false);
      }
      if (!retained) return;
      if (action === 'lookup') {
        const result = await lookupOperationStop(jobBase, principalId, headers, retained, signal);
        if (live.current !== captured || controller.signal.aborted) return;
        if (result.found) { setPending({ key, value: null, storageError: false }); setNotice({ scope: captured, key: 'operationStop.recorded' }); }
        else {
          const mayRepeat = ['queued', 'running'].includes(result.observation.record.phase);
          setRetryAvailable(mayRepeat); setNotice({ scope: captured, key: mayRepeat ? 'operationStop.notRecorded' : 'operationStop.tooLate' });
        }
      } else {
        await sendOperationStop(jobBase, principalId, headers, retained, signal);
        if (live.current !== captured || controller.signal.aborted) return;
        setPending({ key, value: null, storageError: false }); setNotice({ scope: captured, key: 'operationStop.recorded' });
      }
      setActor(''); setRationale(''); setConfirmed(false); callbacks.current.onRefresh();
    } catch (failure) {
      if (live.current !== captured || controller.signal.aborted) return;
      const code = failure instanceof Error && ['operationStop.storage', 'operationStop.pending', 'operationStop.conflict', 'operationStop.denied'].includes(failure.message) ? failure.message as TranslationKey : 'operationStop.failed';
      setNotice({ scope: captured, key: code }); setConfirmed(false);
      try { setPending({ key, value: readPendingOperationStop(jobBase, principalId), storageError: false }); }
      catch { setPending({ key, value: null, storageError: true }); }
    } finally { if (request.current === controller) { request.current = null; setBusy(false); callbacks.current.onBusyChange(false); } }
  };
  if (!candidates.length && !pending && !storageError && !notice) return null;
  return <section className="workflowActionSection" aria-label={t('operationStop.title')}>
    <h5>{t('operationStop.title')}</h5><p>{t('operationStop.help')}</p>
    {busy && <p role="status">{t('operationStop.busy')}</p>}
    {notice?.scope === scope && <p role="status">{t(notice.key)}</p>}
    {storageError && <p role="alert">{t('operationStop.storage')}</p>}
    {pending && <><p>{t('operationStop.pending')}</p><p><code>{pending.operationId}</code> · <code>{pending.request.controlId}</code></p><p>{pending.request.actor}: {pending.request.rationale}</p>
      <button type="button" className="secondaryAction" disabled={disabled || busy} onClick={() => void perform('lookup')}>{t('operationStop.lookup')}</button>
      <label><input type="checkbox" checked={confirmed} disabled={disabled || busy || !canWrite} onChange={event => setConfirmed(event.target.checked)} />{t('operationStop.repeatConfirm')}</label>
      <button type="button" className="secondaryAction" disabled={disabled || busy || !canWrite || !retryAvailable || !confirmed} onClick={() => void perform('repeat')}>{t('operationStop.repeat')}</button></>}
    {(pending || storageError) && <button type="button" className="ghostAction" disabled={disabled || busy} onClick={() => {
      if (!window.confirm(t('operationStop.forgetConfirm'))) return;
      try { sessionStorage.removeItem(key); setPending({ key, value: null, storageError: false }); setConfirmed(false); setRetryAvailable(false); setNotice(null); }
      catch { setNotice({ scope, key: 'operationStop.storage' }); }
    }}>{t('operationStop.forget')}</button>}
    {!pending && !storageError && candidates.length > 0 && <fieldset disabled={disabled || busy || !canWrite || pendingState?.key !== key}>
      <label>{t('operationStop.select')}<select value={current?.record.operationId ?? selected} onChange={event => { setSelected(event.target.value); setConfirmed(false); }}>
        {selected && !current && <option value={selected} disabled>{selected} · {t('operationStop.unavailable')}</option>}
        {candidates.map(item => <option key={item.record.operationId} value={item.record.operationId}>{t(('operations.' + item.record.kind) as TranslationKey)} · {item.record.operationId}</option>)}
      </select></label>
      {current?.record.commitFence && <p>{t('operationStop.fenced')}</p>}
      <label>{t('operations.actor')}<ActorInput value={actor} maxLength={200} onChange={event => { setActor(event.target.value); setConfirmed(false); }} /></label>
      <label>{t('operations.reason')}<textarea value={rationale} maxLength={2000} onChange={event => { setRationale(event.target.value); setConfirmed(false); }} /></label>
      <label><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />{t('operationStop.confirm')}</label>
      <button type="button" className="secondaryAction" disabled={!current || !actor.trim() || !rationale.trim() || !confirmed} onClick={() => void perform('new')}>{t('operationStop.send')}</button>
    </fieldset>}
  </section>;
}
