import { useEffect, useRef, useState } from 'react';
import { PUBLIC_DISTRIBUTION_LIMITS as limits, isPublicDistributionPreview, publicDistributionContent, type PublicDistributionPreview } from '../../../../packages/core/src/publicDistribution.js';
import { ActorInput, useActorState, useAuthenticatedIdentity, useStewardAccess } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { enqueueLocalOperation } from './localOperationsClient.js';
import { downloadMappingSnapshot } from './downloadMappingSnapshot.js';

export default function PublicDistribution({ jobBase, headers, refreshKey, disabled, t, onDirtyChange, onBusyChange, onChanged, onOpenMetadata, onOpenOperations }: {
  jobBase: string; headers: Record<string, string>; refreshKey: string; disabled: boolean;
  t: TFunction; onDirtyChange: (dirty: boolean) => void; onBusyChange: (busy: boolean) => void; onChanged: () => void;
  onOpenMetadata: () => void; onOpenOperations: () => void;
}) {
  const principal = useAuthenticatedIdentity(), allowed = useStewardAccess(), [actor, setActor] = useActorState();
  const [rationale, setRationale] = useState(''), [confirmed, setConfirmed] = useState(false);
  const [loaded, setLoaded] = useState<{ key: string; value: PublicDistributionPreview } | null>(null);
  const [loading, setLoading] = useState(false), [sending, setSending] = useState(false), [notice, setNotice] = useState<TranslationKey | null>(null);
  const alive = useRef(false), generation = useRef(0), pending = useRef(false), controller = useRef<AbortController | null>(null);
  const key = JSON.stringify([jobBase, headers, refreshKey]), context = useRef(key); context.current = key;
  const callbacks = useRef({ onBusyChange, onChanged }); callbacks.current = { onBusyChange, onChanged };
  const preview = loaded?.key === key && !disabled && allowed ? loaded.value : null;
  useEffect(() => { alive.current = true; return () => { alive.current = false; generation.current++; controller.current?.abort(); }; }, []);
  useEffect(() => { onDirtyChange(Boolean(rationale || confirmed)); return () => onDirtyChange(false); }, [rationale, confirmed, onDirtyChange]);
  useEffect(() => { generation.current++; controller.current?.abort(); setLoaded(null); setLoading(false); setConfirmed(false); setNotice(null); }, [key]);
  useEffect(() => { if (disabled || !allowed) { generation.current++; controller.current?.abort(); setLoaded(null); setLoading(false); setConfirmed(false); } }, [disabled, allowed]);
  const load = async () => {
    if (disabled || !allowed || pending.current || loading) return;
    const id = ++generation.current, scope = new AbortController(); controller.current?.abort(); controller.current = scope;
    const signal = AbortSignal.any([scope.signal, AbortSignal.timeout(180_000)]);
    setLoading(true); setLoaded(null); setNotice(null); setConfirmed(false);
    try {
      const response = await fetch(jobBase + '/distribution/preview', { headers, cache: 'no-store', redirect: 'error', signal });
      if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new Error(response.status === 429 ? 'distribution.busy' : [401, 403].includes(response.status) ? 'distribution.denied' : 'distribution.failed'); }
      const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, limits.responseBytes, signal)));
      if (!isPublicDistributionPreview(value) || value.jobId !== jobBase.split('/').at(-1)) throw new Error('distribution.failed');
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(publicDistributionContent(value))))).map(v => v.toString(16).padStart(2, '0')).join('');
      signal.throwIfAborted(); if (digest !== value.revision) throw new Error('distribution.failed');
      if (alive.current && id === generation.current && context.current === key) setLoaded({ key, value });
    } catch (failure) {
      if (alive.current && id === generation.current && context.current === key) setNotice(signal.aborted ? 'distribution.cancelled'
        : failure instanceof Error && ['distribution.busy', 'distribution.denied'].includes(failure.message) ? failure.message as TranslationKey : 'distribution.failed');
    } finally { if (alive.current && id === generation.current) setLoading(false); }
  };
  const submit = async () => {
    if (!preview?.readyForPublication || !confirmed || !actor.trim() || !rationale.trim() || disabled || !allowed || pending.current) return;
    pending.current = true; setSending(true); setNotice(null); callbacks.current.onBusyChange(true);
    try {
      await enqueueLocalOperation(jobBase, headers, { kind: 'distribution-upload', actor: actor.trim(), rationale: rationale.trim(),
        expectedPublicationRevision: preview.revision, expectedDraftRevision: preview.draftRevision }, principal?.principalId);
      if (alive.current && context.current === key) { setRationale(''); setNotice('operations.accepted'); }
    } catch (failure) {
      if (alive.current && context.current === key) setNotice(failure instanceof Error && ['operations.conflict', 'operations.pendingExists', 'operations.notReady', 'operations.inspectionRequired'].includes(failure.message)
        ? failure.message as TranslationKey : 'distribution.submissionUnknown');
    } finally {
      pending.current = false; callbacks.current.onBusyChange(false);
      if (alive.current) { setSending(false); setConfirmed(false); setLoaded(null); callbacks.current.onChanged(); }
    }
  };
  const label = (suffix: string) => t(('distribution.' + suffix) as TranslationKey);
  return <article className="insightCard publicationEditor publicDistribution" aria-labelledby="public-distribution-title">
    <h3 id="public-distribution-title">{label('title')}</h3><p>{label('scope')}</p>
    <ol><li>{label('stepUrl')}</li><li>{label('stepApproval')}</li><li>{label('stepUpload')}</li><li>{label('stepPortal')}</li></ol>
    {!allowed && <p>{label('denied')}</p>}
    <div className="publicDistributionActions"><button type="button" className="secondaryAction" disabled={disabled || !allowed || loading || sending} onClick={() => { void load(); }}>{label('load')}</button>
      {loading && <button type="button" className="ghostAction" onClick={() => { generation.current++; controller.current?.abort(); setLoading(false); setNotice('distribution.cancelled'); }}>{label('cancel')}</button>}
      <button type="button" className="ghostAction" disabled={sending} onClick={onOpenOperations}>{label('operations')}</button></div>
    {loading && <p role="status">{label('loading')}</p>}{notice && <p role="status">{t(notice)}</p>}
    {preview && <>
      <dl><dt>{label('file')}</dt><dd><code>{preview.source.path}</code> · {preview.source.bytes.toLocaleString()} bytes</dd><dt>SHA-256</dt><dd><code>{preview.source.sha256}</code></dd>
        {preview.target && <><dt>{label('url')}</dt><dd><code className="publicDistributionUrl">{preview.target.publicUrl}</code></dd><dt>Bucket / Key</dt><dd><code>{preview.target.bucket} / {preview.target.key}</code></dd></>}
        <dt>{label('observed')}</dt><dd><time dateTime={preview.observedAt}>{new Date(preview.observedAt).toLocaleString()}</time></dd></dl>
      {preview.target && <div className="publicDistributionActions"><button type="button" className="secondaryAction" disabled={disabled || sending} onClick={() => {
        const observedKey = key;
        void Promise.resolve().then(() => navigator.clipboard.writeText(preview.target!.publicUrl)).then(() => { if (alive.current && context.current === observedKey) setNotice('distribution.copied'); })
          .catch(() => { if (alive.current && context.current === observedKey) setNotice('distribution.copyFailed'); });
      }}>{label('copy')}</button><button type="button" className="ghostAction" disabled={sending} onClick={onOpenMetadata}>{label('metadata')}</button></div>}
      <p>{label(preview.readyForPublication ? 'ready' : 'blocked')}</p>
      {preview.blockingReasons.length > 0 && <><p>{label('blockers')}</p><ul>{preview.blockingReasons.map(reason => <li key={reason}>{label(reason.startsWith('distribution-') ? 'reason.' + reason : 'reason.approval')}<code>{reason}</code></li>)}</ul></>}
      <p className="muted">{label('publicScope')}</p>
      <fieldset disabled={disabled || !allowed || sending || !preview.readyForPublication}>
        <label>{label('actor')}<ActorInput value={actor} maxLength={200} onChange={event => { setActor(event.target.value); setConfirmed(false); }} /></label>
        <label>{label('rationale')}<textarea value={rationale} maxLength={2000} onChange={event => { setRationale(event.target.value); setConfirmed(false); }} /></label>
        <label className="workflowConfirmation"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />{label('confirm')}</label>
        <button type="button" className="primaryAction" disabled={!confirmed || !actor.trim() || !rationale.trim()} onClick={() => { void submit(); }}>{label(sending ? 'sending' : 'submit')}</button>
      </fieldset>
      <details><summary>{label('details')}</summary><p>{label('limits')}</p><code>{preview.revision}</code>
        <button type="button" className="ghostAction" disabled={sending} onClick={() => { try { downloadMappingSnapshot(preview, `sodpub-distribution-${preview.jobId}.json`); } catch { setNotice('distribution.failed'); } }}>{label('download')}</button>
      </details>
    </>}
  </article>;
}
