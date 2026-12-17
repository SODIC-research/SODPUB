import { ActorInput, useActorState, useAuthenticatedIdentity } from "../authentication.js";
import { useEffect, useRef, useState } from "react";
import type { TFunction, TranslationKey } from "../i18n.js";
import type { Preview } from "./CkanPreview.js";
import { enqueueLocalOperation } from './localOperationsClient.js';

type Props = { jobBase: string; preview: Preview | null; headers: Record<string, string>; disabled: boolean; t: TFunction; onChanged: () => void; onBusyChange: (value: boolean) => void; onDirtyChange: (value: boolean) => void };

/** A single explicit publication attempt. Never repeat automatically after a network failure. */
export default function CkanPublication({ jobBase, preview, headers, disabled, t, onChanged, onBusyChange, onDirtyChange }: Props) {
  const principal = useAuthenticatedIdentity();
  const [actor, setActor, actorDirty] = useActorState(), [rationale, setRationale] = useState(''), [confirmed, setConfirmed] = useState(false), [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<{ key: TranslationKey; attemptId?: string } | null>(null);
  const pending = useRef(false), alive = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => setConfirmed(false), [preview?.revision, disabled]);
  useEffect(() => { onDirtyChange(Boolean(actorDirty || rationale || confirmed)); return () => onDirtyChange(false); }, [actorDirty, rationale, confirmed, onDirtyChange]);
  const publish = async () => {
    if (disabled || pending.current || !confirmed || !actor.trim() || !rationale.trim() || !preview?.readyForPublication) return;
    pending.current = true; setSending(true); setOutcome(null); onBusyChange(true);
    try {
      const operation = await enqueueLocalOperation(jobBase, headers, { kind: 'ckan-publication', actor, rationale, expectedPublicationRevision: preview.revision }, principal?.principalId);
      if (alive.current) { setOutcome({ key: 'operations.accepted', attemptId: operation.record.operationId }); setRationale(''); setActor(''); }
    } catch (failure) { if (alive.current) setOutcome({ key: failure instanceof Error && ['operations.conflict', 'operations.pendingExists', 'operations.notReady', 'operations.inspectionRequired'].includes(failure.message) ? failure.message as TranslationKey : 'operations.failed' }); }
    finally {
      pending.current = false; onBusyChange(false);
      if (alive.current) { setSending(false); setConfirmed(false); onChanged(); }
    }
  };
  return <section className="workflowForm" aria-label={t("workflow.ckan.publish")}>
    <p>{t('operations.portalScope')}</p>
    <label>{t("workflow.actor")}<ActorInput value={actor} maxLength={200} disabled={disabled || sending} onChange={event => { setActor(event.target.value); setConfirmed(false); }} /></label>
    <label>{t('workflow.rationale')}<textarea value={rationale} maxLength={2000} disabled={disabled || sending} onChange={event => { setRationale(event.target.value); setConfirmed(false); }} /></label>
    <label className="workflowConfirmation"><input type="checkbox" checked={confirmed} disabled={disabled || sending} onChange={event => setConfirmed(event.target.checked)} />{t("workflow.ckan.confirm")}</label>
    <button type="button" className="primaryAction" disabled={disabled || sending || !confirmed || !actor.trim() || !rationale.trim() || !preview?.readyForPublication} onClick={() => void publish()}>{t("workflow.ckan.publish")}</button>
    <button type="button" disabled={sending} onClick={() => { setActor(''); setRationale(''); setConfirmed(false); }}>{t('operations.dismiss')}</button>
    {outcome && <p role="status">{t(outcome.key)} {outcome.attemptId && <code>{outcome.attemptId}</code>}</p>}
  </section>;
}
