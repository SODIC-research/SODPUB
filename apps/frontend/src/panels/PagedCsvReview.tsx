import { useEffect, useRef, useState } from 'react';
import { CSV_REVIEW_LIMITS as limits, csvReviewRequestContent, isCsvReviewChangeRequest, type CsvReviewPage, type CsvReviewDraft, type CsvReviewChangeRequest, type CsvReviewWorkspaceObservation } from '../../../../packages/core/src/csvReviewWorkspace.js';
import { requiresIndividualReview } from '../../../../packages/core/src/reviewPolicy.js';
import { useAuthenticatedIdentity } from '../authentication.js';
import { ApiJsonReadError } from '../apiJsonRead.js';
import { csvReviewStorageKey, readCsvReviewLocal, readCsvReviewLocals, selectCsvReviewLocal, retainCsvReviewLocal, readCsvReviewPending, retainCsvReviewRequest,
  forgetCsvReviewRequest, readCsvReviewPage, sendCsvReviewRequest, adoptCsvReviewWorkspace, CSV_REVIEW_WORKSPACE_SELECTED, CsvReviewClientError, CsvReviewRefused, type CsvReviewLocalWorkspace, type CsvReviewPending } from '../csvReviewWorkspaceClient.js';
import CsvReviewWorkspaceLibrary from './CsvReviewWorkspaceLibrary.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import type { WorkspaceJob } from '../jobWorkspaceClient.js';
type Recovery = { workspaceId: string; body: CsvReviewChangeRequest };
type View = { key: string; page: CsvReviewPage; local: CsvReviewLocalWorkspace | null; pending: CsvReviewPending | null; choices: CsvReviewLocalWorkspace[]; recovery: Recovery | null };
export default function PagedCsvReview({ apiBase, jobId, status, headers, busy, onBusyChange, onDirtyChange, onCounts, onAccepted, t }: {
  apiBase: string; jobId: string; status: string; headers: Record<string, string>; busy: boolean; onBusyChange: (busy: boolean) => void;
  onDirtyChange: (dirty: boolean) => void; onCounts: (total: number, remaining: number) => void; onAccepted: (job: WorkspaceJob) => void; t: TFunction;
}) {
  const principal = useAuthenticatedIdentity(), storageKey = csvReviewStorageKey(apiBase, principal?.principalId ?? null, jobId), headersKey = JSON.stringify(headers);
  const [offset, setOffset] = useState(0), [pageSize, setPageSize] = useState<number>(limits.pageSize), [reload, setReload] = useState(0);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const key = JSON.stringify([storageKey, headersKey, status, offset, pageSize, reload]), live = useRef(key); live.current = key;
  const mounted = useRef(false), reading = useRef<AbortController | null>(null), sending = useRef<AbortController | null>(null), writing = useRef(false);
  const [view, setView] = useState<View | null>(null), [error, setError] = useState<string | null>(null), [notice, setNotice] = useState<string | null>(null), [storageError, setStorageError] = useState(false);
  const [metadata, setMetadata] = useState<{ key: string; local: CsvReviewLocalWorkspace | null; pending: CsvReviewPending | null; choices: CsvReviewLocalWorkspace[] } | null>(null);
  const [draftState, setDraftState] = useState<{ key: string; values: Record<string, CsvReviewDraft>; dirty: boolean } | null>(null), [confirmed, setConfirmed] = useState(false), [localBusy, setLocalBusy] = useState(false);
  const page = view?.key === key ? view.page : null, current = view?.key === key ? view : null, values = draftState?.key === key ? draftState.values : {};
  const localMetadata = metadata?.key === key ? metadata : null;
  const dirty = draftState?.key === key && draftState.dirty === true, pending = current ? current.pending : localMetadata?.pending ?? null;
  const canWrite = !principal || principal.roles.some(role => role === 'data-steward' || role === 'admin');
  const locked = busy || localBusy, editable = !!page?.workspace?.editable && canWrite && !pending && !locked;
  const label = (name: string) => t(('csvPaged.' + name) as TranslationKey);
  const failure = (e: unknown) => e instanceof CsvReviewClientError ? label('error.' + e.reason) : e instanceof ApiJsonReadError ? label('error.' + e.status) : label('error.unconfirmed');
  const baseDrafts = (p: CsvReviewPage) => Object.fromEntries(p.rows.map(r => [r.suggestion.id, p.context.phase === 'completed' && r.savedDecision
    ? { suggestionId: r.suggestion.id, accepted: r.savedDecision.accepted, rationale: r.savedDecision.rationale ?? '', ...(r.savedDecision.newValue === undefined ? {} : { newValue: r.savedDecision.newValue }) }
    : r.draft ?? { suggestionId: r.suggestion.id, accepted: null, rationale: '' }]));
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; reading.current?.abort(); sending.current?.abort(); if (writing.current) onBusyChange(false); }; }, []);
  useEffect(() => { onDirtyChange(Boolean(dirty || pending)); return () => onDirtyChange(false); }, [dirty, pending, onDirtyChange]);
  useEffect(() => { if (page) onCounts(page.context.total, page.context.phase === 'completed' ? 0 : page.workspace?.remaining ?? page.context.total); }, [page, onCounts]);
  useEffect(() => {
    if (!['awaiting_review', 'completed'].includes(status)) { setView(null); return; }
    const local = new AbortController(); reading.current?.abort(); reading.current = local; setError(null); setConfirmed(false);
    const valid = () => mounted.current && !local.signal.aborted && live.current === key;
    void (async () => {
      const workspace = readCsvReviewLocal(storageKey), request = workspace ? await readCsvReviewPending(storageKey, workspace.workspaceId) : null;
      if (valid()) setMetadata({ key, local: workspace, pending: request, choices: readCsvReviewLocals(storageKey) });
      const signal = AbortSignal.any([local.signal, AbortSignal.timeout(limits.readMs + 5000)]);
      let loaded: CsvReviewPage;
      try { loaded = await readCsvReviewPage(apiBase, jobId, workspace, offset, JSON.parse(headersKey), signal, request, pageSize); }
      catch (e) { if (!(e instanceof ApiJsonReadError) || e.status !== 'missing' || !workspace) throw e;
        loaded = await readCsvReviewPage(apiBase, jobId, null, offset, JSON.parse(headersKey), signal, null, pageSize);
        if (loaded.context.revision !== workspace.sourceRevision) throw new CsvReviewClientError('incompatible'); }
      let remaining = request;
      const ack = loaded.workspace?.acknowledgement;
      if (request && ack?.requestId === request.requestId && ack.requestSha256 === request.requestSha256 && (request.kind !== 'submit' || loaded.workspace?.submission.state === 'accepted')) {
        forgetCsvReviewRequest(storageKey, request); remaining = await readCsvReviewPending(storageKey, workspace!.workspaceId);
      }
      let recovery: Recovery | null = null;
      try { const raw = sessionStorage.getItem(storageKey + ':draft'); if (raw) { if (new TextEncoder().encode(raw).byteLength > limits.requestBytes + 4096) throw new Error();
        const saved = JSON.parse(raw); if (saved?.schemaVersion !== 1 || typeof saved.workspaceId !== 'string' || !isCsvReviewChangeRequest(saved.body)) throw new Error(); recovery = { workspaceId: saved.workspaceId, body: saved.body }; } }
      catch { if (valid()) setStorageError(true); }
      if (valid()) { setView({ key, page: loaded, local: workspace, pending: remaining, choices: readCsvReviewLocals(storageKey), recovery }); setDraftState({ key, values: baseDrafts(loaded), dirty: false }); }
    })().catch(e => { if (valid()) setError(failure(e)); });
    return () => local.abort();
  }, [apiBase, jobId, status, storageKey, headersKey, key, offset, pageSize]);
  useEffect(() => { const changed = (event: StorageEvent) => { if (event.key?.startsWith(storageKey)) setNotice(label('externalChange')); };
    window.addEventListener('storage', changed); return () => window.removeEventListener('storage', changed); }, [storageKey, t]);
  useEffect(() => {
    const selected = (event: Event) => { if ((event as CustomEvent<{ key?: string }>).detail?.key === storageKey) { setOffset(0); setConfirmed(false); setReload(n => n + 1); } };
    window.addEventListener(CSV_REVIEW_WORKSPACE_SELECTED, selected); return () => window.removeEventListener(CSV_REVIEW_WORKSPACE_SELECTED, selected);
  }, [storageKey]);
  const mayLeave = () => !dirty || window.confirm(label('discardPage'));
  const bodyFor = (next: Record<string, CsvReviewDraft>): CsvReviewChangeRequest | null => page?.workspace ? { sourceRevision: page.context.revision, revision: page.workspace.revision,
    offset: page.offset, limit: page.limit, drafts: page.rows.map(r => next[r.suggestion.id] ?? { suggestionId: r.suggestion.id, accepted: null, rationale: '' }) } : null;
  const edit = (next: Record<string, CsvReviewDraft>) => {
    if (!editable) return; setDraftState({ key, values: next, dirty: true }); setConfirmed(false);
    try { const body = bodyFor(next); if (!body || !current?.local) throw new Error(); const raw = JSON.stringify({ schemaVersion: 1, workspaceId: current.local.workspaceId, body });
      if (new TextEncoder().encode(raw).byteLength > limits.requestBytes + 4096) throw new Error(); sessionStorage.setItem(storageKey + ':draft', raw); setStorageError(false); }
    catch { setStorageError(true); }
  };
  const invalid = page?.rows.some(r => { const d = values[r.suggestion.id]; return d?.accepted === true && d.newValue !== undefined && d.newValue !== r.suggestion.newValue && !d.rationale.trim(); }) ?? false;
  const post = async (kind: CsvReviewPending['kind'], existing?: CsvReviewPending) => {
    if (writing.current || busy || !page) return; writing.current = true; setLocalBusy(true); onBusyChange(true); setError(null); setNotice(null);
    const selected = key, abort = new AbortController(); sending.current = abort; let request = existing ?? null;
    try {
      const workspace = current?.local ?? retainCsvReviewLocal(storageKey, page.context.revision);
      if (!request) request = await retainCsvReviewRequest(storageKey, workspace, kind, kind === 'create' ? { sourceRevision: page.context.revision }
        : kind === 'changes' ? bodyFor(values)! : { sourceRevision: page.context.revision, revision: page.workspace!.revision, confirmed: true });
      if (!mounted.current || live.current !== selected) return;
      setView(previous => previous?.key === selected ? { ...previous, local: workspace, pending: request } : previous);
      const result = await sendCsvReviewRequest(apiBase, jobId, request, JSON.parse(headersKey), AbortSignal.any([abort.signal, AbortSignal.timeout(180000)]));
      if (!mounted.current || live.current !== selected) return;
      if (kind === 'submit' && result.submission.state !== 'accepted') { setNotice(label('unconfirmed')); return; }
      forgetCsvReviewRequest(storageKey, request);
      if (kind === 'changes') {
        try { const raw = sessionStorage.getItem(storageKey + ':draft'), saved = raw ? JSON.parse(raw) : null;
          if (saved && isCsvReviewChangeRequest(saved.body) && csvReviewRequestContent(request.requestId, saved.body) === csvReviewRequestContent(request.requestId, request.body)) sessionStorage.removeItem(storageKey + ':draft'); }
        catch { setStorageError(true); }
      }
      setNotice(label(kind === 'submit' ? 'accepted' : 'saved')); setReload(n => n + 1);
      if (kind === 'submit' && result.job) onAccepted(result.job);
    } catch (e) {
      if (!mounted.current || live.current !== selected) return;
      if (e instanceof CsvReviewRefused && request) { forgetCsvReviewRequest(storageKey, request); setView(previous => previous?.key === selected ? { ...previous, pending: null } : previous); setError(label('refused') + ' ' + e.message); }
      else { setError(failure(e)); if (request) setNotice(label('unconfirmed')); }
    } finally { writing.current = false; if (mounted.current) { setLocalBusy(false); onBusyChange(false); } }
  };
  const download = (value: unknown, filename: string) => { const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2) + '\n'], { type: 'application/json' })), link = document.createElement('a'); link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  const recovery = current?.recovery, recoveryMatches = !!recovery && !!page?.workspace && recovery.workspaceId === current?.local?.workspaceId && recovery.body.sourceRevision === page.context.revision
    && recovery.body.revision === page.workspace.revision && recovery.body.offset === page.offset && recovery.body.limit === page.limit
    && recovery.body.drafts.length === page.rows.length && recovery.body.drafts.every((d, i) => d.suggestionId === page.rows[i].suggestion.id);
  return <section className="reviewEditor pagedCsvReview" aria-label={label('title')}>
    <h3>{label('title')}</h3><p>{label('scope')}</p>
    <button type="button" className="secondaryAction" disabled={locked} aria-expanded={libraryOpen} onClick={() => setLibraryOpen(value => !value)}>{t('csvLibrary.title')}</button>
    {libraryOpen && <CsvReviewWorkspaceLibrary apiBase={apiBase} headers={headers} jobId={jobId} busy={locked} t={t} onOpen={entry => {
      if (!mayLeave() || pending && !window.confirm(t('csvLibrary.switchConfirm'))) return 'cancelled';
      if (entry.jobId !== jobId) return 'unavailable';
      adoptCsvReviewWorkspace(storageKey, entry); setLibraryOpen(false); return 'opened';
    }} />}
    {error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}{storageError && <p role="alert">{label('storageError')}</p>}
    {!['awaiting_review', 'completed'].includes(status) ? <p>{label('later')}</p> : !page && !error ? <p role="status">{label('loading')}</p> : null}
    <div className="buttonRow"><button type="button" className="secondaryAction" disabled={locked} onClick={() => { if (mayLeave()) setReload(n => n + 1); }}>{label('inspect')}</button>
      <label>{label('pageSize')}<select value={pageSize} disabled={locked} onChange={event => { if (mayLeave()) { setPageSize(Number(event.target.value)); setOffset(0); } }}>
        {[1, 10, 25, 50].map(n => <option key={n} value={n}>{n}</option>)}
      </select></label></div>
    {localMetadata && localMetadata.choices.length > 0 && <label>{label('workspace')}<select value={localMetadata.local?.workspaceId ?? ''} disabled={locked} onChange={event => {
      if (!mayLeave()) return; try { selectCsvReviewLocal(storageKey, localMetadata.choices.find(c => c.workspaceId === event.target.value) ?? null); setOffset(0); setReload(n => n + 1); } catch (e) { setError(failure(e)); }
    }}><option value="">{label('newWorkspace')}</option>{localMetadata.choices.map(w => <option key={w.workspaceId} value={w.workspaceId}>{w.workspaceId}</option>)}</select></label>}
    {pending && !page && <div><p>{label('pendingRequest')}: <code>{pending.requestId}</code></p><button type="button" className="ghostAction" onClick={() => download(pending, `sodpub-review-request-${pending.requestId}.json`)}>{label('exportRequest')}</button></div>}
    {page && <>
      <p>{label('range')}: {page.rows.length ? page.offset + 1 : 0}–{page.offset + page.rows.length} / {page.context.total} · {label('remaining')}: {page.workspace?.remaining ?? (page.context.phase === 'completed' ? 0 : page.context.total)}</p>
      <details><summary>{label('binding')}</summary><code>{page.context.revision}</code>{current?.local && <p>{current.local.workspaceId}</p>}</details>
      {!page.context.policyCurrent && <p role="alert">{label('policyChanged')}</p>}
      {!page.workspace && page.context.phase === 'awaiting_review' && <button type="button" className="secondaryAction" disabled={locked || !!pending || !canWrite || !page.context.policyCurrent} onClick={() => { void post('create'); }}>{label('create')}</button>}
      {page.workspace?.submission.state === 'unconfirmed' && <p role="alert">{label('unconfirmed')}</p>}
      {page.workspace?.submission.state === 'accepted' && <p role="status">{label('accepted')} {page.workspace.submission.admission}</p>}
      {pending && <div className="reviewPendingRequest"><p>{label('pendingRequest')}: <code>{pending.requestId}</code></p><div className="buttonRow">
        <button type="button" className="secondaryAction" disabled={locked} onClick={() => { void post(pending.kind, pending); }}>{label('resend')}</button>
        <button type="button" className="ghostAction" onClick={() => download(pending, `sodpub-review-request-${pending.requestId}.json`)}>{label('exportRequest')}</button>
        <button type="button" className="ghostAction" disabled={locked} onClick={() => { if (window.confirm(label('forgetRequestConfirm'))) { try { forgetCsvReviewRequest(storageKey, pending); setReload(n => n + 1); } catch (e) { setError(failure(e)); } } }}>{label('forgetRequest')}</button>
      </div></div>}
      {recovery && <div className="reviewRecovery"><p>{label(recoveryMatches ? 'recovery' : 'recoveryDifferent')}</p><div className="buttonRow">
        <button type="button" className="secondaryAction" disabled={!editable || !recoveryMatches} onClick={() => edit(Object.fromEntries(recovery.body.drafts.map(d => [d.suggestionId, d])))}>{label('restore')}</button>
        <button type="button" className="ghostAction" disabled={locked} onClick={() => { if (mayLeave()) { setOffset(recovery.body.offset); setPageSize(recovery.body.limit); setReload(n => n + 1); } }}>{label('openRecovery')}</button>
        <button type="button" className="ghostAction" onClick={() => download(recovery, `sodpub-review-page-${recovery.workspaceId}.json`)}>{label('exportDraft')}</button>
      </div></div>}
      {editable && <div className="buttonRow">
        <button type="button" className="secondaryAction" onClick={() => edit(Object.fromEntries(page.rows.map(r => { const d = values[r.suggestion.id]; return [r.suggestion.id, { ...d, accepted: requiresIndividualReview(r.suggestion) ? d.accepted : true }]; })))}>{label('acceptPage')}</button>
        <button type="button" className="ghostAction" onClick={() => edit(Object.fromEntries(page.rows.map(r => [r.suggestion.id, { ...values[r.suggestion.id], accepted: false }])))}>{label('rejectPage')}</button>
      </div>}
      {page.rows.map(row => { const s = row.suggestion, d = values[s.id] ?? { suggestionId: s.id, accepted: null, rationale: '' }, noteRequired = d.accepted === true && d.newValue !== undefined && d.newValue !== s.newValue && !d.rationale.trim();
        return <fieldset className="reviewSuggestion" key={s.id} disabled={!editable}><legend>{s.columnTitle || s.column || t('review.unnamedColumn')} · {t('review.column')} {(s.columnIndex ?? 0) + 1} · {s.rowIndex === null ? t('review.header') : `${t('review.record')} ${s.rowIndex + 1}`}</legend>
          <div className="reviewValueGrid"><div><span>{t('review.original')}</span><pre className="reviewOriginal">{s.oldValue || t('review.emptyValue')}</pre></div>
            <label>{t('review.proposed')}<textarea rows={2} value={d.newValue ?? s.newValue} onChange={event => { const next = { ...d }; if (event.target.value === s.newValue) delete next.newValue; else next.newValue = event.target.value; edit({ ...values, [s.id]: next }); }} /></label></div>
          <small>{t('review.rules')}: {(s.rules ?? [s.rule]).join(', ')}</small>{requiresIndividualReview(s) && <p>{t('review.timestampReduction')}</p>}
          <div className="reviewDecisionRow"><button type="button" aria-pressed={d.accepted === true} onClick={() => edit({ ...values, [s.id]: { ...d, accepted: true } })}>{t('review.accept')}</button>
            <button type="button" aria-pressed={d.accepted === false} onClick={() => edit({ ...values, [s.id]: { ...d, accepted: false } })}>{t('review.reject')}</button>
            <button type="button" aria-pressed={d.accepted === null} onClick={() => edit({ ...values, [s.id]: { ...d, accepted: null } })}>{label('pending')}</button></div>
          <label>{t('review.note')}<textarea rows={2} value={d.rationale} aria-invalid={noteRequired} onChange={event => edit({ ...values, [s.id]: { ...d, rationale: event.target.value } })} /></label>
          {noteRequired && <p role="alert">{t('review.noteRequired')}</p>}{row.savedDecision && <p>{row.savedDecision.accepted ? t('review.accepted') : t('review.rejected')}{row.savedDecision.accepted && row.savedDecision.applied === false ? ` · ${t('review.noChange')}` : ''}</p>}
        </fieldset>;
      })}
      {page.workspace && page.context.phase === 'awaiting_review' && <button type="button" className="secondaryAction" disabled={!editable || !dirty || invalid} onClick={() => { void post('changes'); }}>{label('savePage')}</button>}
      <div className="buttonRow"><button type="button" className="ghostAction" disabled={locked || page.offset === 0} onClick={() => { if (mayLeave()) setOffset(Math.max(0, page.offset - page.limit)); }}>{label('previous')}</button>
        <button type="button" className="ghostAction" disabled={locked || page.offset + page.rows.length >= page.context.total} onClick={() => { if (mayLeave()) setOffset(page.offset + page.rows.length); }}>{label('next')}</button></div>
      {page.workspace && page.context.phase === 'awaiting_review' && <div className="reviewWorkspaceSubmit"><p>{label('submitScope')}</p>
        <label><input type="checkbox" checked={confirmed} disabled={!editable || dirty || page.workspace.remaining !== 0} onChange={event => setConfirmed(event.target.checked)} />{label('confirm')}</label>
        <button type="button" className="primaryAction" disabled={!editable || dirty || page.workspace.remaining !== 0 || !confirmed} onClick={() => { void post('submit'); }}>{label('submit')}</button>
      </div>}
    </>}
  </section>;
}
