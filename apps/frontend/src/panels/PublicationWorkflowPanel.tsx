import { ActorInput, useActorState, useAuthenticatedIdentity } from "../authentication.js";
import { enqueueLocalOperation } from './localOperationsClient.js';
import { useEffect, useRef, useState } from "react";
import type { PublicationWorkflowDestination, PublicationWorkflowObservation } from "../../../../packages/core/src/publicationWorkflow.js";
import type { TFunction, TranslationKey } from "../i18n.js";
import SemanticWorkflowPanel from './SemanticWorkflowPanel.js';
import PublicationHandoffPanel from './PublicationHandoffPanel.js';
import WorkflowIssues from './WorkflowIssues.js';

type Props = {
  jobBase: string; data: PublicationWorkflowObservation | null; error: boolean; loading: boolean; dirty: boolean; busy: boolean;
  headers: Record<string, string>; t: TFunction; onRefresh: () => void; onNavigate: (destination: PublicationWorkflowDestination) => void;
  onBusyChange: (busy: boolean) => void;
  onDirtyChange: (dirty: boolean) => void;
  refreshKey: string; onOpenModeling: () => void;
};

export default function PublicationWorkflowPanel({ jobBase, data, error, loading, dirty, busy, headers, t, onRefresh, onNavigate, onBusyChange, onDirtyChange, refreshKey, onOpenModeling }: Props) {
  const principal = useAuthenticatedIdentity();
  const [role, setRole] = useState(""), [actor, setActor] = useActorState(), [rationale, setRationale] = useState("");
  const [packageActor, setPackageActor] = useActorState(), [packageRationale, setPackageRationale] = useState("");
  const [decision, setDecision] = useState("approved"), [confirmed, setConfirmed] = useState(false), [packageConfirmed, setPackageConfirmed] = useState(false);
  const [sending, setSending] = useState(false), [notice, setNotice] = useState<TranslationKey | null>(null);
  const alive = useRef(false), pending = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { setConfirmed(false); setPackageConfirmed(false); }, [data?.revision, dirty]);
  useEffect(() => { onDirtyChange(Boolean(rationale || packageRationale || confirmed || packageConfirmed)); return () => onDirtyChange(false); }, [rationale, packageRationale, confirmed, packageConfirmed, onDirtyChange]);
  useEffect(() => {
    if (!data?.access.signoffRoles.includes(role)) setRole(data?.access.signoffRoles[0] ?? "");
  }, [data?.access.signoffRoles.join(","), role]);
  const approval = data?.approval;
  const locked = busy || sending || dirty || !data || loading || error;
  const submit = async (kind: "signoff" | "package") => {
    const actionActor = kind === "signoff" ? actor : packageActor;
    const actionRationale = kind === "signoff" ? rationale : packageRationale;
    if (locked || pending.current || !actionActor.trim() || !actionRationale.trim()) return;
    if (kind === "signoff" && (!approval || !confirmed || !role || (decision === "approved" && !approval.metadataReady))) return;
    if (kind === "package" && (!packageConfirmed || !data.access.refreshPackage || data.jobStatus !== "completed")) return;
    pending.current = true; setSending(true); onBusyChange(true); setNotice(null);
    // Once accepted, the server may finish even if the browser disappears. Do not automatically repeat a mutation.
    try {
      if (kind === 'package') {
        await enqueueLocalOperation(jobBase, headers, { kind: 'package-refresh', actor: packageActor.trim(), rationale: packageRationale.trim(),
          expectedDraftRevision: approval?.draftRevision }, principal?.principalId);
        if (alive.current) { setNotice('operations.accepted'); setPackageRationale(''); }
      } else {
      const response = await fetch(jobBase + "/approval/signoff", {
        method: "POST", headers: { ...headers, "Content-Type": "application/json" }, signal: AbortSignal.timeout(120_000),
        body: JSON.stringify({ role, actor: actor.trim(), rationale: rationale.trim(), decision,
          draftRevision: approval!.draftRevision, reviewRevision: approval!.reviewRevision })
      });
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        if (alive.current) setNotice(failure?.code === "distinct-reviewer-required" ? "workflow.distinctReviewerRequired" : response.status === 409 ? "workflow.conflict" : "workflow.failed");
      } else {
        await response.json();
        if (alive.current) {
          setNotice("workflow.saved"); setRationale("");
        }
      }
      }
    } catch (failure) { if (alive.current) setNotice(failure instanceof Error && ['operations.conflict', 'operations.pendingExists', 'operations.notReady'].includes(failure.message) ? failure.message as TranslationKey : "workflow.failed"); }
    finally {
      pending.current = false; onBusyChange(false);
      if (alive.current) { setSending(false); setConfirmed(false); setPackageConfirmed(false); onRefresh(); }
    }
  };
  const label = (key: string) => t(key as TranslationKey);
  return <section className="publicationWorkflow" aria-labelledby="publication-workflow-title">
    <div className="sectionHeader"><h3 id="publication-workflow-title">{t("workflow.title")}</h3>
      <button type="button" className="secondaryAction" disabled={sending || busy || dirty} onClick={() => { setNotice(null); onRefresh(); }}>{t("workflow.refresh")}</button>
    </div>
    <p>{t("workflow.scope")}</p>
    {dirty && <p role="status">{t("workflow.dirty")}</p>}
    {loading && <p role="status">{t("workflow.loading")}</p>}
    {error && <p role="alert">{t("workflow.error")}</p>}
    {notice && <p role="status">{t(notice)}</p>}
    <SemanticWorkflowPanel jobBase={jobBase} headers={headers} refreshKey={refreshKey} dirty={dirty} busy={busy || sending}
      allowed={data ? !data.access.enforced || data.access.roles.some(role => role === 'data-steward' || role === 'admin') : null}
      completed={data?.jobStatus === 'completed'} t={t} onOpenModeling={onOpenModeling} onNavigate={onNavigate} />
    <PublicationHandoffPanel jobBase={jobBase} headers={headers} refreshKey={refreshKey} dirty={dirty || Boolean(rationale || packageRationale || confirmed || packageConfirmed)}
      busy={busy || sending} completed={data?.jobStatus === 'completed'} t={t} onNavigate={onNavigate} />
    {data && <>
      <p className="muted">{t("workflow.observed")}: <time dateTime={data.observedAt}>{new Date(data.observedAt).toLocaleString()}</time></p>
      <ol className="publicationWorkflowStages">
        {data.stages.map(stage => <li key={stage.id} data-state={stage.status}>
          <strong>{label("workflow." + stage.id)}</strong><span>{label("workflow.status." + stage.status)}</span>
          <WorkflowIssues reasons={stage.reasons} destination={stage.destination} t={t} onNavigate={onNavigate} disabled={busy || sending}
            canNavigate={destination => data.jobStatus === 'completed' || destination === 'execution' || destination === 'review'} />
          <button type="button" className="ghostAction" onClick={() => onNavigate(stage.destination)}>{t("workflow.open")}</button>
          {stage.evidence.length > 0 && <details><summary>{t("workflow.evidence")}</summary>
            <ul>{stage.evidence.map(file => <li key={file}><code>{file}</code></li>)}</ul>
          </details>}
        </li>)}
      </ol>
      {data.next && <button type="button" className="primaryAction" onClick={() => onNavigate(data.next!)}>{t("workflow.next")}: {label("workflow.destination." + data.next)}</button>}
      <p className="muted">{t("workflow.privacy.scope")}</p>
      {data.jobStatus !== "completed" && <p>{t("workflow.wait")}</p>}
      {data.jobStatus === "completed" && <>
        <details id="workflow-approvals" className="workflowActionSection">
          <summary>{t("workflow.approval")}</summary>
          <p>{t("workflow.approval.scope")}</p><p className="muted">{t(principal ? "workflow.personalAuth" : "workflow.localAuth")}</p>
          {!approval ? <p role="alert">{t("workflow.error")}</p> : <>
            <ul className="workflowRoleRecords">{approval.records.map((record, i) => <li key={record.role + i}>
              <strong>{record.role}</strong>: {label("workflow." + record.decision)} · {record.current ? t("workflow.current") : t("workflow.stale")}
              {record.actor && <span>{record.verifiedActor?.displayName ?? record.actor}{record.timestamp ? ` · ${new Date(record.timestamp).toLocaleString()}` : ""}</span>}
              {record.rationale && <p>{record.rationale}</p>}
            </li>)}</ul>
            {!approval.metadataReady && <p>{t("workflow.metadataRequired")}</p>}
            {data.access.signoffRoles.length === 0 ? <p>{t("workflow.noAccess")}</p> : <div className="workflowForm">
              <label>{t("workflow.role")}<select value={role} disabled={locked} onChange={event => { setRole(event.target.value); setConfirmed(false); }}>
                {data.access.signoffRoles.map(value => <option key={value} value={value}>{value}</option>)}
              </select></label>
              <label>{t("workflow.decision")}<select value={decision} disabled={locked} onChange={event => { setDecision(event.target.value); setConfirmed(false); }}>
                <option value="approved" disabled={!approval.metadataReady}>{t("workflow.approved")}</option>
                <option value="rejected">{t("workflow.rejected")}</option><option value="requires-changes">{t("workflow.requires-changes")}</option>
              </select></label>
              <label>{t("workflow.actor")}<ActorInput value={actor} maxLength={200} disabled={locked} onChange={event => { setActor(event.target.value); setConfirmed(false); }} /></label>
              <label>{t("workflow.rationale")}<textarea value={rationale} maxLength={2000} disabled={locked} onChange={event => { setRationale(event.target.value); setConfirmed(false); }} /></label>
              <label className="workflowConfirmation"><input type="checkbox" checked={confirmed} disabled={locked || (decision === "approved" && !approval.metadataReady)} onChange={event => setConfirmed(event.target.checked)} />{t("workflow.confirm")}</label>
              <button type="button" className="primaryAction" disabled={locked || !confirmed || !role || !actor.trim() || !rationale.trim()} onClick={() => void submit("signoff")}>{t("workflow.submit")}</button>
            </div>}
          </>}
        </details>
        <details id="workflow-package" className="workflowActionSection">
          <summary>{t("workflow.package")}</summary><p>{t("workflow.package.scope")}</p>
          {data.package && <p>{data.package.reason ?? "—"}{data.package.refreshedAt ? ` · ${new Date(data.package.refreshedAt).toLocaleString()}` : ""}</p>}
          {!data.access.refreshPackage ? <p>{t("workflow.package.noAccess")}</p> : <div className="workflowForm">
            <label>{t("workflow.actor")}<ActorInput value={packageActor} maxLength={200} disabled={locked} onChange={event => { setPackageActor(event.target.value); setPackageConfirmed(false); }} /></label>
            <label>{t("workflow.rationale")}<textarea value={packageRationale} maxLength={2000} disabled={locked} onChange={event => { setPackageRationale(event.target.value); setPackageConfirmed(false); }} /></label>
            <label className="workflowConfirmation"><input type="checkbox" checked={packageConfirmed} disabled={locked} onChange={event => setPackageConfirmed(event.target.checked)} />{t("workflow.package.confirm")}</label>
            <button type="button" className="secondaryAction" disabled={locked || !packageConfirmed || !packageActor.trim() || !packageRationale.trim()} onClick={() => void submit("package")}>{t("workflow.package.refresh")}</button>
          </div>}
        </details>
        {data.archival && <article className="workflowActionSection"><h4>{t('archive.title')}</h4>
          <p>{label('operations.' + (data.archival.phase === 'failed' ? 'failedPhase' : data.archival.phase))} · <code>{data.archival.operationId}</code></p>
          {data.archival.receiptSha256 && <p>{t('operations.archiveRetained')}<br /><code>{data.archival.receiptSha256}</code></p>}
          <p>{t('operations.archiveBinding')}</p><button type="button" onClick={() => onNavigate('archives')}>{t('archive.open')}</button>
        </article>}
        {data.rdf && <article className="workflowActionSection"><h4>{t('operations.instance-rdf-export')}</h4>
          <p>{label('operations.' + (data.rdf.phase === 'failed' ? 'failedPhase' : data.rdf.phase))} · <code>{data.rdf.operationId}</code></p>
          <p>{t('operations.rdfBinding')}</p><code>{data.rdf.revision}</code>
          <button type="button" onClick={() => onNavigate('rdf')}>{t('workflow.destination.rdf')}</button>
          <button type="button" onClick={() => onNavigate('operations')}>{t('operations.title')}</button>
        </article>}
        {data.composition && <article className="workflowActionSection"><h4>{t('operations.composed-rdf-retain')}</h4>
          <p>{label('operations.' + (data.composition.phase === 'failed' ? 'failedPhase' : data.composition.phase))} · <code>{data.composition.operationId}</code></p>
          <p>{t('operations.compositionBinding')}</p><code>{data.composition.revision}</code>
          {data.composition.receiptSha256 && <p>{t('operations.compositionRetained')}<br /><code>{data.composition.receiptSha256}</code></p>}
          <button type="button" onClick={() => onNavigate('composition')}>{t('operations.openComposition')}</button>
          <button type="button" onClick={() => onNavigate('operations')}>{t('operations.title')}</button>
        </article>}
        <p>{t("workflow.portal.scope")}</p>
        <div className="workflowTargets">{data.targets.map(target => <article key={target.id}>
          <strong>{target.id === "ckan" ? "CKAN" : "piveau"}</strong><span>{label("workflow.target." + target.status)}</span>
          <button type="button" className="secondaryAction" onClick={() => onNavigate(target.id)}>{label("workflow.destination." + target.id)}</button>
          {target.operation && <><p>{label('operations.' + (target.operation.phase === 'failed' ? 'failedPhase' : target.operation.phase))} · <code>{target.operation.operationId}</code></p>
            {target.operation.outcome && <p>{label('operations.publication.' + target.operation.outcome)}</p>}
            {target.operation.sourceCurrent === false && <p>{t('operations.sourceChanged')}</p>}
            {target.operation.inspectionRequired && <p>{t('operations.inspectionRequired')}</p>}
            <button type="button" onClick={() => onNavigate('operations')}>{t('operations.title')}</button></>}
          <WorkflowIssues reasons={target.reasons} destination={target.id} t={t} onNavigate={onNavigate} disabled={busy || sending} />
        </article>)}</div>
      </>}
    </>}
  </section>;
}
