import { useEffect, useRef, useState } from 'react';
import { useAuthenticatedIdentity } from '../authentication.js';
import type { WorkbenchDraftInventory, WorkbenchDraftInventoryItem } from '../../../../packages/core/src/workbenchDraftInventory.js';
import type { WorkbenchDraftKind } from '../../../../packages/core/src/workbenchDrafts.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { saveArchivalBytes } from './archivalDownload.js';
import { fetchSavedWorkbenchDraft, fetchWorkbenchDraftInventory, WORKBENCH_DRAFT_CHANGED } from './workbenchDraftClient.js';

export default function WorkbenchDraftOverview({ jobBase, headers, revision, completed, busy, onNavigate, t }: {
  jobBase: string; headers: Record<string, string>; revision: string; completed: boolean; busy: boolean;
  onNavigate: (kind: WorkbenchDraftKind) => void; t: TFunction;
}) {
  const principal = useAuthenticatedIdentity(), canRead = !principal || principal.roles.some(role => role === 'data-steward' || role === 'admin');
  const headersKey = JSON.stringify(headers), scope = JSON.stringify([jobBase, headersKey, principal?.principalId ?? 'installation', principal?.roles ?? null]);
  const currentScope = useRef(scope); currentScope.current = scope;
  const [reload, setReload] = useState(0), key = JSON.stringify([scope, revision, reload]);
  const [snapshot, setSnapshot] = useState<{ key: string; data?: WorkbenchDraftInventory; error?: TranslationKey } | null>(null);
  const [download, setDownload] = useState<{ scope: string; kind: WorkbenchDraftKind } | null>(null);
  const [notice, setNotice] = useState<{ scope: string; message: TranslationKey } | null>(null);
  const exporting = useRef<AbortController | null>(null), alive = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; exporting.current?.abort(); }; }, []);
  useEffect(() => {
    exporting.current?.abort(); exporting.current = null; setDownload(null); setNotice(null);
    return () => { exporting.current?.abort(); exporting.current = null; };
  }, [scope, canRead]);
  useEffect(() => {
    if (!canRead) return;
    const controller = new AbortController(), signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)]);
    void (async () => {
      try {
        const data = await fetchWorkbenchDraftInventory(jobBase, JSON.parse(headersKey), signal, principal?.principalId);
        if (!controller.signal.aborted && currentScope.current === scope) setSnapshot({ key, data });
      } catch (error) {
        if (!controller.signal.aborted && currentScope.current === scope) setSnapshot({ key, error: error instanceof Error && error.message === 'draftOverview.denied' ? 'draftOverview.denied' : 'draftOverview.error' });
      }
    })();
    return () => controller.abort();
  }, [key, scope, canRead, jobBase, headersKey, principal?.principalId]);
  useEffect(() => {
    const changed = (event: Event) => { if ((event as CustomEvent<{ jobBase: string }>).detail?.jobBase === jobBase) setReload(value => value + 1); };
    window.addEventListener(WORKBENCH_DRAFT_CHANGED, changed);
    return () => window.removeEventListener(WORKBENCH_DRAFT_CHANGED, changed);
  }, [jobBase]);
  const remote = canRead && snapshot?.key === key ? snapshot : null;
  const data = remote?.data, downloading = download?.scope === scope ? download : null;
  const exportSaved = async (item: WorkbenchDraftInventoryItem) => {
    if (!canRead || exporting.current || item.state !== 'saved' || !data) return;
    const controller = new AbortController(); exporting.current = controller; setDownload({ scope, kind: item.kind }); setNotice(null);
    try {
      const bytes = await fetchSavedWorkbenchDraft(jobBase, item, headers, AbortSignal.any([controller.signal, AbortSignal.timeout(60_000)]));
      if (!alive.current || controller.signal.aborted || currentScope.current !== scope) return;
      saveArchivalBytes(bytes, `sodpub-${item.kind}-${item.version}.json`, 'application/json');
      setNotice({ scope, message: 'draftOverview.downloaded' });
    } catch (error) {
      if (alive.current && !controller.signal.aborted && currentScope.current === scope) {
        const message: TranslationKey = error instanceof Error && error.message === 'draftOverview.conflict' ? 'draftOverview.conflict'
          : error instanceof Error && error.message === 'draftOverview.denied' ? 'draftOverview.denied' : 'draftOverview.error';
        setNotice({ scope, message });
        if (message === 'draftOverview.conflict') setReload(value => value + 1);
        if (message === 'draftOverview.denied') { setSnapshot(null); setReload(value => value + 1); }
      }
    } finally { if (exporting.current === controller) { exporting.current = null; if (alive.current) setDownload(null); } }
  };
  return <details className="draftOverview">
    <summary>{t('draftOverview.title')}{data && <> · {data.counts.saved} {t('draftOverview.savedCount')}{data.counts.unavailable > 0 && <> · {data.counts.unavailable} {t('draftOverview.unavailableCount')}</>}</>}</summary>
    <p>{t('draftOverview.scope')}</p>
    {!canRead ? <p>{t('serverDraft.noAccess')}</p> : <>
      <p>{t(principal ? 'serverDraft.personal' : 'serverDraft.shared')}</p>
      <button type="button" className="secondaryAction" disabled={!remote || Boolean(downloading)} onClick={() => setReload(value => value + 1)}>{t('draftOverview.refresh')}</button>
      {!remote && <p role="status">{t('draftOverview.loading')}</p>}
      {remote?.error && <p role="alert">{t(remote.error)}</p>}
      {notice?.scope === scope && <p role="status">{t(notice.message)}</p>}
      {data && <>
        <p>{t('draftOverview.observed')}: <time dateTime={data.observedAt}>{new Date(data.observedAt).toLocaleString()}</time></p>
        <p>{t('draftOverview.currentUnchecked')}</p>
        <ul className="draftOverviewItems">{data.items.map(item => <li key={item.kind} data-state={item.state}>
          <strong>{t(('serverDraft.kind.' + item.kind) as TranslationKey)}</strong>
          <span>{t(('draftOverview.state.' + item.state) as TranslationKey)}</span>
          {item.updatedAt && <time dateTime={item.updatedAt}>{new Date(item.updatedAt).toLocaleString()}</time>}
          <div>
            <button type="button" className="ghostAction" disabled={busy || Boolean(downloading) || item.kind !== 'csv-review' && !completed} onClick={() => onNavigate(item.kind)}>{t('draftOverview.open')}</button>
            {item.state === 'saved' && <button type="button" disabled={Boolean(downloading)} onClick={() => void exportSaved(item)}>{t(downloading?.kind === item.kind ? 'draftOverview.downloading' : 'draftOverview.download')}</button>}
          </div>
          {item.kind !== 'csv-review' && !completed && <small>{t('draftOverview.editorLater')}</small>}
        </li>)}</ul>
      </>}
    </>}
  </details>;
}
