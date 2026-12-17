import { useEffect, useRef, useState } from 'react';
import type { readInstanceRdfHistory } from '../../../../services/api/src/instanceRdf.js';
import type { TFunction } from '../i18n.js';
import { downloadCheckedInstanceRdf } from './instanceRdfDownload.js';
type History = Awaited<ReturnType<typeof readInstanceRdfHistory>>;

export function InstanceRdfHistory({ jobBase, headers, disabled, refreshKey, t }: { jobBase: string; headers: Record<string, string>; disabled: boolean; refreshKey: string; t: TFunction }) {
  const [history, setHistory] = useState<History | null>(null), [busy, setBusy] = useState(false);
  const [error, setError] = useState<'error' | 'conflict' | null>(null);
  const request = useRef<AbortController | null>(null), headersKey = JSON.stringify(headers);
  useEffect(() => {
    request.current?.abort(); request.current = null; setHistory(null); setError(null); setBusy(false);
    return () => { request.current?.abort(); request.current = null; };
  }, [jobBase, headersKey, refreshKey]);
  const run = async (revision?: string) => {
    if (disabled || request.current || (revision && !history?.entries.some(e => e.revision === revision && e.status === 'current'))) return;
    const controller = new AbortController(); request.current = controller; setBusy(true); setError(null);
    try {
      if (revision) {
        const entry = history!.entries.find(entry => entry.revision === revision)!;
        if (entry.turtleSha256 === undefined || entry.bytes === undefined) throw new Error();
        await downloadCheckedInstanceRdf(jobBase, revision, headers, { sha256: entry.turtleSha256, bytes: entry.bytes }, controller.signal);
        return;
      }
      const response = await fetch(jobBase + '/instance-rdf/history', { headers, cache: 'no-store', redirect: 'error', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]) });
      if (response.status === 409) { if (!controller.signal.aborted) { setError('conflict'); setHistory(null); } return; }
      if (!response.ok) throw new Error();
      {
        const value = await response.json(); if (controller.signal.aborted) return;
        if (value.schemaVersion !== 'sodpub-instance-rdf-history-1' || !Array.isArray(value.entries) || value.entries.length > 20
          || value.entries.some((entry: { revision: string; status: string }) => !/^[a-f0-9]{64}$/.test(entry?.revision) || !['current', 'stale', 'unassessed', 'damaged'].includes(entry?.status))) throw new Error();
        setHistory(value);
      }
    } catch (failure) { if (!controller.signal.aborted) { setError(failure instanceof Error && failure.message === 'instanceRdf.conflict' ? 'conflict' : 'error'); if (failure instanceof Error && failure.message === 'instanceRdf.conflict') setHistory(null); } }
    finally { if (request.current === controller) { request.current = null; setBusy(false); } }
  };
  return <section aria-label={t('instanceRdf.historyHeading')}>
    <h4>{t('instanceRdf.historyHeading')}</h4><p>{t('instanceRdf.historyScope')}</p>
    <button type="button" disabled={disabled || busy} onClick={() => void run()}>{t('instanceRdf.historyLoad')}</button>
    {busy && <p role="status">{t('instanceRdf.busy')}</p>}
    {error && <p role="alert">{t(error === 'conflict' ? 'instanceRdf.historyConflict' : 'instanceRdf.historyError')}</p>}
    {history && !history.entries.length && <p>{t('instanceRdf.historyEmpty')}</p>}
    {history && <ol className="rdfExportHistory">{history.entries.map(entry => <li key={entry.revision} data-rdf-revision={entry.revision}>
      <p><strong>{t(`instanceRdf.historyStatus.${entry.status}`)}</strong><br /><code>{entry.revision}</code></p>
      {entry.actor !== undefined && <>
        <p>{entry.actor} · <time dateTime={entry.timestamp}>{entry.timestamp}</time></p>
        <p>{t(entry.graphPolicy?.acyclic ? 'instanceRdf.historyAcyclic' : 'instanceRdf.historyOrdinary')}</p>
        {entry.graphPolicy?.maxIncomingSources !== undefined && <p>{t('instanceRdf.incomingMaximum')}: {entry.graphPolicy.maxIncomingSources}</p>}
        {entry.graphPolicy?.maxOutgoingTargets !== undefined && <p>{t('instanceRdf.outgoingMaximum')}: {entry.graphPolicy.maxOutgoingTargets}</p>}
        {entry.graphPolicy?.connected && <p>{t('instanceRdf.historyConnected')}</p>}
        {entry.graphPolicy?.requireOutgoingReferences && <p>{t('instanceRdf.historySourceCoverage')}</p>}
        <p>{t('instanceRdf.triples')}: {entry.triples} · {t('instanceRdf.historyBytes')}: {entry.bytes}<br />{t('instanceRdf.historyGenerator')}: <code>{entry.generator}</code><br />SHA-256: <code>{entry.turtleSha256}</code></p>
      </>}
      {entry.status === 'current' && <button type="button" disabled={disabled || busy} onClick={() => void run(entry.revision)}>{t('instanceRdf.historyDownload')}</button>}
    </li>)}</ol>}
  </section>;
}
