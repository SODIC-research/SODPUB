import { useEffect, useRef, useState } from 'react';
import { isWorkbenchDraftData, WORKBENCH_DRAFT_LIMITS, type WorkbenchDraftData, type WorkbenchDraftKind, type WorkbenchDraftObservation } from '../../../../packages/core/src/workbenchDrafts.js';
import { useAuthenticatedIdentity } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import WorkbenchDraftFile from './WorkbenchDraftFile.js';
import { MODELING_DRAFT_KINDS, type ModelingDraftKind } from '../../../../packages/core/src/modelingDrafts.js';
import { announceWorkbenchDraftChange } from './workbenchDraftClient.js';
import ModelingTemplatePanel from './ModelingTemplatePanel.js';
import type {ModelingTemplateContext} from '../../../../packages/core/src/modelingTemplates.js';
import type {ModelingDraftData} from '../../../../packages/core/src/modelingDrafts.js';

function validObservation(value: WorkbenchDraftObservation, jobBase: string, kind: WorkbenchDraftKind, principalId?: string) {
  const hash = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
  if (!(value && value.schemaVersion === 'sodpub-workbench-draft-observation-1' && value.kind === kind && value.jobId === jobBase.split('/').pop() && hash(value.revision)
    && typeof value.current === 'boolean' && value.context && typeof value.context.available === 'boolean' && typeof value.context.editable === 'boolean'
    && (value.context.revision === null || hash(value.context.revision)) && value.owner
    && (principalId ? value.owner.scope === 'personal-account' && value.owner.id === principalId : value.owner.scope === 'installation-shared' && value.owner.id === 'installation'))) return false;
  const record = value.record;
  return record === null || Boolean(record && record.schemaVersion === 'sodpub-workbench-draft-1' && record.jobId === value.jobId && record.kind === kind
    && record.owner?.scope === value.owner.scope && record.owner.id === value.owner.id && typeof record.updatedAt === 'string'
    && (record.data === null || isWorkbenchDraftData(kind, record.data)));
}

/** Same JSON normalization as the suggestions endpoint. No draft action submits a CSV review. */
export function useReviewContextRevision(serializedSuggestions: string) {
  const [value, setValue] = useState<{ input: string; revision: string } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void crypto.subtle.digest('SHA-256', new TextEncoder().encode(serializedSuggestions)).then(hash => {
      if (!cancelled) setValue({ input: serializedSuggestions, revision: [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('') });
    }).catch(() => { if (!cancelled) setValue(null); });
    return () => { cancelled = true; };
  }, [serializedSuggestions]);
  return value?.input === serializedSuggestions ? value.revision : undefined;
}

