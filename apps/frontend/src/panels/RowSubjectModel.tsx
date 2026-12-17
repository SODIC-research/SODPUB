import { ActorInput, useActorState } from "../authentication.js";
import { ConditionalClasses, ClassRuleReport, invalidClassRule, classRuleInput, classRuleDefinition, type ClassRuleInput } from './ConditionalClasses.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ClassRuleTransfer } from './ClassRuleTransfer.js';
import type { TFunction } from '../i18n.js';
import PropertyApplicability from './PropertyApplicability.js';
import NestedResourceEditor from './NestedResourceEditor.js';
import NestedRelationEditor from './NestedRelationEditor.js';
import RowRelationPreview from './RowRelationPreview.js';
import TargetRelationPreview from './TargetRelationPreview.js';
import type { readRowSubjectModel, previewRowSubjectModel } from '../../../../services/api/src/rowSubjectModels.js';
import { isRowModelDraftData, type RowModelDraftData } from '../../../../packages/core/src/modelingDrafts.js';
import ServerDraftPanel from './ServerDraftPanel.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';
import ModelingOverview from './ModelingOverview.js';
import { useModelingActivityGroup } from './useModelingActivityGroup.js';
import { OntologyClassCheckEvidence } from './OntologyReasoningEvidence.js';
type State = Awaited<ReturnType<typeof readRowSubjectModel>>;
type Preview = Awaited<ReturnType<typeof previewRowSubjectModel>>;
type Props = { jobBase: string; headers: Record<string, string>; t: TFunction; onDirtyChange: (dirty: boolean) => void; externalDirty: boolean; onRefresh: () => void; onBusyChange: (busy: boolean) => void };

