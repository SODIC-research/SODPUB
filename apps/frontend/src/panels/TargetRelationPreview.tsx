import { ActorInput, useActorState } from "../authentication.js";
import { TypeFindings } from './ConditionalClasses.js';
import { TargetResourceSummary, AbsentTargetChildren, AbsentSourceChildren, TargetChildReviewEvidence } from './TargetResourceSummary.js';
import { TargetRelationTransfer } from './TargetRelationTransfer.js';
import { TargetRelationRowExplorer } from './TargetRelationRowExplorer.js';
import type { TargetRelationDraft } from '../../../../packages/core/src/targetRelationTemplate.js';
import type { ReferencePolicy } from '@sodpub/core';
import { normalizeReferencePolicy } from '../../../../packages/core/src/rowRelations.js';
import { sourceChildRelationMethodVersion } from '../../../../packages/core/src/sourceChildRelation.js';
import { targetChildRelationMethodVersion } from '../../../../packages/core/src/nestedResourceTarget.js';
import { SHARED_RESOURCE_RELATION_VERSION } from '../../../../packages/core/src/sharedResourceRelations.js';
import { SHARED_RESOURCE_VIEW_VERSION } from '../../../../packages/core/src/sharedResourceContext.js';
import { ReferenceListSummary, ReferenceItem, invalidReferencePolicy, TargetCardinalityFindings, TargetCoverageFindings, ReferencePolicyControls, ReferencePolicySummary, ReferencePolicyFindings } from './ReferencePolicy.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TFunction } from '../i18n.js';
import type { readTargetRelationOptions, previewTargetRowRelation, readTargetRelationHistory } from '../../../../services/api/src/targetRowRelations.js';
import { isTargetRelationDraftData, type TargetRelationDraftData } from '../../../../packages/core/src/modelingDrafts.js';
import type { readRowSubjectModel } from '../../../../services/api/src/rowSubjectModels.js';
import ServerDraftPanel from './ServerDraftPanel.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';
import { OntologyRelationReasoningEvidence } from './OntologyReasoningEvidence.js';

