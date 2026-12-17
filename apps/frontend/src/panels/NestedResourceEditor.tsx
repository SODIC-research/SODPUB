import { ActorInput, useActorState } from "../authentication.js";
import { useEffect, useMemo, useRef, useState } from 'react';
import { nestedResourceMethodVersion } from '../../../../packages/core/src/nestedResourceDefinition.js';
import { normalizeSharedNestedResourceDefinition as normalizeNestedResourceDefinition, type SharedNestedResourceDefinition as NestedResourceDefinition } from '../../../../packages/core/src/sharedChildDefinition.js';
import { SHARED_NESTED_RESOURCE_VERSION } from '../../../../packages/core/src/sharedChildIdentityProtocol.js';
import { isSharedChildIdentityBinding } from '../../../../packages/core/src/sharedChildBinding.js';
import { nestedResourceAncestorKeys } from '../../../../packages/core/src/nestedResourceHierarchy.js';
import { ChildIdentityRule, ChildIdentitySummary, ChildIdentityAssessment } from './ChildIdentity.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { normalizeLiteralValuePolicy, type LiteralValuePolicy } from '../../../../packages/core/src/literalConstraints.js';
import type { readNestedResourceOptions, previewNestedResource } from '../../../../services/api/src/nestedResources.js';
import { LiteralPolicySummary } from './LiteralPolicySummary.js';
import { LiteralLengthRange } from './LiteralLengthRange.js';
import { RDF_LANG_STRING, supportsLanguageLiteralProperty } from '../../../../packages/core/src/literalLanguage.js';
import LiteralLanguageInput from './LiteralLanguageInput.js';
import { LiteralLexicalRules } from './LiteralLexicalRules.js';
import { LiteralNumericRange } from './LiteralNumericRange.js';
import { LiteralAllowedValues } from './LiteralAllowedValues.js';
import { NestedResourceTransfer } from './NestedResourceTransfer.js';
import { NestedConditionSummary, NestedPresenceRule, NestedPresenceSummary } from './NestedPresenceRule.js';
import { presenceNodePath } from './NestedPresenceExpression.js';
import { NestedPresenceRowExplorer } from './NestedPresenceRow.js';
import { NestedAncestorReviews, NestedHierarchySummary, selectableNestedParents } from './NestedHierarchy.js';
import type { TFunction } from '../i18n.js';
import { isChildModelDraftData, type ChildModelDraftData } from '../../../../packages/core/src/modelingDrafts.js';
import ServerDraftPanel from './ServerDraftPanel.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';
import { OntologyReasoningEvidence, OntologyClassCheckEvidence } from './OntologyReasoningEvidence.js';