export default function RowSubjectModel({ jobBase, headers, t, onDirtyChange, externalDirty, onRefresh, onBusyChange }: Props) {
  const activities = useModelingActivityGroup(onBusyChange);
  const checkpoint = useModelingDraftActivity(activities.root);
  const [propertyDirty, setPropertyDirty] = useState(false);
  const [nestedDirty, setNestedDirty] = useState(false);
  const [nestedRelationDirty, setNestedRelationDirty] = useState(false);
  const [relationDirty, setRelationDirty] = useState(false);
  const [targetRelationDirty, setTargetRelationDirty] = useState(false);
  const [state, setState] = useState<State | null>(null), [preview, setPreview] = useState<Preview | null>(null);
  const [draftContext, setDraftContext] = useState<string>();
  const [column, setColumn] = useState(''), [classKey, setClassKey] = useState(''), [prefix, setPrefix] = useState('');
  const [additionalColumns, setAdditionalColumns] = useState<string[]>([]);
  const [additionalClasses, setAdditionalClasses] = useState<string[]>([]);
  const [conditionalClasses, setConditionalClasses] = useState<ClassRuleInput[]>([]);
  const [transferLoading, setTransferLoading] = useState(false);
  const transferReading = useRef(false);
  const onTransferLoadingChange = useCallback((loading: boolean) => { transferReading.current = loading; setTransferLoading(loading); }, []);
  const incompleteConditions = conditionalClasses.some(r => invalidClassRule(r, state?.columns.length ?? 0));
  const [actor, setActor] = useActorState(), [rationale, setRationale] = useState(''), [confirmed, setConfirmed] = useState(false);
  const [requestBusy, setBusy] = useState(false), [message, setMessage] = useState<'error' | 'conflict' | 'saved' | null>(null), [dirty, setDirty] = useState(false);
  const busy = requestBusy || checkpoint.busy;
  const alive = useRef(true), sending = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { onDirtyChange(dirty || checkpoint.busy || transferLoading || propertyDirty || relationDirty || targetRelationDirty || nestedDirty || nestedRelationDirty); return () => onDirtyChange(false); }, [dirty, checkpoint.busy, transferLoading, propertyDirty, relationDirty, targetRelationDirty, nestedDirty, nestedRelationDirty, onDirtyChange]);
  const changed = () => { setDirty(true); setPreview(null); setConfirmed(false); setMessage(null); };
  const load = async () => {
    if (sending.current || transferReading.current || checkpoint.pending.current) return;
    sending.current = true; setBusy(true); checkpoint.onRequestChange(true); setMessage(null); setPreview(null); setConfirmed(false);
    try {
      const response = await fetch(jobBase + '/row-subject-model', { headers, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(120_000) });
      if (!response.ok) throw new Error();
      const value: State = await response.json();
      if (value.schemaVersion !== 'sodpub-row-subject-state-1' || !Array.isArray(value.classes) || !Array.isArray(value.columns)) throw new Error();
      if (!alive.current) return;
      setState(value);
      setDraftContext(value.revision);
      const saved = value.current?.model.definition;
      setColumn(saved ? String(saved.columnIndex) : ''); setPrefix(saved?.iriPrefix ?? '');
      setAdditionalColumns(saved?.columnIndices?.slice(1).map(String) ?? []);
      setAdditionalClasses(saved?.additionalClassIRIs ?? []);
      setConditionalClasses(saved?.conditionalClasses?.map(classRuleInput) ?? []);
      setClassKey(saved ? JSON.stringify([saved.ontologyImportId, saved.classIRI]) : '');
      setActor(''); setRationale(''); setDirty(false);
    } catch { if (alive.current) { setState(null); setMessage('error'); } }
    finally { sending.current = false; checkpoint.onRequestChange(false); if (alive.current) setBusy(false); }
  };
  const selected = state?.classes.find(c => JSON.stringify([c.importId, c.iri]) === classKey);
  const classOptions = state?.classes.filter(c => c.importId === selected?.importId && c.iri !== selected?.iri) ?? [];
  const submit = async (save: boolean) => {
    if (sending.current || transferReading.current || checkpoint.pending.current || !selected || column === '' || additionalColumns.some(c => c === '') || additionalClasses.some(c => c === '') || incompleteConditions || !prefix || (save && (!preview?.model.valid || !confirmed || !actor.trim() || !rationale.trim()))) return;
    sending.current = true; setBusy(true); checkpoint.onRequestChange(true); setMessage(null);
    try {
      const response = await fetch(jobBase + '/row-subject-model/' + (save ? 'save' : 'preview'), {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(120_000),
        body: JSON.stringify({ columnIndex: Number(column), iriPrefix: prefix, ontologyImportId: selected.importId, classIRI: selected.iri,
          ...(additionalClasses.length ? { additionalClassIRIs: additionalClasses } : {}),
          ...(conditionalClasses.length ? { conditionalClasses: conditionalClasses.map(classRuleDefinition) } : {}),
          ...(additionalColumns.length ? { columnIndices: [Number(column), ...additionalColumns.map(Number)] } : {}),
          ...(save ? { revision: preview!.revision, actor: actor.trim(), rationale: rationale.trim(), confirmed } : {}) })
      });
      if (response.status === 409) { if (alive.current) { setMessage('conflict'); setPreview(null); setConfirmed(false); } return; }
      if (!response.ok) throw new Error();
      const value: Preview = await response.json();
      if (!['sodpub-row-subject-model-1', 'sodpub-row-subject-model-2', 'sodpub-row-subject-model-3', 'sodpub-row-subject-model-4', 'sodpub-row-subject-model-5', 'sodpub-row-subject-model-6', 'sodpub-row-subject-model-7'].includes(value.model?.methodVersion) || typeof value.revision !== 'string') throw new Error();
      if (!alive.current) return;
      setConfirmed(false);
      if (save) { setMessage('saved'); setDirty(false); setPreview(null); setState(null); onRefresh(); }
      else setPreview(value);
    } catch { if (alive.current) { setMessage('error'); setPreview(null); setConfirmed(false); } }
    finally { sending.current = false; checkpoint.onRequestChange(false); if (alive.current) setBusy(false); }
  };
  return <article className="insightCard publicationEditor" aria-label={t('rowModel.heading')}>
    <h3>{t('rowModel.heading')}</h3><p>{t('rowModel.scope')}</p>
    <ServerDraftPanel<RowModelDraftData> templateContext={state ? {columns:state.columns.map(c=>c.name),classes:state.classes.map(c=>({importId:c.importId,iri:c.iri}))} : undefined} jobBase={jobBase} kind="row-model" contextRevision={state?.revision} inputContextRevision={draftContext}
      data={{ column, additionalColumns, classKey, additionalClasses, conditionalClasses, prefix, actor, rationale }}
      validate={(value): value is RowModelDraftData => isRowModelDraftData(value, state?.columns.length ?? 0)
        && (!value.classKey || Boolean(state?.classes.some(entry => JSON.stringify([entry.importId, entry.iri]) === value.classKey)))}
      onRestore={value => {
        setColumn(value.column); setAdditionalColumns(value.additionalColumns); setClassKey(value.classKey); setAdditionalClasses(value.additionalClasses);
        setConditionalClasses(value.conditionalClasses); setPrefix(value.prefix); setActor(value.actor); setRationale(value.rationale); changed();
      }} canEdit={Boolean(state)} disabled={externalDirty || requestBusy || transferLoading || propertyDirty || relationDirty || targetRelationDirty || nestedDirty || nestedRelationDirty}
      headers={headers} onBusyChange={checkpoint.onChange} t={t} />
    <ModelingOverview jobBase={jobBase} headers={headers} contextKey={state?.revision ?? ''} disabled={activities.busy || transferLoading || dirty || propertyDirty || relationDirty || targetRelationDirty || nestedDirty || nestedRelationDirty || externalDirty} onBusyChange={checkpoint.onAssistanceChange} t={t} />
    <button id="modeling-editor-primary" type="button" className="secondaryAction" disabled={busy || transferLoading || dirty || propertyDirty || relationDirty || targetRelationDirty || nestedDirty || nestedRelationDirty || externalDirty} onClick={() => void load()}>{t('rowModel.load')}</button>
    {dirty && <button type="button" className="secondaryAction" disabled={busy || transferLoading} onClick={() => { if (window.confirm(t('rowModel.discardConfirm'))) void load(); }}>{t('rowModel.discard')}</button>}
    {state && <>
      {state.current && <p>{t(state.stale ? 'rowModel.stale' : 'rowModel.current')} {state.current.actor} · {state.current.timestamp} · {state.historyCount}</p>}
      {!preview && !state.stale && <OntologyClassCheckEvidence report={state.current?.model.classCheck} t={t} />}
      {state.classes.length === 0 && <p>{t('rowModel.noClasses')}</p>}
      <fieldset disabled={busy || transferLoading || propertyDirty || relationDirty || targetRelationDirty || nestedDirty || nestedRelationDirty || externalDirty}>
        <label>{t('rowModel.column')}<select value={column} onChange={e => { setColumn(e.target.value); setAdditionalColumns([]); changed(); }}><option value="">—</option>{state.columns.map(c => <option key={c.columnIndex} value={c.columnIndex}>{c.columnIndex + 1}: {c.name}</option>)}</select></label>
        <p>{t('rowModel.compositeHelp')}</p>
        {additionalColumns.map((value, index) => <div key={index}>
          <label>{t('rowModel.component')} {index + 2}<select value={value} onChange={e => { setAdditionalColumns(items => items.map((item, i) => i === index ? e.target.value : item)); changed(); }}>
            <option value="">—</option>{state.columns.map(c => <option key={c.columnIndex} value={c.columnIndex} disabled={String(c.columnIndex) === column || additionalColumns.some((item, i) => i !== index && item === String(c.columnIndex))}>{c.columnIndex + 1}: {c.name}</option>)}
          </select></label>
          <button type="button" onClick={() => { setAdditionalColumns(items => items.filter((_, i) => i !== index)); changed(); }}>{t('rowModel.removeComponent')} {index + 2}</button>
        </div>)}
        <button type="button" disabled={column === '' || additionalColumns.length >= 3 || additionalColumns.length + 1 >= state.columns.length} onClick={() => { setAdditionalColumns(items => [...items, '']); changed(); }}>{t('rowModel.addComponent')}</button>
        <label>{t('rowModel.class')}<select value={classKey} onChange={e => { setClassKey(e.target.value); setAdditionalClasses([]); setConditionalClasses([]); changed(); }}><option value="">—</option>{state.classes.map(c => <option key={JSON.stringify([c.importId, c.iri])} value={JSON.stringify([c.importId, c.iri])}>{c.iri} ({c.sourceName ?? c.importId}){c.bundleSource ? ' · ' + t('ontology.bundleBadge') : ''}{c.reasoningMode ? ' · ' + (c.reasoningMode === 'named-disjointness' ? t('ontology.disjointnessBadge') : c.reasoningMode === 'named-equivalence' ? t('ontology.equivalenceBadge') : 'RDFS') : ''}</option>)}</select></label>
        <p>{t('rowModel.classesHelp')}</p>
        {additionalClasses.map((value, index) => <div key={index}>
          <label>{t('rowModel.additionalClass')} {index + 1}<select value={value} onChange={e => { setAdditionalClasses(items => items.map((item, i) => i === index ? e.target.value : item)); changed(); }}>
            <option value="">—</option>{classOptions.map(c => <option key={c.iri} value={c.iri} disabled={additionalClasses.some((item, i) => i !== index && item === c.iri) || conditionalClasses.some(r => r.classIRI === c.iri)}>{c.iri}</option>)}
          </select></label>
          <button type="button" onClick={() => { setAdditionalClasses(items => items.filter((_, i) => i !== index)); changed(); }}>{t('rowModel.removeClass')} {index + 1}</button>
        </div>)}
        <button type="button" disabled={!selected || additionalClasses.length >= 3 || additionalClasses.length >= classOptions.length || new Set([selected.iri, ...additionalClasses, ...conditionalClasses.map(rule => rule.classIRI)].filter(Boolean)).size >= 4} onClick={() => { setAdditionalClasses(items => [...items, '']); changed(); }}>{t('rowModel.addClass')}</button>
        {selected && <ConditionalClasses rules={conditionalClasses} onChange={rules => { setConditionalClasses(rules); changed(); }} columns={state.columns} classes={classOptions} uniform={[selected.iri, ...additionalClasses]} t={t} />}
        {selected && <ClassRuleTransfer rules={conditionalClasses.map(classRuleDefinition)} columns={state.columns.map(c => c.name)} uniform={[selected.iri, ...additionalClasses]}
          classes={classOptions.map(c => c.iri)} context={JSON.stringify([jobBase, state.revision, selected.importId, selected.iri])}
          disabled={busy || propertyDirty || relationDirty || targetRelationDirty || nestedDirty || nestedRelationDirty || externalDirty || additionalClasses.some(c => !c)} invalid={incompleteConditions}
          onChoose={rules => { setConditionalClasses(rules.map(classRuleInput)); setActor(''); setRationale(''); changed(); }} onLoadingChange={onTransferLoadingChange} t={t} />}
        {incompleteConditions && <p role="alert">{t('classExpression.incomplete')}</p>}
        <label>{t('rowModel.prefix')}<input type="url" maxLength={2000} value={prefix} onChange={e => { setPrefix(e.target.value); changed(); }} /></label>
        <button type="button" disabled={!selected || column === '' || additionalColumns.some(c => c === '') || additionalClasses.some(c => c === '') || incompleteConditions || !prefix} onClick={() => void submit(false)}>{t('rowModel.preview')}</button>
        <label>{t('rowModel.actor')}<ActorInput maxLength={200} value={actor} onChange={e => { setActor(e.target.value); setConfirmed(false); setDirty(true); }} /></label>
        <label>{t('rowModel.rationale')}<textarea maxLength={2000} value={rationale} onChange={e => { setRationale(e.target.value); setConfirmed(false); setDirty(true); }} /></label>
        {preview && <>
          <p role="status">{t(preview.model.valid ? 'rowModel.valid' : 'rowModel.invalid')} {preview.model.uniqueSubjects} / {preview.model.rowCount}</p>
          <OntologyClassCheckEvidence report={preview.model.classCheck} t={t} />
          {preview.model.conditionalClassMatches && <div><p>{t('rowModel.conditionMatches')}</p>{preview.model.conditionalClassMatches.map((r, i) => <ClassRuleReport key={i} rule={r} t={t} />)}</div>}
          <ul>{Object.entries(preview.model.counts).filter(([, count]) => count > 0).map(([code, count]) => <li key={code}>{t(`rowModel.issue.${code}` as Parameters<TFunction>[0])}: {count}</li>)}</ul>
          {preview.model.issues.length > 0 && <p>{t('rowModel.issueRows')}: {preview.model.issues.map(i => i.row).join(', ')}</p>}
          <table><thead><tr><th>{t('rowModel.row')}</th><th>{t('rowModel.subject')}</th></tr></thead><tbody>{preview.model.examples.map(e => <tr key={e.row}><td>{e.row}</td><td><code>{e.subjectIRI}</code>{e.classIRIs && <p>{t('rowModel.actualTypes')}: <code>{e.classIRIs.join(', ')}</code></p>}</td></tr>)}</tbody></table>
          <label><input type="checkbox" checked={confirmed} onChange={e => { setConfirmed(e.target.checked); setDirty(true); }} />{t('rowModel.confirm')}</label>
          <button type="button" disabled={!preview.model.valid || !confirmed || !actor.trim() || !rationale.trim()} onClick={() => void submit(true)}>{t('rowModel.save')}</button>
        </>}
      </fieldset>
    </>}
    {busy && <p role="status">{t('rowModel.busy')}</p>}
    {message && <p role={message === 'saved' ? 'status' : 'alert'}>{t(`rowModel.${message}`)}</p>}
    <div id="modeling-editor-literals" tabIndex={-1}><PropertyApplicability jobBase={jobBase} headers={headers} t={t} onBusyChange={activities.literals} disabled={dirty || busy || transferLoading || relationDirty || targetRelationDirty || nestedDirty || nestedRelationDirty || externalDirty} contextKey={state?.revision ?? ''}
      onDirtyChange={setPropertyDirty} onRefresh={() => { setState(null); setPreview(null); onRefresh(); }} /></div>
    <div id="modeling-editor-rows" tabIndex={-1}><RowRelationPreview jobBase={jobBase} headers={headers} t={t} onBusyChange={activities.rows} disabled={dirty || busy || transferLoading || propertyDirty || targetRelationDirty || nestedDirty || nestedRelationDirty || externalDirty} contextKey={state?.revision ?? ''}
      onDirtyChange={setRelationDirty} onRefresh={() => { setState(null); setPreview(null); onRefresh(); }} /></div>
    <div id="modeling-editor-targets" tabIndex={-1}><TargetRelationPreview jobBase={jobBase} headers={headers} t={t} onBusyChange={activities.targets} disabled={dirty || busy || transferLoading || propertyDirty || relationDirty || nestedDirty || nestedRelationDirty || externalDirty} contextKey={state?.revision ?? ''}
      onDirtyChange={setTargetRelationDirty} onRefresh={() => { setState(null); setPreview(null); onRefresh(); }} /></div>
    <div id="modeling-editor-children" tabIndex={-1}><NestedResourceEditor jobBase={jobBase} headers={headers} t={t} onBusyChange={activities.children} disabled={dirty || busy || transferLoading || propertyDirty || relationDirty || targetRelationDirty || nestedRelationDirty || externalDirty} contextKey={state?.revision ?? ''}
      onDirtyChange={setNestedDirty} onRefresh={() => { setState(null); setPreview(null); onRefresh(); }} /></div>
    <div id="modeling-editor-child-relations" tabIndex={-1}><NestedRelationEditor jobBase={jobBase} headers={headers} t={t} onBusyChange={activities.childRelations} disabled={dirty || busy || transferLoading || propertyDirty || relationDirty || targetRelationDirty || nestedDirty || externalDirty} contextKey={state?.revision ?? ''}
      onDirtyChange={setNestedRelationDirty} onRefresh={() => { setState(null); setPreview(null); onRefresh(); }} /></div>
  </article>;
}
