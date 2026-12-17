import { useEffect, useRef, useState } from 'react';
import { DATASET_VERSION_LINK_LIMITS as limits, isDatasetVersionLinksObservation, isDatasetVersionLinkRequest, isDatasetVersionLinkReceipt,
  isDatasetVersionLinksState, datasetVersionRequestContent, datasetVersionRecordContent, datasetVersionObservationContent, verifyDatasetVersionHistory,
  type DatasetVersionLinksObservation, type DatasetVersionLinkRequest } from '../../../../packages/core/src/datasetVersionLinks.js';
import { nativeStartUuid } from '../../../../packages/core/src/nativeStartProtocol.js';
import { preservationHash } from '../../../../packages/core/src/installationPreservationProtocol.js';
import { csvOriginalSourceContent } from '../../../../packages/core/src/csvChangeProtocol.js';
import { ActorInput, useActorState, useAuthenticatedIdentity } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { readApiJsonBody } from '../apiJsonRead.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { digestArchivalBytes, saveArchivalBytes } from './archivalDownload.js';
type Pending = { jobId: string; request: DatasetVersionLinkRequest; requestSha256: string };
const digest = (content: string) => digestArchivalBytes(new TextEncoder().encode(content));
export default function DatasetVersionLinks({ jobBase, headers, refreshKey, disabled, onDirtyChange, onBusyChange, onChanged, t }: {
  jobBase: string; headers: Record<string, string>; refreshKey: string | number; disabled: boolean; onDirtyChange: (value: boolean) => void;
  onBusyChange: (value: boolean) => void; onChanged: () => void; t: TFunction;
}) {
  const text = (key: string) => t(('versionLinks.' + key) as TranslationKey), jobId = jobBase.split('/').at(-1)!;
  const principal = useAuthenticatedIdentity(), allowed = !principal || principal.roles.some(r => r === 'data-steward' || r === 'admin');
  const headersKey = JSON.stringify(headers), scope = JSON.stringify([jobBase, headersKey, principal?.principalId, principal?.roles]);
  const storageKey = 'sodpub-version-link-intent:' + JSON.stringify([jobBase, principal?.principalId ?? 'installation']);
  const [stored, setStored] = useState<{ scope: string; parentId: string; value: DatasetVersionLinksObservation } | null>(null);
  const view = stored?.scope === scope ? stored.value : null;
  const [parentId, setParentId] = useState(''), [label, setLabel] = useState(''), [actor, setActor] = useActorState(), [rationale, setRationale] = useState('');
  const [dirty, setDirty] = useState(false), [confirmed, setConfirmed] = useState(false), [busy, setBusy] = useState(false), [notice, setNotice] = useState<string | null>(null);
  const [localDamaged, setLocalDamaged] = useState(false);
  const [pendingState, setPending] = useState<{ scope: string; value: Pending } | null>(null), pending = pendingState?.scope === scope ? pendingState.value : null;
  const controller = useRef<AbortController | null>(null), mounted = useRef(false), liveScope = useRef(scope), callbacks = useRef({ onBusyChange, onChanged });
  const liveInput = useRef(''), liveRefresh = useRef(refreshKey), liveAccess = useRef({ disabled, allowed }), creating = useRef(false);
  liveInput.current = JSON.stringify([parentId, label, actor, rationale]); liveRefresh.current = refreshKey; liveAccess.current = { disabled, allowed };
  liveScope.current = scope; callbacks.current = { onBusyChange, onChanged };
  const clearRead = () => { if (!controller.current) return; controller.current.abort(); controller.current = null; setBusy(false); callbacks.current.onBusyChange(false); };
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; if (controller.current) { controller.current.abort(); callbacks.current.onBusyChange(false); } }; }, []);
  useEffect(() => {
    clearRead(); setStored(null); setDirty(false); setParentId(''); setLabel(''); setRationale(''); setConfirmed(false); setNotice(null); setPending(null); setLocalDamaged(false);
    try {
      const raw = sessionStorage.getItem(storageKey); if (!raw) return;
      if (new TextEncoder().encode(raw).length > limits.requestBytes + 1024) throw new Error();
      const value: unknown = JSON.parse(raw), v = value as Pending;
      if (!v || Object.keys(v).length !== 3 || v.jobId !== jobId || !isDatasetVersionLinkRequest(v.request) || !preservationHash(v.requestSha256)) throw new Error();
      setPending({ scope, value: v });
    } catch { setNotice('localUnconfirmed'); setLocalDamaged(true); }
  }, [scope, storageKey]);
  useEffect(() => { setStored(null); setConfirmed(false); }, [refreshKey]);
  useEffect(() => { onDirtyChange(dirty || !!pending || localDamaged); return () => onDirtyChange(false); }, [dirty, pending, localDamaged, onDirtyChange]);
  useEffect(() => { setConfirmed(false); }, [parentId, label, actor, rationale]);
  const begin = () => {
    if (liveAccess.current.disabled || !liveAccess.current.allowed || liveScope.current !== scope || liveRefresh.current !== refreshKey || controller.current) return null;
    const c = new AbortController(); controller.current = c; setBusy(true); onBusyChange(true); setNotice(null);
    return { c, signal: AbortSignal.any([c.signal, AbortSignal.timeout(limits.deadlineMs)]) };
  };
  const current = (c: AbortController) => mounted.current && controller.current === c && liveScope.current === scope && liveRefresh.current === refreshKey && !c.signal.aborted;
  const finish = (c: AbortController) => { if (controller.current !== c) return; controller.current = null; callbacks.current.onBusyChange(false); if (mounted.current) setBusy(false); };
  const checkObservation = async (response: Response, signal: AbortSignal) => {
    const value: unknown = await readApiJsonBody(response, signal, limits.responseBytes);
    if (!isDatasetVersionLinksObservation(value) || value.jobId !== jobId || await digest(datasetVersionObservationContent(value)) !== value.contentSha256
      || await digest(csvOriginalSourceContent(value.source)) !== value.source.revision) throw new Error();
    for (const record of value.recent) if (record.requestSha256 !== await digest(datasetVersionRequestContent(record.request)) || record.revision !== await digest(datasetVersionRecordContent(record))) throw new Error();
    if (value.parent && await digest(csvOriginalSourceContent(value.parent.source)) !== value.parent.source.revision) throw new Error();
    signal.throwIfAborted(); return value;
  };
  const load = async () => {
    if (parentId && !nativeStartUuid(parentId.trim())) { setNotice('invalidParent'); return; }
    const operation = begin(); if (!operation) return; const { c, signal } = operation, selectedParent = parentId.trim(); setConfirmed(false);
    try {
      const response = await fetch(jobBase + '/version-links' + (selectedParent ? '?parentJobId=' + selectedParent : ''), { headers, signal, redirect: 'error', cache: 'no-store' });
      const value = await checkObservation(response, signal);
      if (!current(c)) return; setStored({ scope, parentId: selectedParent, value });
      if (!dirty) { setLabel(value.chain[0].versionLabel ?? ''); if (!selectedParent) setParentId(value.chain[1]?.source.jobId ?? ''); }
    } catch { if (current(c)) setNotice('readFailed'); }
    finally { finish(c); }
  };
  const removePending = () => { sessionStorage.removeItem(storageKey); setPending(null); };
  const send = async (selected: Pending) => {
    const operation = begin(); if (!operation) return; const { c, signal } = operation; setConfirmed(false);
    try {
      if (!isDatasetVersionLinkRequest(selected.request) || selected.jobId !== jobId || await digest(datasetVersionRequestContent(selected.request)) !== selected.requestSha256) throw new Error();
      signal.throwIfAborted(); if (!current(c)) return;
      // Retain the complete fixed intent before any mutation request, without headers or credentials.
      sessionStorage.setItem(storageKey, JSON.stringify(selected)); if (current(c)) setPending({ scope, value: selected });
      const response = await fetch(`${jobBase}/version-links/${selected.request.requestId}`, { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' },
        signal, cache: 'no-store', redirect: 'error', body: JSON.stringify(selected.request) });
      const value = await checkObservation(response, signal);
      if (!value.result?.committed || value.result.requestId !== selected.request.requestId || value.result.requestSha256 !== selected.requestSha256) throw new Error();
      if (!current(c)) return; setStored({ scope, parentId: value.parent?.jobId ?? '', value }); removePending(); setDirty(false); setRationale(''); setNotice(value.result.auditRecorded === false ? 'committedAuditMissing' : 'committed'); callbacks.current.onChanged();
    } catch { if (current(c)) setNotice('writeUnconfirmed'); }
    finally { finish(c); }
  };
  const save = async () => {
    if (creating.current || !view || !stored || !confirmed || pending || localDamaged || stored.parentId !== parentId.trim() || !label.trim() || !actor.trim() || !rationale.trim()) return;
    creating.current = true; const expectedInput = liveInput.current;
    try {
      const request: DatasetVersionLinkRequest = { schemaVersion: 'sodpub-dataset-version-link-request-1', requestId: crypto.randomUUID(), expectedRevision: view.revision,
        sourceRevision: view.source.revision, parent: view.parent ? { jobId: view.parent.jobId, revision: view.parent.revision, sourceRevision: view.parent.source.revision } : null,
        versionLabel: label.trim(), actor: actor.trim(), rationale: rationale.trim(), confirmed: true };
      const requestSha256 = await digest(datasetVersionRequestContent(request));
      if (mounted.current && liveScope.current === scope && liveRefresh.current === refreshKey && liveInput.current === expectedInput) await send({ jobId, request, requestSha256 });
    } catch { if (mounted.current && liveScope.current === scope) setNotice('writeUnconfirmed'); }
    finally { creating.current = false; }
  };
  const inspect = async () => {
    if (!pending) return; const operation = begin(); if (!operation) return; const { c, signal } = operation;
    try {
      if (await digest(datasetVersionRequestContent(pending.request)) !== pending.requestSha256) throw new Error();
      const response = await fetch(`${jobBase}/version-links/requests/${pending.request.requestId}?requestSha256=${pending.requestSha256}`, { headers, signal, redirect: 'error', cache: 'no-store' });
      const value: unknown = await readApiJsonBody(response, signal, limits.responseBytes);
      if (!isDatasetVersionLinkReceipt(value) || value.jobId !== jobId || value.requestId !== pending.request.requestId || value.requestSha256 !== pending.requestSha256) throw new Error();
      if (value.record && (value.record.revision !== await digest(datasetVersionRecordContent(value.record)) || value.record.requestSha256 !== await digest(datasetVersionRequestContent(value.record.request)))) throw new Error();
      signal.throwIfAborted();
      if (!current(c)) return;
      if (value.committed) { removePending(); setDirty(false); setConfirmed(false); setNotice('historicalCommitted'); callbacks.current.onChanged(); }
      else setNotice('notRetained');
    } catch { if (current(c)) setNotice('readFailed'); }
    finally { finish(c); }
  };
  const download = async () => {
    if (!view || !window.confirm(text('privateConfirm'))) return; const operation = begin(); if (!operation) return; const { c, signal } = operation;
    try {
      const response = await fetch(`${jobBase}/version-links/history?revision=${view.revision}`, { headers, signal, cache: 'no-store', redirect: 'error' });
      const length = response.headers.get('Content-Length'), sha = response.headers.get('X-SODPUB-SHA256');
      if (!length || !/^[1-9][0-9]*$/.test(length) || Number(length) > limits.historyBytes || !preservationHash(sha) || response.headers.get('X-SODPUB-Version-Revision') !== view.revision
        || response.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') { await response.body?.cancel().catch(() => undefined); throw new Error(); }
      const bytes = await readWorkbenchDraftBytes(response, limits.historyBytes, signal);
      const state: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (bytes.length !== Number(length) || await digestArchivalBytes(bytes) !== sha || !isDatasetVersionLinksState(state) || state.jobId !== jobId
        || await verifyDatasetVersionHistory(state, digest, () => signal.throwIfAborted()) !== view.revision) throw new Error();
      if (current(c)) saveArchivalBytes(bytes, `sodpub-version-links-${jobId}-${sha}.json`, 'application/json');
    } catch { if (current(c)) setNotice('readFailed'); }
    finally { finish(c); }
  };
  return <article className="insightCard publicationEditor"><h3>{text('title')}</h3><p>{text('scope')}</p><p className="muted">{text('portalScope')}</p>
    <button type="button" className="secondaryAction" disabled={disabled || busy || !allowed} onClick={() => void load()}>{text('load')}</button>
    {!allowed && <p>{text('denied')}</p>}{busy && <p role="status">{text('working')}</p>}{notice && <p role="status">{text(notice)}</p>}
    {localDamaged && <button type="button" className="ghostAction" disabled={busy || disabled} onClick={() => {
      if (window.confirm(text('forgetConfirm'))) { try { sessionStorage.removeItem(storageKey); setLocalDamaged(false); setNotice(null); } catch { setNotice('localUnconfirmed'); } }
    }}>{text('forget')}</button>}
    {view && <><p>{text('observed')}: <time dateTime={view.observedAt}>{new Date(view.observedAt).toLocaleString()}</time> · {text('changes')}: {view.changes}</p>
      <ol>{view.chain.map(node => <li key={node.source.jobId}><strong>{node.versionLabel ?? text('unlabelled')}</strong> · <code>{node.source.jobId}</code>
        <details><summary>{text('source')}</summary><p>SHA-256: <code>{node.source.csv.sha256}</code></p><p>{node.source.csv.bytes} bytes</p>
          <p>{node.declaredAt ?? text('rootObserved')} · {node.actor ?? '—'}</p></details></li>)}</ol>
      <button type="button" className="ghostAction" disabled={busy || disabled} onClick={() => void download()}>{text('download')}</button></>}
    {pending && <section><h4>{text('pending')}</h4><code>{pending.request.requestId}</code><p>{text('pendingScope')}</p>
      <div className="buttonRow"><button type="button" className="secondaryAction" disabled={busy || disabled} onClick={() => void inspect()}>{text('inspect')}</button>
        <button type="button" className="ghostAction" disabled={busy || disabled} onClick={() => void send(pending)}>{text('resend')}</button>
        <button type="button" className="ghostAction" disabled={busy || disabled} onClick={() => { if (window.confirm(text('forgetConfirm'))) { try { removePending(); } catch { setNotice('localUnconfirmed'); } } }}>{text('forget')}</button></div></section>}
    <fieldset disabled={busy || disabled || !allowed || !!pending || localDamaged}>
      <div className="publicationFields"><label>{text('parent')}<input value={parentId} maxLength={36} onChange={event => { setParentId(event.target.value); setDirty(true); }} /></label>
        <label>{text('label')}<input value={label} maxLength={200} onChange={event => { setLabel(event.target.value); setDirty(true); }} /></label>
        <label>{text('actor')}<ActorInput value={actor} maxLength={200} onChange={event => { setActor(event.target.value); setDirty(true); }} /></label>
        <label>{text('rationale')}<input value={rationale} maxLength={2000} onChange={event => { setRationale(event.target.value); setDirty(true); }} /></label></div>
      <p>{text('parentScope')}</p>{view && stored?.parentId !== parentId.trim() && <p>{text('reloadParent')}</p>}
      {view?.parent && <p>{text('selectedParent')}: <code>{view.parent.jobId}</code> · {view.parent.chain.length} {text('nodes')}</p>}
      <label><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />{text('confirm')}</label>
      <div className="buttonRow"><button type="button" className="primaryAction" disabled={!view || !confirmed || stored?.parentId !== parentId.trim() || !label.trim() || !actor.trim() || !rationale.trim()} onClick={() => void save()}>{text('save')}</button>
        <button type="button" className="ghostAction" onClick={() => { setDirty(false); setConfirmed(false); setParentId(view?.chain[1]?.source.jobId ?? ''); setLabel(view?.chain[0].versionLabel ?? ''); setRationale(''); }}>{text('reset')}</button></div>
    </fieldset>
  </article>;
}