type Options = Awaited<ReturnType<typeof readTargetRelationOptions>>;
type Report = Awaited<ReturnType<typeof previewTargetRowRelation>>;
type History = Awaited<ReturnType<typeof readTargetRelationHistory>>;
export default function TargetRelationPreview({ jobBase, headers, t, disabled, contextKey, onDirtyChange, onRefresh, onBusyChange }: {
  jobBase: string; headers: Record<string, string>; t: TFunction; disabled: boolean; contextKey: string;
  onDirtyChange: (dirty: boolean) => void; onRefresh: () => void; onBusyChange: (busy: boolean) => void;
}) {
  const checkpoint = useModelingDraftActivity(onBusyChange);
  const [sourceState, setSourceState] = useState<Awaited<ReturnType<typeof readRowSubjectModel>> | null>(null);
  const [inputContext, setInputContext] = useState<string>();
  const [referencePolicy, setReferencePolicy] = useState<ReferencePolicy>({});
  const [policyEdited, setPolicyEdited] = useState(false);
  const [history, setHistory] = useState<History | null>(null), [removal, setRemoval] = useState<History['activeAssignments'][number] | null>(null);
  const [actor, setActor, manualActor] = useActorState(), [rationale, setRationale] = useState(''), [confirmed, setConfirmed] = useState(false);
  const [decision, setDecision] = useState('accepted'), [saved, setSaved] = useState(false);
  const [jobs, setJobs] = useState<Array<{ jobId: string; title: string }> | null>(null), [targetId, setTargetId] = useState('');
  const [options, setOptions] = useState<Options | null>(null), [report, setReport] = useState<Report | null>(null);
  const [targetResourceKey, setTargetResourceKey] = useState('');
  const [targetResources, setTargetResources] = useState<Options['targetResources'] | null>(null), [targetResourcesAvailable, setTargetResourcesAvailable] = useState(true);
  const [sourceResourceKey, setSourceResourceKey] = useState('');
  const [sourceResources, setSourceResources] = useState<Options['sourceResources'] | null>(null), [sourceResourcesAvailable, setSourceResourcesAvailable] = useState(true);
  const [columns, setColumns] = useState<string[]>([]), [property, setProperty] = useState('');
  const [requestBusy, setBusy] = useState(false), [error, setError] = useState<'error' | 'conflict' | null>(null);
  const busy = requestBusy || checkpoint.busy;
  const [templateLoading, setTemplateLoading] = useState(false), [templateImported, setTemplateImported] = useState(false);
  const [mappingEdited, setMappingEdited] = useState(false), draftPending = templateImported || mappingEdited;
  const templateReading = useRef(false), importedPolicySelection = useRef<string | null>(null);
  const onTemplateLoadingChange = useCallback((loading: boolean) => { templateReading.current = loading; setTemplateLoading(loading); checkpoint.onTemplateChange(loading); }, [checkpoint.onTemplateChange]);
  const [explanationBusy, setExplanationBusy] = useState(false), explanationReading = useRef(false);
  const onExplanationBusyChange = useCallback((loading: boolean) => { explanationReading.current = loading; setExplanationBusy(loading); checkpoint.onExplanationChange(loading); }, [checkpoint.onExplanationChange]);
  const request = useRef<AbortController | null>(null), headersKey = JSON.stringify(headers);
  const decisionDirty = !!(manualActor || rationale || confirmed || removal), dirty = decisionDirty || templateLoading;
  useEffect(() => { onDirtyChange(dirty || busy || draftPending || explanationBusy); return () => onDirtyChange(false); }, [dirty, busy, draftPending, explanationBusy, onDirtyChange]);
  const clearDecision = () => { setActor(''); setRationale(''); setConfirmed(false); setRemoval(null); };
  const clearContext = () => { setOptions(null); setReport(null); setColumns([]); setProperty(''); setReferencePolicy({}); setPolicyEdited(false); setError(null); setTemplateImported(false); setMappingEdited(false); importedPolicySelection.current = null; };
  const invalidateContext = () => { setOptions(null); setReport(null); setConfirmed(false); setRemoval(null); importedPolicySelection.current = null; };
  useEffect(() => {
    request.current?.abort(); request.current = null; checkpoint.onRequestChange(false); templateReading.current = false; setTemplateLoading(false); explanationReading.current = false; setExplanationBusy(false); invalidateContext(); setSourceState(null); setHistory(null); setBusy(false);
    return () => { request.current?.abort(); request.current = null; checkpoint.onRequestChange(false); };
  }, [jobBase, headersKey, contextKey]);
  const run = async (action: 'jobs' | 'options' | 'check' | 'history') => {
    if (disabled || confirmed || removal || checkpoint.pending.current || templateReading.current || explanationReading.current || request.current || ((action === 'options' || action === 'check') && !targetId) || (action === 'check' && (!options || !selected || !columns.length || columns.length !== options.target.identifierColumns.length || columns.some(value => value === '') || invalidReferencePolicy(referencePolicy)))) return;
    const controller = new AbortController(); request.current = controller; checkpoint.onRequestChange(true); setBusy(true); setReport(null); setError(null); setSaved(false); setConfirmed(false);
    const post = action === 'options' || action === 'check';
    if (action === 'options') invalidateContext();
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]);
      if (action !== 'check') {
        const sourceResponse = await fetch(jobBase + '/row-subject-model', { signal, headers, cache: 'no-store', redirect: 'error' });
        if (!sourceResponse.ok) throw new Error();
        const source: Awaited<ReturnType<typeof readRowSubjectModel>> = await sourceResponse.json();
        if (source.schemaVersion !== 'sodpub-row-subject-state-1' || !Array.isArray(source.columns) || !/^[a-f0-9]{64}$/.test(source.revision)) throw new Error();
        if (controller.signal.aborted) return;
        setSourceState(source);
        if (draftPending && inputContext && source.revision !== inputContext) { invalidateContext(); setError('conflict'); return; }
        setInputContext(source.revision);
      }
      const response = await fetch(action === 'jobs' ? jobBase.slice(0, jobBase.lastIndexOf('/')) : jobBase + '/target-relations/' + action, {
        signal, redirect: 'error', cache: 'no-store', headers: { ...headers, ...(post ? { 'Content-Type': 'application/json' } : {}) },
        ...(post ? { method: 'POST', body: JSON.stringify({ targetJobId: targetId,
          ...(targetResourceKey ? { targetResourceKey } : {}),
          ...(sourceResourceKey ? { sourceResourceKey } : {}),
          ...(action === 'check' ? { revision: options!.revision, columnIndex: Number(columns[0]), ...(columns.length > 1 ? { columnIndices: columns.map(Number) } : {}), propertyIRI: property, referencePolicy } : {}) }) } : {})
      });
      if (response.status === 409) { if (!controller.signal.aborted) { invalidateContext(); if (targetResourceKey) setTargetResourcesAvailable(false); if (sourceResourceKey) setSourceResourcesAvailable(false); setError('conflict'); } return; }
      if (!response.ok) throw new Error();
      const value = await response.json(); if (controller.signal.aborted) return;
      if (action === 'jobs') {
        if (!Array.isArray(value)) throw new Error();
        setJobs(value.filter(job => job.status === 'completed' && typeof job.jobId === 'string' && /^[a-f0-9-]{36}$/.test(job.jobId) && !jobBase.endsWith('/' + job.jobId)).map(job => ({ jobId: job.jobId, title: typeof job.title === 'string' ? job.title.slice(0, 200) : job.jobId })));
      } else if (action === 'history') {
        if (!['sodpub-target-relation-history-1', 'sodpub-target-relation-history-2'].includes(value.schemaVersion) || !Array.isArray(value.activeAssignments) || !Array.isArray(value.history)) throw new Error();
        if (value.schemaVersion === 'sodpub-target-relation-history-1' && [...value.activeAssignments, ...value.history].some(entry => entry.sourceResourceKey !== undefined || entry.targetResourceKey !== undefined)) throw new Error();
        if (value.schemaVersion === 'sodpub-target-relation-history-2' && (value.supportsChildSources !== true || value.supportsChildTargets !== true)) throw new Error();
        setHistory(value);
      } else if (action === 'options') {
        if (value.schemaVersion !== 'sodpub-target-relation-options-1' || !Array.isArray(value.target?.identifierColumns) || !Array.isArray(value.properties) || !Array.isArray(value.columns)) throw new Error();
        if ((value.target.resource?.key ?? '') !== targetResourceKey || (value.source?.resource?.key ?? '') !== sourceResourceKey) throw new Error();
        setTargetResources(Array.isArray(value.targetResources) ? value.targetResources : []); setTargetResourcesAvailable(value.targetResourcesAvailable !== false);
        setSourceResources(Array.isArray(value.sourceResources) ? value.sourceResources : []); setSourceResourcesAvailable(value.sourceResourcesAvailable !== false);
        if (draftPending && (columns.length || property || policyEdited || templateImported)) importedPolicySelection.current = JSON.stringify([value.revision, targetId, targetResourceKey, sourceResourceKey, columns, property]);
        else setColumns(value.target.identifierColumns.map(() => ''));
        setOptions(value);
      } else {
        const policy = normalizeReferencePolicy(referencePolicy), shared = options!.source.childReview?.identityInterpretation === SHARED_RESOURCE_VIEW_VERSION || options!.target.childReview?.identityInterpretation === SHARED_RESOURCE_VIEW_VERSION;
        const method = value.assessment?.methodVersion;
        const validMethod = shared ? method === SHARED_RESOURCE_RELATION_VERSION : sourceResourceKey ? method === sourceChildRelationMethodVersion(policy)
          : targetResourceKey ? method === targetChildRelationMethodVersion(policy) : Array.from({ length: 11 }, (_, index) => 'sodpub-target-row-relation-check-' + (index + 1)).includes(method);
        const references = columns.map(Number);
        if (value.previewOnly !== true || value.revision !== options!.revision || !validMethod
          || value.assessment.columnIndex !== references[0] || JSON.stringify(value.assessment.columnIndices) !== JSON.stringify(references.length > 1 ? references : undefined)
          || value.assessment.propertyIRI !== property || JSON.stringify(value.assessment.referencePolicy) !== JSON.stringify(policy)
          || (value.assessment.targetResource?.key ?? '') !== targetResourceKey || (value.assessment.sourceResource?.key ?? '') !== sourceResourceKey) throw new Error();
        setReport(value); setDecision(value.assessment.status === 'compatible-within-scope' ? 'accepted' : 'rejected');
      }
    } catch { if (!controller.signal.aborted) { invalidateContext(); setError('error'); } }
    finally { if (request.current === controller) { request.current = null; checkpoint.onRequestChange(false); setBusy(false); } }
  };
  const save = async () => {
    if (disabled || checkpoint.pending.current || templateReading.current || explanationReading.current || request.current || !confirmed || !actor.trim() || !rationale.trim() || (removal ? !history : !report || !options)) return;
    if (!removal && decision === 'accepted' && report!.assessment.status !== 'compatible-within-scope') return;
    const controller = new AbortController(); request.current = controller; checkpoint.onRequestChange(true); setBusy(true); setError(null); setSaved(false);
    const selection = removal ?? report!.assessment;
    try {
      const response = await fetch(jobBase + '/target-relations/review', { method: 'POST', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]), redirect: 'error', cache: 'no-store',
        headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({
          targetJobId: removal?.targetJobId ?? targetId, revision: removal ? history!.revision : options!.revision,
          targetResourceKey: removal ? removal.targetResourceKey : report!.assessment.targetResource?.key,
          sourceResourceKey: removal ? removal.sourceResourceKey : report!.assessment.sourceResource?.key,
          assessmentRevision: removal ? undefined : report!.assessmentRevision, columnIndex: selection.columnIndex,
          columnIndices: selection.columnIndices, propertyIRI: selection.propertyIRI, referencePolicy: selection.referencePolicy, action: removal ? 'removed' : decision,
          actor: actor.trim(), rationale: rationale.trim(), confirmed }) });
      if (controller.signal.aborted) return;
      if (response.status === 409) { invalidateContext(); setHistory(null); setRemoval(null); setError('conflict'); return; }
      if (!response.ok) throw new Error();
      clearContext(); clearDecision(); setHistory(null); setSaved(true); onRefresh();
    } catch { if (!controller.signal.aborted) { invalidateContext(); setHistory(null); setRemoval(null); setError('error'); } }
    finally { if (request.current === controller) { request.current = null; checkpoint.onRequestChange(false); setBusy(false); setConfirmed(false); } }
  };
  const referenceLabel = (entry: { columnIndex: number; columnIndices?: number[] }) => (entry.columnIndices ?? [entry.columnIndex]).map(i => i + 1).join(' / ');
  const active = !columns.length || columns.some(value => value === '') ? undefined : options?.activeAssignments.find(entry => JSON.stringify(entry.columnIndices ?? [entry.columnIndex]) === JSON.stringify(columns.map(Number)) && entry.propertyIRI === property);
  const activePolicyKey = JSON.stringify(active?.referencePolicy ?? {});
  const policySelectionKey = JSON.stringify([options?.revision ?? '', targetId, targetResourceKey, sourceResourceKey, columns, property]);
  useEffect(() => {
    if (!options) return;
    if (importedPolicySelection.current === policySelectionKey) { importedPolicySelection.current = null; return; }
    if (policyEdited) return;
    importedPolicySelection.current = null; setReferencePolicy(JSON.parse(activePolicyKey));
  }, [activePolicyKey, policySelectionKey]);
  const selected = options?.properties.find(p => p.iri === property);
  const templateDraft: TargetRelationDraft | null = options && property && columns.length === options.target.identifierColumns.length && columns.every(value => value !== '') && !invalidReferencePolicy(referencePolicy)
    ? { columnIndex: Number(columns[0]), ...(columns.length > 1 ? { columnIndices: columns.map(Number) } : {}), propertyIRI: property, referencePolicy, ...(targetResourceKey ? { targetResourceKey } : {}), ...(sourceResourceKey ? { sourceResourceKey } : {}) } : null;
  return <section aria-label={t('targetRelation.heading')}>
    <h4>{t('targetRelation.heading')}</h4><p>{t('targetRelation.scope')}</p>
    <ServerDraftPanel<TargetRelationDraftData> templateContext={sourceState ? {columns:sourceState.columns.map(c=>c.name)} : undefined} jobBase={jobBase} kind="target-relation" headers={headers} t={t}
      data={{ targetJobId: targetId, sourceResourceKey, targetResourceKey, columns, property, referencePolicy, actor, rationale }}
      contextRevision={sourceState?.revision} inputContextRevision={inputContext}
      validate={(value): value is TargetRelationDraftData => isTargetRelationDraftData(value, sourceState?.columns.length ?? 0) && !jobBase.endsWith('/' + value.targetJobId)}
      canEdit={Boolean(sourceState?.current?.model.valid && !sourceState.stale && (!inputContext || sourceState.revision === inputContext))}
      disabled={disabled || requestBusy || templateLoading || explanationBusy} onBusyChange={checkpoint.onChange}
      onRestore={value => {
        setTargetId(value.targetJobId); setSourceResourceKey(value.sourceResourceKey); setTargetResourceKey(value.targetResourceKey);
        setColumns(value.columns); setProperty(value.property); setReferencePolicy(value.referencePolicy); setPolicyEdited(true); setActor(value.actor); setRationale(value.rationale);
        invalidateContext(); setHistory(null); setSourceResources(null); setTargetResources(null); setDecision('accepted'); setSaved(false); setError(null); setTemplateImported(false); setMappingEdited(true);
      }} />
    <button type="button" disabled={disabled || busy || confirmed || !!removal || templateLoading || explanationBusy} onClick={() => void run('jobs')}>{t('targetRelation.loadJobs')}</button>
    <button type="button" disabled={disabled || busy || confirmed || !!removal || templateLoading || explanationBusy} onClick={() => void run('history')}>{t('targetRelation.loadHistory')}</button>
    {(dirty || draftPending) && <button type="button" disabled={busy || templateLoading || explanationBusy} onClick={() => { if (window.confirm(t('rowModel.discardConfirm'))) { clearDecision(); clearContext(); setInputContext(sourceState?.revision); } }}>{t('rowModel.discard')}</button>}
    {disabled && <p>{t('relation.disabled')}</p>}
    {draftPending && !options && <p role="status">{t('serverDraft.unboundTarget')} <code>{targetId || '—'} / {sourceResourceKey || '—'} → {targetResourceKey || '—'}</code> · {columns.map(value => value === '' ? '—' : Number(value) + 1).join(' / ')} · <code>{property || '—'}</code></p>}
    {jobs && (!disabled || busy) && <fieldset disabled={busy || confirmed || !!removal || templateLoading || explanationBusy}>
      {!jobs.length && <p>{t('targetRelation.noJobs')}</p>}
      <label>{t('targetRelation.target')}<select value={targetId} onChange={e => { setTargetId(e.target.value); setTargetResourceKey(''); setTargetResources(null); setTargetResourcesAvailable(true); invalidateContext(); setMappingEdited(true); }}><option value="">—</option>{targetId && !jobs.some(job => job.jobId === targetId) && <option value={targetId}>{targetId}</option>}{jobs.map(job => <option key={job.jobId} value={job.jobId}>{job.title} ({job.jobId})</option>)}</select></label>
      {(sourceResources || sourceResourceKey) && <><label>{t('sourceChild.choose')}<select value={sourceResourceKey} onChange={event => { setSourceResourceKey(event.target.value); invalidateContext(); setMappingEdited(true); }}>
        <option value="">{t('sourceChild.primary')}</option>{sourceResourceKey && !sourceResources?.some(resource => resource.key === sourceResourceKey) && <option value={sourceResourceKey}>{sourceResourceKey}</option>}{sourceResources?.map(resource => <option key={resource.key} value={resource.key} disabled={!sourceResourcesAvailable || !resource.selectable}>{resource.key}: {resource.classIRI}{resource.stale ? ' *' : ''}</option>)}
      </select></label><p>{t('sourceChild.help')}</p>
        {(!sourceResourcesAvailable || sourceResources?.some(resource => !resource.selectable)) && <p role="status">{t('sourceChild.unavailable')}</p>}
      </>}
      {(targetResources || targetResourceKey) && <><label>{t('targetChild.choose')}<select value={targetResourceKey} onChange={event => { setTargetResourceKey(event.target.value); invalidateContext(); setMappingEdited(true); }}>
        <option value="">{t('targetChild.primary')}</option>{targetResourceKey && !targetResources?.some(resource => resource.key === targetResourceKey) && <option value={targetResourceKey}>{targetResourceKey}</option>}{targetResources?.map(resource => <option key={resource.key} value={resource.key} disabled={!targetResourcesAvailable || !resource.selectable}>{resource.key}: {resource.classIRI}{resource.stale ? ' *' : ''}</option>)}
      </select></label><p>{t('targetChild.help')}</p>
        {(!targetResourcesAvailable || targetResources?.some(resource => !resource.selectable)) && <p role="status">{t('targetChild.unavailable')}</p>}
        {targetResourceKey && targetResources?.find(resource => resource.key === targetResourceKey)?.stableParentBinding === false && <p>{t('targetChild.legacy')}</p>}
      </>}
      <button type="button" disabled={!targetId} onClick={() => void run('options')}>{t('serverDraft.resumeTarget')}</button>
    </fieldset>}
    {!jobs && targetId && !options && <button type="button" disabled={disabled || busy || confirmed || !!removal || templateLoading || explanationBusy} onClick={() => void run('options')}>{t('serverDraft.resumeTarget')}</button>}
    {options && (!disabled || busy || templateLoading || explanationBusy) && <fieldset disabled={busy || confirmed || !!removal || templateLoading || explanationBusy}>
      <p>{t('targetRelation.sourceClass')}: <code>{options.source.classIRIs.join(' + ')}</code> · <code>{options.source.iriPrefix}</code></p>
      <TargetResourceSummary resource={options.source.resource} t={t} role="source" />
      <TargetChildReviewEvidence review={options.source.childReview} t={t} role="source" />
      <p>{t('targetRelation.targetClass')}: <code>{options.target.classIRIs.join(' + ')}</code> · <code>{options.target.iriPrefix}</code></p>
      <TargetResourceSummary resource={options.target.resource} t={t} />
      <TargetChildReviewEvidence review={options.target.childReview} t={t} />
      <TargetRelationTransfer draft={templateDraft} context={{ sourceColumns: options.columns.map(column => column.name), targetIdentifierColumns: options.target.identifierColumns,
        targetClassIRIs: options.target.classIRIs, targetPrefix: options.target.iriPrefix, ...(options.target.resource ? { targetResourceKey: options.target.resource.key } : {}),
        ...(options.source.resource ? { sourceModel: { identifierColumns: options.source.identifierColumns ?? [], classIRIs: options.source.classIRIs, iriPrefix: options.source.iriPrefix, resourceKey: options.source.resource.key } } : {}) }}
        revision={options.revision} propertyIRIs={options.properties.map(property => property.iri)} disabled={(disabled && !templateLoading) || requestBusy || checkpoint.pending.current || decisionDirty || explanationBusy}
        onChoose={draft => { const nextColumns = (draft.columnIndices ?? [draft.columnIndex]).map(String);
          importedPolicySelection.current = JSON.stringify([options.revision, targetId, targetResourceKey, sourceResourceKey, nextColumns, draft.propertyIRI]);
          setColumns(nextColumns); setProperty(draft.propertyIRI); setReferencePolicy(draft.referencePolicy ?? {}); setPolicyEdited(true); setReport(null); clearDecision(); setError(null); setSaved(false); setTemplateImported(true);
        }} onLoadingChange={onTemplateLoadingChange} t={t} />
      {templateImported && <p role="status">{t('targetChild.transferImported')}</p>}
      {mappingEdited && !templateImported && <p role="status">{t('sourceChild.manualPending')}</p>}
      <p>{t('targetRelation.order')}</p>
      {columns.map((value, index) => <label key={index}>{t('relation.component')} {index + 1} → {options.target.identifierColumns[index]?.name ?? '—'}
        <select value={value} onChange={e => { setColumns(items => items.map((item, i) => i === index ? e.target.value : item)); setReport(null); setError(null); setMappingEdited(true); }}><option value="">—</option>{options.columns.map(c => <option key={c.columnIndex} value={c.columnIndex} disabled={columns.some((item, i) => i !== index && item === String(c.columnIndex))}>{c.columnIndex + 1}: {c.name}</option>)}</select>
      </label>)}
      {!options.properties.length && <p>{t('relation.empty')}</p>}
      <label>{t('relation.property')}<select value={property} onChange={e => { setProperty(e.target.value); setReport(null); setError(null); setMappingEdited(true); }}><option value="">—</option>{property && !selected && <option value={property}>{property}</option>}{options.properties.map(p => <option key={p.iri} value={p.iri}>{p.iri}</option>)}</select></label>
      <ReferencePolicyControls allowAcyclic={false} value={referencePolicy} onChange={value => { setReferencePolicy(value); setPolicyEdited(true); setReport(null); setConfirmed(false); setError(null); setMappingEdited(true); }} t={t} />
      {policyEdited && <button type="button" onClick={() => { if (window.confirm(t('rowModel.discardConfirm'))) { setReferencePolicy(active?.referencePolicy ?? {}); setPolicyEdited(false); setReport(null); setConfirmed(false); setMappingEdited(true); } }}>{t('serverDraft.activeRules')}</button>}
      {selected && <p>Domain: {selected.domains.map(v => v.value).join(', ') || '—'}<br />Range: {selected.ranges.map(v => v.value).join(', ') || '—'}</p>}
      {(columns.length !== options.target.identifierColumns.length || property && !selected) && <p role="status">{t('serverDraft.tupleMismatch')}</p>}
      {columns.length !== options.target.identifierColumns.length && <button type="button" onClick={() => { if (window.confirm(t('rowModel.discardConfirm'))) { setColumns(options.target.identifierColumns.map((_, i) => columns[i] ?? '')); setReport(null); setConfirmed(false); setMappingEdited(true); } }}>{t('serverDraft.resizeTuple')}</button>}
      <button type="button" disabled={!selected || !columns.length || columns.length !== options.target.identifierColumns.length || columns.some(value => value === '') || invalidReferencePolicy(referencePolicy)} onClick={() => void run('check')}>{t('targetRelation.check')}</button>
    </fieldset>}
    {busy && <p role="status">{t('relation.busy')}</p>}
    {error && <p role="alert">{t(`targetRelation.${error}`)}</p>}
    {saved && <p role="status">{t('relation.saved')}</p>}
    {report && (!disabled || explanationBusy) && <div>
      <p role="status">{t(`relation.status.${report.assessment.status}`)}</p>
      <OntologyRelationReasoningEvidence reasoning={report.assessment.ontologyReasoning} proofs={report.assessment.classProofs} t={t} />
      <TargetResourceSummary resource={report.assessment.sourceResource} t={t} role="source" />
      <AbsentSourceChildren report={report.assessment} t={t} />
      <TargetResourceSummary resource={report.assessment.targetResource} t={t} />
      <AbsentTargetChildren report={report.assessment.absentChildTargets} t={t} />
      {(report.assessment.targetResource || report.assessment.sourceResource) && <TargetRelationRowExplorer jobBase={jobBase} headers={headers} preview={report} disabled={(disabled && !explanationBusy) || requestBusy || checkpoint.pending.current || templateLoading || confirmed || !!removal} onBusyChange={onExplanationBusyChange}
        onConflict={() => { invalidateContext(); if (targetResourceKey) setTargetResourcesAvailable(false); if (sourceResourceKey) setSourceResourcesAvailable(false); setError('conflict'); }} t={t} />}
      <p>{t('relation.snapshot')}</p><p><ReferencePolicySummary policy={report.assessment.referencePolicy} t={t} /></p>
      {report.assessment.typeFindings && <p>{t('rowModel.conditionalChecks')}</p>}
      <TypeFindings findings={report.assessment.typeFindings} counts={report.assessment.typeMismatchCounts} t={t} />
      <TargetCoverageFindings coverage={report.assessment.targetCoverage} t={t} />
      <TargetCardinalityFindings report={report.assessment.targetCardinality} t={t} />
      <ReferencePolicyFindings findings={report.assessment.constraintFindings} violations={report.assessment.constraintViolations} t={t} />
      <ul>{Object.entries(report.assessment.counts).map(([name, count]) => <li key={name}>{t(`relation.count.${name}` as Parameters<TFunction>[0])}: {count}</li>)}</ul>
      <ReferenceListSummary report={report.assessment.referenceLists} t={t} />
      <p>{t('targetRelation.overlap')}: {report.assessment.overlappingSubjects}</p>
      <ul>{report.assessment.reasons.map(reason => <li key={reason}>{t(`relation.reason.${reason}` as Parameters<TFunction>[0])}</li>)}</ul>
      {!!report.assessment.examples.length && <table><caption>{t('relation.examples')}</caption><thead><tr><th>{t('relation.from')}</th><th>{t('relation.to')}</th></tr></thead><tbody>{report.assessment.examples.map((e, i) => <tr key={i}><td>{e.row}<ReferenceItem index={e.referenceIndex} t={t} />: <code>{e.sourceIRI}</code></td><td>{e.targetRow}: <code>{e.targetIRI}</code></td></tr>)}</tbody></table>}
      {!!report.assessment.findings.length && <table><caption>{t('relation.findings')}</caption><thead><tr><th>{t('rowModel.row')}</th><th>{t('relation.value')}</th><th>{t('relation.reason')}</th></tr></thead><tbody>{report.assessment.findings.map((f, i) => <tr key={i}><td>{f.row}<ReferenceItem index={f.referenceIndex} t={t} /></td><td><code>{f.value}</code></td><td>{t(`relation.finding.${f.reason}`)}</td></tr>)}</tbody></table>}
    </div>}
    {history && !disabled && <>
      <h5>{t('relation.active')}</h5><p>{t('targetRelation.retained')}</p>
      {history.activeAssignments.map(entry => <div key={JSON.stringify([entry.targetJobId, entry.targetResourceKey ?? null, entry.sourceResourceKey ?? null, referenceLabel(entry)])}>
        <p>{referenceLabel(entry)}: <code>{entry.propertyIRI}</code> → {entry.targetJobId} · <code>{entry.targetClassIRIs.join(' + ')}</code> · <code>{entry.targetPrefix}</code> · <ReferencePolicySummary policy={entry.referencePolicy} t={t} /></p>
        <p>{t('sourceChild.fromModel')}: {entry.sourceResourceKey ?? t('sourceChild.primary')}</p>
        <TargetResourceSummary resource={entry.sourceResource} t={t} role="source" />
        <TargetChildReviewEvidence review={entry.sourceChildReview} t={t} role="source" />
        <TargetResourceSummary resource={entry.targetResource} t={t} />
        <TargetChildReviewEvidence review={entry.targetChildReview} t={t} />
        <details><summary>{t('targetRelation.snapshot')}</summary><p>{t('sourceChild.fromModel')} SHA-256: <code>{entry.sourceSnapshot}</code><br />{t('sourceChild.toModel')} SHA-256: <code>{entry.targetSnapshot}</code></p><p>{entry.timestamp} · {entry.actor} · {entry.rationale} · <ReferencePolicySummary policy={entry.referencePolicy} t={t} /></p></details>
        <button type="button" disabled={busy || dirty || draftPending || explanationBusy} onClick={() => { setRemoval(entry); setReport(null); setConfirmed(false); setSaved(false); }}>{t('relation.remove')}</button>
      </div>)}
      <details><summary>{t('relation.history')} ({history.historyCount})</summary>{history.history.map((entry, i) => <p key={i}>{entry.timestamp} · {entry.actor} · {t('sourceChild.fromModel')}: {entry.sourceResourceKey ?? t('sourceChild.primary')} → {entry.targetJobId}{entry.targetResourceKey && <> / {entry.targetResourceKey}</>} · {referenceLabel(entry)} · <code>{entry.propertyIRI}</code> · {t(`propertyReview.${entry.action}`)} · {entry.rationale} · <ReferencePolicySummary policy={entry.referencePolicy} t={t} /></p>)}</details>
    </>}
    {(options || removal || draftPending) && (!disabled || busy) && <fieldset disabled={busy || explanationBusy || templateLoading}>
      <label>{t('relation.actor')}<ActorInput maxLength={200} value={actor} onChange={e => { setActor(e.target.value); setConfirmed(false); }} /></label>
      <label>{t('relation.rationale')}<textarea maxLength={2000} value={rationale} onChange={e => { setRationale(e.target.value); setConfirmed(false); }} /></label>
    </fieldset>}
    {(report || removal) && !disabled && <fieldset disabled={busy || explanationBusy}>
      {removal ? <p>{t('relation.removing')}: {removal.sourceResourceKey ?? t('sourceChild.primary')} → {removal.targetJobId}{removal.targetResourceKey && <> / {removal.targetResourceKey}</>} · {referenceLabel(removal)} · <code>{removal.propertyIRI}</code> · <ReferencePolicySummary policy={removal.referencePolicy} t={t} /></p>
        : <label>{t('relation.action')}<select value={decision} onChange={e => { setDecision(e.target.value); setConfirmed(false); }}>
          <option value="accepted" disabled={report!.assessment.status !== 'compatible-within-scope'}>{t('propertyReview.accepted')}</option>
          <option value="rejected">{t('propertyReview.rejected')}</option>
        </select></label>}
      <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{t('targetRelation.confirm')}</label>
      <button type="button" disabled={!confirmed || !actor.trim() || !rationale.trim() || (!removal && decision === 'accepted' && report!.assessment.status !== 'compatible-within-scope')} onClick={() => void save()}>{t('relation.save')}</button>
    </fieldset>}
  </section>;
}
