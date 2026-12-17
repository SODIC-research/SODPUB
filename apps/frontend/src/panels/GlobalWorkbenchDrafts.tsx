import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuthenticatedIdentity } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import type { WorkbenchDraftInventory } from '../../../../packages/core/src/workbenchDraftInventory.js';
import type { PublicationWorkflowDestination, PublicationWorkflowObservation } from '../../../../packages/core/src/publicationWorkflow.js';
import type { WorkbenchDraftDestination } from './workbenchDraftNavigation.js';
import { fetchWorkbenchDraftInventory, WORKBENCH_DRAFT_CHANGED } from './workbenchDraftClient.js';
import { fetchPublicationWorkflow } from './usePublicationWorkflow.js';
import GlobalWorkflowSummary from './GlobalWorkflowSummary.js';
import '../workbench-drafts.css';

type Job = { jobId: string; title: string; originalFileName?: string; status: string; createdAt?: string };
type Row = { data?: WorkbenchDraftInventory; failed?: boolean; workflow?: PublicationWorkflowObservation; workflowFailed?: boolean };
type View = { key: string; phase: 'loading' | 'complete' | 'stopped' | 'timed-out' | 'changed' | 'denied'; rows: Record<string, Row> };
const pageSize = 20;

export default function GlobalWorkbenchDrafts({ apiBase, jobs, headers, busy, onNavigate, onNavigateWorkflow, onClose, t }: {
  apiBase: string; jobs: Job[]; headers: Record<string, string>; busy: boolean; t: TFunction; onClose: () => void;
  onNavigate: (jobId: string, kind: WorkbenchDraftDestination) => 'opened' | 'cancelled' | 'unavailable' | Promise<'opened' | 'cancelled' | 'unavailable'>;
  onNavigateWorkflow: (jobId: string, destination: PublicationWorkflowDestination) => 'opened' | 'cancelled' | 'unavailable' | Promise<'opened' | 'cancelled' | 'unavailable'>;
}) {
  const principal = useAuthenticatedIdentity(), canReadDrafts = !principal || principal.roles.some(role => role === 'data-steward' || role === 'admin');
  const headersKey = JSON.stringify(headers), scope = JSON.stringify([apiBase, headersKey, principal?.principalId, principal?.roles]);
  const [input, setInput] = useState(''), [query, setQuery] = useState(''), [page, setPage] = useState(0), [reload, setReload] = useState(0);
  const [includeWorkflow, setIncludeWorkflow] = useState(true);
  const [view, setView] = useState<View | null>(null), [notice, setNotice] = useState<{ scope: string; key: TranslationKey } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null), pending = useRef<AbortController | null>(null);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return [...new Map(jobs.filter(job => /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(job.jobId))
      .map(job => [job.jobId, job])).values()]
      .filter(job => [job.title, job.originalFileName ?? '', job.jobId].some(value => value.toLowerCase().includes(term)))
      .sort((left, right) => (right.createdAt ?? '').localeCompare(left.createdAt ?? '') || left.jobId.localeCompare(right.jobId));
  }, [jobs, query]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize)), currentPage = Math.min(page, pages - 1);
  const pageJobs = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const idsKey = JSON.stringify(pageJobs.map(job => job.jobId)), statusKey = includeWorkflow ? JSON.stringify(pageJobs.map(job => job.status)) : '';
  const key = JSON.stringify([scope, idsKey, statusKey, reload, includeWorkflow, canReadDrafts]);
  const current = useRef(key); current.current = key;
  const navigationAlive = useRef(false);
  useEffect(() => { navigationAlive.current = true; return () => { navigationAlive.current = false; }; }, []);
  const remote = view?.key === key ? view : null;
  useEffect(() => { heading.current?.focus(); }, []);
  useEffect(() => { setNotice(null); }, [scope]);
  useEffect(() => {
    const controller = new AbortController(); pending.current = controller;
    const ids = JSON.parse(idsKey) as string[];
    // A single queue limits all HTTP requests, including both kinds, to three in flight.
    const tasks = ids.flatMap(id => [
      ...(canReadDrafts ? [{ id, kind: 'drafts' as const }] : []),
      ...(includeWorkflow ? [{ id, kind: 'workflow' as const }] : [])
    ]);
    const deadline = window.setTimeout(() => {
      controller.abort();
      if (current.current === key) setView(previous => previous?.key === key ? { ...previous, phase: 'timed-out' } : previous);
    }, includeWorkflow ? 90_000 : 75_000);
    controller.signal.addEventListener('abort', () => window.clearTimeout(deadline), { once: true });
    setView({ key, phase: 'loading', rows: {} });
    let next = 0;
    const worker = async () => {
      while (next < tasks.length && !controller.signal.aborted) {
        const { id, kind } = tasks[next++];
        let row: Row;
        try {
          const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(kind === 'drafts' ? 15_000 : 30_000)]);
          const base = `${apiBase}/api/jobs/${id}`, requestHeaders = JSON.parse(headersKey) as Record<string, string>;
          row = kind === 'drafts' ? { data: await fetchWorkbenchDraftInventory(base, requestHeaders, signal, principal?.principalId) }
            : { workflow: await fetchPublicationWorkflow(base, requestHeaders, signal) };
        } catch (error) {
          if (controller.signal.aborted || current.current !== key) return;
          if (error instanceof Error && ['draftOverview.denied', 'workflow.denied'].includes(error.message)) {
            controller.abort(); setView({ key, phase: 'denied', rows: {} }); return;
          }
          row = kind === 'drafts' ? { failed: true } : { workflowFailed: true };
        }
        if (controller.signal.aborted || current.current !== key) return;
        setView(previous => previous?.key === key ? { ...previous, rows: { ...previous.rows, [id]: { ...previous.rows[id], ...row } } } : previous);
      }
    };
    void Promise.all(Array.from({ length: Math.min(3, tasks.length) }, worker)).then(() => {
      window.clearTimeout(deadline);
      if (!controller.signal.aborted && current.current === key) {
        setView(previous => previous?.key === key ? { ...previous, phase: 'complete' } : previous);
      }
      if (pending.current === controller) pending.current = null;
    });
    const changed = (event: Event) => {
      const jobBase = (event as CustomEvent<{ jobBase?: string }>).detail?.jobBase;
      if (!ids.some(id => jobBase === `${apiBase}/api/jobs/${id}`)) return;
      controller.abort(); setView({ key, phase: 'changed', rows: {} });
    };
    window.addEventListener(WORKBENCH_DRAFT_CHANGED, changed);
    return () => {
      controller.abort(); window.clearTimeout(deadline); if (pending.current === controller) pending.current = null;
      window.removeEventListener(WORKBENCH_DRAFT_CHANGED, changed);
    };
  }, [key, idsKey, canReadDrafts, includeWorkflow, apiBase, headersKey, principal?.principalId]);
  const stop = () => {
    pending.current?.abort(); pending.current = null;
    setView(previous => previous?.key === key ? { ...previous, phase: 'stopped' } : previous);
  };
  const open = async (jobId: string, kind: WorkbenchDraftDestination) => {
    if (busy) return;
    const selected = key; const result = await onNavigate(jobId, kind); if (!navigationAlive.current || current.current !== selected) return;
    if (result !== 'opened') setNotice({ scope, key: result === 'cancelled' ? 'draftSearch.cancelled' : 'draftSearch.unavailable' });
  };
  const openWorkflow = async (jobId: string, destination: PublicationWorkflowDestination) => {
    if (busy) return;
    const selected = key; const result = await onNavigateWorkflow(jobId, destination); if (!navigationAlive.current || current.current !== selected) return;
    if (result !== 'opened') setNotice({ scope, key: result === 'cancelled' ? 'draftSearch.cancelled' : 'draftSearch.unavailable' });
  };
  const loading = !remote || remote.phase === 'loading';
  const workflows = Object.values(remote?.rows ?? {}).flatMap(row => row.workflow ? [row.workflow] : []);
  return <section className="glassPanel globalDraftPanel" id="global-workbench-drafts" aria-labelledby="global-drafts-title">
    <div className="sectionHeader">
      <div><p className="eyebrow">SODPUB</p><h2 id="global-drafts-title" tabIndex={-1} ref={heading}>{t('draftSearch.title')}</h2></div>
      <button type="button" className="ghostAction" onClick={onClose}>{t('draftSearch.close')}</button>
    </div>
    <p>{t('draftSearch.scope')}</p>
    <>
      <p className="muted">{t(canReadDrafts ? principal ? 'serverDraft.personal' : 'serverDraft.shared' : 'serverDraft.noAccess')}</p>
      <form className="globalDraftSearch" onSubmit={event => { event.preventDefault(); setQuery(input); setPage(0); setNotice(null); }}>
        <label>{t('draftSearch.search')}<input type="search" value={input} maxLength={200} placeholder={t('draftSearch.searchHelp')} onChange={event => setInput(event.target.value)} /></label>
        <button type="submit" className="secondaryAction">{t('draftSearch.apply')}</button>
        {query && <button type="button" className="ghostAction" onClick={() => { setInput(''); setQuery(''); setPage(0); setNotice(null); }}>{t('draftSearch.clear')}</button>}
      </form>
      <label className="globalWorkflowOption"><input type="checkbox" checked={includeWorkflow} onChange={event => { setIncludeWorkflow(event.target.checked); setNotice(null); }} />{t('draftSearch.workflow.include')}</label>
      <div className="globalDraftControls">
        <button type="button" className="secondaryAction" disabled={loading} onClick={() => { setReload(value => value + 1); setNotice(null); }}>{t('draftSearch.refresh')}</button>
        {loading && <button type="button" className="ghostAction" onClick={stop}>{t('draftSearch.cancel')}</button>}
        <span>{filtered.length} {t('draftSearch.matches')} · {t('draftSearch.page')} {currentPage + 1} {t('draftSearch.of')} {pages}</span>
      </div>
      <p className="muted">{t('draftSearch.pageScope')}</p>
      {includeWorkflow && <p className="globalWorkflowCounts" aria-live="polite">
        {workflows.length}/{pageJobs.length} {t('draftSearch.workflow.checked')} · {workflows.filter(data => data.stages.some(stage => stage.status === 'active')).length} {t('draftSearch.workflow.active')}
        {' · '}{workflows.filter(data => data.stages.some(stage => stage.status === 'stopped')).length} {t('draftSearch.workflow.stopped')}
        {' · '}{pageJobs.length - workflows.length} {t('draftSearch.workflow.unknown')}
      </p>}
      {notice?.scope === scope && <p role="status">{t(notice.key)}</p>}
      {remote?.phase === 'denied' ? <p role="alert">{t('draftSearch.workflow.denied')}</p> : <>
        {loading && <p role="status">{t('draftSearch.loading')}</p>}
        {remote?.phase === 'stopped' && <p role="status">{t('draftSearch.stopped')}</p>}
        {remote?.phase === 'timed-out' && <p role="status">{t('draftSearch.workflow.timedOut')}</p>}
        {remote?.phase === 'changed' && <p role="status">{t('draftSearch.updated')}</p>}
        {!pageJobs.length && <p>{t('draftSearch.noMatches')}</p>}
        <div className="globalDraftResults">{pageJobs.map(job => {
          const row = remote?.rows[job.jobId], data = row?.data;
          return <article key={job.jobId} className="globalDraftCard" data-job-id={job.jobId}>
            <div className="sectionHeader"><div><h3>{job.title || job.originalFileName || job.jobId}</h3>
              {job.originalFileName && <p>{job.originalFileName}</p>}<code>{job.jobId}</code></div>
              <button type="button" className="ghostAction" disabled={busy} onClick={() => open(job.jobId, 'overview')}>{t('draftSearch.openJob')}</button>
            </div>
            {includeWorkflow && (row?.workflow ? <GlobalWorkflowSummary data={row.workflow} busy={busy} onOpen={destination => openWorkflow(job.jobId, destination)} t={t} />
              : <p role={row?.workflowFailed ? 'status' : undefined}>{t(row?.workflowFailed ? 'draftSearch.workflow.failed' : 'draftSearch.workflow.pending')}</p>)}
            {canReadDrafts && (!data && !row?.failed ? <p>{t('draftSearch.pending')}</p> : row?.failed ? <p role="status">{t('draftSearch.failed')}</p> : data && <>
              <p><strong>{data.counts.saved} {t('draftSearch.saved')}</strong> · {data.counts.unavailable} {t('draftSearch.unknown')} · {data.counts.deleted} {t('draftSearch.deleted')}</p>
              <small>{t('draftSearch.observed')}: <time dateTime={data.observedAt}>{new Date(data.observedAt).toLocaleString()}</time></small>
              {!data.counts.saved && !data.counts.unavailable && <p className="muted">{t('draftSearch.empty')}</p>}
              <ul>{data.items.filter(item => item.state === 'saved' || item.state === 'unavailable').map(item => <li key={item.kind}>
                <div><strong>{t(('serverDraft.kind.' + item.kind) as TranslationKey)}</strong>
                  <span>{t(('draftOverview.state.' + item.state) as TranslationKey)}</span>
                  {item.updatedAt && <time dateTime={item.updatedAt}>{new Date(item.updatedAt).toLocaleString()}</time>}
                </div>
                <button type="button" className="secondaryAction" disabled={busy || item.kind !== 'csv-review' && job.status !== 'completed'} onClick={() => open(job.jobId, item.kind)}>{t('draftSearch.openEditor')}</button>
                {item.kind !== 'csv-review' && job.status !== 'completed' && <small>{t('draftSearch.editorLater')}</small>}
              </li>)}</ul>
            </>)}
          </article>;
        })}</div>
      </>}
      <nav className="globalDraftControls" aria-label={t('draftSearch.page')}>
        <button type="button" className="ghostAction" disabled={currentPage === 0} onClick={() => { setPage(currentPage - 1); setNotice(null); }}>{t('draftSearch.previous')}</button>
        <button type="button" className="ghostAction" disabled={currentPage + 1 >= pages} onClick={() => { setPage(currentPage + 1); setNotice(null); }}>{t('draftSearch.next')}</button>
      </nav>
    </>
  </section>;
}
