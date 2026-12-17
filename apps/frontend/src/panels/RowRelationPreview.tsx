import { ActorInput, useActorState } from "../authentication.js";
import { TypeFindings } from './ConditionalClasses.js';
import type { ReferencePolicy } from '@sodpub/core';
import { ReferenceListSummary, ReferenceItem, invalidReferencePolicy, TargetCardinalityFindings, TargetCoverageFindings, ReferencePolicyControls, ReferencePolicySummary, ReferencePolicyFindings, ReferenceCycleFindings } from './ReferencePolicy.js';
import { useEffect, useRef, useState } from 'react';
import type { TFunction } from '../i18n.js';
import type { readRowRelationOptions, previewRowRelation } from '../../../../services/api/src/rowRelations.js';
import { isRowRelationDraftData, type RowRelationDraftData } from '../../../../packages/core/src/modelingDrafts.js';
import ServerDraftPanel from './ServerDraftPanel.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';
import { OntologyRelationReasoningEvidence } from './OntologyReasoningEvidence.js';
type Options = Awaited<ReturnType<typeof readRowRelationOptions>>;
type Report = Awaited<ReturnType<typeof previewRowRelation>>;

export default function RowRelationPreview({ jobBase, headers, t, disabled, contextKey, onDirtyChange, onRefresh, onBusyChange }: {
  jobBase: string; headers: Record<string, string>; t: TFunction; disabled: boolean; contextKey: string; onDirtyChange: (dirty: boolean) => void; onRefresh: () => void; onBusyChange: (busy: boolean) => void;
}) {
  const checkpoint = useModelingDraftActivity(onBusyChange);
  const [inputContext, setInputContext] = useState<string>();
  const [edited, setEdited] = useState(false), restoredSelection = useRef<string | null>(null);
  const [policyEdited, setPolicyEdited] = useState(false);
  const [referencePolicy, setReferencePolicy] = useState<ReferencePolicy>({});
  const [actor, setActor, manualActor] = useActorState(), [rationale, setRationale] = useState(''), [confirmed, setConfirmed] = useState(false);
  const [action, setAction] = useState('accepted'), [saved, setSaved] = useState(false);
  const [removal, setRemoval] = useState<{ columnIndex: number; columnIndices?: number[]; propertyIRI: string; referencePolicy?: ReferencePolicy } | null>(null);
  const dirty = Boolean(manualActor || rationale || confirmed || removal || edited);
  const [options, setOptions] = useState<Options | null>(null), [report, setReport] = useState<Report | null>(null);
  const [column, setColumn] = useState(''), [property, setProperty] = useState(''), [requestBusy, setBusy] = useState(false);
  const busy = requestBusy || checkpoint.busy;
  useEffect(() => { onDirtyChange(dirty || busy); return () => onDirtyChange(false); }, [dirty, busy, onDirtyChange]);
  const [components, setComponents] = useState<string[]>([]);
  const referenceKey = (value: { columnIndex: number; columnIndices?: number[] }) => JSON.stringify(value.columnIndices ?? [value.columnIndex]);
  const referenceLabel = (value: { columnIndex: number; columnIndices?: number[] }) => (value.columnIndices ?? [value.columnIndex]).map(index => `${index + 1}: ${options?.columns[index]?.name ?? '—'}`).join(' / ');
  const [error, setError] = useState<'error' | 'conflict' | null>(null);
  const request = useRef<AbortController | null>(null), headersKey = JSON.stringify(headers);
  useEffect(() => {
    request.current?.abort(); request.current = null; checkpoint.onRequestChange(false);
    setOptions(null); setReport(null); setBusy(false); setError(null); setConfirmed(false); setRemoval(null);
    return () => { request.current?.abort(); request.current = null; checkpoint.onRequestChange(false); };
  }, [jobBase, headersKey, contextKey]);
  const run = async (check: boolean) => {
    if (disabled || checkpoint.pending.current || request.current || (!check && dirty) || (check && (!options || column === '' || components.some(value => value === '') || components.length + 1 !== options.identifierColumnIndices.length || !selected || invalidReferencePolicy(referencePolicy)))) return;
    const controller = new AbortController(); request.current = controller; checkpoint.onRequestChange(true); setBusy(true); setError(null); setReport(null); setConfirmed(false); setRemoval(null); setSaved(false);
    if (!check) { setOptions(null); setColumn(''); setProperty(''); }
    try {
      const response = await fetch(jobBase + '/row-subject-model/' + (check ? 'check-relation' : 'relations'), {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]), redirect: 'error', cache: 'no-store', headers: { ...headers, ...(check ? { 'Content-Type': 'application/json' } : {}) },
        ...(check ? { method: 'POST', body: JSON.stringify({ revision: options!.revision, columnIndex: Number(column), ...(components.length ? { columnIndices: [Number(column), ...components.map(Number)] } : {}), propertyIRI: property, referencePolicy }) } : {})
      });
      if (response.status === 409) { if (!controller.signal.aborted) { setError('conflict'); setOptions(null); } return; }
      if (!response.ok) throw new Error();
      const value = await response.json(); if (controller.signal.aborted) return;
      if (check) {
        if (!['sodpub-row-relation-check-1', 'sodpub-row-relation-check-2', 'sodpub-row-relation-check-3', 'sodpub-row-relation-check-4', 'sodpub-row-relation-check-5', 'sodpub-row-relation-check-6', 'sodpub-row-relation-check-7', 'sodpub-row-relation-check-8', 'sodpub-row-relation-check-9', 'sodpub-row-relation-check-10', 'sodpub-row-relation-check-11', 'sodpub-row-relation-check-12'].includes(value.assessment?.methodVersion) || !Array.isArray(value.assessment.examples) || !Array.isArray(value.assessment.findings)) throw new Error();
        setReport(value);
        setAction(value.assessment.status === 'compatible-within-scope' ? 'accepted' : 'rejected');
      } else {
        if (value.schemaVersion !== 'sodpub-row-relation-options-1' || !Array.isArray(value.properties) || !Array.isArray(value.columns)) throw new Error();
        setOptions(value); setInputContext(value.revision);
        setComponents(Array(value.identifierColumnIndices.length - 1).fill(''));
      }
    } catch { if (!controller.signal.aborted) setError('error'); }
    finally { if (request.current === controller) { request.current = null; checkpoint.onRequestChange(false); setBusy(false); } }
  };
  const selected = options?.properties.find(p => p.iri === property);
  const active = column === '' || components.some(value => value === '') ? undefined : options?.activeAssignments.find(a => referenceKey(a) === JSON.stringify([Number(column), ...components.map(Number)]) && a.propertyIRI === property);
  const activePolicyKey = JSON.stringify(active?.referencePolicy ?? {});
  const policySelection = JSON.stringify([options?.revision ?? '', column, components, property]);
  useEffect(() => {
    if (!options) return;
    if (restoredSelection.current === policySelection) { restoredSelection.current = null; return; }
    if (policyEdited) return;
    setReferencePolicy(JSON.parse(activePolicyKey));
  }, [activePolicyKey, policySelection]);
  const changeSelection = () => { setEdited(true); setReport(null); setError(null); setConfirmed(false); setRemoval(null); setSaved(false); };
  const save = async () => {
    if (disabled || checkpoint.pending.current || request.current || !options || (!report && !removal) || !confirmed || !actor.trim() || !rationale.trim()) return;
    const controller = new AbortController(); request.current = controller; checkpoint.onRequestChange(true); setBusy(true); setError(null); setSaved(false);
    try {
      const target = removal ?? report!.assessment;
      const response = await fetch(jobBase + '/row-subject-model/review-relation', { method: 'POST', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]), redirect: 'error', cache: 'no-store',
        headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ revision: options.revision,
          assessmentRevision: removal ? undefined : report!.assessmentRevision, columnIndex: target.columnIndex, columnIndices: target.columnIndices, propertyIRI: target.propertyIRI, referencePolicy: target.referencePolicy,
          action: removal ? 'removed' : action, actor: actor.trim(), rationale: rationale.trim(), confirmed }) });
      if (controller.signal.aborted) return;
      if (response.status === 409) { setError('conflict'); setOptions(null); setReport(null); setRemoval(null); return; }
      if (!response.ok) throw new Error();
      setOptions(null); setReport(null); setRemoval(null); setActor(''); setRationale(''); setEdited(false); setPolicyEdited(false); setSaved(true); onRefresh();
    } catch { if (!controller.signal.aborted) { setError('error'); setOptions(null); setReport(null); setRemoval(null); } }
    finally { if (request.current === controller) { request.current = null; checkpoint.onRequestChange(false); setBusy(false); setConfirmed(false); } }
  };
  return <section aria-label={t('relation.heading')}>
    <h4>{t('relation.heading')}</h4><p>{t('relation.scope')}</p>
    <ServerDraftPanel<RowRelationDraftData> templateContext={options ? {columns:options.columns.map(c=>c.name)} : undefined} jobBase={jobBase} kind="row-relation" headers={headers} t={t}
      data={{ column, components, property, referencePolicy, actor, rationale }} contextRevision={options?.revision} inputContextRevision={inputContext}
      validate={(value): value is RowRelationDraftData => isRowRelationDraftData(value, options?.columns.length ?? 0)}
      canEdit={Boolean(options)} disabled={disabled || requestBusy} onBusyChange={checkpoint.onChange}
      onRestore={value => {
        restoredSelection.current = JSON.stringify([options!.revision, value.column, value.components, value.property]);
        setColumn(value.column); setComponents(value.components); setProperty(value.property); setReferencePolicy(value.referencePolicy); setActor(value.actor); setRationale(value.rationale);
        setEdited(true); setPolicyEdited(true); setReport(null); setConfirmed(false); setRemoval(null); setAction('accepted'); setError(null); setSaved(false);
      }} />
    <button type="button" className="secondaryAction" disabled={busy || disabled || dirty} onClick={() => void run(false)}>{t('relation.load')}</button>
    {dirty && <button type="button" disabled={busy} onClick={() => { if (window.confirm(t('rowModel.discardConfirm'))) { setActor(''); setRationale(''); setConfirmed(false); setRemoval(null); setEdited(false); setPolicyEdited(false); setColumn(''); setProperty(''); setComponents(options ? Array(options.identifierColumnIndices.length - 1).fill('') : []); setReferencePolicy({}); setReport(null); } }}>{t('rowModel.discard')}</button>}
    {disabled && <p>{t('relation.disabled')}</p>}
    {options && (!disabled || busy) && <fieldset disabled={busy}>
      <p>{t('relation.target')}: <code>{options.classIRIs.join(' + ')}</code> · {options.identifierColumnIndices.map(index => `${index + 1}: ${options.columns[index]?.name}`).join(' / ')}</p>
      {!!components.length && <p>{t('relation.compositeHelp')}</p>}
      {!options.properties.length && <p>{t('relation.empty')}</p>}
      <label>{t('relation.column')}<select value={column} onChange={e => { setColumn(e.target.value); changeSelection(); }}><option value="">—</option>{options.columns.map(c => <option key={c.columnIndex} value={c.columnIndex} disabled={components.includes(String(c.columnIndex))}>{c.columnIndex + 1}: {c.name}</option>)}</select></label>
      {components.map((value, index) => <label key={index}>{t('relation.component')} {index + 2} → {options.columns[options.identifierColumnIndices[index + 1]]?.name}
        <select value={value} onChange={e => { setComponents(items => items.map((item, i) => i === index ? e.target.value : item)); changeSelection(); }}>
          <option value="">—</option>{options.columns.map(c => <option key={c.columnIndex} value={c.columnIndex} disabled={String(c.columnIndex) === column || components.some((item, i) => i !== index && item === String(c.columnIndex))}>{c.columnIndex + 1}: {c.name}</option>)}
        </select></label>)}
      <label>{t('relation.property')}<select value={property} onChange={e => { setProperty(e.target.value); changeSelection(); }}><option value="">—</option>{property && !selected && <option value={property}>{property}</option>}{options.properties.map(p => <option key={p.iri} value={p.iri}>{p.iri}</option>)}</select></label>
      <ReferencePolicyControls value={referencePolicy} onChange={value => { setReferencePolicy(value); setPolicyEdited(true); changeSelection(); }} t={t} />
      {policyEdited && <button type="button" onClick={() => { if (window.confirm(t('rowModel.discardConfirm'))) { setReferencePolicy(active?.referencePolicy ?? {}); setPolicyEdited(false); changeSelection(); } }}>{t('serverDraft.activeRules')}</button>}
      {selected && <p>Domain: {selected.domains.map(v => v.value).join(', ') || '—'}<br />Range: {selected.ranges.map(v => v.value).join(', ') || '—'}</p>}
      <label>{t('relation.actor')}<ActorInput maxLength={200} value={actor} onChange={e => { setActor(e.target.value); setConfirmed(false); }} /></label>
      <label>{t('relation.rationale')}<textarea maxLength={2000} value={rationale} onChange={e => { setRationale(e.target.value); setConfirmed(false); }} /></label>
      {components.length + 1 !== options.identifierColumnIndices.length && <p role="status">{t('serverDraft.tupleMismatch')}</p>}
      {components.length + 1 !== options.identifierColumnIndices.length && <button type="button" onClick={() => { if (window.confirm(t('rowModel.discardConfirm'))) { setComponents(options.identifierColumnIndices.slice(1).map((_, i) => components[i] ?? '')); changeSelection(); } }}>{t('serverDraft.resizeTuple')}</button>}
      <button type="button" disabled={column === '' || components.some(value => value === '') || components.length + 1 !== options.identifierColumnIndices.length || !selected || invalidReferencePolicy(referencePolicy)} onClick={() => void run(true)}>{t('relation.check')}</button>
    </fieldset>}
    {busy && <p role="status">{t('relation.busy')}</p>}
    {error && <p role="alert">{t(`relation.${error}`)}</p>}
    {saved && <p role="status">{t('relation.saved')}</p>}
    {report && !disabled && <div>
      <p role="status">{t(`relation.status.${report.assessment.status}`)}</p>
      <OntologyRelationReasoningEvidence reasoning={report.assessment.ontologyReasoning} proofs={report.assessment.classProofs} t={t} />
      <p>{t('relation.snapshot')}</p><p><ReferencePolicySummary policy={report.assessment.referencePolicy} t={t} /></p>
      {report.assessment.typeFindings && <p>{t('rowModel.conditionalChecks')}</p>}
      <TypeFindings findings={report.assessment.typeFindings} counts={report.assessment.typeMismatchCounts} t={t} />
      <ReferenceCycleFindings findings={report.assessment.cycleFindings} violations={report.assessment.constraintViolations} t={t} />
      <TargetCoverageFindings coverage={report.assessment.targetCoverage} t={t} />
      <TargetCardinalityFindings report={report.assessment.targetCardinality} t={t} />
      <ReferencePolicyFindings findings={report.assessment.constraintFindings} violations={report.assessment.constraintViolations} t={t} />
      <ul>{Object.entries(report.assessment.counts).map(([name, count]) => <li key={name}>{t(`relation.count.${name}` as Parameters<TFunction>[0])}: {count}</li>)}</ul>
      <ReferenceListSummary report={report.assessment.referenceLists} t={t} />
      <ul>{report.assessment.reasons.map(reason => <li key={reason}>{t(`relation.reason.${reason}` as Parameters<TFunction>[0])}</li>)}</ul>
      {!!report.assessment.examples.length && <table><caption>{t('relation.examples')}</caption><thead><tr><th>{t('relation.from')}</th><th>{t('relation.to')}</th></tr></thead>
        <tbody>{report.assessment.examples.map((e, i) => <tr key={i}><td>{e.row}<ReferenceItem index={e.referenceIndex} t={t} />: <code>{e.sourceIRI}</code></td><td>{e.targetRow}: <code>{e.targetIRI}</code></td></tr>)}</tbody></table>}
      {!!report.assessment.findings.length && <table><caption>{t('relation.findings')}</caption><thead><tr><th>{t('rowModel.row')}</th><th>{t('relation.value')}</th><th>{t('relation.reason')}</th></tr></thead>
        <tbody>{report.assessment.findings.map((f, i) => <tr key={i}><td>{f.row}<ReferenceItem index={f.referenceIndex} t={t} /></td><td><code>{f.value}</code></td><td>{t(`relation.finding.${f.reason}`)}</td></tr>)}</tbody></table>}
    </div>}
    {options && (!disabled || busy) && <>
      <h5>{t('relation.active')}</h5>
      {options.activeAssignments.map(a => <p key={referenceKey(a)}>{referenceLabel(a)}: <code>{a.propertyIRI}</code> · {t(a.stale ? 'relation.stale' : 'relation.current')} · <ReferencePolicySummary policy={a.referencePolicy} t={t} />
        <button type="button" disabled={busy} onClick={() => { setRemoval(a); setReport(null); setConfirmed(false); setSaved(false); }}>{t('relation.remove')}</button></p>)}
      {(report || removal) && <fieldset disabled={busy}>
        {removal ? <p>{t('relation.removing')}: {referenceLabel(removal)} · <code>{removal.propertyIRI}</code> · <ReferencePolicySummary policy={removal.referencePolicy} t={t} /></p> : <label>{t('relation.action')}<select value={action} onChange={e => { setAction(e.target.value); setConfirmed(false); }}>
          <option value="accepted" disabled={report!.assessment.status !== 'compatible-within-scope'}>{t('propertyReview.accepted')}</option>
          <option value="rejected" disabled={!!active}>{t('propertyReview.rejected')}</option>
        </select></label>}
        <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{t('relation.confirm')}</label>
        <button type="button" disabled={!confirmed || !actor.trim() || !rationale.trim() || (!removal && ((action === 'accepted' && report!.assessment.status !== 'compatible-within-scope') || (action === 'rejected' && !!active)))} onClick={() => void save()}>{t('relation.save')}</button>
      </fieldset>}
      <details><summary>{t('relation.history')} ({options.historyCount})</summary>{options.history.map((h, i) => <p key={i}>{h.timestamp} · {h.actor} · {(h.columnIndices ?? [h.columnIndex]).map(index => index + 1).join(' / ')} · <code>{h.propertyIRI}</code> · {t(`propertyReview.${h.action}`)} · {h.rationale} · <ReferencePolicySummary policy={h.referencePolicy} t={t} /></p>)}</details>
    </>}
  </section>;
}
