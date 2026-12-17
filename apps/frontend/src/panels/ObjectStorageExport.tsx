import { ActorInput, useActorState } from "../authentication.js";
import ObjectStorageHistory from './ObjectStorageHistory.js';
import { useEffect, useRef, useState } from 'react';
import type { TFunction } from '../i18n.js';
import type { readObjectStoragePreview } from '../../../../services/api/src/objectStorage.js';
type Preview = Awaited<ReturnType<typeof readObjectStoragePreview>>;
type Props = { jobBase: string; headers: Record<string, string>; revision: number; hasUnsavedChanges: boolean; t: TFunction };
function isPreview(value: unknown): value is Preview {
  if (!value || typeof value !== 'object') return false;
  const p = value as Preview;
  return p.schemaVersion === 'sodpub-storage-preview-1' && typeof p.revision === 'string'
    && [p.endpoint, p.bucket, p.prefix].every(v => typeof v === 'string')
    && Number.isSafeInteger(p.totalObjects) && p.totalObjects >= 0 && Number.isSafeInteger(p.totalBytes) && p.totalBytes >= 0;
}
export default function ObjectStorageExport({ jobBase, headers, revision, hasUnsavedChanges, t }: Props) {
  const [open, setOpen] = useState(false), [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; preview?: Preview; error?: boolean } | null>(null);
  const [actor, setActor] = useActorState(), [confirmed, setConfirmed] = useState(false), [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<{ key: string; status: 'completed' | 'uncertain' | 'conflict' | 'error'; attemptId?: string } | null>(null);
  const sending = useRef(false), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const headersKey = JSON.stringify(headers), context = JSON.stringify([jobBase, headersKey, revision, hasUnsavedChanges]);
  const key = JSON.stringify([context, reload]);
  useEffect(() => {
    setConfirmed(false);
    if (!open || hasUnsavedChanges) return;
    const controller = new AbortController();
    void fetch(jobBase + '/object-storage/preview', { headers: JSON.parse(headersKey), signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error();
        const preview: unknown = await response.json(); if (!isPreview(preview)) throw new Error();
        if (!controller.signal.aborted) setResult({ key, preview });
      }).catch(() => { if (!controller.signal.aborted) setResult({ key, error: true }); });
    return () => controller.abort();
  }, [key, jobBase, headersKey, open, hasUnsavedChanges]);
  const current = open && !hasUnsavedChanges && result?.key === key ? result : null;
  const preview = current?.preview;
  const ready = Boolean(preview);
  const publish = async () => {
    if (!preview || !ready || !confirmed || !actor.trim() || hasUnsavedChanges || sending.current) return;
    sending.current = true; setBusy(true); setOutcome(null);
    try {
      const response = await fetch(jobBase + '/object-storage/export-reviewed', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision: preview.revision, actor: actor.trim(), confirmed: true }) });
      const body = await response.json();
      const status = response.status === 409 ? 'conflict' : body.status === 'uncertain' ? 'uncertain'
        : response.ok && body.status === 'completed' ? 'completed' : response.status >= 500 ? 'uncertain' : 'error';
      if (alive.current) setOutcome({ key: context, status, attemptId: typeof body.attemptId === 'string' ? body.attemptId : undefined });
    } catch { if (alive.current) setOutcome({ key: context, status: 'uncertain' }); }
    finally {
      sending.current = false;
      if (alive.current) { setBusy(false); setConfirmed(false); setReload(v => v + 1); }
    }
  };
  return <article className="insightCard publicationEditor" aria-label={t('storage.export.heading')}>
    <h3>{t('storage.export.heading')}</h3><p>{t('storage.export.scope')}</p>
    {hasUnsavedChanges && <p role="status">{t('ckan.dirty')}</p>}
    <button type="button" className="secondaryAction" disabled={busy || hasUnsavedChanges} onClick={() => { setOpen(true); setReload(v => v + 1); }}>{t('storage.export.load')}</button>
    {open && !hasUnsavedChanges && !current && <p role="status">{t('storage.export.loading')}</p>}
    {current?.error && <p role="alert">{t('storage.export.error')}</p>}
    {outcome?.key === context && <p role="status">{t(`storage.export.${outcome.status}`)} {outcome.attemptId && <>{t('storage.export.attempt')}: <code>{outcome.attemptId}</code></>}</p>}
    {preview && <>
      <dl><dt>{t('storage.export.target')}</dt><dd>{preview.endpoint}</dd><dt>Bucket</dt><dd>{preview.bucket}</dd>
        <dt>{t('storage.export.prefix')}</dt><dd>{preview.prefix}</dd><dt>{t('storage.export.files')}</dt><dd>{preview.totalObjects}</dd>
        <dt>{t('storage.export.bytes')}</dt><dd>{preview.totalBytes.toLocaleString()}</dd></dl>
      <fieldset disabled={busy || !ready}>
        <label>{t('storage.export.actor')}<ActorInput maxLength={200} value={actor} onChange={e => setActor(e.target.value)} /></label>
        <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{t('storage.export.confirm')}</label>
        <button type="button" className="primaryAction" disabled={!confirmed || !actor.trim()} onClick={() => void publish()}>{t(busy ? 'storage.export.sending' : 'storage.export.publish')}</button>
      </fieldset>
      <details><summary>{t('storage.export.evidence')}</summary><pre className="jsonPreview">{JSON.stringify(preview, null, 2)}</pre></details>
    </>}
    <ObjectStorageHistory jobBase={jobBase} headers={headers} refresh={reload} t={t} />
  </article>;
}
