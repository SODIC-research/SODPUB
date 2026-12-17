import { ActorInput, useActorState } from "../authentication.js";
import { useEffect, useMemo, useRef, useState } from 'react';
import { normalizeNestedRelationDefinition, nestedRelationMethodVersion, type NestedRelationDefinition } from '../../../../packages/core/src/nestedRelationDefinition.js';
import { SHARED_NESTED_RELATION_VERSION } from '../../../../packages/core/src/sharedResourceRelations.js';
import { SHARED_RESOURCE_VIEW_VERSION } from '../../../../packages/core/src/sharedResourceContext.js';
import type { readNestedRelationOptions, previewNestedRelation } from '../../../../services/api/src/nestedRelations.js';
import { ReferencePolicyControls, ReferencePolicySummary, ReferencePolicyFindings, ReferenceCycleFindings, TargetCoverageFindings, TargetCardinalityFindings, ReferenceListSummary, ReferenceItem } from './ReferencePolicy.js';
import { ClassRuleDescription, TypeFindings } from './ConditionalClasses.js';
import { NestedRelationTransfer } from './NestedRelationTransfer.js';
import type { TFunction } from '../i18n.js';
import { isChildRelationDraftData, type ChildRelationDraftData } from '../../../../packages/core/src/modelingDrafts.js';
import ServerDraftPanel from './ServerDraftPanel.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';
import { OntologyRelationReasoningEvidence } from './OntologyReasoningEvidence.js';