type Options = Awaited<ReturnType<typeof readNestedResourceOptions>>;
type Preview = Awaited<ReturnType<typeof previewNestedResource>>;
const emptyDefinition = (): NestedResourceDefinition => ({ key: '', propertyIRI: '', classIRI: '', iriPrefix: '', assignments: [{ columnIndex: -1, propertyIRI: '' }] });
export function NestedDefinitionSummary({ definition, t }: { definition: NestedResourceDefinition; t: TFunction }) {
  return <div><p><strong>{definition.key}</strong> · <code>{definition.propertyIRI}</code> → <code>{definition.classIRI}</code><br />{t('nested.prefix')}: <code>{definition.iriPrefix}</code></p>
    <p>{t('nested.hierarchy.parent')}: {definition.parentKey ?? t('nested.hierarchy.primary')}</p>
    <ChildIdentitySummary definition={definition} t={t} />
    <NestedPresenceSummary presence={definition.presence} inherited={!!definition.parentKey} t={t} />
    <ul>{definition.assignments.map(entry => <li key={entry.columnIndex}>{t('instanceRdf.column')} {entry.columnIndex + 1}: <code>{entry.propertyIRI}</code>{entry.language && <> <code>@{entry.language}</code></>}<LiteralPolicySummary policy={entry.valuePolicy} t={t} /></li>)}</ul>
  </div>;
}
export default function NestedResourceEditor({ jobBase, headers, t, disabled, contextKey, onDirtyChange, onRefresh, onBusyChange }: {
  jobBase: string; headers: Record<string, string>; t: TFunction; disabled: boolean; contextKey: string; onDirtyChange: (dirty: boolean) => void; onRefresh: () => void; onBusyChange: (busy: boolean) => void;
}) {
  const checkpoint = useModelingDraftActivity(onBusyChange);
  const [draftContext, setDraftContext] = useState<string>();
  const [options, setOptions] = useState<Options | null>(null), [preview, setPreview] = useState<Preview | null>(null);
  const [definition, setDefinition] = useState<NestedResourceDefinition>(emptyDefinition), [editingKey, setEditingKey] = useState(''), [removalKey, setRemovalKey] = useState('');
  const [edited, setEdited] = useState(false), [actor, setActor, manualActor] = useActorState(), [rationale, setRationale] = useState(''), [confirmed, setConfirmed] = useState(false);
  const [action, setAction] = useState<'accepted' | 'rejected'>('accepted'), [requestBusy, setBusy] = useState(false), [explaining, setExplaining] = useState(false), [templateLoading, setTemplateLoading] = useState(false), [message, setMessage] = useState<'error' | 'conflict' | 'saved' | 'imported' | null>(null);
  const busy = requestBusy || checkpoint.busy;
  const request = useRef<AbortController | null>(null), headersKey = JSON.stringify(headers);
  const dirty = Boolean(edited || manualActor || rationale || confirmed || removalKey || templateLoading || busy || explaining);
  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  useEffect(() => {
    request.current?.abort(); request.current = null; setOptions(null); setPreview(null); setBusy(false); setExplaining(false); setTemplateLoading(false); setEdited(false); setActor(''); setRationale(''); setConfirmed(false); setRemovalKey(''); setEditingKey(''); setDefinition(emptyDefinition()); setDraftContext(undefined);
    return () => { request.current?.abort(); request.current = null; };
  }, [jobBase, headersKey]);
  useEffect(() => {
    request.current?.abort(); request.current = null; setOptions(null); setPreview(null); setConfirmed(false); setBusy(false); setExplaining(false); setTemplateLoading(false);
  }, [contextKey]);
  useEffect(() => { if (disabled && !request.current && !checkpoint.pending.current) { setPreview(null); setConfirmed(false); } }, [disabled]);
  useEffect(() => { setMessage(null); }, [jobBase, headersKey]);
  const columns = options?.context?.columns.length;
  const canonical = useMemo(() => {
    try { return columns === undefined ? null : normalizeNestedResourceDefinition(definition, columns); }
    catch { return null; /* Show bounded field guidance below. */ }
  }, [definition, columns]);
  const classOptions = options?.context?.classes ?? [];
  const linkOptions = (options?.context?.properties ?? []).filter(entry => entry.types.includes('http://www.w3.org/2002/07/owl#ObjectProperty') && !entry.types.some(type => ['http://www.w3.org/2002/07/owl#AnnotationProperty', 'http://www.w3.org/2002/07/owl#DatatypeProperty'].includes(type)));
  const literalOptions = (options?.context?.properties ?? []).filter(entry => entry.literalRangeSupported || supportsLanguageLiteralProperty(entry));
  const parentOptions = selectableNestedParents(definition, options?.active ?? []).filter(entry => !!entry.source.parentReviewSha256);
  const legacyParent = !!definition.parentKey && options?.active.some(entry => entry.definition.key === definition.parentKey && !entry.source.parentReviewSha256);
  const parentUnavailable = !!definition.parentKey && !parentOptions.some(entry => entry.definition.key === definition.parentKey);
  const unavailableIRIs = [...new Set([
    ...(definition.classIRI && !classOptions.some(entry => entry.iri === definition.classIRI) ? [definition.classIRI] : []),
    ...(definition.propertyIRI && !linkOptions.some(entry => entry.iri === definition.propertyIRI) ? [definition.propertyIRI] : []),
    ...definition.assignments.filter(entry => entry.propertyIRI && !literalOptions.some(property => property.iri === entry.propertyIRI)).map(entry => entry.propertyIRI)
  ])];
  const change = (next: NestedResourceDefinition) => { setDefinition(next); setEdited(true); setPreview(null); setConfirmed(false); setMessage(null); };
  const setAssignment = (index: number, next: NestedResourceDefinition['assignments'][number]) => change({ ...definition, assignments: definition.assignments.map((entry, i) => i === index ? next : entry) });
  const choose = (key: string) => {
    setEditingKey(key); setDefinition(options?.active.find(entry => entry.definition.key === key)?.definition ?? emptyDefinition()); setEdited(false); setPreview(null); setRemovalKey(''); setActor(''); setRationale(''); setConfirmed(false); setMessage(null);
  };
  const discard = () => { setDefinition(options?.active.find(entry => entry.definition.key === editingKey)?.definition ?? emptyDefinition()); setEdited(false); setRemovalKey(''); setActor(''); setRationale(''); setConfirmed(false); setPreview(null); setMessage(null); };
  const run = async (operation: 'options' | 'preview' | 'review') => {
    if (disabled || explaining || templateLoading || checkpoint.pending.current || request.current || (operation === 'options' && dirty) || (operation === 'preview' && (!canonical || parentUnavailable || unavailableIRIs.length > 0 || !options?.revision || removalKey))
      || (operation === 'review' && (!options || (!preview && !removalKey) || !confirmed || !actor.trim() || !rationale.trim() || (!removalKey && action === 'accepted' && preview?.assessment.status !== 'compatible-within-scope')))) return;
    const controller = new AbortController(); request.current = controller; setBusy(true); onBusyChange(true); setMessage(null);
    try {
      const body = operation === 'preview' ? { revision: options!.revision, definition: canonical }
        : operation === 'review' ? { ...(removalKey ? { revision: options!.historyRevision, key: removalKey, action: 'removed' }
          : { revision: preview!.revision, assessmentRevision: preview!.assessmentRevision, definition: preview!.assessment.definition, action }), actor: actor.trim(), rationale: rationale.trim(), confirmed } : undefined;
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]);
      const response = await fetch(jobBase + '/nested-resources/' + operation, { signal, cache: 'no-store', headers: { ...headers, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}) });
      if (response.status === 409) { if (!controller.signal.aborted) { setPreview(null); setMessage('conflict'); } return; }
      if (!response.ok) throw new Error();
      const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, operation === 'options' ? 16 * 1024 * 1024 : 1024 * 1024, signal))); if (controller.signal.aborted) return;
      if (operation === 'options') {
        if (value.schemaVersion !== 'sodpub-nested-resource-options-1' || !Array.isArray(value.active) || !Array.isArray(value.history) || value.active.length > 4) throw new Error();
        setOptions(value); setDraftContext(value.revision ?? undefined); choose('');
      } else if (operation === 'preview') {
        const checked = normalizeNestedResourceDefinition(value.assessment?.definition, options!.context!.columns.length);
        const ancestors = nestedResourceAncestorKeys(checked, options!.active.map(entry => entry.definition));
        const shared = !!checked.identity || ancestors.some(key => options!.active.find(entry => entry.definition.key === key)?.definition.identity !== undefined);
        if (value.revision !== options!.revision || JSON.stringify(checked) !== JSON.stringify(canonical)
          || value.assessment?.methodVersion !== (shared ? SHARED_NESTED_RESOURCE_VERSION : nestedResourceMethodVersion(checked)) || !Array.isArray(value.assessment.literals)
          || (shared ? !isSharedChildIdentityBinding(value.assessment.identityBinding, options!.context!.parentDefinition, checked) : value.assessment.identityBinding !== undefined)) throw new Error();
        setPreview(value); setConfirmed(false); setAction(value.assessment.status === 'compatible-within-scope' || options?.active.some(entry => entry.definition.key === value.assessment.definition.key) ? 'accepted' : 'rejected');
      } else {
        if (value.saved !== true) throw new Error();
        setOptions(null); setPreview(null); setEdited(false); setActor(''); setRationale(''); setConfirmed(false); setRemovalKey(''); setEditingKey(''); setDefinition(emptyDefinition()); setMessage('saved'); onRefresh();
      }
    } catch { if (!controller.signal.aborted) { setMessage('error'); setPreview(null); } }
    finally { onBusyChange(false); if (request.current === controller) { request.current = null; setBusy(false); } }
  };
  return <section aria-label={t('nested.heading')} className="publicationEditor">
    <h4>{t('nested.heading')}</h4><p>{t('nested.scope')}</p>
    <ServerDraftPanel<ChildModelDraftData> templateContext={options?.context ? {columns:options.context.columns.map(c=>c.name)} : undefined} jobBase={jobBase} kind="child-model" contextRevision={options?.revision ?? undefined} inputContextRevision={draftContext}
      data={{ definition, editingKey, actor, rationale }} validate={(value): value is ChildModelDraftData => isChildModelDraftData(value, columns ?? 0)
        && (!value.editingKey || Boolean(options?.active.some(entry => entry.definition.key === value.editingKey)))}
      onRestore={value => { setDefinition(value.definition); setEditingKey(value.editingKey); setActor(value.actor); setRationale(value.rationale);
        setEdited(true); setRemovalKey(''); setPreview(null); setConfirmed(false); setAction('accepted'); setMessage(null); }}
      canEdit={Boolean(options?.context && options.revision) && !removalKey} disabled={disabled || requestBusy || explaining || templateLoading}
      headers={headers} onBusyChange={checkpoint.onChange} t={t} />
    {disabled && <p>{t('instanceRdf.disabled')}</p>}
    <button type="button" disabled={disabled || busy || dirty} onClick={() => void run('options')}>{t('nested.load')}</button>
    {dirty && <button type="button" disabled={busy || explaining || templateLoading} onClick={discard}>{t('nested.discard')}</button>}
    {busy && <p role="status">{t('nested.busy')}</p>}
    {message && <p role={message === 'saved' || message === 'imported' ? 'status' : 'alert'}>{t(`nested.${message}`)}</p>}
    {options && <>
      {!options.context && <p role="alert">{t('nested.unavailable')}</p>}
      {options.context && <fieldset disabled={disabled || busy || explaining || templateLoading || !!removalKey}>
        <label>{t('nested.choose')}<select value={editingKey} disabled={dirty} onChange={e => choose(e.target.value)}><option value="">{t('nested.new')}</option>{options.active.map(entry => <option key={entry.definition.key} value={entry.definition.key}>{entry.definition.key}{entry.stale ? ' *' : ''}</option>)}</select></label>
        <NestedResourceTransfer definition={canonical} columns={options.context.columns.length} retainedKey={editingKey} disabled={disabled || busy || explaining || !!removalKey}
          onChoose={next => { change(next); setActor(''); setRationale(''); setMessage('imported'); }} onLoadingChange={setTemplateLoading} t={t} />
        <label>{t('nested.key')}<input maxLength={32} value={definition.key} disabled={!!editingKey} onChange={e => change({ ...definition, key: e.target.value })} /></label>
        <label>{t('nested.hierarchy.parent')}<select value={definition.parentKey ?? ''} onChange={e => change({ ...definition, parentKey: e.target.value || undefined })}>
          <option value="">{t('nested.hierarchy.primary')}</option>{parentUnavailable && <option value={definition.parentKey}>{definition.parentKey} ({t('nested.notAvailable')})</option>}{parentOptions.map(entry => <option key={entry.definition.key} value={entry.definition.key}>{entry.definition.key}: {entry.definition.classIRI}</option>)}
        </select></label><p>{t('nested.hierarchy.help')}</p>
        {parentUnavailable && <p role="alert">{t('nested.hierarchy.unavailable')}</p>}
        {legacyParent && <p role="alert">{t('targetChild.legacy')}</p>}
        <label>{t('nested.link')}<select value={definition.propertyIRI} onChange={e => change({ ...definition, propertyIRI: e.target.value })}><option value="">—</option>{definition.propertyIRI && !linkOptions.some(entry => entry.iri === definition.propertyIRI) && <option value={definition.propertyIRI}>{definition.propertyIRI} ({t('nested.notAvailable')})</option>}{linkOptions.map(entry => <option key={entry.iri} value={entry.iri}>{entry.iri}</option>)}</select></label>
        <label>{t('nested.class')}<select value={definition.classIRI} onChange={e => change({ ...definition, classIRI: e.target.value })}><option value="">—</option>{definition.classIRI && !classOptions.some(entry => entry.iri === definition.classIRI) && <option value={definition.classIRI}>{definition.classIRI} ({t('nested.notAvailable')})</option>}{classOptions.map(entry => <option key={entry.iri} value={entry.iri}>{entry.iri}</option>)}</select></label>
        <label>{t('nested.prefix')}<input maxLength={2000} value={definition.iriPrefix} onChange={e => change({ ...definition, iriPrefix: e.target.value })} /></label>
        <ChildIdentityRule identity={definition.identity} columns={options.context.columns} onChange={identity => change({ ...definition, identity })} t={t} />
        <NestedPresenceRule presence={definition.presence} inherited={!!definition.parentKey} columns={options.context.columns} onChange={presence => change({ ...definition, presence })} t={t} />
        {definition.assignments.map((entry, index) => {
          const setPolicy = (valuePolicy: LiteralValuePolicy) => setAssignment(index, { ...entry, valuePolicy });
          let invalidRules = false; try { normalizeLiteralValuePolicy(entry.valuePolicy); } catch { invalidRules = true; }
          return <fieldset key={index}><legend>{t('nested.literal')} {index + 1}</legend>
            <label>{t('instanceRdf.column')}<select value={entry.columnIndex < 0 ? '' : entry.columnIndex} onChange={e => setAssignment(index, { ...entry, columnIndex: e.target.value === '' ? -1 : Number(e.target.value) })}><option value="">—</option>{options.context!.columns.map(column => <option key={column.columnIndex} value={column.columnIndex}>{column.columnIndex + 1}: {column.name}</option>)}</select></label>
            <label>{t('propertyCheck.property')}<select value={entry.propertyIRI} onChange={e => setAssignment(index, { ...entry, propertyIRI: e.target.value })}><option value="">—</option>{entry.propertyIRI && !literalOptions.some(property => property.iri === entry.propertyIRI) && <option value={entry.propertyIRI}>{entry.propertyIRI} ({t('nested.notAvailable')})</option>}{literalOptions.map(property => <option key={property.iri} value={property.iri}>{property.iri}</option>)}</select></label>
            <LiteralLanguageInput value={entry.language ?? ''} required={literalOptions.find(property => property.iri === entry.propertyIRI)?.ranges.some(range => range.value === RDF_LANG_STRING) ?? false}
              onChange={language => { const { language: _previous, ...remaining } = entry; setAssignment(index, { ...remaining, ...(language ? { language } : {}) }); }} t={t} />
            <details><summary>{t('nested.rules')}</summary>
              <label><input type="checkbox" role="switch" checked={Boolean(entry.valuePolicy?.required)} onChange={e => setPolicy({ ...entry.valuePolicy, required: e.target.checked })} />{t('propertyCheck.required')}</label>
              <label><input type="checkbox" role="switch" checked={Boolean(entry.valuePolicy?.uniqueValues)} onChange={e => setPolicy({ ...entry.valuePolicy, uniqueValues: e.target.checked })} />{t('propertyCheck.uniqueValues')}</label>
              <LiteralLengthRange range={entry.valuePolicy?.lengthRange} onChange={lengthRange => setPolicy({ ...entry.valuePolicy, lengthRange })} t={t} />
              <LiteralLexicalRules rules={entry.valuePolicy?.lexicalRules} onChange={lexicalRules => setPolicy({ ...entry.valuePolicy, lexicalRules })} t={t} />
              <LiteralNumericRange range={entry.valuePolicy?.numericRange} onChange={numericRange => setPolicy({ ...entry.valuePolicy, numericRange })} t={t} />
              <LiteralAllowedValues values={entry.valuePolicy?.allowedValues} onChange={allowedValues => setPolicy({ ...entry.valuePolicy, allowedValues })} t={t} />
            </details>
            {invalidRules && <p role="alert">{t('nested.invalidRules')}</p>}
            <button type="button" disabled={definition.assignments.length === 1} onClick={() => change({ ...definition, assignments: definition.assignments.filter((_, i) => i !== index) })}>{t('nested.removeLiteral')}</button>
          </fieldset>;
        })}
        <button type="button" disabled={definition.assignments.length >= 8} onClick={() => change({ ...definition, assignments: [...definition.assignments, { columnIndex: -1, propertyIRI: '' }] })}>{t('nested.addLiteral')}</button>
        {edited && !canonical && <p role="alert">{t('nested.invalid')}</p>}
        {!!unavailableIRIs.length && <div role="alert"><p>{t('nested.unavailableDefinitions')}</p><ul>{unavailableIRIs.map(iri => <li key={iri}><code>{iri}</code></li>)}</ul></div>}
        <button type="button" disabled={!canonical || parentUnavailable || unavailableIRIs.length > 0} onClick={() => void run('preview')}>{t('nested.preview')}</button>
      </fieldset>}
      {preview && <div>
        <p role="status">{t(`propertyCheck.status.${preview.assessment.status}`)}</p>
        <NestedDefinitionSummary definition={preview.assessment.definition} t={t} />
        {preview.assessment.hierarchy && <NestedHierarchySummary hierarchy={preview.assessment.hierarchy} t={t} />}
        <NestedAncestorReviews reviews={preview.assessment.ancestorReviews} t={t} />
        <OntologyReasoningEvidence reasoning={preview.assessment.ontologyReasoning} proofs={preview.assessment.rangeProofs} t={t} />
        <OntologyClassCheckEvidence report={preview.assessment.childClassCheck} t={t} />
        <p>{t('nested.rows')}: {preview.assessment.presenceReport?.includedRows ?? preview.assessment.rowCount} / {preview.assessment.rowCount} · {t('nested.domain')}: {t(preview.assessment.linkDomainProven ? 'nested.yes' : 'nested.no')} · {t('nested.range')}: {t(preview.assessment.linkRangeProven ? 'nested.yes' : 'nested.no')}<br />{t('nested.typeFailures')}: {preview.assessment.domainMismatchRows} · {t('nested.collisions')}: {preview.assessment.overlappingSubjects}</p>
        {preview.assessment.presenceReport && <NestedPresenceReport report={preview.assessment.presenceReport} t={t} />}
        <ChildIdentityAssessment report={preview.assessment.sharedIdentity} t={t} />
        {!preview.assessment.childIdentityValid && preview.assessment.presenceReport?.includedRows !== 0 && <p role="alert">{t('nested.identityInvalid')}</p>}
        {preview.assessment.childIdentityIssues.map((entry, index) => <p key={index}>{t('rowModel.row')} {entry.row}: {t(`rowModel.issue.${entry.code}`)}{entry.firstRow !== undefined && <> · {t('propertyCheck.firstRow')}: {entry.firstRow}</>}</p>)}
        {!!preview.assessment.conflictingKeys.length && <p role="alert">{t('nested.conflicting')}: {preview.assessment.conflictingKeys.join(', ')}</p>}
        {preview.assessment.domainFindings.map(entry => <p key={entry.row}>{t('rowModel.row')} {entry.row}: {entry.missingClassIRIs.join(', ')}</p>)}
        {preview.assessment.iriCollisions.map(entry => <p key={entry.row}>{t('rowModel.row')} {entry.row}: <code>{entry.childIRI}</code></p>)}
        <table><caption>{t('nested.examples')}</caption><thead><tr><th>{t('rowModel.row')}</th><th>{t('nested.parentIRI')}</th><th>{t('nested.childIRI')}</th></tr></thead><tbody>{preview.assessment.examples.map(entry => <tr key={entry.row}><td>{entry.row}</td><td><code>{entry.parentIRI}</code></td><td><code>{entry.subjectIRI}</code></td></tr>)}</tbody></table>
        {preview.assessment.literals.map(entry => <details key={entry.columnIndex}><summary>{t('instanceRdf.column')} {entry.columnIndex + 1}: {t(`propertyCheck.status.${entry.status}`)}</summary><p><code>{entry.propertyIRI}</code> · <code>{entry.range}</code></p>
          <OntologyReasoningEvidence reasoning={entry.ontologyReasoning} proofs={entry.classProofs} t={t} />
          <p>{t('propertyCheck.count.valid')}: {entry.counts.valid} · {t('propertyCheck.count.invalid')}: {entry.counts.invalid} · {t('propertyCheck.count.unassessed')}: {entry.counts.unassessed}</p>
          <ul>{entry.reasons.map(reason => <li key={reason}>{t(`propertyCheck.reason.${reason}` as Parameters<TFunction>[0])}</li>)}</ul>
          <ul>{entry.constraints?.findings.map((finding, i) => <li key={i}>{t('rowModel.row')} {finding.row}: {t(`propertyCheck.reason.${finding.reason}`)}{finding.length !== undefined && <> · {finding.length}</>}{finding.firstRow !== undefined && <> · {t('propertyCheck.firstRow')}: {finding.firstRow}</>}</li>)}</ul>
          <ul>{entry.findings.map(finding => <li key={finding.row}>{t('rowModel.row')} {finding.row}: <code>{finding.value}</code>{finding.reason && <> · {t(`propertyCheck.reason.${finding.reason}`)}</>}</li>)}</ul>
        </details>)}
      </div>}
      {preview && <NestedPresenceRowExplorer key={preview.assessmentRevision} jobBase={jobBase} headers={headers} revision={preview.revision} assessmentRevision={preview.assessmentRevision}
        definition={preview.assessment.definition} identityBinding={preview.assessment.identityBinding} rowCount={preview.assessment.rowCount} disabled={disabled || busy || templateLoading || !!removalKey} onBusyChange={setExplaining}
        onConflict={() => { setPreview(null); setConfirmed(false); setMessage('conflict'); }} t={t} />}
      <fieldset disabled={disabled || busy || templateLoading}>
        <label>{t('nested.actor')}<ActorInput maxLength={200} value={actor} onChange={e => { setActor(e.target.value); setConfirmed(false); }} /></label>
        <label>{t('nested.rationale')}<textarea maxLength={2000} value={rationale} onChange={e => { setRationale(e.target.value); setConfirmed(false); }} /></label>
      </fieldset>
      {(preview || removalKey) && <fieldset disabled={disabled || busy || explaining || templateLoading}>
        {removalKey ? <p>{t('nested.removing')}: <strong>{removalKey}</strong></p> : <label>{t('propertyReview.action')}<select value={action} onChange={e => { setAction(e.target.value as 'accepted' | 'rejected'); setConfirmed(false); }}><option value="accepted" disabled={preview?.assessment.status !== 'compatible-within-scope'}>{t('propertyReview.accepted')}</option><option value="rejected" disabled={options.active.some(entry => entry.definition.key === preview?.assessment.definition.key)}>{t('propertyReview.rejected')}</option></select></label>}
        <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{t('nested.confirm')}</label>
        <button type="button" disabled={!confirmed || !actor.trim() || !rationale.trim() || (!removalKey && action === 'accepted' && preview?.assessment.status !== 'compatible-within-scope')} onClick={() => void run('review')}>{t('nested.save')}</button>
      </fieldset>}
      <h5>{t('nested.active')}</h5>{!options.active.length && <p>{t('nested.none')}</p>}
      {options.active.map(entry => <div key={entry.definition.key}>
        <NestedDefinitionSummary definition={entry.definition} t={t} /><p>{t(entry.stale ? 'nested.stale' : 'nested.current')} · {entry.actor} · {entry.timestamp}<br />{entry.rationale}</p>
        <p>{t('nested.hierarchy.depth')}: {entry.depth ?? 1}</p>
        <p>{t(entry.source.parentReviewSha256 ? 'targetChild.stable' : 'targetChild.legacy')}</p>
        {!!entry.dependentKeys?.length && <p>{t('nested.hierarchy.removeBlocked')}: {entry.dependentKeys.join(', ')}</p>}
        <button type="button" disabled={disabled || busy || dirty || !!entry.dependentKeys?.length} onClick={() => { setRemovalKey(entry.definition.key); setPreview(null); setActor(''); setRationale(''); setConfirmed(false); setMessage(null); }}>{t('nested.removeModel')} {entry.definition.key}</button>
      </div>)}
      <details><summary>{t('nested.history')} ({options.historyCount})</summary>{options.history.map((entry, index) => <div key={index}>
        <p><strong>{t(`nested.action.${entry.action}`)}</strong> · {entry.actor} · {entry.timestamp}<br />{entry.rationale}</p><NestedDefinitionSummary definition={entry.definition} t={t} />
        <NestedAncestorReviews reviews={entry.assessment?.ancestorReviews} t={t} />
        <p>SHA-256: <code>{entry.source.sourceSha256}</code> / <code>{entry.source.csvwSha256}</code></p>
      </div>)}</details>
    </>}
  </section>;
}
export function NestedPresenceReport({ report, t }: { report: NonNullable<Preview['assessment']['presenceReport']>; t: TFunction }) {
  return <div>
    <p>{t('nested.presence.included')}: {report.includedRows} · {t('nested.presence.excluded')}: {report.excludedRows}</p>
    {report.conditionReport && <>
      <ul>{report.conditionReport.conditions.map((condition, index) => <li key={index}>{condition.expressionPath && <>{presenceNodePath(condition.expressionPath, t)} · </>}<NestedConditionSummary condition={condition} t={t} /> · {t('nested.condition.matches')}: {condition.matchedRows}
        {condition.numericRange !== undefined && <> · {t('nested.condition.numericEmpty')}: {condition.numericEmptyValues} · {t('nested.condition.numericInvalid')}: {condition.numericInvalidValues}</>}
      </li>)}</ul>
      {report.conditionReport.expression && <><p>{t('nested.expression.matchesScope')} · {t('nested.expression.matches')}: {report.conditionReport.expression.matchedRows}</p>
        <table><caption>{t('nested.expression.nodeMatches')}</caption><thead><tr><th>{t('nested.expression.node')}</th><th>{t('nested.expression.kind')}</th><th>{t('nested.condition.matches')}</th></tr></thead><tbody>{report.conditionReport.expression.nodes.map(node => <tr key={node.path.join('.')}><td>{presenceNodePath(node.path, t)}</td><td>{t(`nested.expression.${node.operator}`)}</td><td>{node.matchedRows}</td></tr>)}</tbody></table>
      </>}
      {report.conditionReport.numericInvalidRows > 0 && <p role="alert">{t('nested.condition.numericBlocked')} {t('nested.presence.populatedRows')}: {report.conditionReport.numericInvalidRows} · {t('nested.condition.numericInvalid')}: {report.conditionReport.numericInvalidValues}</p>}
      {!!report.conditionReport.numericFindings.length && <details><summary>{t('nested.condition.numericFindings')}</summary><ul>{report.conditionReport.numericFindings.map((finding, index) => <li key={index}>{t('rowModel.row')} {finding.row} · {t('nested.condition.heading')} {finding.conditionIndex + 1}{finding.expressionPath && <> · {t('nested.expression.node')} {presenceNodePath(finding.expressionPath, t)}</>} · {t('instanceRdf.column')} {finding.columnIndex + 1}: <code>{JSON.stringify(finding.value)}</code>{finding.truncated && <> · {t('nested.condition.truncated')}</>}</li>)}</ul></details>}
    </>}
    {report.includedRows === 0 && <p role="alert">{t('nested.presence.noChildren')}</p>}
    {report.excludedRowsWithValues > 0 && <><p role="alert">{t('nested.presence.valuesBlocked')} {t('nested.presence.populatedRows')}: {report.excludedRowsWithValues} · {t('nested.presence.populatedValues')}: {report.excludedNonemptyValues}</p>
      <ul>{report.excludedValueFindings.map(entry => <li key={entry.row}><NestedExcludedRow entry={entry} t={t} /></li>)}</ul>
    </>}
    {!!report.excludedExamples.length && <details><summary>{t('nested.presence.excludedExamples')}</summary><ul>{report.excludedExamples.map(entry => <li key={entry.row}><NestedExcludedRow entry={entry} t={t} /></li>)}</ul></details>}
  </div>;
}
function NestedExcludedRow({ entry, t }: { entry: NonNullable<Preview['assessment']['presenceReport']>['excludedExamples'][number]; t: TFunction }) {
  return <>{t('rowModel.row')} {entry.row}{entry.nonemptyColumnIndices.length > 0 && <> · {t('nested.presence.nonemptyColumns')}: {entry.nonemptyColumnIndices.map(index => index + 1).join(', ')}</>}
    {!!entry.missingAncestorKeys?.length && <p>{t('nested.hierarchy.missingAncestors')}: {entry.missingAncestorKeys.join(', ')}</p>}
    {entry.conditionResults && <ul>{entry.conditionResults.map(condition => <li key={condition.conditionIndex}>{t('nested.condition.heading')} {condition.conditionIndex + 1}{condition.expressionPath && <> · {presenceNodePath(condition.expressionPath, t)}</>}: {t(condition.matched ? 'nested.yes' : 'nested.no')}</li>)}</ul>}
    {entry.expressionResults && <details><summary>{t('nested.expression.rowResults')}</summary><ul>{entry.expressionResults.map(node => <li key={node.path.join('.')}>{presenceNodePath(node.path, t)} · {t(`nested.expression.${node.operator}`)}: {t(node.matched ? 'nested.yes' : 'nested.no')}</li>)}</ul></details>}
  </>;
}
