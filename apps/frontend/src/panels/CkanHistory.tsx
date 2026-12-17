import { useEffect, useState } from 'react';
import type { TFunction } from '../i18n.js';
import type { readCkanHistory } from '../../../../services/api/src/ckanHistory.js';

type History = Awaited<ReturnType<typeof readCkanHistory>>;
function isHistory(value: unknown): value is History {
  if (!value || typeof value !== 'object') return false;
  const h = value as History;
  return h.schemaVersion === 'sodpub-ckan-history-1' && Number.isSafeInteger(h.total) && h.total >= 0
    && typeof h.truncated === 'boolean' && Array.isArray(h.attempts) && h.attempts.length <= 50
    && h.attempts.every(a => a && typeof a.attemptId === 'string' && ['completed', 'failed', 'running', 'unavailable'].includes(a.status)
      && (a.timestamp === null || (typeof a.timestamp === 'string' && Number.isFinite(Date.parse(a.timestamp))))
      && [a.actor, a.revision, a.remotePackageId].every(v => v === null || typeof v === 'string')
      && Array.isArray(a.steps) && a.steps.every(s => s && typeof s.action === 'string' && typeof s.id === 'string'
        && (s.localPath === null || typeof s.localPath === 'string')));
}

export default function CkanHistory({ jobBase, headers, refresh = 0, t }: { jobBase: string; headers: Record<string, string>; refresh?: number; t: TFunction }) {
  const [open, setOpen] = useState(false);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: History; error?: boolean } | null>(null);
  const headersKey = JSON.stringify(headers);
  const key = JSON.stringify([jobBase, headersKey, reload, refresh]);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    void fetch(jobBase + '/ckan/history', { headers: JSON.parse(headersKey), signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('History unavailable');
        const data: unknown = await response.json();
        if (!isHistory(data)) throw new Error('Invalid history');
        if (!controller.signal.aborted) setResult({ key, data });
      }).catch(() => { if (!controller.signal.aborted) setResult({ key, error: true }); });
    return () => controller.abort();
  }, [jobBase, headersKey, key, open]);
  const current = result?.key === key ? result : null;
  return <section aria-label={t('ckan.history.heading')}>
    <h4>{t('ckan.history.heading')}</h4><p className="muted">{t('ckan.history.scope')}</p>
    <button type="button" className="secondaryAction" onClick={() => { setOpen(true); setReload(v => v + 1); }}>{t(open ? 'ckan.history.refresh' : 'ckan.history.load')}</button>
    {open && <>
      {!current && <p role="status">{t('ckan.history.loading')}</p>}
      {current?.error && <p role="alert">{t('ckan.history.error')}</p>}
      {current?.data && <>
        {!current.data.attempts.length && <p>{t('ckan.history.empty')}</p>}
        {current.data.truncated && <p>{t('ckan.history.truncated')} ({current.data.total})</p>}
        <ol>{current.data.attempts.map(attempt => <li key={attempt.attemptId}>
          <strong>{t(`ckan.history.${attempt.status}`)}</strong>
          {attempt.timestamp && <> · <time dateTime={attempt.timestamp}>{new Date(attempt.timestamp).toLocaleString()}</time></>}
          {attempt.actor && <p>{t('ckan.history.actor')}: {attempt.actor}</p>}
          <p>{t('ckan.history.steps')}: {attempt.steps.length}</p>
          {(attempt.status === 'failed' || attempt.status === 'running') && <p>{t('ckan.history.partial')}</p>}
          <details><summary>{t('ckan.history.evidence')}</summary>
            <p>{t('ckan.history.attempt')}: <code>{attempt.attemptId}</code></p>
            {attempt.remotePackageId && <p>CKAN ID: <code>{attempt.remotePackageId}</code></p>}
            {attempt.revision && <p>{t('ckan.history.revision')}: <code>{attempt.revision}</code></p>}
            <ul>{attempt.steps.map((step, index) => <li key={index}><code>{step.action}</code> · {step.localPath ?? step.distributionId ?? step.id}</li>)}</ul>
          </details>
        </li>)}</ol>
      </>}
    </>}
  </section>;
}
