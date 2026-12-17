import { useEffect, useState } from 'react';
import type { TFunction } from '../i18n.js';
import type { readPiveauHistory } from '../../../../services/api/src/piveauHistory.js';

type History = Awaited<ReturnType<typeof readPiveauHistory>>;
function isHistory(value: unknown): value is History {
  if (!value || typeof value !== 'object') return false;
  const h = value as History;
  return h.schemaVersion === 'sodpub-piveau-history-1' && Number.isSafeInteger(h.total) && h.total >= 0
    && typeof h.truncated === 'boolean' && Array.isArray(h.attempts) && h.attempts.length <= 50
    && h.attempts.every(a => a && typeof a.attemptId === 'string' && ['accepted', 'rejected', 'uncertain', 'sending', 'unavailable'].includes(a.status)
      && (a.timestamp === null || (typeof a.timestamp === 'string' && Number.isFinite(Date.parse(a.timestamp))))
      && [a.actor, a.revision, a.target, a.catalogue, a.originalId].every(v => v === null || typeof v === 'string')
      && (a.httpStatus === null || (Number.isInteger(a.httpStatus) && a.httpStatus >= 100 && a.httpStatus <= 599)));

}

export default function PiveauHistory({ jobBase, headers, refresh, t }: { jobBase: string; headers: Record<string, string>; refresh: number; t: TFunction }) {
  const [open, setOpen] = useState(false);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: History; error?: boolean } | null>(null);
  const headersKey = JSON.stringify(headers);
  const key = JSON.stringify([jobBase, headersKey, reload, refresh]);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    void fetch(jobBase + '/piveau/history', { headers: JSON.parse(headersKey), signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('History unavailable');
        const data: unknown = await response.json();
        if (!isHistory(data)) throw new Error('Invalid history');
        if (!controller.signal.aborted) setResult({ key, data });
      }).catch(() => { if (!controller.signal.aborted) setResult({ key, error: true }); });
    return () => controller.abort();
  }, [jobBase, headersKey, key, open]);
  const current = result?.key === key ? result : null;
  return <section aria-label={t('piveau.history.heading')}>
    <h4>{t('piveau.history.heading')}</h4><p className="muted">{t('piveau.history.scope')}</p>
    <button type="button" className="secondaryAction" onClick={() => { setOpen(true); setReload(v => v + 1); }}>{t(open ? 'piveau.history.refresh' : 'piveau.history.load')}</button>
    {open && <>
      {!current && <p role="status">{t('piveau.history.loading')}</p>}
      {current?.error && <p role="alert">{t('piveau.history.error')}</p>}
      {current?.data && <>
        {!current.data.attempts.length && <p>{t('piveau.history.empty')}</p>}
        {current.data.truncated && <p>{t('piveau.history.truncated')} ({current.data.total})</p>}
        <ol>{current.data.attempts.map(attempt => <li key={attempt.attemptId}>
          <strong>{t(attempt.status === 'accepted' && attempt.httpStatus === 304 ? 'piveau.unchanged' : `piveau.history.${attempt.status}`)}</strong>
          {attempt.timestamp && <> · <time dateTime={attempt.timestamp}>{new Date(attempt.timestamp).toLocaleString()}</time></>}
          {attempt.actor && <p>{t('piveau.history.actor')}: {attempt.actor}</p>}
          {attempt.httpStatus !== null && <p>HTTP: {attempt.httpStatus}</p>}
          <details><summary>{t('piveau.history.evidence')}</summary>
            <p>{t('piveau.history.attempt')}: <code>{attempt.attemptId}</code></p>
            <p>{t('piveau.target')}: {attempt.target ?? '—'}</p>
            <p>{t('piveau.catalogue')}: {attempt.catalogue ?? '—'}</p>
            <p>{t('piveau.identity')}: {attempt.originalId ?? '—'}</p>
            {attempt.revision && <p>{t('piveau.history.revision')}: <code>{attempt.revision}</code></p>}
          </details>
        </li>)}</ol>
      </>}
    </>}
  </section>;
}