export default function ServerDraftPanel<T extends WorkbenchDraftData>({ jobBase, kind, contextRevision, inputContextRevision, data, validate, onRestore, disabled, canEdit = true, headers, onBusyChange, templateContext, t }: {
  jobBase: string; kind: WorkbenchDraftKind; contextRevision: string | undefined; inputContextRevision?: string; data: T; validate: (value: unknown) => value is T;
  onRestore: (value: T) => void | boolean; disabled: boolean; canEdit?: boolean; headers: Record<string, string>; onBusyChange?: (busy: boolean) => void; templateContext?:ModelingTemplateContext; t: TFunction;
}) {
  const principal = useAuthenticatedIdentity(), canAccess = !principal || principal.roles.some(role => role === 'data-steward' || role === 'admin');
  const [snapshot, setSnapshot] = useState<{ key: string; value: WorkbenchDraftObservation } | null>(null), [loading, setLoading] = useState(false), [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<TranslationKey | null>(null), [uncertain, setUncertain] = useState(false), [confirmed, setConfirmed] = useState(false), [reload, setReload] = useState(0);
  const [open, setOpen] = useState(false);
  const alive = useRef(false), sending = useRef(false), headersKey = JSON.stringify(headers), inputVersion = JSON.stringify(data);
  const scopeKey = JSON.stringify([jobBase, kind, headersKey, principal?.principalId ?? 'installation']);
  const remote = snapshot?.key === scopeKey ? snapshot.value : null;
  const setRemote = (value: WorkbenchDraftObservation | null) => setSnapshot(value ? { key: scopeKey, value } : null);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (!canAccess || !open || sending.current) return;
    const controller = new AbortController(); setLoading(true); setRemote(null); setConfirmed(false);
    void fetch(`${jobBase}/drafts/${kind}`, { headers: JSON.parse(headersKey), cache: 'no-store', redirect: 'error', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)]) })
      .then(async response => {
        if (!response.ok) throw new Error();
        const result = await response.json() as WorkbenchDraftObservation;
        if (!validObservation(result, jobBase, kind, principal?.principalId)) throw new Error();
        if (!controller.signal.aborted) { setRemote(result); setUncertain(false); announceWorkbenchDraftChange(jobBase, kind); }
      }).catch(() => { if (!controller.signal.aborted) { setNotice('serverDraft.failed'); setUncertain(true); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [jobBase, kind, headersKey, principal?.principalId, contextRevision, reload, canAccess, open]);
  useEffect(() => { setConfirmed(false); }, [inputVersion, contextRevision]);
  const readLatest = async () => {
    const response = await fetch(`${jobBase}/drafts/${kind}`, { headers, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error();
    const result = await response.json() as WorkbenchDraftObservation;
    if (!validObservation(result, jobBase, kind, principal?.principalId)) throw new Error();
    return result;
  };
  const bound = Boolean(remote && contextRevision && remote.context.available && remote.context.editable && remote.context.revision === contextRevision);
  const save = async (remove = false) => {
    if (!remote || sending.current || disabled || busy || loading || uncertain || !canAccess || (!remove && (!canEdit || !bound))) return;
    if (remove && !window.confirm(t('serverDraft.confirmDelete'))) return;
    if (!remove && !isWorkbenchDraftData(kind, data)) { setNotice('serverDraft.invalid'); return; }
    if (!remove && new TextEncoder().encode(JSON.stringify(data)).length > WORKBENCH_DRAFT_LIMITS.dataBytes) { setNotice('serverDraft.tooLarge'); return; }
    sending.current = true; setBusy(true); onBusyChange?.(true); setNotice(null); setConfirmed(false);
    try {
      const response = await fetch(`${jobBase}/drafts/${kind}`, { method: remove ? 'DELETE' : 'PUT', headers: { ...headers, 'Content-Type': 'application/json', 'If-Match': '"' + remote.revision + '"' },
        cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(60_000), body: JSON.stringify({ requestId: crypto.randomUUID(), ...(remove ? {} : { contextRevision, data }) }) });
      if (!response.ok) {
        if (response.status === 412) throw new Error('serverDraft.conflict');
        if (response.status === 409) throw new Error('serverDraft.contextChanged');
        if (response.status === 413) throw new Error('serverDraft.tooLarge');
        if (response.status === 422) throw new Error('serverDraft.invalid');
        throw new Error('serverDraft.failed');
      }
      const result = await response.json() as WorkbenchDraftObservation;
      if (!validObservation(result, jobBase, kind, principal?.principalId)) throw new Error('serverDraft.failed');
      if (alive.current) { setRemote(result); setNotice(result.auditRecorded === false ? 'serverDraft.auditMissing' : remove ? 'serverDraft.deleted' : 'serverDraft.saved'); }
    } catch (error) {
      if (alive.current) { setUncertain(true); setNotice(error instanceof Error && error.message.startsWith('serverDraft.') ? error.message as TranslationKey : 'serverDraft.failed'); }
    } finally { sending.current = false; onBusyChange?.(false); if (alive.current) { setBusy(false); announceWorkbenchDraftChange(jobBase, kind); } }
  };
  const restore = async () => {
    if (!remote?.record?.data || !confirmed || !remote.current || !bound || !canEdit || disabled || busy || loading || uncertain || sending.current || !canAccess) return;
    const displayedRevision = remote.revision;
    sending.current = true; setBusy(true); onBusyChange?.(true); setNotice(null); setConfirmed(false);
    try {
      const result = await readLatest();
      if (!alive.current) return;
      setRemote(result);
      if (result.revision !== displayedRevision || !result.current || result.context.revision !== contextRevision) { setNotice('serverDraft.conflict'); return; }
      const copy = result.record?.data;
      if (!copy || !validate(copy) || onRestore(structuredClone(copy)) === false) setNotice('serverDraft.invalid');
      else setNotice('serverDraft.restored');
    } catch {
      if (alive.current) { setUncertain(true); setNotice('serverDraft.failed'); }
    } finally { sending.current = false; onBusyChange?.(false); if (alive.current) setBusy(false); }
  };
  const download = (saved: boolean) => {
    const draft = saved ? remote?.record?.data : data;
    if (!draft || !isWorkbenchDraftData(kind, draft)) { setNotice('serverDraft.invalid'); return; }
    const json = JSON.stringify({ schemaVersion: 'sodpub-workbench-draft-download-1', jobId: jobBase.split('/').pop(), kind, contextRevision: (saved ? remote?.record?.contextRevision : inputContextRevision ?? contextRevision) ?? null,
      savedAt: (saved ? remote?.record?.updatedAt : null) ?? null, data: draft }, null, 2);
    if (new TextEncoder().encode(json).length > WORKBENCH_DRAFT_LIMITS.downloadBytes) { setNotice('serverDraft.tooLarge'); return; }
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' })), anchor = document.createElement('a');
    try { anchor.href = url; anchor.download = `sodpub-${kind}-draft.json`; document.body.append(anchor); anchor.click(); }
    finally { anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000); }
  };
  return <details id={'workbench-draft-' + kind} className="serverDraftPanel" onToggle={event => setOpen(event.currentTarget.open)}><summary>{t('serverDraft.title')} · {t(('serverDraft.kind.' + kind) as TranslationKey)}</summary>
    <p>{t('serverDraft.scope')}</p><p>{t(principal ? 'serverDraft.personal' : 'serverDraft.shared')}</p>
    {MODELING_DRAFT_KINDS.includes(kind as ModelingDraftKind) && <p>{t('serverDraft.modelScope')}</p>}
    {kind === 'target-relation' && <p>{t('serverDraft.targetScope')}</p>}
    {!canAccess ? <p>{t('serverDraft.noAccess')}</p> : <>
      {loading && <p role="status">{t('serverDraft.loading')}</p>}{notice && <p role="status">{t(notice)}</p>}
      {remote?.record?.data ? <><p>{t('serverDraft.updated')}: <time dateTime={remote.record.updatedAt}>{new Date(remote.record.updatedAt).toLocaleString()}</time></p>
        {(!remote.current || !bound) && <p>{t('serverDraft.stale')}</p>}
        <label><input type="checkbox" disabled={busy || loading || disabled || !canEdit || !bound || !remote.current || uncertain} checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />{t('serverDraft.confirmRestore')}</label>
        <button type="button" className="primaryAction" disabled={busy || loading || disabled || !canEdit || !bound || !remote.current || !confirmed || uncertain} onClick={() => void restore()}>{t('serverDraft.restore')}</button>
        <button type="button" className="ghostAction" disabled={busy || loading} onClick={() => download(true)}>{t('serverDraft.download')}</button>
        <button type="button" className="ghostAction" disabled={busy || loading || disabled || uncertain} onClick={() => void save(true)}>{t('serverDraft.delete')}</button>
      </> : remote && <p>{t('serverDraft.empty')}</p>}
      {remote && !bound && <p>{t('serverDraft.contextChanged')}</p>}
      <div className="artifactActions"><button type="button" className="secondaryAction" disabled={busy || loading || disabled || !canEdit || !bound || uncertain} onClick={() => void save()}>{t('serverDraft.save')}</button>
        <button type="button" className="secondaryAction" disabled={busy || loading} onClick={() => { setNotice(null); setReload(value => value + 1); }}>{t('serverDraft.refresh')}</button>
        <button type="button" className="ghostAction" disabled={busy} onClick={() => download(false)}>{t('serverDraft.localDownload')}</button></div>
      <WorkbenchDraftFile jobId={jobBase.split('/').pop()!} kind={kind} contextRevision={contextRevision} inputVersion={inputVersion} validate={validate} onRestore={onRestore}
        readLatest={readLatest} onObservation={value => { setRemote(value); setUncertain(false); setConfirmed(false); setNotice(null); }} disabled={busy || loading || disabled || !canEdit}
        onBusyChange={value => { sending.current = value; setBusy(value); onBusyChange?.(value); }} t={t} />
      {templateContext && contextRevision && MODELING_DRAFT_KINDS.includes(kind as ModelingDraftKind) && <ModelingTemplatePanel jobBase={jobBase} kind={kind as ModelingDraftKind}
        data={data as ModelingDraftData} context={templateContext} contextRevision={contextRevision} headers={headers} disabled={busy || loading || disabled || !canEdit || !bound || uncertain}
        onBusyChange={value=>{sending.current=value;setBusy(value);onBusyChange?.(value);}}
        onRestore={value=>{if(!validate(value))return false;return onRestore(value);}} t={t}/>}
    </>}
  </details>;
}
