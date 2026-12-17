import { useEffect, useRef, useState } from 'react';
import { ActorInput, useActorState, useAuthenticatedIdentity } from '../authentication.js';
import { COMPOSED_RDF_LIMITS as limits, isComposedRdfJobId, isComposedRdfPreview, normalizeComposedRdfJobs, type ComposedRdfPreview } from '../../../../packages/core/src/composedRdfContract.js';
import { enqueueLocalOperation } from './localOperationsClient.js';
import ComposedRdfHistory from './ComposedRdfHistory.js';
import ComposedRdfDependencies from './ComposedRdfDependencies.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { digestArchivalBytes, saveArchivalBytes } from './archivalDownload.js';

type Jobs = { jobId: string; title: string }[];
export default function ComposedRdfExport({ jobBase, headers, refreshKey, disabled, historyDisabled, onBusyChange, onDirtyChange, onChanged, t }: {
  jobBase: string; headers: Record<string, string>; refreshKey: string; disabled: boolean; historyDisabled?: boolean;
  onBusyChange: (busy: boolean) => void; onDirtyChange: (dirty: boolean) => void; onChanged: () => void; t: TFunction;
}) {
  const identity = useAuthenticatedIdentity(), canRead = !identity || identity.roles.some(role => role === 'data-steward' || role === 'admin');
  const activity = useModelingDraftActivity(onBusyChange), request = useRef<AbortController | null>(null);
  const [jobSnapshot, setJobSnapshot] = useState<{ scope: string; value: Jobs } | null>(null), [selection, setSelection] = useState<string[]>(['']);
  const [acyclic, setAcyclic] = useState(false), [connected, setConnected] = useState(false), [edited, setEdited] = useState(false), [confirmed, setConfirmed] = useState(false);
  const [closedLocalTargets, setClosedLocalTargets] = useState(false);
  const [previewSnapshot, setPreviewSnapshot] = useState<{ scope: string; value: ComposedRdfPreview } | null>(null), [error, setError] = useState<TranslationKey | null>(null), [started, setStarted] = useState(false);
  const [failedJobId, setFailedJobId] = useState<string | null>(null);
  const [feedbackScope, setFeedbackScope] = useState<string | null>(null);
  const [dependencyApplied, setDependencyApplied] = useState(false);
  const [actor, setActor, manualActor] = useActorState(), [rationale, setRationale] = useState(''), [retainConfirmed, setRetainConfirmed] = useState(false);
  const [queuedFeedback, setQueuedFeedback] = useState<{ scope: string; operationId: string } | null>(null), [historyRevision, setHistoryRevision] = useState(0);
  const headersKey = JSON.stringify(headers), identityScope = JSON.stringify([jobBase, headersKey, identity?.principalId, identity?.roles]);
  const scope = JSON.stringify([identityScope, refreshKey, selection, acyclic, connected, closedLocalTargets]);
  const jobs = jobSnapshot?.scope === identityScope ? jobSnapshot.value : null;
  const preview = previewSnapshot?.scope === scope ? previewSnapshot.value : null;
  const setPreview = (value: ComposedRdfPreview | null) => setPreviewSnapshot(value ? { scope, value } : null);
  const currentScope = useRef(scope); currentScope.current = scope;
  const anchor = jobBase.split('/').pop()!, policy = { ...(acyclic ? { acyclic: true as const } : {}), ...(connected ? { connected: true as const } : {}), ...(closedLocalTargets ? { closedLocalTargets: true as const } : {}) };
  let jobIds: string[] | null = null;
  try { jobIds = normalizeComposedRdfJobs(anchor, [anchor, ...selection]); } catch { /* Incomplete choices remain editable. */ }
  const dirty = edited || confirmed || retainConfirmed || manualActor || Boolean(rationale) || activity.busy;
  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  useEffect(() => { setRetainConfirmed(false); }, [actor, rationale]);
  useEffect(() => { setDependencyApplied(false); }, [identityScope, refreshKey]);
  useEffect(() => { if (disabled) { setConfirmed(false); setRetainConfirmed(false); } }, [disabled]);
  useEffect(() => {
    request.current?.abort(); request.current = null; activity.onRequestChange(false); setPreview(null); setConfirmed(false); setRetainConfirmed(false); setError(null); setStarted(false); setFailedJobId(null);
    return () => { request.current?.abort(); request.current = null; activity.onRequestChange(false); };
  }, [scope]);
  const changed = () => { setDependencyApplied(false); setEdited(true); setPreview(null); setConfirmed(false); setRetainConfirmed(false); setError(null); setStarted(false); setFailedJobId(null); setQueuedFeedback(null); };
  const run = async (action: 'jobs' | 'preview' | 'download' | 'retain') => {
    if (disabled || activity.busy || !canRead || request.current || action !== 'jobs' && !jobIds || action === 'download' && (!preview?.report.exportable || !confirmed)) return;
    if (action === 'retain' && (!preview?.report.exportable || !retainConfirmed || !actor.trim() || !rationale.trim())) return;
    if (action !== 'jobs') setDependencyApplied(false);
    const controller = new AbortController(); request.current = controller; activity.onRequestChange(true); setError(null); setStarted(false); setFailedJobId(null); setFeedbackScope(scope); setQueuedFeedback(null);
    const sourceScope = scope, ids = jobIds, shown = preview;
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180_000)]);
      if (action === 'retain') {
        const accepted = await enqueueLocalOperation(jobBase, headers, { kind: 'composed-rdf-retain', actor, rationale, expectedCompositionRevision: shown!.revision,
          composition: { jobIds: ids!, policy } }, identity?.principalId, signal);
        if (signal.aborted || currentScope.current !== sourceScope) return;
        setQueuedFeedback({ scope: identityScope, operationId: accepted.record.operationId }); setHistoryRevision(v => v + 1);
        setEdited(false); setActor(''); setRationale(''); onChanged(); return;
      }
      const response = await fetch(action === 'jobs' ? jobBase.slice(0, jobBase.lastIndexOf('/')) : jobBase + '/composed-rdf/' + action, {
        headers: { ...headers, ...(action !== 'jobs' ? { 'Content-Type': 'application/json' } : {}) }, cache: 'no-store', redirect: 'error', signal,
        ...(action !== 'jobs' ? { method: 'POST', body: JSON.stringify({ jobIds: ids, policy,
          ...(action === 'download' ? { revision: shown!.revision, confirmed: true } : {}) }) } : {})
      });
      if (!response.ok) {
        let retentionLimit = false;
        try {
          const bytes = await readWorkbenchDraftBytes(response, 4096, signal, true);
          const failure: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
          if (failure && typeof failure === 'object' && 'jobId' in failure && isComposedRdfJobId(failure.jobId)
            && !signal.aborted && currentScope.current === sourceScope) setFailedJobId(failure.jobId);
          retentionLimit = !!failure && typeof failure === 'object' && 'error' in failure && failure.error === 'composed-retention-limit';
        } catch { /* Status remains actionable when a proxy/body cannot be decoded. */ }
        await response.body?.cancel().catch(() => undefined);
        throw new Error(retentionLimit ? 'composed.retentionLimit' : response.status === 409 ? 'composed.conflict' : response.status === 413 ? 'composed.limit' : response.status === 401 || response.status === 403 ? 'composed.denied' : 'composed.error');
      }
      if (action === 'download') {
        if (response.headers.get('X-SODPUB-Composition-Revision') !== shown!.revision || response.headers.get('X-SODPUB-Composition-SHA256') !== shown!.nquadsSha256
          || response.headers.get('Content-Length') !== String(shown!.bytes) || response.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/n-quads') {
          await response.body?.cancel().catch(() => undefined); throw new Error();
        }
        const bytes = await readWorkbenchDraftBytes(response, Math.min(shown!.bytes, limits.outputBytes), signal);
        if (bytes.length !== shown!.bytes || await digestArchivalBytes(bytes) !== shown!.nquadsSha256) throw new Error();
        if (signal.aborted || currentScope.current !== sourceScope) return;
        saveArchivalBytes(bytes, `sodpub-composed-${shown!.revision.slice(0, 12)}.nq`, 'application/n-quads'); setStarted(true); setEdited(false);
      } else {
        const bytes = await readWorkbenchDraftBytes(response, action === 'jobs' ? 1024 * 1024 : limits.previewBytes, signal);
        const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
        if (signal.aborted || currentScope.current !== sourceScope) return;
        if (action === 'jobs') {
          if (!Array.isArray(value) || value.length > 2000 || value.some(entry => !entry || !isComposedRdfJobId(entry.jobId) || typeof entry.status !== 'string')) throw new Error();
          setJobSnapshot({ scope: identityScope, value: value.filter(entry => entry.jobId !== anchor && entry.status === 'completed').map(entry => ({ jobId: entry.jobId, title: typeof entry.title === 'string' ? entry.title.slice(0, 200) : entry.jobId })) });
        } else {
          if (!isComposedRdfPreview(value) || value.jobId !== anchor || JSON.stringify(value.jobIds) !== JSON.stringify(ids) || JSON.stringify(value.policy) !== JSON.stringify(policy)) throw new Error();
          setPreview(value);
        }
      }
    } catch (failure) {
      if (!controller.signal.aborted && currentScope.current === sourceScope) {
        setError(failure instanceof Error && ['composed.conflict', 'composed.limit', 'composed.denied', 'composed.retentionLimit', 'composed.retainUnconfirmed', 'operations.conflict', 'operations.pendingExists', 'operations.notReady', 'operations.pendingInvalid'].includes(failure.message) ? failure.message as TranslationKey : action === 'retain' ? 'composed.queueUnconfirmed' : 'composed.error');
        if (action !== 'retain') setPreview(null);
      }
    } finally { if (request.current === controller) { request.current = null; activity.onRequestChange(false); setConfirmed(false); setRetainConfirmed(false); } }
  };
  const observation = () => {
    if (!canRead || !preview || activity.busy) return;
    const bytes = new TextEncoder().encode(JSON.stringify(preview, null, 2) + '\n');
    if (bytes.length > 2 * limits.previewBytes) { setFeedbackScope(scope); setError('composed.limit'); return; }
    saveArchivalBytes(bytes, `sodpub-composed-observation-${preview.revision.slice(0, 12)}.json`, 'application/json');
  };
  return <article id="workflow-destination-composition" className="insightCard publicationEditor" aria-label={t('composed.title')}>
    <h3>{t('composed.title')}</h3><p>{t('composed.scope')}</p><p>{t('composed.retention')}</p>
    {!canRead && <p>{t('composed.denied')}</p>}
    <ComposedRdfDependencies jobBase={jobBase} headers={headers} selected={selection} scopeKey={scope} disabled={disabled || activity.busy || !canRead}
      onBusyChange={activity.onTemplateChange} onApply={ids => { changed(); setSelection(ids.filter(id => id !== anchor)); setDependencyApplied(true); }} t={t} />
    {dependencyApplied && <p role="status">{t('dependency.applied')}</p>}
    <fieldset disabled={disabled || activity.busy || !canRead}>
      <p>{t('composed.anchor')}: <code>{anchor}</code></p>
      <button type="button" className="secondaryAction" onClick={() => void run('jobs')}>{t('composed.loadJobs')}</button>
      {selection.map((value, index) => <div key={index}><label>{t('composed.dataset')} {index + 2}
        <select value={value} onChange={event => { setSelection(values => values.map((item, i) => i === index ? event.target.value : item)); changed(); }}>
          <option value="">—</option>{value && !jobs?.some(job => job.jobId === value) && <option value={value}>{value}</option>}
          {jobs?.map(job => <option key={job.jobId} value={job.jobId} disabled={selection.some((item, i) => i !== index && item === job.jobId)}>{job.title} ({job.jobId})</option>)}
        </select></label>
        <details><summary>{t('composed.directId')}</summary><label>{t('composed.jobId')}<input type="text" maxLength={36} value={value}
          onChange={event => { setSelection(values => values.map((item, i) => i === index ? event.target.value : item)); changed(); }} /></label></details>
      </div>)}
      {selection.length < limits.datasets - 1 && <button type="button" onClick={() => { setSelection(values => [...values, '']); changed(); }}>{t('composed.add')}</button>}
      {selection.length > 1 && <button type="button" onClick={() => { setSelection(values => values.slice(0, -1)); changed(); }}>{t('composed.remove')}</button>}
      {!jobIds && <p>{t('composed.selectionHelp')}</p>}
      <label><input type="checkbox" checked={acyclic} onChange={event => { setAcyclic(event.target.checked); changed(); }} />{t('composed.acyclic')}</label>
      <label><input type="checkbox" checked={connected} onChange={event => { setConnected(event.target.checked); changed(); }} />{t('composed.connected')}</label>
      <label><input type="checkbox" checked={closedLocalTargets} onChange={event => { setClosedLocalTargets(event.target.checked); changed(); }} />{t('composed.closedLocalTargets')}</label>
      <p>{t('composed.closureScope')}</p>
      <p>{t('composed.topologyScope')}</p>
      <button type="button" disabled={!jobIds} onClick={() => void run('preview')}>{t('composed.preview')}</button>
    </fieldset>
    {(dirty || preview) && <button type="button" disabled={activity.busy} onClick={() => { if (!dirty || window.confirm(t('rowModel.discardConfirm'))) { setDependencyApplied(false); setSelection(['']); setAcyclic(false); setConnected(false); setClosedLocalTargets(false); setRetainConfirmed(false); setActor(''); setRationale(''); setEdited(false); setConfirmed(false); setPreview(null); setError(null); setStarted(false); setFailedJobId(null); setQueuedFeedback(null); } }}>{t('composed.discard')}</button>}
    {activity.busy && <p role="status">{t('composed.busy')}</p>}{feedbackScope === scope && error && <p role="alert">{t(error)}</p>}{feedbackScope === scope && started && <p role="status">{t('composed.started')}</p>}
    {feedbackScope === scope && failedJobId && <p>{t('composed.failedJob')}: <code>{failedJobId}</code></p>}
    {queuedFeedback?.scope === identityScope && <p role="status">{t('composed.queueAccepted')}<br /><code>{queuedFeedback.operationId}</code></p>}
    {preview && <>
      <p>{t('composed.observed')}: <time dateTime={preview.observedAt}>{new Date(preview.observedAt).toLocaleString()}</time></p>
      <p role="status">{t(preview.report.exportable ? 'composed.ready' : 'composed.blocked')}</p>
      <p>{t('composed.counts')}: {preview.report.graphs} / {preview.report.statements} / {preview.report.subjects}</p>
      <ul>{preview.components.map(component => <li key={component.jobId}><code>{component.graphIRI}</code> · {component.triples} {t('composed.statements')} · {component.allSubjects} {t('composed.subjects')}<br />{t('composed.componentRevision')}: <code>{component.revision}</code></li>)}</ul>
      <p>{t('composed.validationJobs')}: {preview.validationJobIds.join(', ')}</p>
      <p role="status">{t(!preview.policy.closedLocalTargets ? 'composed.closureOptional' : preview.validationJobIds.every(id => preview.jobIds.includes(id)) ? 'composed.closureComplete' : 'composed.closureMissing')}</p>
      {preview.validationJobIds.some(id => !preview.jobIds.includes(id)) && <p>{t('dependency.previewExternal')}<br />{preview.validationJobIds.filter(id => !preview.jobIds.includes(id)).join(', ')}</p>}
      <p>{t('composed.external')}: {preview.report.externalTargets}</p>
      {!!preview.report.externalTargetExamples.length && <details><summary>{t('composed.examples')}</summary><ul>{preview.report.externalTargetExamples.map(iri => <li key={iri}><code>{iri}</code></li>)}</ul></details>}
      <p>{t('composed.collisions')}: {preview.report.collisions}</p>
      {preview.report.collisionExamples.map(entry => <p key={entry.subjectIRI}><code>{entry.subjectIRI}</code> · {entry.graphIRIs.join(' / ')}</p>)}
      <p>{t('composed.topology')}: {preview.report.topology.cyclicGroups} / {preview.report.topology.groups} / {preview.report.topology.isolatedEntities}</p>
      {!!preview.report.topology.findings.length && <details><summary>{t('composed.cycleExamples')}</summary><ul>{preview.report.topology.findings.map(finding => <li key={finding.statementOrdinal}>{t('composed.statement')} {finding.statementOrdinal} · <code>{finding.graphIRI}</code><br /><code>{finding.sourceIRI}</code> → <code>{finding.targetIRI}</code> · <code>{finding.propertyIRI}</code></li>)}</ul></details>}
      <pre className="jsonPreview">{preview.sample}</pre>
      <p>{t('composed.checksum')}: <code>{preview.nquadsSha256}</code> · {preview.bytes} bytes</p>
      <button type="button" disabled={activity.busy} onClick={observation}>{t('composed.observation')}</button>
      <label><input type="checkbox" disabled={disabled || activity.busy || !preview.report.exportable} checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />{t('composed.confirm')}</label>
      <button type="button" disabled={disabled || activity.busy || !preview.report.exportable || !confirmed} onClick={() => void run('download')}>{t('composed.download')}</button>
      <fieldset disabled={disabled || activity.busy || !preview.report.exportable || !canRead}>
        <legend>{t('composed.retainTitle')}</legend><p>{t('composed.retainScope')}</p>
        <label>{t('instanceRdf.actor')}<ActorInput value={actor} maxLength={200} onChange={event => { setActor(event.target.value); setRetainConfirmed(false); }} /></label>
        <label>{t('operations.reason')}<textarea value={rationale} maxLength={2000} onChange={event => { setRationale(event.target.value); setRetainConfirmed(false); }} /></label>
        <label><input type="checkbox" checked={retainConfirmed} onChange={event => setRetainConfirmed(event.target.checked)} />{t('composed.retainConfirm')}</label>
        <button type="button" disabled={!retainConfirmed || !actor.trim() || !rationale.trim()} onClick={() => void run('retain')}>{t('composed.retain')}</button>
      </fieldset>
    </>}
    <ComposedRdfHistory jobBase={jobBase} headers={headers} scopeKey={JSON.stringify([identityScope, historyRevision])}
      disabled={(historyDisabled ?? disabled) || activity.busy || !canRead} onBusyChange={activity.onExplanationChange} t={t} />
  </article>;
}
