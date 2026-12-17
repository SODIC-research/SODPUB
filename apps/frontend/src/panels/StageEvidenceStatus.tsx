import { useEffect, useRef, useState } from 'react';
import { PREPARATION_STEPS, isPreparationObservation, type PreparationObservation } from '../../../../packages/core/src/preparationProtocol.js';
import { COMPLETION_STEPS, isCompletionObservation, type CompletionObservation } from '../../../../packages/core/src/completionProtocol.js';
import { isFinalizationObservation, type FinalizationObservation } from '../../../../packages/core/src/finalizationProtocol.js';
import { WRITER_CHECKPOINT_STEPS, isWriterCheckpointObservation, type WriterCheckpointObservation } from '../../../../packages/core/src/writerCheckpointProtocol.js';
import type { TFunction, TranslationKey } from '../i18n.js';

type Observation = PreparationObservation | CompletionObservation | FinalizationObservation | WriterCheckpointObservation;
type Inspection = Observation & { currentImplementation: boolean };
const archiveLimit = 128 * 1024 * 1024;
async function readBounded(response: Response, maximum: number) {
  if (!response.ok) { await response.body?.cancel(); throw new Error(); }
  if (!response.body) throw new Error();
  const reader = response.body.getReader(), chunks: Uint8Array[] = []; let count = 0;
  try {
    while (true) {
      const next = await reader.read(); if (next.done) break;
      count += next.value.byteLength; if (count > maximum) throw new Error(); chunks.push(next.value);
    }
  } finally { await reader.cancel().catch(() => undefined); reader.releaseLock(); }
  const bytes = new Uint8Array(count); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}
