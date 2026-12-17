import { useCallback, useEffect, useRef, useState } from 'react';
import type { LocalOperationObservation, LocalOperationPage } from '../../../../packages/core/src/localOperations.js';
import { isPublicationOperation, publicationNeedsInspection, canRetryLocalOperation } from '../../../../packages/core/src/localOperations.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { ActorInput, useActorState, useAuthenticatedIdentity } from '../authentication.js';
import { enqueueLocalOperation, pendingOperationKey, readPendingOperation, sendOperation, type PendingOperation } from './localOperationsClient.js';
import { isLocalOperationPage } from './localOperationObservations.js';
import { principalActor } from '../../../../packages/core/src/identity.js';
import { downloadCheckedInstanceRdf } from './instanceRdfDownload.js';
import { readRetainedCompositionFile, retainedCompositionFileFormat, type RetainedCompositionFile } from './composedRdfRetentionClient.js';
import { saveArchivalBytes } from './archivalDownload.js';
import LocalOperationStopControls, { OperationStopObservation } from './LocalOperationStopControls.js';
import { stoppedOperationNeedsInspection } from '../../../../packages/core/src/localOperationStop.js';

export default function LocalOperationsPanel({ jobBase, headers, refreshKey, onRefresh, onPendingChange, onBusyChange, onDirtyChange, onOpenComposition, disabled, t }: {
  jobBase: string; headers: Record<string, string>; refreshKey: string; onRefresh: () => void; onPendingChange: (pending: boolean) => void;
  onBusyChange: (busy: boolean) => void; onDirtyChange: (dirty: boolean) => void; onOpenComposition?: () => void; disabled: boolean; t: TFunction;
}) {
  const principal = useAuthenticatedIdentity(), [actor, setActor, actorDirty] = useActorState(), [rationale, setRationale] = useState('');
  const canWrite = !principal || principal.roles.some(role => role === 'admin' || role === 'data-steward');
  const [page, setPage] = useState<LocalOperationPage | null>(null), [error, setError] = useState<TranslationKey | null>(null);
  const [notice, setNotice] = useState<TranslationKey | null>(null);
  const [pending, setPending] = useState<PendingOperation | null>(null), [storageError, setStorageError] = useState(false);
  const [target, setTarget] = useState<LocalOperationObservation | null>(null), [confirmed, setConfirmed] = useState(false), [ownBusy, setBusy] = useState(false), [refresh, setRefresh] = useState(0);
  const [stopBusy, setStopBusy] = useState(false), [stopDirty, setStopDirty] = useState(false), stopActivity = useRef(false);
  const busy = ownBusy || stopBusy;
  const callbacks = useRef({ onRefresh, onPendingChange, onBusyChange }); callbacks.current = { onRefresh, onPendingChange, onBusyChange };
  const wasPending = useRef(false), alive = useRef(false), request = useRef(false);
  const onStopBusyChange = useCallback((value: boolean) => { stopActivity.current = value; setStopBusy(value); callbacks.current.onBusyChange(value || request.current); }, []);
  const onStopRefresh = useCallback(() => { setRefresh(value => value + 1); callbacks.current.onRefresh(); }, []);
  const terminalObservation = useRef('');
  const headersKey = JSON.stringify(headers), key = pendingOperationKey(jobBase, principal?.principalId);
  const scope = JSON.stringify([jobBase, headersKey, key, principal?.roles]), liveScope = useRef(scope); liveScope.current = scope;
  const compositionDownload = useRef<AbortController | null>(null);
  useEffect(() => () => { compositionDownload.current?.abort(); compositionDownload.current = null; }, [scope]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { onDirtyChange(Boolean(actorDirty || rationale || target || confirmed || stopDirty)); return () => onDirtyChange(false); }, [actorDirty, rationale, target, confirmed, stopDirty, onDirtyChange]);
  useEffect(() => {
    let stopped = false, timer: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch(jobBase + '/operations', { headers: JSON.parse(headersKey), cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)]) });
        if (!response.ok) throw new Error();
        const value: unknown = await response.json();
        if (!isLocalOperationPage(value) || value.items.some(item => item.record.jobId !== jobBase.split('/').pop())
          || value.dependencies?.some(item => item.jobId === jobBase.split('/').pop())) throw new Error();
        if (stopped) return;
        const active = value.queued + value.running > 0 || Boolean(value.dependencies?.length);
        setPage(value); setError(null); callbacks.current.onPendingChange(active || !value.healthy);
        try { setPending(readPendingOperation(key)); setStorageError(false); } catch { setStorageError(true); }
        const terminal = value.items.filter(item => !['queued', 'running'].includes(item.record.phase)).map(item => item.record.operationId + ':' + item.revision).join('|');
        if (!active && (wasPending.current || terminalObservation.current !== terminal)) callbacks.current.onRefresh();
        terminalObservation.current = terminal;
        wasPending.current = active;
        if (active) timer = setTimeout(() => { void load(); }, 2000);
      } catch {
        if (!stopped) { setError('operations.unavailable'); callbacks.current.onPendingChange(true); timer = setTimeout(() => { void load(); }, 5000); }
      }
    };
    callbacks.current.onPendingChange(true); void load();
    return () => { stopped = true; controller.abort(); if (timer) clearTimeout(timer); };
  }, [jobBase, headersKey, refreshKey, refresh, key]);
  const act = async (kind: 'retry' | 'cancel' | 'reconcile' | 'acknowledge' | 'reconcileArchive', observation?: LocalOperationObservation) => {
    if (request.current || stopActivity.current || disabled || !canWrite || (!['reconcile', 'reconcileArchive'].includes(kind) && (!actor.trim() || !rationale.trim())) || (kind === 'retry' && !confirmed)) return;
    request.current = true; setBusy(true); callbacks.current.onBusyChange(true); setNotice(null);
    try {
      if (kind === 'reconcile') { if (!pending || !confirmed) return; await sendOperation(jobBase, headers, pending, key); }
      else if (kind === 'reconcileArchive') {
        const record = observation?.record;
        if (!record || record.kind !== 'archive-create' || !record.input.archival || (!['failed', 'interrupted'].includes(record.phase) && record.stop?.status !== 'stopped')
          || (principal && principalActor(principal) !== record.actor)) return;
        const response = await fetch(jobBase + '/releases', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
          cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(180_000), body: JSON.stringify({ releaseId: record.operationId, revision: record.input.archival.revision,
            actor: record.actor, rationale: record.rationale, confirmed: true, reconcileOnly: true }) });
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new Error(result?.error === 'archive-attempt-not-found' ? 'operations.archiveAbsent' : result?.error === 'archive-attempt-incomplete' ? 'operations.archiveIncomplete' : 'operations.failed');
        if (result?.release?.releaseId !== record.operationId || result.release.sourceRevision !== record.input.archival.revision
          || result.release.actor !== record.actor || result.release.rationale !== record.rationale || result.reused !== true
          || !/^[a-f0-9]{64}$/.test(result.release.receiptSha256) || !/^[a-f0-9]{64}$/.test(result.release.archive?.sha256)) throw new Error('operations.failed');
        if (alive.current) setNotice('operations.archiveReconciled');
      }
      else if (kind === 'retry') {
        if (!target) return;
        await enqueueLocalOperation(jobBase, headers, { kind: target.record.kind, actor, rationale, retryOf: target.record.operationId, acknowledgeUncertain: confirmed,
          ...(target.record.input.rdf?.graphPolicy ? { graphPolicy: target.record.input.rdf.graphPolicy } : {}),
          ...(target.record.input.composition ? { composition: { jobIds: target.record.input.composition.jobIds, policy: target.record.input.composition.policy } } : {}) }, principal?.principalId);
      } else {
        if (!observation) return;
        const response = await fetch(`${jobBase}/operations/${observation.record.operationId}/${kind}`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
          cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(30_000), body: JSON.stringify({ revision: observation.revision, actor, rationale, confirmed: true }) });
        if (!response.ok) throw new Error(response.status === 409 ? 'operations.conflict' : 'operations.failed');
      }
      if (alive.current && kind !== 'reconcileArchive') { setTarget(null); setActor(''); setRationale(''); setConfirmed(false); }
    } catch (failure) {
      if (alive.current) setNotice(failure instanceof Error && ['operations.conflict', 'operations.pendingExists', 'operations.notReady', 'operations.inspectionRequired', 'operations.archiveAbsent', 'operations.archiveIncomplete'].includes(failure.message) ? failure.message as TranslationKey : 'operations.failed');
    } finally {
      request.current = false; callbacks.current.onBusyChange(stopActivity.current);
      if (alive.current) { setBusy(false); setRefresh(value => value + 1); callbacks.current.onRefresh(); }
    }
  };
  const downloadRdf = async (item: LocalOperationObservation) => {
    if (request.current || stopActivity.current || disabled || !item.record.result?.rdf) return;
    request.current = true; setBusy(true); callbacks.current.onBusyChange(true); setNotice(null);
    try {
      const rdf = item.record.result.rdf;
      await downloadCheckedInstanceRdf(jobBase, rdf.revision, headers, { sha256: rdf.turtleSha256, bytes: rdf.bytes });
    } catch (failure) { if (alive.current) setNotice(failure instanceof Error && failure.message === 'instanceRdf.conflict' ? 'operations.conflict' : 'operations.failed'); }
    finally { request.current = false; callbacks.current.onBusyChange(stopActivity.current); if (alive.current) setBusy(false); }
  };
  const downloadComposition = async (item: LocalOperationObservation, action: RetainedCompositionFile) => {
    const entry = item.record.result?.composition?.entry; if (!entry || request.current || stopActivity.current || disabled || !canWrite) return;
    const sourceScope = scope, controller = new AbortController(); compositionDownload.current = controller;
    request.current = true; setBusy(true); callbacks.current.onBusyChange(true); setNotice(null);
    try {
      const bytes = await readRetainedCompositionFile(jobBase, headers, entry, action, AbortSignal.any([controller.signal, AbortSignal.timeout(180_000)]));
      if (!alive.current || liveScope.current !== sourceScope) return;
      saveArchivalBytes(bytes, `sodpub-composed-${action}-${entry.revision.slice(0, 12)}.${retainedCompositionFileFormat(action).extension}`, retainedCompositionFileFormat(action).mime);
      setNotice('composed.historicalDownloadStarted');
    } catch { if (alive.current && liveScope.current === sourceScope) setNotice('composed.retainedDownloadError'); }
    finally { if (compositionDownload.current === controller) compositionDownload.current = null; request.current = false; callbacks.current.onBusyChange(stopActivity.current); if (alive.current) setBusy(false); }
  };
  const openComposition = () => onOpenComposition ? onOpenComposition() : document.getElementById('workflow-destination-composition')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const active = Boolean(page && (page.queued + page.running > 0 || page.dependencies?.length));
  return <section className="glassPanel localOperationsPanel" aria-label={t('operations.title')}>
    <div className="sectionHeader"><h3>{t('operations.title')}</h3><button type="button" className="secondaryAction" disabled={busy} onClick={() => setRefresh(value => value + 1)}>{t('operations.refresh')}</button></div>
    <p>{t('operations.scope')}</p>
    {!page && !error && <p role="status">{t('operations.loading')}</p>}
    {error && <p role="alert">{t(error)}</p>}
    {notice && <p role="alert">{t(notice)}</p>}
    {active && <p role="status">{t('operations.active')}</p>}
    {!!page?.dependencies?.length && <div role="status"><p>{t('operations.rdfDependencies')}</p><ul>{page.dependencies.map(dependency => <li key={dependency.operationId}>
      {t(('operations.' + dependency.kind) as TranslationKey)} · {t('operations.rdfSource')}: <code>{dependency.jobId}</code> · <code>{dependency.operationId}</code> · {t(('operations.' + dependency.phase) as TranslationKey)}
    </li>)}</ul></div>}
    {Boolean(page?.inspectionRequired) && <p role="alert">{t('operations.inspectionRequired')}</p>}
    {Boolean(page?.stoppedInspectionRequired) && <p role="alert">{t('operationStop.inspectionCount')}: {page?.stoppedInspectionRequired}</p>}
    {Boolean(page?.stopRequested) && <p role="status">{t('operationStop.pendingCount')}: {page?.stopRequested}</p>}
    {page && !page.healthy && <p role="alert">{t('operations.unhealthy')}</p>}
    {storageError && <p role="alert">{t('operations.pendingInvalid')}</p>}
    {(pending || storageError) && <div className="workflowActionSection"><p>{t('operations.pending')}</p>
      {pending && <><code>{pending.operationId}</code><p>{pending.actor} · {pending.rationale}</p><p>{t('operations.savedOnly')}</p>
        {pending.kind === 'instance-rdf-export' && (pending.graphPolicy ? <details><summary>{t('operations.rdfRules')}</summary><pre>{JSON.stringify(pending.graphPolicy, null, 2)}</pre></details> : <p>{t('operations.rdfNoRules')}</p>)}
        {pending.composition && <details><summary>{t('operations.compositionSelection')}</summary><pre>{JSON.stringify(pending.composition, null, 2)}</pre><code>{pending.compositionRevision}</code></details>}
        <label><input type="checkbox" checked={confirmed} disabled={busy || disabled || !canWrite} onChange={event => setConfirmed(event.target.checked)} />{t('operations.confirmRetry')}</label>
        <button type="button" disabled={busy || disabled || !canWrite || !confirmed} onClick={() => void act('reconcile')}>{t('operations.reconcile')}</button></>}
      <button type="button" disabled={busy || disabled} onClick={() => {
        if (window.confirm(t('operations.forgetConfirm'))) try { sessionStorage.removeItem(key); setPending(null); setStorageError(false); setConfirmed(false); } catch { setStorageError(true); }
      }}>{t('operations.forget')}</button>
    </div>}
    {page && !page.items.length && <p>{t('operations.empty')}</p>}
    <LocalOperationStopControls jobBase={jobBase} headers={headers} page={page} disabled={disabled || ownBusy} canWrite={canWrite} onRefresh={onStopRefresh} onBusyChange={onStopBusyChange} onDirtyChange={setStopDirty} t={t} />
    <div className="localOperationList">{page?.items.map(item => <article className="workflowActionSection" key={item.record.operationId}>
      <strong>{t(('operations.' + item.record.kind) as TranslationKey)}</strong>
      <p>{t(item.record.stop?.status === 'stopped' ? 'operationStop.status.stopped' : ('operations.' + (item.record.phase === 'failed' ? 'failedPhase' : item.record.phase)) as TranslationKey)} · <time dateTime={item.record.createdAt}>{new Date(item.record.createdAt).toLocaleString()}</time></p>
      <OperationStopObservation record={item.record} t={t} />
      <code>{item.record.operationId}</code><p>{item.record.verifiedActor?.displayName ?? item.record.actor} · {item.record.rationale}</p>
      {item.record.result && !isPublicationOperation(item.record.kind) && !item.record.result.archive && !item.record.result.rdf && !item.record.result.composition && <p>{t((item.record.result.metadataConforms ?? item.record.result.packageValid) === true ? 'operations.valid' : 'operations.invalid')}</p>}
      {item.record.input.composition && <><p>{t('operations.compositionBinding')}</p>
        <details><summary>{t('operations.compositionSelection')}</summary><pre>{JSON.stringify({ jobIds: item.record.input.composition.jobIds, policy: item.record.input.composition.policy }, null, 2)}</pre></details>
        <p>{t('operations.compositionDependencies')}: {item.record.input.composition.validationJobIds.join(', ')}</p>
        <button type="button" onClick={openComposition}>{t('operations.openComposition')}</button>
      </>}
      {item.record.result?.composition && <><p>{t(item.record.result.composition.alreadyRetained ? 'operations.compositionReused' : 'operations.compositionRetained')}</p>
        <p>{t('operations.compositionOriginal')}: {item.record.result.composition.entry.actor} · {item.record.result.composition.entry.createdAt}</p>
        <p>{item.record.result.composition.entry.statements} {t('composed.statements')} · {item.record.result.composition.entry.bytes} bytes<br /><code>{item.record.result.composition.entry.receiptSha256}</code></p>
        {item.record.result.composition.auditRecorded === false && <p>{t('operations.compositionAuditMissing')}</p>}
        {(['download', 'receipt', 'observation', 'bundle'] as const).map(action => <button key={action} type="button" disabled={busy || disabled || active || !canWrite}
          onClick={() => void downloadComposition(item, action)}>{t(action === 'download' ? 'composed.historicalDownload' : action === 'receipt' ? 'composed.receiptDownload' : action === 'bundle' ? 'bundle.download' : 'composed.historicalObservation')}</button>)}
      </>}
      {item.record.kind === 'composed-rdf-retain' && ['failed', 'interrupted'].includes(item.record.phase) && <p>{t('operations.compositionInspection')}</p>}
      {item.record.input.publicRdf && <details><summary>{t('rdfDistribution.title')}</summary><p>{t('rdfDistribution.revision')}: <code>{item.record.input.publicRdf.exportRevision}</code></p>
        <p>SHA-256: <code>{item.record.input.publicRdf.turtleSha256}</code></p><p>{t('operations.rdfTargets')}: {item.record.input.publicRdf.targetJobIds.length}</p>
        <p>{t('rdfDistribution.declaration')}: <code>{item.record.input.publicRdf.distributionId}</code></p></details>}
      {item.record.input.rdf && <><p>{t('operations.rdfBinding')}</p>
        {item.record.input.rdf.graphPolicy && <details><summary>{t('operations.rdfRules')}</summary><pre>{JSON.stringify(item.record.input.rdf.graphPolicy, null, 2)}</pre></details>}
        {!item.record.input.rdf.graphPolicy && <p>{t('operations.rdfNoRules')}</p>}
        <p>{t('operations.rdfTargets')}: {item.record.input.rdf.targetJobIds.length}</p></>}
      {item.record.result?.rdf && <><p>{t(item.record.result.rdf.alreadyExported ? 'operations.rdfReused' : 'operations.rdfRetained')}</p>
        <p>{t('instanceRdf.triples')}: {item.record.result.rdf.triples} · {item.record.result.rdf.bytes} bytes</p>
        <details><summary>{t('operations.rdfHashes')}</summary><code>{item.record.result.rdf.turtleSha256}</code><br /><code>{item.record.result.rdf.evidenceSha256}</code></details>
        {!item.record.result.rdf.auditRecorded && <p>{t('operations.rdfAuditMissing')}</p>}
        <button type="button" disabled={busy || disabled || active || !canWrite} onClick={() => void downloadRdf(item)}>{t('instanceRdf.historyDownload')}</button></>}
      {item.record.result?.archive && <><p>{t('operations.archiveRetained')}</p><details><summary>{t('operations.archiveHashes')}</summary>
        <code>{item.record.result.archive.receiptSha256}</code><br /><code>{item.record.result.archive.archiveSha256}</code><p>{item.record.result.archive.fileCount} files · {item.record.result.archive.archiveBytes} bytes</p></details>
        {!item.record.result.archive.auditRecorded && <p>{t('operations.archiveAuditMissing')}</p>}</>}
      {item.record.kind === 'archive-create' && <><p>{t('operations.archiveBinding')}</p><button type="button" onClick={() => {
        const element = document.getElementById('workflow-archives') as HTMLDetailsElement | null;
        if (element) { element.open = true; element.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      }}>{t('archive.open')}</button></>}
      {item.record.kind === 'archive-create' && (['failed', 'interrupted'].includes(item.record.phase) || item.record.stop?.status === 'stopped') && <>
        <button type="button" disabled={busy || disabled || !canWrite || active || Boolean(principal && principalActor(principal) !== item.record.actor)} onClick={() => {
          if (window.confirm(t('operations.archiveReconcileConfirm'))) void act('reconcileArchive', item);
        }}>{t('operations.archiveReconcile')}</button>
        {principal && principalActor(principal) !== item.record.actor && <p>{t('operations.archiveOriginalAccount')}</p>}
      </>}
      {item.record.result?.publication && <p>{t(((item.record.kind === 'distribution-upload' ? 'distribution.outcome.' : 'operations.publication.') + item.record.result.publication.outcome) as TranslationKey)}<br />
        {item.record.result.publication.remoteId && <code>{item.record.result.publication.remoteId}</code>}{item.record.result.publication.httpStatus && <> · HTTP {item.record.result.publication.httpStatus}</>}</p>}
      {item.record.kind === 'distribution-upload' && item.record.result?.publication?.publicVerification && <p>{t(('distribution.verification.' + item.record.result.publication.publicVerification) as TranslationKey)}
        {item.record.result.publication.publicRdfSha256 && <><br />Turtle · <code>{item.record.result.publication.publicRdfSha256}</code> · {item.record.result.publication.publicRdfBytes} bytes</>}
        {item.record.result.publication.publicCsvSha256 && <><br /><code>{item.record.result.publication.publicCsvSha256}</code> · {item.record.result.publication.publicCsvBytes} bytes</>}</p>}
      {isPublicationOperation(item.record.kind) && <p>{t('operations.attemptBinding')} <code>{item.record.operationId}</code></p>}
      {publicationNeedsInspection(item.record) && <p role="alert">{t('operations.inspectionRequired')}</p>}
      {item.record.error?.effects === 'possible' && <p>{t('operations.uncertain')}</p>}
      {item.record.recoveryAcknowledgement && <p>{t('operations.acknowledged')} · {item.record.recoveryAcknowledgement.verifiedActor?.displayName ?? item.record.recoveryAcknowledgement.actor}<br />{item.record.recoveryAcknowledgement.rationale}</p>}
      {item.record.publicationInspection && <p>{t('operations.publicationInspected')} · {item.record.publicationInspection.verifiedActor?.displayName ?? item.record.publicationInspection.actor}<br />{item.record.publicationInspection.rationale}</p>}
      <details><summary>{t('operations.history')}</summary><ul>{item.record.history.map((step, index) => <li key={index}><time dateTime={step.at}>{new Date(step.at).toLocaleString()}</time> · <code>{step.event}</code></li>)}</ul>
        <p>{item.record.input.fileCount} files · {item.record.input.sourceBytes} bytes<br /><code>{item.record.input.inventorySha256}</code></p>
        {item.record.error && <code>{item.record.error.code}</code>}{item.record.retryOf && <p>↳ <code>{item.record.retryOf}</code></p>}
      </details>
      {item.record.phase === 'queued' && <button type="button" disabled={busy || disabled || !canWrite || !actor.trim() || !rationale.trim()} onClick={() => void act('cancel', item)}>{t('operations.cancel')}</button>}
      {((item.record.phase === 'interrupted' && !item.record.recoveryAcknowledgement) || publicationNeedsInspection(item.record) || stoppedOperationNeedsInspection(item.record)) && <button type="button" disabled={busy || disabled || !canWrite || !actor.trim() || !rationale.trim()}
        onClick={() => { if (window.confirm(t(publicationNeedsInspection(item.record) ? 'operations.publicationInspectConfirm' : stoppedOperationNeedsInspection(item.record) ? 'operationStop.inspectConfirm' : item.record.kind === 'archive-create' ? 'operations.archiveInspectConfirm' : 'operations.ackConfirm'))) void act('acknowledge', item); }}>{t(publicationNeedsInspection(item.record) ? 'operations.inspectPublication' : stoppedOperationNeedsInspection(item.record) ? 'operationStop.inspect' : 'operations.acknowledge')}</button>}
      {canRetryLocalOperation(item.record) && <button type="button" disabled={busy || disabled || !canWrite || active || !page.accepting || Boolean(pending) || storageError || publicationNeedsInspection(item.record) || stoppedOperationNeedsInspection(item.record)} onClick={() => { setTarget(item); setConfirmed(false); }}>{t('operations.retry')}</button>}
    </article>)}</div>
    {page && <fieldset disabled={busy || disabled || !canWrite}><label>{t('operations.actor')}<ActorInput value={actor} maxLength={200} onChange={event => setActor(event.target.value)} /></label>
      <label>{t('operations.reason')}<input value={rationale} maxLength={2000} onChange={event => setRationale(event.target.value)} /></label>
      {target && <><p>{t(('operations.' + target.record.kind) as TranslationKey)} · <code>{target.record.operationId}</code></p>
        {target.record.input.rdf?.graphPolicy && <pre>{JSON.stringify(target.record.input.rdf.graphPolicy, null, 2)}</pre>}
        {target.record.input.rdf && !target.record.input.rdf.graphPolicy && <p>{t('operations.rdfNoRules')}</p>}
        {target.record.input.composition && <details><summary>{t('operations.compositionSelection')}</summary><pre>{JSON.stringify({ jobIds: target.record.input.composition.jobIds, policy: target.record.input.composition.policy }, null, 2)}</pre></details>}
        <label><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />{t(target.record.kind === 'composed-rdf-retain' ? 'operations.compositionRetryConfirm' : target.record.kind === 'archive-create' ? 'operations.archiveRetryConfirm' : target.record.kind === 'instance-rdf-export' ? 'operations.rdfRetryConfirm' : 'operations.confirmRetry')}</label>
        <button type="button" disabled={!confirmed || !actor.trim() || !rationale.trim() || active || !page.accepting} onClick={() => void act('retry')}>{t('operations.retry')}</button>
        </>}
      {(actorDirty || rationale || target || confirmed) && <button type="button" onClick={() => { setTarget(null); setActor(''); setConfirmed(false); setRationale(''); }}>{t('operations.dismiss')}</button>}
    </fieldset>}
  </section>;
}
