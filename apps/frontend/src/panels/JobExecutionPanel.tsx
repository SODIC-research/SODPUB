import { ActorInput, useActorState } from "../authentication.js";
import { useEffect, useMemo, useRef, useState } from "react";
import type { TFunction, TranslationKey } from "../i18n.js";
import { PIPELINE_ARTIFACT_GROUPS } from '../../../../packages/core/src/pipelineArtifactProgress.js';
import type { PreparationObservation } from '../../../../packages/core/src/preparationProtocol.js';
import type { CompletionObservation } from '../../../../packages/core/src/completionProtocol.js';
import type { FinalizationObservation } from '../../../../packages/core/src/finalizationProtocol.js';
import type { WriterCheckpointObservation } from '../../../../packages/core/src/writerCheckpointProtocol.js';
import { isZeebeTaskObservations, isExecutionQuiescence, type ExecutionQuiescence, type ZeebePipelineStep, type ZeebeTaskObservation } from '../../../../packages/core/src/workflowExecution.js';
import StageEvidenceStatus from './StageEvidenceStatus.js';
import { isInitialComputationStatus, type InitialComputationStatus } from '../../../../packages/core/src/initialComputationProtocol.js';

type Execution = {
  managed: boolean; phase: string; operation?: string; attempt?: number;
  updatedAt?: string; revision?: string; retryable: boolean; retryBlockedReason?: string;
  queuePosition?: number; error?: string; storageError?: string; decisionCount?: number;
  submissionSha256?: string; legacyPreparation?: boolean;
  computationProtocol?: string; computationObservation?: InitialComputationStatus;
  quiescence?: ExecutionQuiescence;
  quiescedAttempts?: number;
  preparationProtocol?: string; preparationObservation?: PreparationObservation;
  completionProtocol?: string; completionObservation?: CompletionObservation;
  finalizationProtocol?: string; finalizationObservation?: FinalizationObservation;
  writerProtocol?: string; writerObservation?: WriterCheckpointObservation;
  engine?: "local" | "zeebe";
  control?: { epoch: string; revision: string; pending: boolean; canPause: boolean; canCancel: boolean; canResume: boolean; resumeBlockedReason?: string;
    latest: { id: string; action: string; actor: string; rationale: string; requestedAt: string; status: string } | null };
  orchestration?: { processId: string; processInstanceKey: string | null; prepareJobKey: string | null; completeJobKey: string | null;
    protocol?: string; activeTask?: ZeebePipelineStep | null; tasks?: ZeebeTaskObservation[];
    prepareAcknowledgedAt: string | null; completeAcknowledgedAt: string | null; waitingForBroker: boolean;
    cancellationPending: boolean; cancellation: { observedAt: string; outcome: "cancelled" | "not_found" } | null;
    worker: { configured: boolean; fresh: boolean; broker: string; control: string; lastSeenAt: string | null } };
  progress?: { step: string; status: string; timestamp: string; details?: { artifactGroup?: { id: string; position: number; total: number } } };
  history?: Array<{ timestamp: string; event: string; attempt: number }>;
};
type Props = {
  jobId: string; status: string; apiBase: string; requestHeaders: Record<string, string>;
  t: TFunction; busy: boolean; onBusyChange: (busy: boolean) => void;
  mayDiscardEdits: () => boolean; onChange: () => Promise<void>;
};

