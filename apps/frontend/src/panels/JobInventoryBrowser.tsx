import { useEffect, useState } from 'react';
import { JOB_INVENTORY_FILTERS, jobInventoryId, type JobInventoryFilter } from '../../../../packages/core/src/jobInventoryProtocol.js';
import type { useJobInventory } from '../useJobInventory.js';
import type { TFunction, TranslationKey } from '../i18n.js';
export default function JobInventoryBrowser({ state, selectedId, busy, onSelect, statusLabel, t, embedded = false }: { state: ReturnType<typeof useJobInventory>;
  selectedId: string | null; busy: boolean; onSelect: (id: string) => void; statusLabel: (status: string) => string; t: TFunction; embedded?: boolean }) {
  const label = (key: string) => t(('jobCatalog.' + key) as TranslationKey), page = state.page;
  const [text, setText] = useState(state.query.text), [status, setStatus] = useState<JobInventoryFilter>(state.query.status), [jobId, setJobId] = useState('');
  useEffect(() => { setText(state.query.text); setStatus(state.query.status); }, [state.query.text, state.query.status]);
  const Form = embedded ? 'div' : 'form';
  const search = () => { if (!busy) void state.search(text, status).catch(() => undefined); };
  const open = () => { if (!busy && jobInventoryId(jobId.trim())) onSelect(jobId.trim()); };
  return <div className="jobCatalog">
    <Form className="jobCatalogSearch" onSubmit={event => { event.preventDefault(); search(); }}
      onKeyDown={event => { if (embedded && event.key === 'Enter') { event.preventDefault(); search(); } }}>
      <label>{label('search')}<input value={text} maxLength={200} onChange={event => setText(event.target.value)} placeholder={label('searchPlaceholder')} disabled={busy} /></label>
      <label>{label('status')}<select value={status} onChange={event => setStatus(event.target.value as JobInventoryFilter)} disabled={busy}>
        {JOB_INVENTORY_FILTERS.map(value => <option key={value} value={value}>{value === 'all' || value === 'unavailable' ? label(value) : statusLabel(value)}</option>)}
      </select></label><button type={embedded ? 'button' : 'submit'} onClick={embedded ? search : undefined} className="secondaryAction" disabled={busy}>{label('apply')}</button>
    </Form>
    <details><summary>{label('openById')}</summary><Form onSubmit={event => { event.preventDefault(); open(); }}
      onKeyDown={event => { if (embedded && event.key === 'Enter') { event.preventDefault(); open(); } }}>
      <label>{label('jobId')}<input value={jobId} maxLength={36} onChange={event => setJobId(event.target.value)} disabled={busy} /></label>
      <button type={embedded ? 'button' : 'submit'} onClick={embedded ? open : undefined} className="secondaryAction" disabled={busy || !jobInventoryId(jobId.trim())}>{label('open')}</button>
    </Form></details>
    <div className="jobInventoryStatus" role="status">
      {state.loading && <p>{label('loading')}</p>}
      {state.error && <p role="alert">{label('error.' + state.error)}</p>}
      {page && <><p>{label('indexed')}: <time dateTime={page.indexedAt}>{new Date(page.indexedAt).toLocaleString()}</time></p>
        <p>{label('range')}: {page.items.length ? page.offset + 1 : 0}–{page.offset + page.items.length} / {page.matchingJobs} · {label('total')}: {page.totalJobs}</p>
        {page.unavailableJobs > 0 && <p>{label('unavailableCount')}: {page.unavailableJobs}</p>}
        <p>{label('scope')}</p></>}
      {!state.loading && !state.confirmed && page && <p>{label('lastKnown')}</p>}
    </div>
    {state.error === 'changed' && <button type="button" className="secondaryAction" disabled={busy || state.loading} onClick={() => { void state.restart().catch(() => undefined); }}>{label('restart')}</button>}
    <div className="jobList" role="list">
      {page && page.items.length === 0 && <p>{label('empty')}</p>}
      {page?.items.map(row => row.job ? <div role="listitem" key={row.jobId}><button type="button" className={`jobItem ${selectedId === row.jobId ? 'active' : ''}`}
        aria-pressed={selectedId === row.jobId} disabled={busy} onClick={() => onSelect(row.jobId)}>
        <strong>{row.job.title}{row.job.abbreviated ? ' …' : ''}</strong>
        {selectedId === row.jobId && <span className="jobSelectionMarker">{t('runtime.selected')}</span>}
        <span className="jobStatusBadge" data-status={row.job.status}>{statusLabel(row.job.status)}</span>
        <small>{row.job.originalFileName || row.jobId}</small>
      </button></div> : <div role="listitem" className="jobItem unavailableJob" key={row.jobId}><code>{row.jobId}</code><span>{label('issue.' + row.issue)}</span></div>)}
    </div>
    <div className="buttonRow jobCatalogPages">
      <button type="button" className="secondaryAction" disabled={busy || state.loading || !state.hasPrevious} onClick={() => { void state.previous().catch(() => undefined); }}>{label('previous')}</button>
      <button type="button" className="secondaryAction" disabled={busy || state.loading || !state.confirmed || !page?.nextCursor} onClick={() => { void state.next().catch(() => undefined); }}>{label('next')}</button>
    </div>
  </div>;
}
