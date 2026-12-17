import { useEffect, useRef, useState } from 'react';
import { type ComposedRdfHistory as History, type ComposedRdfRetainedEntry } from '../../../../packages/core/src/composedRdfRetention.js';
import type { TFunction } from '../i18n.js';
import { saveArchivalBytes } from './archivalDownload.js';
import { readRetainedCompositionFile, readRetainedCompositionHistory, retainedCompositionFileFormat, type RetainedCompositionFile } from './composedRdfRetentionClient.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';
import RdfCollectionDownload from './RdfCollectionDownload.js';

export default function ComposedRdfHistory({ jobBase, headers, scopeKey, disabled, onBusyChange, t }: {
  jobBase: string; headers: Record<string, string>; scopeKey: string; disabled: boolean; onBusyChange: (busy: boolean) => void; t: TFunction;
}) {
  const scope = JSON.stringify([jobBase, headers, scopeKey]), liveScope = useRef(scope); liveScope.current = scope;
  const [snapshot, setSnapshot] = useState<{ scope: string; value: History } | null>(null), [feedback, setFeedback] = useState<{ scope: string; error: boolean; started: boolean } | null>(null);
  const request = useRef<AbortController | null>(null), activity = useModelingDraftActivity(onBusyChange);
  const history = snapshot?.scope === scope ? snapshot.value : null;
  useEffect(() => {
    request.current?.abort(); request.current = null; activity.onRequestChange(false); setSnapshot(null); setFeedback(null);
    return () => { request.current?.abort(); request.current = null; activity.onRequestChange(false); };
  }, [scope]);
  const run = async (entry?: ComposedRdfRetainedEntry, action: RetainedCompositionFile = 'download') => {
    if (disabled || request.current || entry && !history?.entries.some(item => item.status === 'verified' && item.revision === entry.revision && item.receiptSha256 === entry.receiptSha256)) return;
    const sourceScope = scope, controller = new AbortController(); request.current = controller; activity.onRequestChange(true); setFeedback(null);
    if (!entry) setSnapshot(null);
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180_000)]);
      if (entry) {
        const bytes = await readRetainedCompositionFile(jobBase, headers, entry, action, signal);
        if (signal.aborted || liveScope.current !== sourceScope) return;
        saveArchivalBytes(bytes, `sodpub-composed-${action}-${entry.revision.slice(0, 12)}.${retainedCompositionFileFormat(action).extension}`, retainedCompositionFileFormat(action).mime);
        setFeedback({ scope: sourceScope, error: false, started: true });
      } else {
        const value = await readRetainedCompositionHistory(jobBase, headers, signal);
        if (signal.aborted || liveScope.current !== sourceScope) return;
        setSnapshot({ scope: sourceScope, value });
      }
    } catch { if (!controller.signal.aborted && liveScope.current === sourceScope) { setFeedback({ scope: sourceScope, error: true, started: false }); setSnapshot(null); } }
    finally { if (request.current === controller) { request.current = null; activity.onRequestChange(false); } }
  };
  return <section aria-label={t('composed.historyTitle')}>
    <h4>{t('composed.historyTitle')}</h4><p>{t('composed.historyScope')}</p>
    <button type="button" disabled={disabled || activity.busy} onClick={() => void run()}>{t('composed.historyLoad')}</button>
    {activity.busy && <p role="status">{t('composed.historyBusy')}</p>}
    {feedback?.scope === scope && feedback.error && <p role="alert">{t('composed.retainedDownloadError')}</p>}
    {feedback?.scope === scope && feedback.started && <p role="status">{t('composed.historicalDownloadStarted')}</p>}
    {history && <><p>{t('composed.historyObserved')}: <time dateTime={history.observedAt}>{new Date(history.observedAt).toLocaleString()}</time></p>
      {!history.entries.length && !history.incomplete.length && <p>{t('composed.historyEmpty')}</p>}
      <RdfCollectionDownload jobBase={jobBase} headers={headers} scopeKey={scope + history.observedAt}
        entries={history.entries.filter((entry): entry is ComposedRdfRetainedEntry => entry.status === 'verified')}
        disabled={disabled || activity.busy} onBusyChange={activity.onTemplateChange} t={t} />
      <ol>{history.entries.map(entry => <li key={entry.revision}><p><code>{entry.revision}</code> · {t(entry.status === 'verified' ? 'composed.historicalVerified' : 'composed.historicalDamaged')}</p>
        {entry.status === 'verified' && <>
          <p>{entry.actor} · <time dateTime={entry.createdAt}>{entry.createdAt}</time> · {t(entry.identity === 'authenticated' ? 'composed.identityAuthenticated' : 'composed.identityAsserted')}</p>
          <p>{t('composed.counts')}: {entry.jobIds.length} / {entry.statements} / {entry.subjects}<br />{entry.jobIds.join(', ')}</p>
          <p>{t('composed.historicalRules')}: {entry.policy.acyclic ? t('composed.acyclic') : '—'} / {entry.policy.connected ? t('composed.connected') : '—'}</p>
          <p>SHA-256: <code>{entry.nquadsSha256}</code> · {entry.bytes} bytes<br />{t('composed.receiptChecksum')}: <code>{entry.receiptSha256}</code></p>
          <p>{t(entry.policy.closedLocalTargets ? 'composed.closureHistorical' : 'composed.closureOptional')}</p>
          <button type="button" disabled={disabled || activity.busy} onClick={() => void run(entry)}>{t('composed.historicalDownload')}</button>
          <button type="button" disabled={disabled || activity.busy} onClick={() => void run(entry, 'receipt')}>{t('composed.receiptDownload')}</button>
          <button type="button" disabled={disabled || activity.busy} onClick={() => void run(entry, 'observation')}>{t('composed.historicalObservation')}</button>
          <button type="button" disabled={disabled || activity.busy} onClick={() => void run(entry, 'bundle')}>{t('bundle.download')}</button>
        </>}
      </li>)}</ol>
      {!!history.incomplete.length && <><p>{t('composed.incompleteAttempts')}</p><ul>{history.incomplete.map(id => <li key={id}><code>{id}</code></li>)}</ul></>}
    </>}
  </section>;
}
