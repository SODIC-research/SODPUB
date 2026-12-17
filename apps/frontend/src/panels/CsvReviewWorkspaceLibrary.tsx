import { useEffect, useRef, useState } from 'react';
import type { CsvReviewWorkspaceCatalog, CsvReviewWorkspaceEntry } from '../../../../packages/core/src/csvReviewResumption.js';
import { useAuthenticatedIdentity } from '../authentication.js';
import { CsvReviewCatalogChanged, CsvReviewClientError, readCsvReviewWorkspaceCatalog, downloadCsvReviewWorkspace } from '../csvReviewWorkspaceClient.js';
import { ApiJsonReadError } from '../apiJsonRead.js';
import { saveArchivalBytes } from './archivalDownload.js';
import type { TFunction, TranslationKey } from '../i18n.js';

export default function CsvReviewWorkspaceLibrary({ apiBase, headers, jobId = null, busy, onOpen, t }: {
  apiBase: string; headers: Record<string, string>; jobId?: string | null; busy: boolean; t: TFunction;
  onOpen: (entry: CsvReviewWorkspaceEntry) => 'opened' | 'cancelled' | 'unavailable' | Promise<'opened' | 'cancelled' | 'unavailable'>;
}) {
  const principal = useAuthenticatedIdentity(), headersKey = JSON.stringify(headers);
  const scope = JSON.stringify([apiBase, headersKey, principal?.principalId ?? null, principal?.roles, jobId]);
  const [request, setRequest] = useState<{ scope: string; offset: number; revision?: string; reload: number }>({ scope, offset: 0, reload: 0 });
  const input = request.scope === scope ? request : { scope, offset: 0, reload: 0 };
  const key = JSON.stringify(input), live = useRef(key); live.current = key;
  const [view, setView] = useState<{ key: string; data?: CsvReviewWorkspaceCatalog; error?: string } | null>(null);
  const [working, setWorking] = useState(false), workingRef = useRef(false), mounted = useRef(false);
  const [notice, setNotice] = useState<{ key: string; message: string } | null>(null), operation = useRef<AbortController | null>(null);
  const current = view?.key === key ? view : null, data = current?.data, label = (name: string) => t(('csvLibrary.' + name) as TranslationKey);
  const errorText = (error: unknown) => error instanceof CsvReviewCatalogChanged ? label('changed')
    : error instanceof CsvReviewClientError ? t(('csvPaged.error.' + error.reason) as TranslationKey)
    : error instanceof ApiJsonReadError ? t(('csvPaged.error.' + error.status) as TranslationKey) : label('unavailable');
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; operation.current?.abort(); }; }, []);
  useEffect(() => {
    const controller = new AbortController(); operation.current?.abort();
    void readCsvReviewWorkspaceCatalog(apiBase, principal?.principalId ?? null, JSON.parse(headersKey),
      AbortSignal.any([controller.signal, AbortSignal.timeout(125000)]), jobId, input.offset, input.revision)
      .then(value => { if (!controller.signal.aborted && live.current === key) setView({ key, data: value }); })
      .catch(error => { if (!controller.signal.aborted && live.current === key) setView({ key, error: errorText(error) }); });
    return () => controller.abort();
  }, [key]);
  const reload = () => { if (!workingRef.current) setRequest({ scope, offset: 0, reload: input.reload + 1 }); };
  const act = async (kind: 'open' | 'export', entry: CsvReviewWorkspaceEntry) => {
    if (busy || workingRef.current) return; workingRef.current = true; setWorking(true); setNotice(null);
    const selected = key, controller = new AbortController(); operation.current = controller;
    try {
      if (kind === 'open') {
        const result = await onOpen(entry);
        if (mounted.current && live.current === selected && result !== 'opened') setNotice({ key: selected, message: label(result === 'cancelled' ? 'cancelled' : 'unavailable') });
      } else {
        if (!window.confirm(label('privateConfirm'))) return;
        const result = await downloadCsvReviewWorkspace(apiBase, entry, JSON.parse(headersKey), AbortSignal.any([controller.signal, AbortSignal.timeout(245000)]));
        if (!mounted.current || controller.signal.aborted || live.current !== selected) return;
        saveArchivalBytes(result.bytes, result.filename, 'application/json');
        setNotice({ key: selected, message: label('exported') + ' ' + result.sha256 });
      }
    } catch (error) { if (mounted.current && !controller.signal.aborted && live.current === selected) setNotice({ key: selected, message: errorText(error) }); }
    finally { workingRef.current = false; if (operation.current === controller) operation.current = null; if (mounted.current) setWorking(false); }
  };
  return <section className="glassPanel csvReviewWorkspaceLibrary" aria-label={label('title')}>
    <h3>{label('title')}</h3><p>{label('scope')}</p>
    <p className="muted">{label(principal ? 'personal' : 'shared')}</p>
    <button type="button" className="secondaryAction" disabled={busy || working} onClick={reload}>{label('refresh')}</button>
    {!current && <p role="status">{label('loading')}</p>}{current?.error && <p role="alert">{current.error}</p>}
    {notice?.key === key && <p role="status">{notice.message}</p>}
    {data && <>
      <p>{label('total')}: {data.total} · <time dateTime={data.observedAt}>{new Date(data.observedAt).toLocaleString()}</time></p>
      {data.unassigned && <p role="alert">{label('unassigned')}</p>}
      {data.total === 0 && <p>{label('empty')}</p>}
      <ul className="reviewWorkspaceEntries">{data.items.map(entry => <li key={entry.workspaceId}>
        <p><strong>{entry.workspaceId}</strong> · <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString()}</time></p>
        {jobId === null && <p>{label('job')}: <code>{entry.jobId}</code></p>}<p>{label('proposals')}: {entry.total}</p>
        <div className="buttonRow"><button type="button" className="secondaryAction" disabled={busy || working} onClick={() => { void act('open', entry); }}>{label('open')}</button>
          <button type="button" className="ghostAction" disabled={busy || working} onClick={() => { void act('export', entry); }}>{label('export')}</button></div>
      </li>)}</ul>
      <div className="buttonRow"><button type="button" className="ghostAction" disabled={busy || working || data.offset === 0} onClick={() => setRequest({ scope, offset: Math.max(0, data.offset - data.limit), revision: data.revision, reload: input.reload + 1 })}>{label('previous')}</button>
        <button type="button" className="ghostAction" disabled={busy || working || data.offset + data.items.length >= data.total} onClick={() => setRequest({ scope, offset: data.offset + data.limit, revision: data.revision, reload: input.reload + 1 })}>{label('next')}</button></div>
    </>}
  </section>;
}
