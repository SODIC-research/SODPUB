import { useEffect, useRef, useState } from 'react';
import { PUBLIC_RDF_DISTRIBUTION_LIMITS as limits, isPublicRdfDistributionPreview, publicRdfDistributionContent, samePublicRdfSelection,
  type PublicRdfSelection, type PublicRdfDistributionPreview } from '../../../../packages/core/src/publicRdfDistribution.js';
import { ActorInput, useActorState, useAuthenticatedIdentity, useStewardAccess } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import type { PublicationMetadataResponse, MetadataDistributionProposal } from './PublicationMetadataEditor.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { enqueueLocalOperation } from './localOperationsClient.js';

type Retained = { revision: string; evidenceSha256: string; turtleSha256: string; bytes: number; status: 'current' | 'stale' | 'unassessed' };
const sha = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
function retainedEntries(value: unknown): Retained[] {
  if (!value || typeof value !== 'object' || !('schemaVersion' in value) || value.schemaVersion !== 'sodpub-instance-rdf-history-1'
    || !('entries' in value) || !Array.isArray(value.entries) || value.entries.length > 20) throw new Error();
  const entries: Retained[] = [];
  for (const e of value.entries) {
    if (!e || !sha(e.revision) || !['current', 'stale', 'unassessed', 'damaged'].includes(e.status)) throw new Error();
    if (e.status === 'damaged') continue;
    // Older APIs omit the receipt digest: they cannot authorize this new path.
    if (!sha(e.evidenceSha256) || !sha(e.turtleSha256) || !Number.isSafeInteger(e.bytes) || e.bytes < 0 || e.bytes > limits.bytes) continue;
    entries.push({ revision: e.revision, evidenceSha256: e.evidenceSha256, turtleSha256: e.turtleSha256, bytes: e.bytes, status: e.status });
  }
  if (new Set(entries.map(e => e.revision)).size !== entries.length) throw new Error();
  return entries;
}
export default function PublicRdfDistribution({ jobBase, headers, refreshKey, disabled, metadata, t, onDirtyChange, onBusyChange, onChanged, onPropose, onOpenMetadata, onOpenOperations }: {
  jobBase: string; headers: Record<string, string>; refreshKey: string; disabled: boolean; metadata: PublicationMetadataResponse | null; t: TFunction;
  onDirtyChange: (dirty: boolean) => void; onBusyChange: (busy: boolean) => void; onChanged: () => void;
  onPropose: (proposal: MetadataDistributionProposal) => void; onOpenMetadata: () => void; onOpenOperations: () => void;
}) {
  const allowed = useStewardAccess(), principal = useAuthenticatedIdentity(), [actor, setActor] = useActorState();
  const [rationale, setRationale] = useState(''), [confirmed, setConfirmed] = useState(false), [newId] = useState(() => crypto.randomUUID());
  const [entries, setEntries] = useState<Retained[] | null>(null), [revision, setRevision] = useState(''), [distributionId, setDistributionId] = useState<string>(newId);
  const [loaded, setLoaded] = useState<{ key: string; value: PublicRdfDistributionPreview } | null>(null);
  const [loading, setLoading] = useState(false), [sending, setSending] = useState(false), [notice, setNotice] = useState<TranslationKey | null>(null);
  const alive = useRef(false), generation = useRef(0), request = useRef<AbortController | null>(null), pending = useRef(false);
  const key = JSON.stringify([jobBase, headers, refreshKey]), context = useRef(key); context.current = key;
  const callbacks = useRef({ onBusyChange, onChanged }); callbacks.current = { onBusyChange, onChanged };
  const selected = entries?.find(e => e.revision === revision);
  const selection: PublicRdfSelection | undefined = selected ? { distributionId, exportRevision: selected.revision, evidenceSha256: selected.evidenceSha256, turtleSha256: selected.turtleSha256 } : undefined;
  const preview = loaded?.key === key && !disabled && allowed && samePublicRdfSelection(loaded.value.selection, selection) ? loaded.value : null;
  const label = (name: string) => t(('rdfDistribution.' + name) as TranslationKey);
  useEffect(() => { alive.current = true; return () => { alive.current = false; generation.current++; request.current?.abort(); }; }, []);
  useEffect(() => { onDirtyChange(Boolean(rationale || confirmed)); return () => onDirtyChange(false); }, [rationale, confirmed, onDirtyChange]);
  useEffect(() => { generation.current++; request.current?.abort(); setEntries(null); setRevision(''); setLoaded(null); setLoading(false); setConfirmed(false); setNotice(null); }, [key]);
  useEffect(() => { if (disabled || !allowed) { generation.current++; request.current?.abort(); setLoaded(null); setEntries(null); setLoading(false); setConfirmed(false); } }, [disabled, allowed]);
  const load = async (history: boolean) => {
    if (disabled || !allowed || loading || pending.current || !history && !selection) return;
    const currentSelection = selection, id = ++generation.current, controller = new AbortController(); request.current?.abort(); request.current = controller;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180000)]);
    setLoading(true); setLoaded(null); setNotice(null); setConfirmed(false);
    try {
      const suffix = history ? '/instance-rdf/history' : '/distribution/rdf/preview?' + new URLSearchParams({ selection: JSON.stringify(currentSelection) });
      const response = await fetch(jobBase + suffix, { headers, cache: 'no-store', redirect: 'error', signal });
      if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new Error(response.status === 429 ? 'distribution.busy' : response.status === 409 ? 'operations.conflict' : 'rdfDistribution.failed'); }
      const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, limits.previewBytes, signal)));
      if (history) {
        const historyEntries = retainedEntries(value);
        signal.throwIfAborted();
        if (alive.current && id === generation.current && context.current === key) { setEntries(historyEntries); setRevision(historyEntries.find(e => e.status === 'current')?.revision ?? historyEntries[0]?.revision ?? ''); }
      } else {
        if (!isPublicRdfDistributionPreview(value) || value.jobId !== jobBase.split('/').at(-1) || !samePublicRdfSelection(value.selection, currentSelection)) throw new Error();
        const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(publicRdfDistributionContent(value))))).map(v => v.toString(16).padStart(2, '0')).join('');
        signal.throwIfAborted(); if (digest !== value.revision) throw new Error();
        if (alive.current && id === generation.current && context.current === key) setLoaded({ key, value });
      }
    } catch (e) { if (alive.current && id === generation.current && context.current === key) setNotice(signal.aborted ? 'distribution.cancelled'
      : e instanceof Error && ['distribution.busy', 'operations.conflict'].includes(e.message) ? e.message as TranslationKey : 'rdfDistribution.failed'); }
    finally { if (alive.current && id === generation.current) setLoading(false); }
  };
  const submit = async () => {
    if (!preview?.readyForPublication || !confirmed || !actor.trim() || !rationale.trim() || disabled || !allowed || pending.current) return;
    const observedKey = key; pending.current = true; setSending(true); setNotice(null); callbacks.current.onBusyChange(true);
    try {
      await enqueueLocalOperation(jobBase, headers, { kind: 'distribution-upload', actor: actor.trim(), rationale: rationale.trim(), publicRdf: preview.selection,
        expectedPublicationRevision: preview.revision, expectedDraftRevision: preview.draftRevision }, principal?.principalId);
      if (alive.current && context.current === observedKey) { setRationale(''); setConfirmed(false); setNotice('operations.accepted'); callbacks.current.onChanged(); }
    } catch (e) { if (alive.current && context.current === observedKey) setNotice(e instanceof Error && e.message.startsWith('operations.') ? e.message as TranslationKey : 'rdfDistribution.failed'); }
    finally { pending.current = false; callbacks.current.onBusyChange(false); if (alive.current) setSending(false); }
  };
  return <article className="publicDistributionPanel" aria-label={label('title')}>
    <h3>{label('title')}</h3><p>{label('scope')}</p><ol><li>{label('stepSelect')}</li><li>{label('stepMetadata')}</li><li>{label('stepUpload')}</li></ol>
    {!allowed && <p>{t('distribution.denied')}</p>}
    <div className="publicDistributionActions"><button type="button" className="secondaryAction" disabled={disabled || !allowed || loading || sending} onClick={() => void load(true)}>{label('history')}</button>
      <button type="button" className="ghostAction" disabled={sending} onClick={onOpenOperations}>{t('distribution.operations')}</button>
      {loading && <button type="button" className="ghostAction" onClick={() => { generation.current++; request.current?.abort(); setLoading(false); setNotice('distribution.cancelled'); }}>{t('distribution.cancel')}</button>}</div>
    {loading && <p role="status">{t('distribution.loading')}</p>}{notice && <p role="status">{t(notice)}</p>}
    {entries && !entries.length && <p>{label('empty')}</p>}
    {entries && entries.length > 0 && <fieldset disabled={disabled || !allowed || loading || sending}>
      <label>{label('revision')}<select value={revision} onChange={e => { setRevision(e.target.value); setLoaded(null); setConfirmed(false); }}>{entries.map(e => <option key={e.revision} value={e.revision}>{e.revision} · {t(('instanceRdf.historyStatus.' + e.status) as TranslationKey)}</option>)}</select></label>
      <label>{label('declaration')}<select value={distributionId} onChange={e => { setDistributionId(e.target.value); setLoaded(null); setConfirmed(false); }}><option value={newId}>{label('newDeclaration')}</option>
        {(metadata?.draft.additionalDistributions ?? []).map(d => <option key={d.id} value={d.id}>{d.title} · {d.format}</option>)}</select></label>
      <button type="button" className="secondaryAction" disabled={!selection} onClick={() => void load(false)}>{label('preview')}</button>
    </fieldset>}
    {preview && <>
      <dl><dt>{label('file')}</dt><dd><code>instances.ttl</code> · {preview.source.bytes.toLocaleString()} bytes · {preview.source.triples.toLocaleString()} triples</dd>
        <dt>SHA-256</dt><dd><code>{preview.source.sha256}</code></dd><dt>{label('revision')}</dt><dd><code>{preview.selection.exportRevision}</code></dd>
        {preview.target && <><dt>{t('distribution.url')}</dt><dd><code className="publicDistributionUrl">{preview.target.publicUrl}</code></dd><dt>Bucket / Key</dt><dd><code>{preview.target.bucket} / {preview.target.key}</code></dd></>}
      </dl>
      {preview.target && <div className="publicDistributionActions"><button type="button" className="secondaryAction" disabled={disabled || sending || !!rationale || confirmed || !metadata || metadata.draftRevision !== preview.draftRevision} onClick={() => {
        if (!preview.target || !metadata || metadata.draftRevision !== preview.draftRevision) return;
        onPropose({ proposalId: crypto.randomUUID(), jobBase, headersKey: JSON.stringify(headers), draftRevision: preview.draftRevision,
          entry: { id: preview.selection.distributionId, title: preview.metadata?.title || label('defaultTitle'), description: '', url: preview.target.publicUrl, format: 'RDF_TURTLE' } });
        onOpenMetadata();
      }}>{label('apply')}</button><button type="button" className="ghostAction" disabled={sending} onClick={onOpenMetadata}>{t('distribution.metadata')}</button></div>}
      <p>{t(preview.readyForPublication ? 'distribution.ready' : 'distribution.blocked')}</p>
      {preview.blockingReasons.length > 0 && <ul>{preview.blockingReasons.map(reason => <li key={reason}>{reason.startsWith('rdf-distribution-') ? label('reason.' + reason)
        : t((reason.startsWith('distribution-') ? 'distribution.reason.' + reason : 'distribution.reason.approval') as TranslationKey)} <code>{reason}</code></li>)}</ul>}
      <p className="muted">{label('currency')}</p><p className="muted">{t('distribution.publicScope')}</p>
      <fieldset disabled={disabled || !allowed || sending || !preview.readyForPublication}>
        <label>{t('distribution.actor')}<ActorInput value={actor} maxLength={200} onChange={e => { setActor(e.target.value); setConfirmed(false); }} /></label>
        <label>{t('distribution.rationale')}<textarea value={rationale} maxLength={2000} onChange={e => { setRationale(e.target.value); setConfirmed(false); }} /></label>
        <label className="workflowConfirmation"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{label('confirm')}</label>
        <button type="button" className="primaryAction" disabled={!confirmed || !actor.trim() || !rationale.trim()} onClick={() => void submit()}>{t(sending ? 'distribution.sending' : 'distribution.submit')}</button>
      </fieldset><p className="muted">{label('limits')}</p>
    </>}
  </article>;
}