const completed = (value: Observation) => 'phase' in value ? value.phase === 'packaged' ? 2 : value.phase === 'generated' ? 1 : 0 : value.completedSteps.length;
export default function StageEvidenceStatus({ kind, jobId, apiBase, headers, saved, busy, onBusyChange, t }: {
  kind: 'preparation' | 'completion' | 'finalization' | 'writers'; jobId: string; apiBase: string; headers: Record<string, string>; saved?: Observation; busy: boolean;
  onBusyChange: (busy: boolean) => void; t: TFunction;
}) {
  const [result, setResult] = useState<Inspection | null>(null), [error, setError] = useState(false), [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const request = useRef<AbortController | null>(null), notify = useRef(onBusyChange); notify.current = onBusyChange;
  const scope = JSON.stringify([kind, apiBase, jobId, headers]), live = useRef(scope); live.current = scope;
  const total = kind === 'preparation' ? PREPARATION_STEPS.length : kind === 'completion' ? COMPLETION_STEPS.length : kind === 'writers' ? WRITER_CHECKPOINT_STEPS.length : 2;
  const valid = (value: unknown, inspection = false): value is Observation => kind === 'preparation' ? isPreparationObservation(value, inspection) : kind === 'completion' ? isCompletionObservation(value, inspection) : kind === 'writers' ? isWriterCheckpointObservation(value, inspection) : isFinalizationObservation(value, inspection);
  const label = (name: 'title' | 'scope' | 'inspect' | 'error') => t(`execution.${kind}.${name}` as TranslationKey);
  useEffect(() => {
    setResult(null); setError(false); setLoading(false); setDownloading(false);
    return () => { const active = request.current; request.current = null; active?.abort(); if (active) notify.current(false); };
  }, [scope]);
  const cancel = () => { const active = request.current; request.current = null; active?.abort(); setLoading(false); setDownloading(false); if (active) notify.current(false); };
  const inspect = async () => {
    if (busy || request.current) return;
    const controller = new AbortController(), captured = scope; request.current = controller;
    setLoading(true); setError(false); setResult(null); notify.current(true);
    try {
      const response = await fetch(`${apiBase}/api/jobs/${jobId}/execution/${kind}`, { headers, cache: 'no-store', redirect: 'error',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]) });
      const bytes = await readBounded(response, 32768);
      const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (!valid(value, true) || value.jobId !== jobId || typeof (value as Inspection).currentImplementation !== 'boolean') throw new Error();
      if (request.current === controller && live.current === captured) setResult(value as Inspection);
    } catch { if (!controller.signal.aborted && request.current === controller && live.current === captured) setError(true); }
    finally { if (request.current === controller) { request.current = null; setLoading(false); notify.current(false); } }
  };
  const cached = valid(saved) && saved.jobId === jobId ? saved : undefined;
  const downloadInitial = async () => {
    if (busy || request.current || !result || !('initialArchiveSha256' in result) || result.phase !== 'packaged'
      || !result.initialArchiveSha256 || !result.initialArchiveBytes || result.initialArchiveBytes > archiveLimit) return;
    const expected = result, controller = new AbortController(), captured = scope; request.current = controller;
    setLoading(true); setDownloading(true); setError(false); notify.current(true);
    try {
      const response = await fetch(`${apiBase}/api/jobs/${jobId}/execution/initial-package?sha256=${expected.initialArchiveSha256}`, {
        headers, cache: 'no-store', redirect: 'error', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]) });
      const bytes = await readBounded(response, expected.initialArchiveBytes!);
      const sha256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes.buffer)), value => value.toString(16).padStart(2, '0')).join('');
      if (bytes.byteLength !== expected.initialArchiveBytes || sha256 !== expected.initialArchiveSha256) throw new Error();
      if (request.current !== controller || live.current !== captured || controller.signal.aborted) return;
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
      const link = document.createElement('a'); link.href = url; link.download = `sodpub-initial-${jobId}.zip`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { if (!controller.signal.aborted && request.current === controller && live.current === captured) setError(true); }
    finally { if (request.current === controller) { request.current = null; setLoading(false); setDownloading(false); notify.current(false); } }
  };
  const download = () => {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `sodpub-${kind}-${jobId}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <details className="preparationStatus"><summary>{label('title')}{cached && <> · {completed(cached)} / {total}</>}</summary>
    <p>{label('scope')}</p>
    {cached && <p>{t('execution.preparation.saved')}: {completed(cached)} / {total} · <time dateTime={cached.observedAt}>{new Date(cached.observedAt).toLocaleString()}</time></p>}
    {kind === 'writers' && <ol>{WRITER_CHECKPOINT_STEPS.map((step, index) => {
      const observed = result ?? cached, retained = observed && 'completedSteps' in observed && observed.completedSteps.length > index;
      return <li key={step}>{t(('execution.writers.step.' + step) as TranslationKey)} · {t(retained ? 'execution.writers.committed' : 'execution.writers.open')}</li>;
    })}</ol>}
    <div className="publicationActions"><button type="button" className="secondaryAction" disabled={busy || loading} onClick={() => void inspect()}>{label('inspect')}</button>
      {loading && <button type="button" className="ghostAction" onClick={cancel}>{t('execution.preparation.cancel')}</button>}
      {result && <button type="button" className="ghostAction" onClick={download}>{t('execution.preparation.download')}</button>}</div>
    {loading && <p role="status">{t(downloading ? 'execution.finalization.downloading' : 'execution.preparation.loading')}</p>}
    {error && <p role="alert">{label('error')}</p>}
    {result && <>
      <p role="status">{t('execution.preparation.verified')}: {completed(result)} / {total} · {t(kind === 'writers' ? 'execution.writers.files' : kind === 'finalization' ? 'execution.finalization.files' : 'execution.preparation.files')}: {result.outputFilesVerified}</p>
      {'workingFilesVerified' in result && <p>{t(kind === 'finalization' ? result.workingFilesVerified ? 'execution.finalization.working' : 'execution.finalization.originals' : result.workingFilesVerified ? 'execution.completion.working' : 'execution.completion.originals')}</p>}
      {'initialArchiveBytes' in result && result.phase === 'packaged' && <>
        <button type="button" className="secondaryAction" disabled={busy || loading || result.initialArchiveBytes! > archiveLimit} onClick={() => void downloadInitial()}>{t('execution.finalization.archive')}</button>
        {result.initialArchiveBytes! > archiveLimit && <p>{t('execution.finalization.archiveLimit')}</p>}
      </>}
      <p>{t('execution.preparation.code')}: {t(result.currentImplementation ? 'execution.preparation.currentCode' : 'execution.preparation.historicalCode')}</p>
      <p>{t('execution.updated')}: <time dateTime={result.observedAt}>{new Date(result.observedAt).toLocaleString()}</time></p>
      <details><summary>{t('execution.preparation.binding')}</summary><pre className="jsonPreview">{JSON.stringify(result, null, 2)}</pre></details>
    </>}
  </details>;
}
