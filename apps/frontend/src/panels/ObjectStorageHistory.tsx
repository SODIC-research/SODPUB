import { useEffect, useState } from 'react';
import type { TFunction } from '../i18n.js';
import type { readObjectStorageHistory } from '../../../../services/api/src/objectStorageHistory.js';

type History = Awaited<ReturnType<typeof readObjectStorageHistory>>;
function isHistory(value: unknown): value is History {
  if (!value || typeof value !== 'object') return false;
  const h = value as History;
  return h.schemaVersion === 'sodpub-object-storage-history-1' && Number.isSafeInteger(h.total) && h.total >= 0
    && typeof h.truncated === 'boolean' && Array.isArray(h.attempts) && h.attempts.length <= 50
    && h.attempts.every(a => a && typeof a.attemptId === 'string' && ['completed', 'uncertain', 'sending', 'unavailable'].includes(a.status)
      && (a.timestamp === null || (typeof a.timestamp === 'string' && Number.isFinite(Date.parse(a.timestamp))))
      && [a.bucket, a.prefix, a.pendingPath].every(v => v === null || typeof v === 'string')
      && (a.status === 'unavailable' ? a.uploadedObjects === null && a.totalObjects === null
        : Number.isSafeInteger(a.uploadedObjects) && Number.isSafeInteger(a.totalObjects)
          && a.uploadedObjects! >= 0 && a.totalObjects! >= a.uploadedObjects!
          && (a.status !== 'completed' || a.uploadedObjects === a.totalObjects)));
}

export default function ObjectStorageHistory({ jobBase, headers, refresh, t }: { jobBase: string; headers: Record<string, string>; refresh: number; t: TFunction }) {
  const [open, setOpen] = useState(false);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: History; error?: boolean } | null>(null);
  const headersKey = JSON.stringify(headers);
  const key = JSON.stringify([jobBase, headersKey, reload, refresh]);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    void fetch(jobBase + '/object-storage/history', { headers: JSON.parse(headersKey), signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('History unavailable');
        const data: unknown = await response.json();
        if (!isHistory(data)) throw new Error('Invalid history');
        if (!controller.signal.aborted) setResult({ key, data });
      }).catch(() => { if (!controller.signal.aborted) setResult({ key, error: true }); });
    return () => controller.abort();
  }, [jobBase, headersKey, key, open]);
  const current = result?.key === key ? result : null;
  return <section aria-label={t('storage.history.heading')}>
    <h4>{t('storage.history.heading')}</h4><p className="muted">{t('storage.history.scope')}</p>
    <button type="button" className="secondaryAction" onClick={() => { setOpen(true); setReload(v => v + 1); }}>{t(open ? 'storage.history.refresh' : 'storage.history.load')}</button>
    {open && <>
      {!current && <p role="status">{t('storage.history.loading')}</p>}
      {current?.error && <p role="alert">{t('storage.history.error')}</p>}
      {current?.data && <>
        {!current.data.attempts.length && <p>{t('storage.history.empty')}</p>}
        {current.data.truncated && <p>{t('storage.history.truncated')} ({current.data.total})</p>}
        <ol>{current.data.attempts.map(attempt => <li key={attempt.attemptId}>
          <strong>{t(`storage.history.${attempt.status}`)}</strong>
          {attempt.timestamp && <> · <time dateTime={attempt.timestamp}>{new Date(attempt.timestamp).toLocaleString()}</time></>}
          <p>{t('storage.history.count')}: {attempt.uploadedObjects ?? '—'} / {attempt.totalObjects ?? '—'}</p>
          <details><summary>{t('storage.history.evidence')}</summary>
            <p>{t('storage.history.attempt')}: <code>{attempt.attemptId}</code></p>
            <p>Bucket: {attempt.bucket ?? '—'}</p>
            <p>{t('storage.history.prefix')}: <code>{attempt.prefix ?? '—'}</code></p>
            {attempt.pendingPath && <p>{t('storage.history.pending')}: <code>{attempt.pendingPath}</code></p>}
          </details>
        </li>)}</ol>
      </>}
    </>}
  </section>;
}