type Options = Awaited<ReturnType<typeof readNestedRelationOptions>>;
type Preview = Awaited<ReturnType<typeof previewNestedRelation>>;
const empty = (): NestedRelationDefinition => ({ key: '', sourceKey: '', propertyIRI: '', reference: { mode: 'same-row' } });
const primarySourceOption = '@primary';
export function NestedRelationSummary({ definition, t }: { definition: NestedRelationDefinition; t: TFunction }) {
  return <div><p><strong>{definition.key}</strong>: {definition.sourceKey ?? t('nested.hierarchy.primary')} → {definition.targetKey ?? t('nested.hierarchy.primary')}<br /><code>{definition.propertyIRI}</code></p>
    <p>{t(definition.reference.mode === 'same-row' ? 'nr.sameRow' : 'nr.columns')}{definition.reference.mode === 'columns' && <>: {definition.reference.columnIndices.map(index => index + 1).join(' / ')}</>}</p><ReferencePolicySummary policy={definition.referencePolicy} t={t} />
  </div>;
}
function ModelClasses({ model, label, t }: { model: Preview['assessment']['sourceModel']; label: 'nr.sourceClass' | 'nr.targetClass'; t: TFunction }) {
  return <div><p>{t(label)}: <code>{[model.definition.classIRI, ...(model.definition.additionalClassIRIs ?? [])].join(' + ')}</code></p>
    {!!model.definition.conditionalClasses?.length && <details><summary>{t('nr.conditionalClasses')}</summary>{model.definition.conditionalClasses.map((rule, index) => <p key={index}><ClassRuleDescription rule={rule} t={t} /> → <code>{rule.classIRI}</code></p>)}</details>}
  </div>;
}
export function NestedRelationAssessment({ report, t }: { report: Omit<Preview['assessment'], 'conflictingKeys'> & { conflictingKeys?: string[] }; t: TFunction }) {
  return <div><p role="status">{t(`relation.status.${report.status}`)}</p><NestedRelationSummary definition={report.definition} t={t} />
    <p>{t('nr.sourceRows')}: {report.sourceRows} / {report.rowCount} · {t('nr.targetRows')}: {report.targetRows}<br />{t('nr.resolved')}: {report.counts.resolved} · {t('nr.empty')}: {report.counts.empty} · {t('nr.unresolved')}: {report.counts.unresolved}</p>
    {report.sourceEntities !== undefined && <p>{t('nr.source')}: {report.sourceEntities} · {t('nr.target')}: {report.targetEntities} · {t('nested.own.entities')}</p>}
    {report.sourceOccurrenceScope && <p>{t('nested.own.requiredUnit')}</p>}
    {!!report.sameRowAbsentTargets?.occurrences && <p role="alert">{t('nested.own.sameRowAbsent')} · {report.sameRowAbsentTargets.occurrences}: {report.sameRowAbsentTargets.findings.map(entry => entry.row).join(', ')}</p>}
    <ReferenceListSummary report={report.referenceLists} t={t} />
    <p>{t('nr.domain')}: {t(report.domain !== 'unproven' ? 'nested.yes' : 'nested.no')} · {t('nr.range')}: {t(report.range !== 'unproven' ? 'nested.yes' : 'nested.no')}</p>
    <OntologyRelationReasoningEvidence reasoning={report.ontologyReasoning} proofs={report.classProofs} t={t} />
    <ModelClasses model={report.sourceModel} label="nr.sourceClass" t={t} /><ModelClasses model={report.targetModel} label="nr.targetClass" t={t} />
    <p>{t('nr.typesHelp')}</p>
    {!!report.conflictingKeys?.length && <p role="alert">{t('nr.conflicting')}: {report.conflictingKeys.join(', ')}</p>}
    {!!report.absentSourceReferences && <div role="alert"><p>{t('nr.absentBlocked')}: {report.absentSourceReferences}</p><ul>{report.absentSourceFindings.map(entry => <li key={entry.row}>{t('rowModel.row')} {entry.row}: {entry.nonemptyColumnIndices.map(index => index + 1).join(', ')}</li>)}</ul></div>}
    <ul>{report.reasons.map(reason => <li key={reason}>{reason === 'absent-source-with-reference' ? t('nr.absentBlocked') : reason === 'same-row-target-child-absent' ? t('nested.own.sameRowAbsent') : t(`relation.reason.${reason}` as Parameters<TFunction>[0])}</li>)}</ul>
    <ul>{report.findings.map((entry, i) => <li key={i}>{t('rowModel.row')} {entry.row}<ReferenceItem index={entry.referenceIndex} t={t} />: {t(`relation.finding.${entry.reason}`)} · <code>{JSON.stringify(entry.value)}</code></li>)}</ul>
    <TypeFindings findings={report.typeFindings} counts={report.typeMismatchCounts} t={t} />
    <ReferencePolicyFindings findings={report.constraintFindings} violations={report.constraintViolations} t={t} />
    <ReferenceCycleFindings findings={report.cycleFindings} violations={report.constraintViolations} t={t} />
    <TargetCoverageFindings coverage={report.targetCoverage} t={t} /><TargetCardinalityFindings report={report.targetCardinality} t={t} />
    <table><caption>{t('nr.examples')}</caption><thead><tr><th>{t('rowModel.row')}</th><th>{t('nr.targetRow')}</th><th>{t('nr.sourceIRI')}</th><th>{t('nr.targetIRI')}</th></tr></thead><tbody>{report.examples.map((entry, i) => <tr key={i}><td>{entry.row}<ReferenceItem index={entry.referenceIndex} t={t} /></td><td>{entry.targetRow}</td><td><code>{entry.sourceIRI}</code></td><td><code>{entry.targetIRI}</code></td></tr>)}</tbody></table>
  </div>;
}
export default function NestedRelationEditor({ jobBase, headers, t, disabled, contextKey, onDirtyChange, onRefresh, onBusyChange }: {
  jobBase: string; headers: Record<string, string>; t: TFunction; disabled: boolean; contextKey: string; onDirtyChange: (dirty: boolean) => void; onRefresh: () => void; onBusyChange: (busy: boolean) => void;
}) {
  const checkpoint = useModelingDraftActivity(onBusyChange);
  const [draftContext, setDraftContext] = useState<string>();
  const [options, setOptions] = useState<Options | null>(null), [preview, setPreview] = useState<Preview | null>(null);
  const [definition, setDefinition] = useState<NestedRelationDefinition>(empty), [editingKey, setEditingKey] = useState(''), [removalKey, setRemovalKey] = useState('');
  const [edited, setEdited] = useState(false), [actor, setActor, manualActor] = useActorState(), [rationale, setRationale] = useState(''), [confirmed, setConfirmed] = useState(false), [requestBusy, setBusy] = useState(false), [templateLoading, setTemplateLoading] = useState(false);
  const busy = requestBusy || checkpoint.busy;
  const [action, setAction] = useState<'accepted' | 'rejected'>('accepted'), [message, setMessage] = useState<'error' | 'conflict' | 'saved' | 'imported' | null>(null);
  const request = useRef<AbortController | null>(null), headersKey = JSON.stringify(headers), dirty = !!(edited || manualActor || rationale || confirmed || removalKey || busy || templateLoading);
  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  useEffect(() => {
    request.current?.abort(); request.current = null; setOptions(null); setPreview(null); setDefinition(empty()); setEditingKey(''); setRemovalKey(''); setEdited(false); setActor(''); setRationale(''); setConfirmed(false); setBusy(false); setTemplateLoading(false); setDraftContext(undefined);
    return () => { request.current?.abort(); request.current = null; };
  }, [jobBase, headersKey]);
  useEffect(() => {
    request.current?.abort(); request.current = null; setOptions(null); setPreview(null); setConfirmed(false); setBusy(false); setTemplateLoading(false);
  }, [contextKey]);
  useEffect(() => { if (disabled && !request.current && !checkpoint.pending.current) { setPreview(null); setConfirmed(false); } }, [disabled]);
  useEffect(() => { setMessage(null); }, [jobBase, headersKey]);
  const columns = options?.context?.columns.length;
  const rootIdentifiers = options?.context ? options.context.rootDefinition.columnIndices ?? [options.context.rootDefinition.columnIndex] : [];
  const identifierOptions = Object.fromEntries([['', rootIdentifiers], ...(options?.context?.models ?? []).map(model => [model.key, model.identity?.columnIndices ?? rootIdentifiers])]) as Record<string, number[]>;
  const identifiers = identifierOptions[definition.targetKey ?? ''] ?? rootIdentifiers, identifierCount = identifiers.length;
  const canonical = useMemo(() => { try { return columns === undefined ? null : normalizeNestedRelationDefinition(definition, columns, identifierCount); } catch { return null; } }, [definition, columns, identifierCount]);
  const properties = (options?.context?.properties ?? []).filter(entry => entry.types.includes('http://www.w3.org/2002/07/owl#ObjectProperty') && !entry.types.some(type => ['http://www.w3.org/2002/07/owl#DatatypeProperty', 'http://www.w3.org/2002/07/owl#AnnotationProperty'].includes(type)));
  const models = options?.context?.models ?? [];
  const unavailable = !!definition.sourceKey && !models.some(entry => entry.key === definition.sourceKey) || !!definition.targetKey && !models.some(entry => entry.key === definition.targetKey) || !!definition.propertyIRI && !properties.some(entry => entry.iri === definition.propertyIRI);
  const change = (next: NestedRelationDefinition) => { setDefinition(next); setEdited(true); setPreview(null); setConfirmed(false); setMessage(null); };
  const choose = (key: string) => { setEditingKey(key); setDefinition(options?.active.find(entry => entry.definition.key === key)?.definition ?? empty()); setEdited(false); setRemovalKey(''); setActor(''); setRationale(''); setConfirmed(false); setPreview(null); setMessage(null); };
  const run = async (operation: 'options' | 'preview' | 'review') => {
    if (disabled || templateLoading || checkpoint.pending.current || request.current || operation === 'options' && dirty || operation === 'preview' && (!canonical || unavailable || !options?.revision || removalKey)
      || operation === 'review' && (!options || (!preview && !removalKey) || !confirmed || !actor.trim() || !rationale.trim() || (!removalKey && action === 'accepted' && preview?.assessment.status !== 'compatible-within-scope'))) return;
    const controller = new AbortController(); request.current = controller; setBusy(true); onBusyChange(true); setMessage(null);
    try {
      const body = operation === 'preview' ? { revision: options!.revision, definition: canonical } : operation === 'review' ? {
        ...(removalKey ? { revision: options!.historyRevision, key: removalKey, action: 'removed' } : { revision: preview!.revision, definition: preview!.assessment.definition, assessmentRevision: preview!.assessmentRevision, action }), actor: actor.trim(), rationale: rationale.trim(), confirmed } : undefined;
      const response = await fetch(jobBase + '/nested-relations/' + operation, { cache: 'no-store', redirect: 'error', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]), headers: { ...headers, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}) });
      if (response.status === 409) { if (!controller.signal.aborted) { setPreview(null); setMessage('conflict'); } return; }
      if (!response.ok) throw new Error(); const value = await response.json(); if (controller.signal.aborted) return;
      if (operation === 'options') { if (value.schemaVersion !== 'sodpub-nested-relation-options-1' || !Array.isArray(value.active) || !Array.isArray(value.history) || value.active.length > 8) throw new Error(); setOptions(value); setDraftContext(value.revision ?? undefined); choose(''); }
      else if (operation === 'preview') {
        const checked = normalizeNestedRelationDefinition(value.assessment?.definition, columns!, identifierCount);
        const expectedMethod = options!.context!.source.identityInterpretation === SHARED_RESOURCE_VIEW_VERSION ? SHARED_NESTED_RELATION_VERSION : nestedRelationMethodVersion(checked);
        if (value.revision !== options!.revision || JSON.stringify(checked) !== JSON.stringify(canonical) || value.assessment?.methodVersion !== expectedMethod || !Array.isArray(value.assessment.examples)) throw new Error();
        setPreview(value); setConfirmed(false); setAction(value.assessment.status === 'compatible-within-scope' || options?.active.some(entry => entry.definition.key === value.assessment.definition.key) ? 'accepted' : 'rejected');
      }
      else { if (value.saved !== true) throw new Error(); setOptions(null); setPreview(null); setEdited(false); setActor(''); setRationale(''); setConfirmed(false); setRemovalKey(''); setDefinition(empty()); setEditingKey(''); setMessage('saved'); onRefresh(); }
    } catch { if (!controller.signal.aborted) { setMessage('error'); setPreview(null); } }
    finally { onBusyChange(false); if (request.current === controller) { request.current = null; setBusy(false); } }
  };
  return <section className="publicationEditor" aria-label={t('nr.heading')}><h4>{t('nr.heading')}</h4><p>{t('nr.scope')}</p>
    <ServerDraftPanel<ChildRelationDraftData> templateContext={options?.context ? {columns:options.context.columns.map(c=>c.name)} : undefined} jobBase={jobBase} kind="child-relation" contextRevision={options?.revision ?? undefined} inputContextRevision={draftContext}
      data={{ definition, editingKey, actor, rationale }} validate={(value): value is ChildRelationDraftData => isChildRelationDraftData(value, columns ?? 0)
        && (!value.editingKey || Boolean(options?.active.some(entry => entry.definition.key === value.editingKey)))}
      onRestore={value => { setDefinition(value.definition); setEditingKey(value.editingKey); setActor(value.actor); setRationale(value.rationale);
        setEdited(true); setRemovalKey(''); setPreview(null); setConfirmed(false); setAction('accepted'); setMessage(null); }}
      canEdit={Boolean(options?.context && options.revision) && !removalKey} disabled={disabled || requestBusy || templateLoading}
      headers={headers} onBusyChange={checkpoint.onChange} t={t} />
    <button type="button" disabled={disabled || dirty} onClick={() => void run('options')}>{t('nr.load')}</button>
    {dirty && <button type="button" disabled={busy || templateLoading} onClick={() => choose(editingKey)}>{t('nr.discard')}</button>}
    {busy && <p role="status">{t('nr.busy')}</p>}{message && <p role={message === 'saved' || message === 'imported' ? 'status' : 'alert'}>{t(`nr.${message}`)}</p>}
    {options && <>{!options.context && <p role="alert">{t('nr.unavailable')}</p>}
      {options.context && <fieldset disabled={disabled || busy || templateLoading || !!removalKey}>
        <label>{t('nr.choose')}<select value={editingKey} disabled={edited || manualActor || !!rationale || confirmed} onChange={event => choose(event.target.value)}><option value="">{t('nr.new')}</option>{options.active.map(entry => <option key={entry.definition.key} value={entry.definition.key}>{entry.definition.key}{entry.stale ? ' *' : ''}</option>)}</select></label>
        <NestedRelationTransfer key={JSON.stringify([jobBase, headersKey, contextKey, options.revision])} definition={canonical}
          columns={options.context.columns.map(entry => entry.name)} identifiers={identifiers} identifierOptions={identifierOptions}
          modelKeys={models.map(entry => entry.key)} propertyIRIs={properties.map(entry => entry.iri)} activeKeys={options.active.map(entry => entry.definition.key)} retainedKey={editingKey} disabled={disabled || busy || !!removalKey}
          onChoose={next => { change(next); setActor(''); setRationale(''); setMessage('imported'); }} onLoadingChange={setTemplateLoading} t={t} />
        <label>{t('nested.key')}<input maxLength={32} disabled={!!editingKey} value={definition.key} onChange={event => change({ ...definition, key: event.target.value })} /></label>
        <label>{t('nr.source')}<select value={definition.sourceKey ?? primarySourceOption} onChange={event => change({ ...definition, sourceKey: event.target.value === primarySourceOption ? undefined : event.target.value, referencePolicy: { ...definition.referencePolicy, acyclic: false } })}><option value="">—</option><option value={primarySourceOption}>{t('nested.hierarchy.primary')}</option>{definition.sourceKey && !models.some(entry => entry.key === definition.sourceKey) && <option value={definition.sourceKey}>{definition.sourceKey} ({t('nested.notAvailable')})</option>}{models.map(entry => <option key={entry.key} value={entry.key}>{entry.key}: {entry.classIRI}</option>)}</select></label>
        <label>{t('nr.target')}<select value={definition.targetKey ?? ''} onChange={event => {
          const count = (identifierOptions[event.target.value] ?? rootIdentifiers).length;
          change({ ...definition, targetKey: event.target.value || undefined,
            reference: definition.reference.mode === 'columns' && definition.reference.columnIndices.length !== count ? { mode: 'columns', columnIndices: Array(count).fill(-1) } : definition.reference,
            referencePolicy: { ...definition.referencePolicy, acyclic: false } });
        }}><option value="">{t('nested.hierarchy.primary')}</option>{definition.targetKey && !models.some(entry => entry.key === definition.targetKey) && <option value={definition.targetKey}>{definition.targetKey} ({t('nested.notAvailable')})</option>}{models.map(entry => <option key={entry.key} value={entry.key}>{entry.key}: {entry.classIRI}</option>)}</select></label>
        <label>{t('propertyCheck.property')}<select value={definition.propertyIRI} onChange={event => change({ ...definition, propertyIRI: event.target.value })}><option value="">—</option>{definition.propertyIRI && !properties.some(entry => entry.iri === definition.propertyIRI) && <option value={definition.propertyIRI}>{definition.propertyIRI} ({t('nested.notAvailable')})</option>}{properties.map(entry => <option key={entry.iri} value={entry.iri}>{entry.iri}</option>)}</select></label>
        <label>{t('nr.reference')}<select value={definition.reference.mode} onChange={event => change({ ...definition, reference: event.target.value === 'same-row' ? { mode: 'same-row' } : { mode: 'columns', columnIndices: Array(identifierCount).fill(-1) }, referencePolicy: { ...definition.referencePolicy, referenceValues: event.target.value === 'same-row' ? undefined : definition.referencePolicy?.referenceValues } })}><option value="same-row">{t('nr.sameRow')}</option><option value="columns">{t('nr.columns')}</option></select></label>
        <p>{t('nr.referenceHelp')}</p>
        {definition.sourceKey === undefined && <p role={definition.targetKey === undefined ? 'alert' : undefined}>{t(definition.targetKey === undefined ? 'nr.childRequired' : 'nr.primarySourceHelp')}</p>}
        {definition.reference.mode === 'columns' && definition.reference.columnIndices.map((column, index) => <label key={index}>{t('nr.component')} {index + 1}<select value={column < 0 ? '' : column} onChange={event => { if (definition.reference.mode === 'columns') change({ ...definition, reference: { mode: 'columns', columnIndices: definition.reference.columnIndices.map((entry, i) => index === i ? event.target.value === '' ? -1 : Number(event.target.value) : entry) } }); }}><option value="">—</option>{options.context!.columns.map(entry => <option key={entry.columnIndex} value={entry.columnIndex}>{entry.columnIndex + 1}: {entry.name}</option>)}</select></label>)}
        <ReferencePolicyControls value={definition.referencePolicy ?? {}} onChange={referencePolicy => change({ ...definition, referencePolicy })} allowLists={definition.reference.mode === 'columns'} allowAcyclic={!!definition.sourceKey && definition.sourceKey === definition.targetKey} t={t} />
        {(edited && !canonical || unavailable) && <p role="alert">{t('nr.invalid')}</p>}
        <button type="button" disabled={!canonical || unavailable} onClick={() => void run('preview')}>{t('nr.preview')}</button>
      </fieldset>}
      {preview && <NestedRelationAssessment report={preview.assessment} t={t} />}
      <fieldset disabled={disabled || busy || templateLoading}>
        <label>{t('nr.actor')}<ActorInput maxLength={200} value={actor} onChange={event => { setActor(event.target.value); setConfirmed(false); }} /></label><label>{t('nested.rationale')}<textarea maxLength={2000} value={rationale} onChange={event => { setRationale(event.target.value); setConfirmed(false); }} /></label>
      </fieldset>
      {(preview || removalKey) && <fieldset disabled={disabled || busy || templateLoading}>
        {removalKey ? <p>{t('nr.removing')}: {removalKey}</p> : <label>{t('propertyReview.action')}<select value={action} onChange={event => { setAction(event.target.value as 'accepted' | 'rejected'); setConfirmed(false); }}><option value="accepted" disabled={preview?.assessment.status !== 'compatible-within-scope'}>{t('propertyReview.accepted')}</option><option value="rejected" disabled={options.active.some(entry => entry.definition.key === preview?.assessment.definition.key)}>{t('propertyReview.rejected')}</option></select></label>}
        <label><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />{t('nr.confirm')}</label><button type="button" disabled={!confirmed || !actor.trim() || !rationale.trim() || !removalKey && action === 'accepted' && preview?.assessment.status !== 'compatible-within-scope'} onClick={() => void run('review')}>{t('nr.save')}</button>
      </fieldset>}
      <h5>{t('nr.active')}</h5>{options.active.length === 0 && options.context && <p>{t('nr.none')}</p>}
      {options.active.map(entry => <div key={entry.definition.key}><NestedRelationSummary definition={entry.definition} t={t} /><p>{t(entry.stale ? 'nested.stale' : 'nested.current')} · {entry.actor} · {entry.timestamp}<br />{entry.rationale}</p><button type="button" disabled={disabled || dirty} onClick={() => { setRemovalKey(entry.definition.key); setPreview(null); setActor(''); setRationale(''); setConfirmed(false); }}>{t('nr.remove')} {entry.definition.key}</button></div>)}
      <details><summary>{t('nr.history')} ({options.historyCount})</summary>{options.history.map((entry, index) => <div key={index}><p>{t(`nested.action.${entry.action}`)} · {entry.actor} · {entry.timestamp}<br />{entry.rationale}</p><NestedRelationSummary definition={entry.definition} t={t} /><p>SHA-256: <code>{entry.source.nestedReviewsSha256}</code></p></div>)}</details>
    </>}
  </section>;
}
