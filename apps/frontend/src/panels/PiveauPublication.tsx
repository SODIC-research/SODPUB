import { ActorInput, useActorState, useAuthenticatedIdentity } from "../authentication.js";
import PiveauHistory from './PiveauHistory.js';
import PiveauStatus from './PiveauStatus.js';
import { useEffect, useRef, useState } from 'react';
import type { TFunction, TranslationKey } from '../i18n.js';
import { enqueueLocalOperation } from './localOperationsClient.js';
import type { readPiveauPreview } from '../../../../services/api/src/piveau.js';
import { isPortalTargetBinding } from '../../../../packages/core/src/portalTargets.js';
import { isMetadataDistributionForm, normalizeAdditionalDistributions } from '../../../../packages/core/src/metadataDistributions.js';
import type { PublicationWorkflowDestination } from '../../../../packages/core/src/publicationWorkflow.js';
import WorkflowIssues from './WorkflowIssues.js';
type Preview = Awaited<ReturnType<typeof readPiveauPreview>>;
type Props = { jobBase: string; headers: Record<string, string>; revision: number; hasUnsavedChanges: boolean; t: TFunction; onChanged: () => void; disabled: boolean; onBusyChange: (value: boolean) => void; onDirtyChange: (value: boolean) => void; onNavigate?: (destination: PublicationWorkflowDestination) => void };
function isPreview(value: unknown): value is Preview {
  if (!value || typeof value !== 'object') return false;
  const p = value as Preview;
  if (!isMetadataDistributionForm(p.additionalDistributions)) return false;
  try { const normalized = normalizeAdditionalDistributions(p.additionalDistributions, p.distributionUrl ?? undefined);
    if (!p.additionalDistributions.every((entry,index) => Object.entries(normalized[index]).every(([key,v]) => entry[key as keyof typeof entry] === v))) return false;
  } catch { return false; }
  return p.schemaVersion === 'sodpub-piveau-preview-2' && (p.portalTarget === undefined || isPortalTargetBinding(p.portalTarget)) && typeof p.revision === 'string' && p.fileUpload === false
    && typeof p.readyForPublication === 'boolean' && typeof p.originalId === 'string' && typeof p.sha256 === 'string'
    && [p.target, p.catalogue, p.distributionUrl].every(v => v === null || typeof v === 'string')
    && Array.isArray(p.blockingReasons) && p.blockingReasons.every(v => typeof v === 'string');
}
export default function PiveauPublication({ jobBase, headers, revision, hasUnsavedChanges, t, onChanged, disabled, onBusyChange, onDirtyChange, onNavigate }: Props) {
  const principal = useAuthenticatedIdentity();
  const [open, setOpen] = useState(false), [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; preview?: Preview; error?: boolean } | null>(null);
  const [actor, setActor, actorDirty] = useActorState(), [rationale, setRationale] = useState(''), [confirmed, setConfirmed] = useState(false), [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<{ message: TranslationKey; attemptId?: string } | null>(null);
  const sending = useRef(false), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { onDirtyChange(Boolean(actorDirty || rationale || confirmed)); return () => onDirtyChange(false); }, [actorDirty, rationale, confirmed, onDirtyChange]);
  useEffect(() => { setConfirmed(false); }, [actor, rationale]);
  const headersKey = JSON.stringify(headers), context = JSON.stringify([jobBase, headersKey, revision, hasUnsavedChanges]);
  const key = JSON.stringify([context, reload]);
  useEffect(() => {
    setConfirmed(false);
    if (!open || hasUnsavedChanges) return;
    const controller = new AbortController();
    void fetch(jobBase + '/piveau/preview', { headers: JSON.parse(headersKey), signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error();
        const preview: unknown = await response.json(); if (!isPreview(preview)) throw new Error();
        if (!controller.signal.aborted) setResult({ key, preview });
      }).catch(() => { if (!controller.signal.aborted) setResult({ key, error: true }); });
    return () => controller.abort();
  }, [key, jobBase, headersKey, open, hasUnsavedChanges]);
  const current = open && !hasUnsavedChanges && result?.key === key ? result : null;
  const preview = current?.preview;
  const ready = preview?.readyForPublication && preview.blockingReasons.length === 0;
  const publish = async () => {
    if (!preview || !ready || !confirmed || !actor.trim() || !rationale.trim() || hasUnsavedChanges || disabled || sending.current) return;
    sending.current = true; setBusy(true); setOutcome(null); onBusyChange(true);
    try {
      const operation = await enqueueLocalOperation(jobBase, headers, { kind: 'piveau-publication', actor, rationale, expectedPublicationRevision: preview.revision }, principal?.principalId);
      if (alive.current) { setOutcome({ message: 'operations.accepted', attemptId: operation.record.operationId }); setActor(''); setRationale(''); }
    } catch (failure) { if (alive.current) setOutcome({ message: failure instanceof Error && ['operations.conflict', 'operations.pendingExists', 'operations.notReady', 'operations.inspectionRequired'].includes(failure.message) ? failure.message as TranslationKey : 'operations.failed' }); }
    finally {
      sending.current = false; onBusyChange(false);
      if (alive.current) { setBusy(false); setConfirmed(false); setReload(v => v + 1); onChanged(); }
    }
  };
  return <article className="insightCard publicationEditor" aria-label={t('piveau.heading')}>
    <h3>{t('piveau.heading')}</h3><p>{t('piveau.scope')}</p>
    {hasUnsavedChanges && <p role="status">{t('ckan.dirty')}</p>}
    <button type="button" className="secondaryAction" disabled={busy || hasUnsavedChanges} onClick={() => { setOpen(true); setReload(v => v + 1); }}>{t('piveau.load')}</button>
    {open && !hasUnsavedChanges && !current && <p role="status">{t('piveau.loading')}</p>}
    {current?.error && <p role="alert">{t('piveau.error')}</p>}
    {outcome && <p role="status">{t(outcome.message)} {outcome.attemptId && <code>{outcome.attemptId}</code>}</p>}
    <p>{t('operations.portalScope')}</p>
    <button type="button" disabled={busy} onClick={() => { setActor(''); setRationale(''); setConfirmed(false); }}>{t('operations.dismiss')}</button>
    {preview && <>
      {preview.portalTarget && <p>{t('portalTargets.binding')}: {preview.portalTarget.label} · <code>{preview.portalTarget.profileId}</code></p>}
      {ready ? <p>{t('piveau.ready')}</p> : <WorkflowIssues reasons={preview.blockingReasons} destination="piveau" t={t} onNavigate={onNavigate} disabled={busy || disabled} />}
      {preview.additionalDistributions.length > 0 && <section><h4>{t('metadataDistributions.heading')}</h4><p>{t('metadataDistributions.scope')}</p><ul>
        {preview.additionalDistributions.map(d => <li key={d.id}>{d.title} · {d.format}<p><code>{d.url}</code></p></li>)}
      </ul></section>}
      <dl><dt>{t('piveau.target')}</dt><dd>{preview.target ?? '—'}</dd><dt>{t('piveau.catalogue')}</dt><dd>{preview.catalogue ?? '—'}</dd>
        <dt>{t('piveau.identity')}</dt><dd>{preview.originalId}</dd><dt>{t('piveau.distribution')}</dt><dd>{preview.distributionUrl ?? '—'}</dd></dl>
      <fieldset disabled={busy || disabled || !ready}>
        <label>{t('piveau.actor')}<ActorInput maxLength={200} value={actor} onChange={e => setActor(e.target.value)} /></label>
        <label>{t('workflow.rationale')}<textarea value={rationale} maxLength={2000} onChange={event => { setRationale(event.target.value); setConfirmed(false); }} /></label>
        <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{t('piveau.confirm')}</label>
        <button type="button" className="primaryAction" disabled={!confirmed || !actor.trim() || !rationale.trim()} onClick={() => void publish()}>{t(busy ? 'piveau.sending' : 'piveau.publish')}</button>
      </fieldset>
      <details><summary>{t('piveau.evidence')}</summary><pre className="jsonPreview">{JSON.stringify(preview, null, 2)}</pre></details>
    </>}
    <PiveauHistory jobBase={jobBase} headers={headers} refresh={revision + reload} t={t} />
    <PiveauStatus jobBase={jobBase} headers={headers} revision={revision + reload} dirty={hasUnsavedChanges} t={t} />
  </article>;
}