export default function JobExecutionPanel({ jobId, status, apiBase, requestHeaders, t, busy, onBusyChange, mayDiscardEdits, onChange }: Props) {
  const [execution, setExecution] = useState<Execution | null>(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actor, setActor] = useActorState();
  const [rationale, setRationale] = useState("");
  const headersKey = JSON.stringify(requestHeaders);
  const headers = useMemo(() => JSON.parse(headersKey) as Record<string, string>, [headersKey]);
  const submission = useRef<AbortController | null>(null);
  const reload = useRef(0);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    setExecution(null); setError("");
    const load = async () => {
      try {
        const response = await fetch(`${apiBase}/api/jobs/${jobId}/execution`, { headers, signal: controller.signal, cache: "no-store" });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? `Execution (${response.status})`);
        if (!controller.signal.aborted) { setExecution(body as Execution); setError(""); }
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : t("execution.unavailable"));
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(load, status === "preparing" || status === "running" ? 2500 : 8000);
      }
    };
    void load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [jobId, status, apiBase, headers, refresh, t]);
  useEffect(() => () => { submission.current?.abort(); }, [jobId]);
  useEffect(() => { setActor(""); setRationale(""); setActionError(""); }, [jobId]);

  const control = async (action: "pause" | "cancel" | "resume") => {
    const state = execution?.control;
    if (!state || error || busy || submitting || !actor.trim() || !rationale.trim() || !mayDiscardEdits() ||
      !window.confirm(t(`execution.control.confirm.${action}` as TranslationKey))) return;
    const controller = new AbortController(); submission.current = controller;
    setSubmitting(true); onBusyChange(true); setActionError("");
    try {
      const response = await fetch(`${apiBase}/api/jobs/${jobId}/execution/${action}`, {
        method: "POST", headers: { ...headers, "Content-Type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({ confirmed: true, epoch: state.epoch, controlRevision: state.revision,
          ...(action === "resume" ? { revision: execution?.revision } : {}), actor: actor.trim(), rationale: rationale.trim() })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? t("execution.control.failed"));
      if (!controller.signal.aborted) { setExecution(body as Execution); setRationale(""); setRefresh(++reload.current); await onChange().catch(() => undefined); }
    } catch (failure) {
      if (!controller.signal.aborted) { setActionError(failure instanceof Error ? failure.message : t("execution.control.failed")); setRefresh(++reload.current); }
    } finally {
      if (!controller.signal.aborted) { setSubmitting(false); onBusyChange(false); }
    }
  };

  const retry = async () => {
    if (!execution?.revision || !execution.retryable || busy || submitting || !mayDiscardEdits() || !window.confirm(t("execution.retryConfirm"))) return;
    const controller = new AbortController(); submission.current = controller;
    setSubmitting(true); onBusyChange(true); setActionError("");
    try {
      const response = await fetch(`${apiBase}/api/jobs/${jobId}/execution/retry`, {
        method: "POST", headers: { ...headers, "Content-Type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({ revision: execution.revision, confirmed: true })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? t("execution.retryFailed"));
      if (!controller.signal.aborted) { setRefresh(++reload.current); await onChange().catch(() => undefined); }
    } catch (failure) {
      if (!controller.signal.aborted) { setActionError(failure instanceof Error ? failure.message : t("execution.retryFailed")); setRefresh(++reload.current); }
    } finally {
      if (!controller.signal.aborted) { setSubmitting(false); onBusyChange(false); }
    }
  };
  const translated = (prefix: string, value: string) => t(`${prefix}.${value}` as TranslationKey) ?? value;
  const group = execution?.progress?.details?.artifactGroup;
  const groupIndex = group ? PIPELINE_ARTIFACT_GROUPS.findIndex(entry => entry.id === group.id && entry.step === execution?.progress?.step) : -1;
  const checkedGroup = group && groupIndex >= 0 && group.position === groupIndex + 1 && group.total === PIPELINE_ARTIFACT_GROUPS.length ? group : undefined;
  return <section className="glassPanel executionPanel" data-job-id={jobId} aria-label={t("execution.title")}>
    <div className="panelHeader"><div><p className="eyebrow">{t(execution?.engine === "zeebe" ? "execution.zeebeRuntime" : "execution.runtime")}</p><h2>{t("execution.title")}</h2></div>
      {execution && <strong role="status">{translated("execution.phase", execution.phase)}</strong>}</div>
    <p className="muted">{t("execution.scope")}</p>
    {error && <p role="alert">{error}</p>}
    {actionError && <p role="alert">{actionError}</p>}
    {!execution && !error && <p role="status">{t("execution.loading")}</p>}
    {execution && !execution.managed && <p>{t("execution.legacy")}</p>}
    {execution?.managed && <>
      <dl className="executionFacts">
        <div><dt>{t("execution.operation")}</dt><dd>{translated("execution.operation", execution.operation ?? "prepare")}</dd></div>
        <div><dt>{t("execution.attempt")}</dt><dd>{execution.attempt}</dd></div>
        {Number.isSafeInteger(execution.quiescedAttempts) && Number(execution.quiescedAttempts) > 0
          && Number(execution.quiescedAttempts) <= Number(execution.attempt) && <div><dt>{t('execution.quiescedAttempts')}</dt><dd>{execution.quiescedAttempts}</dd></div>}
        {Boolean(execution.queuePosition) && <div><dt>{t("execution.queue")}</dt><dd>{execution.queuePosition}</dd></div>}
        {execution.progress && <div><dt>{t("execution.step")}</dt><dd>{translated("execution.step", execution.progress.step)} · {translated("execution.progress", execution.progress.status)}
          {checkedGroup && <p>{t('execution.artifactGroup')}: {checkedGroup.position} / {checkedGroup.total}</p>}</dd></div>}
        {execution.updatedAt && <div><dt>{t("execution.updated")}</dt><dd><time dateTime={execution.updatedAt}>{new Date(execution.updatedAt).toLocaleString()}</time></dd></div>}
        {execution.decisionCount !== undefined && <div><dt>{t("execution.decisions")}</dt><dd>{execution.decisionCount}</dd></div>}
      </dl>
      {execution.phase === 'queued' && isExecutionQuiescence(execution.quiescence) && execution.quiescence.jobId === jobId
        && execution.quiescence.operation === execution.operation && execution.quiescence.attempt === execution.attempt && <p role="status">
          {t('execution.quiescence')} <time dateTime={execution.quiescence.stoppedAt}>{new Date(execution.quiescence.stoppedAt).toLocaleString()}</time>
        </p>}
      {execution.preparationProtocol && <StageEvidenceStatus kind="preparation" jobId={jobId} apiBase={apiBase} headers={headers} saved={execution.preparationObservation}
        busy={busy || submitting} onBusyChange={onBusyChange} t={t} />}
      {execution.completionProtocol && execution.operation === 'complete' && <StageEvidenceStatus kind="completion" jobId={jobId} apiBase={apiBase} headers={headers} saved={execution.completionObservation}
        busy={busy || submitting} onBusyChange={onBusyChange} t={t} />}
      {execution.writerProtocol && execution.operation === 'complete' && <StageEvidenceStatus kind="writers" jobId={jobId} apiBase={apiBase} headers={headers} saved={execution.writerObservation}
        busy={busy || submitting} onBusyChange={onBusyChange} t={t} />}
      {execution.finalizationProtocol && execution.operation === 'complete' && <StageEvidenceStatus kind="finalization" jobId={jobId} apiBase={apiBase} headers={headers} saved={execution.finalizationObservation}
        busy={busy || submitting} onBusyChange={onBusyChange} t={t} />}
      {isInitialComputationStatus(execution.computationObservation) && <details>
        <summary>{t('execution.compute.title')}</summary>
        <p className="muted">{t('execution.compute.scope')}</p>
        <p>{t(('execution.compute.' + execution.computationObservation.phase) as TranslationKey)}</p>
        <p>PID: <code>{execution.computationObservation.pid}</code> · {t('execution.compute.observed')}: <time dateTime={execution.computationObservation.exitedAt ?? execution.computationObservation.readyAt ?? execution.computationObservation.startedAt}>
          {new Date(execution.computationObservation.exitedAt ?? execution.computationObservation.readyAt ?? execution.computationObservation.startedAt).toLocaleString()}</time></p>
        {execution.computationObservation.phase === 'exited' && <p>{t('execution.compute.exitCode')}: <code>{execution.computationObservation.exitCode ?? execution.computationObservation.signal}</code></p>}
      </details>}
      {execution.orchestration && <>
        <p className="muted">{t(execution.orchestration.protocol === 'sodpub-zeebe-2' ? 'execution.zeebeStagedScope' : 'execution.zeebeScope')}</p>
        <dl className="executionFacts">
          <div><dt>{t("execution.processInstance")}</dt><dd>{execution.orchestration.processInstanceKey ?? t("execution.unbound")}</dd></div>
          <div><dt>{t("execution.workerState")}</dt><dd>{t(execution.orchestration.worker.fresh && execution.orchestration.worker.broker === "up" && execution.orchestration.worker.control === "ready" ? "execution.workerAvailable" : "execution.workerUnknown")}</dd></div>
          {execution.orchestration.worker.lastSeenAt && <div><dt>{t("execution.workerSeen")}</dt><dd>{new Date(execution.orchestration.worker.lastSeenAt).toLocaleString()}</dd></div>}
        </dl>
        {execution.orchestration.waitingForBroker && <p role="status">{t("execution.waitingBroker")}</p>}
        <details><summary>{t("execution.brokerReceipts")}</summary>
          {execution.orchestration.protocol === 'sodpub-zeebe-2' ? isZeebeTaskObservations(execution.orchestration.tasks) ? <ol className="brokerTaskList">
            {execution.orchestration.tasks.map(entry => <li key={entry.task}>
              <strong>{t(({ precheck: 'execution.step.pre-check', profile: 'execution.step.profiling', validate: 'execution.step.validation', suggest: 'execution.step.best-practice-suggestions', improve: 'execution.step.csv-improvement', metadata: 'execution.step.metadata-generation', provenance: 'execution.step.provenance-generation', report: 'execution.step.report-generation' } as const)[entry.task])}</strong>
              <p>{t(entry.receiptSha256 ? 'execution.task.ready' : entry.jobKey ? 'execution.task.bound' : 'execution.unbound')}{entry.task === execution.orchestration!.activeTask && <> · {t('execution.task.current')}</>}</p>
              {entry.jobKey && <p>{t('execution.task.key')}: <code>{entry.jobKey}</code></p>}
              {entry.receiptSha256 && <p>{t('execution.task.receipt')}: <code>{entry.receiptSha256}</code></p>}
              {entry.jobKey && <p>{entry.acknowledgedAt ? <>{t('execution.task.acknowledged')}: <time dateTime={entry.acknowledgedAt}>{new Date(entry.acknowledgedAt).toLocaleString()}</time></> : t('execution.ackUnknown')}</p>}
            </li>)}
          </ol> : <p role="status">{t('execution.task.unavailable')}</p> : <dl className="executionFacts">
            <div><dt>{t("execution.operation.prepare")}</dt><dd>{execution.orchestration.prepareJobKey ?? t("execution.unbound")} · {execution.orchestration.prepareAcknowledgedAt ? new Date(execution.orchestration.prepareAcknowledgedAt).toLocaleString() : t("execution.ackUnknown")}</dd></div>
            <div><dt>{t("execution.operation.complete")}</dt><dd>{execution.orchestration.completeJobKey ?? t("execution.unbound")} · {execution.orchestration.completeAcknowledgedAt ? new Date(execution.orchestration.completeAcknowledgedAt).toLocaleString() : t("execution.ackUnknown")}</dd></div>
          </dl>}
          <p className="muted">{t("execution.ackScope")}</p>
        </details>
      </>}
      {execution.error && <p role="alert">{execution.error}</p>}
      {execution.storageError && <p role="alert">{execution.storageError}</p>}
      {execution.retryBlockedReason && <p>{execution.retryBlockedReason}</p>}
      {execution.control?.pending && <p role="status">{t("execution.control.pending")}</p>}
      {execution.phase === "paused" && <p>{t("execution.control.pausedHelp")}</p>}
      {execution.phase === "cancelled" && <p>{t("execution.control.cancelledHelp")}</p>}
      {execution.control?.resumeBlockedReason && <p>{execution.control.resumeBlockedReason}</p>}
      {execution.orchestration?.cancellationPending && <p role="status">{t("execution.control.brokerPending")}</p>}
      {execution.orchestration?.cancellation && <p>{t(execution.orchestration.cancellation.outcome === "cancelled" ? "execution.control.brokerCancelled" : "execution.control.brokerAbsent")} · {new Date(execution.orchestration.cancellation.observedAt).toLocaleString()}</p>}
      {execution.control && (execution.control.canPause || execution.control.canCancel || execution.control.canResume) && <fieldset className="executionControls" disabled={busy || submitting || Boolean(error)}>
        <legend>{t("execution.control.title")}</legend>
        <p className="muted">{t("execution.control.help")}</p>
        <label>{t("execution.control.actor")}<ActorInput value={actor} onChange={event => setActor(event.target.value)} maxLength={256} autoComplete="name" /></label>
        <label>{t("execution.control.rationale")}<textarea value={rationale} onChange={event => setRationale(event.target.value)} maxLength={2000} rows={2} /></label>
        <div className="executionControlActions">
          {execution.control.canPause && <button type="button" className="secondaryAction" disabled={!actor.trim() || !rationale.trim()} onClick={() => void control("pause")}>{t("execution.control.pause")}</button>}
          {execution.control.canResume && <button type="button" className="secondaryAction" disabled={!actor.trim() || !rationale.trim()} onClick={() => void control("resume")}>{t("execution.control.resume")}</button>}
          {execution.control.canCancel && <button type="button" className="secondaryAction" disabled={!actor.trim() || !rationale.trim()} onClick={() => void control("cancel")}>{t("execution.control.cancel")}</button>}
        </div>
      </fieldset>}
      {execution.control?.latest && <details><summary>{t("execution.control.last")}</summary>
        <p>{translated("execution.control", execution.control.latest.action)} · {translated("execution.control.status", execution.control.latest.status)} · {new Date(execution.control.latest.requestedAt).toLocaleString()}</p>
        <p>{execution.control.latest.actor}: {execution.control.latest.rationale}</p>
      </details>}
      {execution.legacyPreparation && <p className="muted">{t("execution.adopted")}</p>}
      {execution.phase === "awaiting_review" && <p>{t("execution.reviewGate")}</p>}
      {execution.retryable && <><p>{t("execution.retryHelp")}</p><button type="button" className="secondaryAction" disabled={busy || submitting} onClick={() => void retry()}>{submitting ? t("execution.retrying") : t("execution.retry")}</button></>}
      <details><summary>{t("execution.history")}</summary>
        {execution.submissionSha256 && <p>{t("execution.receipt")} <code className="executionHash">{execution.submissionSha256}</code></p>}
        <ol className="executionHistory">{execution.history?.slice(-12).map((entry, index) => <li key={`${entry.timestamp}-${index}`}><time dateTime={entry.timestamp}>{new Date(entry.timestamp).toLocaleString()}</time> · {translated("execution.event", entry.event)} · {t("execution.attempt")} {entry.attempt}</li>)}</ol>
      </details>
    </>}
  </section>;
}
