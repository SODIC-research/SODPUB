import { ActorInput, useActorState } from "../authentication.js";
import { normalizeAllowedLiteralValues, normalizeLiteralValuePolicy, type LiteralValuePolicy } from '../../../../packages/core/src/literalConstraints.js';
import { isRestrictedIntegerRange } from '../../../../packages/core/src/integerLiteral.js';
import { LiteralAllowedValues } from './LiteralAllowedValues.js';
import { LiteralPolicySummary } from './LiteralPolicySummary.js';
import { LiteralNumericRange } from './LiteralNumericRange.js';
import { LiteralLengthRange } from './LiteralLengthRange.js';
import { LiteralLexicalRules } from './LiteralLexicalRules.js';
import { LiteralPolicyPresets } from './LiteralPolicyPresets.js';
import { LiteralPolicyTransfer } from './LiteralPolicyTransfer.js';
import { ColumnLiteralProfile } from './ColumnLiteralProfile.js';
import { PropertyCandidateComparison } from './PropertyCandidateComparison.js';
import ImportedPropertyRanking from './ImportedPropertyRanking.js';
import { normalizeLiteralLexicalRules } from '../../../../packages/core/src/literalLexical.js';
import { normalizeLiteralLengthRange } from '../../../../packages/core/src/literalLength.js';
import { TypeFindings } from './ConditionalClasses.js';
import { LITERAL_LANGUAGE_VERSION, RDF_LANG_STRING, normalizeLiteralLanguage, supportsLanguageLiteralProperty } from '../../../../packages/core/src/literalLanguage.js';
import LiteralLanguageInput from './LiteralLanguageInput.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TFunction } from '../i18n.js';
import type { readRowPropertyOptions, checkRowProperty } from '../../../../services/api/src/rowSubjectModels.js';
import { isLiteralMappingDraftData, type LiteralMappingDraftData } from '../../../../packages/core/src/modelingDrafts.js';
import ServerDraftPanel from './ServerDraftPanel.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';
import { OntologyReasoningEvidence, OntologyClassCheckEvidence } from './OntologyReasoningEvidence.js';
type Options = Awaited<ReturnType<typeof readRowPropertyOptions>>;
type Report = Awaited<ReturnType<typeof checkRowProperty>>;

export default function PropertyApplicability({ jobBase, headers, t, disabled, contextKey, onDirtyChange, onRefresh, onBusyChange }: {
  jobBase: string; headers: Record<string, string>; t: TFunction; disabled: boolean; contextKey: string; onDirtyChange: (dirty: boolean) => void; onRefresh: () => void; onBusyChange: (busy: boolean) => void;
}) {
  const checkpoint = useModelingDraftActivity(onBusyChange);
  const [inputContext, setInputContext] = useState<string>();
  const [selectionEdited, setSelectionEdited] = useState(false), restoredSelection = useRef<string | null>(null);
  const [actor, setActor, manualActor] = useActorState(), [rationale, setRationale] = useState(''), [confirmed, setConfirmed] = useState(false);
  const [action, setAction] = useState('accepted'), [saved, setSaved] = useState(false);
  const [valuePolicy, setValuePolicy] = useState<LiteralValuePolicy | undefined>();
  const [language, setLanguage] = useState(''), [languageEdited, setLanguageEdited] = useState(false);
  let canonicalLanguage: string | undefined, invalidLanguage = false;
  try { canonicalLanguage = language ? normalizeLiteralLanguage(language) : undefined; } catch { invalidLanguage = true; }
  const [policyEdited, setPolicyEdited] = useState(false);
  let invalidPolicy = false;
  let canonicalPolicy: LiteralValuePolicy | undefined;
  try { canonicalPolicy = normalizeLiteralValuePolicy(valuePolicy); } catch { invalidPolicy = true; }
  let invalidAllowedValues = false;
  try { if (valuePolicy?.allowedValues !== undefined) normalizeAllowedLiteralValues(valuePolicy.allowedValues); } catch { invalidAllowedValues = true; }
  let invalidLength = false;
  try { if (valuePolicy?.lengthRange !== undefined) normalizeLiteralLengthRange(valuePolicy.lengthRange); } catch { invalidLength = true; }
  let invalidLexical = false;
  try { if (valuePolicy?.lexicalRules !== undefined) normalizeLiteralLexicalRules(valuePolicy.lexicalRules); } catch { invalidLexical = true; }
  const dirty = Boolean(manualActor || rationale || confirmed || policyEdited || languageEdited || selectionEdited);
  const [options, setOptions] = useState<Options | null>(null), [report, setReport] = useState<Report | null>(null);
  const [column, setColumn] = useState(''), [property, setProperty] = useState('');
  const propertySelect = useRef<HTMLSelectElement | null>(null);
  const [propertyQuery, setPropertyQuery] = useState(''), [literalOnly, setLiteralOnly] = useState(false);
  const [requestBusy, setBusy] = useState(false), [templateLoading, setTemplateLoading] = useState(false), [error, setError] = useState<'error' | 'conflict' | null>(null);
  const templateReading = useRef(false);
  const onTemplateLoadingChange = useCallback((value: boolean) => { templateReading.current = value; setTemplateLoading(value); checkpoint.onTemplateChange(value); }, [checkpoint.onTemplateChange]);
  const busy = requestBusy || templateLoading || checkpoint.busy;
  useEffect(() => { onDirtyChange(dirty || busy); return () => onDirtyChange(false); }, [dirty, busy, onDirtyChange]);
  const request = useRef<AbortController | null>(null);
  const headersKey = JSON.stringify(headers);
  useEffect(() => {
    request.current?.abort(); request.current = null; checkpoint.onRequestChange(false); setOptions(null); setReport(null); setError(null); setBusy(false); setConfirmed(false);
    setPropertyQuery(''); setLiteralOnly(false);
    return () => { request.current?.abort(); request.current = null; checkpoint.onRequestChange(false); };
  }, [jobBase, headersKey, contextKey]);
  const run = async (check: boolean) => {
    if (disabled || templateReading.current || checkpoint.pending.current || request.current || (!check && dirty) || (check && (!options || column === '' || !selected || invalidPolicy || invalidLanguage))) return;
    const controller = new AbortController(); request.current = controller; checkpoint.onRequestChange(true);
    setBusy(true); setError(null); setReport(null); setConfirmed(false); setSaved(false);
    if (!check) { setOptions(null); setColumn(''); setProperty(''); }
    try {
      const response = await fetch(jobBase + '/row-subject-model/' + (check ? 'check-property' : 'properties'), {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]), redirect: 'error', cache: 'no-store', headers: { ...headers, ...(check ? { 'Content-Type': 'application/json' } : {}) },
        ...(check ? { method: 'POST', body: JSON.stringify({ revision: options!.revision, columnIndex: Number(column), propertyIRI: property, ...(canonicalLanguage ? { language: canonicalLanguage } : {}), ...(canonicalPolicy ? { valuePolicy: canonicalPolicy } : {}) }) } : {})
      });
      if (response.status === 409) { if (!controller.signal.aborted) { setOptions(null); setError('conflict'); } return; }
      if (!response.ok) throw new Error();
      const value = await response.json();
      if (controller.signal.aborted) return;
      if (check) {
        if (!['sodpub-ontology-applicability-1', 'sodpub-ontology-applicability-2', 'sodpub-ontology-applicability-3', 'sodpub-ontology-applicability-4', 'sodpub-ontology-applicability-5', 'sodpub-ontology-applicability-6', 'sodpub-ontology-applicability-7', 'sodpub-ontology-applicability-8', 'sodpub-ontology-applicability-9', 'sodpub-ontology-applicability-10', 'sodpub-ontology-applicability-11', 'sodpub-ontology-applicability-12', 'sodpub-ontology-applicability-13', 'sodpub-ontology-applicability-14'].includes(value.assessment?.methodVersion) || !Array.isArray(value.assessment.findings)
          || value.assessment.language !== canonicalLanguage || value.assessment.methodVersion === 'sodpub-ontology-applicability-14' && value.assessment.literalLanguageVersion !== LITERAL_LANGUAGE_VERSION) throw new Error();
        setReport(value);
        setAction(value.assessment.status === 'compatible-within-scope' ? 'accepted' : 'rejected');
      } else {
        if (value.schemaVersion !== 'sodpub-property-options-1' || !Array.isArray(value.properties) || !Array.isArray(value.columns)) throw new Error();
        setOptions(value); setInputContext(value.revision);
      }
    } catch { if (!controller.signal.aborted) setError('error'); }
    finally { if (request.current === controller) { request.current = null; checkpoint.onRequestChange(false); setBusy(false); } }
  };
  const selected = options?.properties.find(p => p.iri === property);
  const query = propertyQuery.trim().toLowerCase();
  const filteredProperties = options?.properties.filter(p => (!literalOnly || p.literalRangeSupported || supportsLanguageLiteralProperty(p))
    && (!query || [p.iri, ...p.labels.map(label => label.value), ...p.domains.map(domain => domain.value), ...p.ranges.map(range => range.value)].some(value => value.toLowerCase().includes(query)))) ?? [];
  const visibleProperties = selected && !filteredProperties.some(p => p.iri === selected.iri) ? [selected, ...filteredProperties] : filteredProperties;
  const active = column === '' ? undefined : options?.activeAssignments.find(a => a.columnIndex === Number(column) && a.propertyIRI === property);
  const policySelection = JSON.stringify([options?.revision ?? '', column, property]);
  useEffect(() => {
    if (!options) return;
    if (restoredSelection.current === policySelection) { restoredSelection.current = null; return; }
    if (!policyEdited) { setValuePolicy(active?.valuePolicy); setPolicyEdited(false); }
    if (!languageEdited) { setLanguage(active?.language ?? ''); setLanguageEdited(false); }
    setConfirmed(false); setReport(null);
  }, [policySelection]);
  const updatePolicy = (next: LiteralValuePolicy) => {
    setValuePolicy(next);
    try { setPolicyEdited(JSON.stringify(normalizeLiteralValuePolicy(next)) !== JSON.stringify(active?.valuePolicy)); } catch { setPolicyEdited(true); }
    setReport(null); setConfirmed(false); setSaved(false);
  };
  const changePolicy = (key: 'required' | 'uniqueValues', enabled: boolean) => updatePolicy({ ...valuePolicy, [key]: enabled });
  const updateLanguage = (next: string) => {
    setLanguage(next);
    try { setLanguageEdited((next ? normalizeLiteralLanguage(next) : undefined) !== active?.language); } catch { setLanguageEdited(true); }
    setReport(null); setConfirmed(false); setSaved(false);
  };
  const save = async () => {
    if (disabled || templateReading.current || checkpoint.pending.current || request.current || !report || !confirmed || !actor.trim() || !rationale.trim()) return;
    const controller = new AbortController(); request.current = controller; checkpoint.onRequestChange(true); setBusy(true); setError(null); setSaved(false);
    try {
      const response = await fetch(jobBase + '/row-subject-model/review-property', { method: 'POST', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]), redirect: 'error', cache: 'no-store',
        headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ columnIndex: report.assessment.columnIndex,
          propertyIRI: report.assessment.propertyIRI, ...(report.assessment.language ? { language: report.assessment.language } : {}), ...(report.assessment.valuePolicy ? { valuePolicy: report.assessment.valuePolicy } : {}), assessmentRevision: report.assessmentRevision, action, actor: actor.trim(), rationale: rationale.trim(), confirmed }) });
      if (controller.signal.aborted) return;
      if (response.status === 409) { setReport(null); setOptions(null); setError('conflict'); return; }
      if (!response.ok) throw new Error();
      setReport(null); setOptions(null); setActor(''); setRationale(''); setSelectionEdited(false); setPolicyEdited(false); setLanguageEdited(false); setSaved(true); onRefresh();
    } catch { if (!controller.signal.aborted) { setError('error'); setReport(null); } }
    finally { if (request.current === controller) { request.current = null; checkpoint.onRequestChange(false); setBusy(false); setConfirmed(false); } }
  };
  return <section aria-label={t('propertyCheck.heading')}>
    <h4>{t('propertyCheck.heading')}</h4><p>{t('propertyCheck.scope')}</p>
    <ServerDraftPanel<LiteralMappingDraftData> templateContext={options ? {columns:options.columns.map(c=>c.name)} : undefined} jobBase={jobBase} kind="literal-mapping" headers={headers} t={t}
      data={{ column, property, ...(language ? { language } : {}), valuePolicy, actor, rationale }} contextRevision={options?.revision} inputContextRevision={inputContext}
      validate={(value): value is LiteralMappingDraftData => isLiteralMappingDraftData(value, options?.columns.length ?? 0)}
      canEdit={Boolean(options)} disabled={disabled || requestBusy || templateLoading} onBusyChange={checkpoint.onChange}
      onRestore={value => {
        restoredSelection.current = JSON.stringify([options!.revision, value.column, value.property]);
        setColumn(value.column); setProperty(value.property); setLanguage(value.language ?? ''); setValuePolicy(value.valuePolicy); setActor(value.actor); setRationale(value.rationale);
        setSelectionEdited(true); setPolicyEdited(true); setLanguageEdited(true); setReport(null); setConfirmed(false); setAction('accepted'); setError(null); setSaved(false);
      }} />
    {disabled && <p>{t('propertyCheck.unsaved')}</p>}
    <button type="button" className="secondaryAction" disabled={disabled || busy || dirty} onClick={() => void run(false)}>{t('propertyCheck.load')}</button>
    {dirty && <button type="button" disabled={busy} onClick={() => { if (window.confirm(t('rowModel.discardConfirm'))) { setActor(''); setRationale(''); setConfirmed(false); setColumn(''); setProperty(''); setLanguage(''); setLanguageEdited(false); setValuePolicy(undefined); setPolicyEdited(false); setSelectionEdited(false); setReport(null); } }}>{t('rowModel.discard')}</button>}
    {options && (!disabled || busy) && <fieldset disabled={busy}>
      <p>{t('propertyCheck.class')}: <code>{options.classIRIs.join(' + ')}</code></p>
      {options.properties.length === 0 && <p>{t('propertyCheck.empty')}</p>}
      <label>{t('propertyCheck.column')}<select value={column} onChange={e => { setColumn(e.target.value); setSelectionEdited(true); setReport(null); setError(null); }}><option value="">—</option>{options.columns.map(c => <option key={c.columnIndex} value={c.columnIndex}>{c.columnIndex + 1}: {c.name}</option>)}</select></label>
      <label>{t('propertyCheck.searchProperties')}<input type="search" maxLength={200} value={propertyQuery} onChange={e => setPropertyQuery(e.target.value)} /></label>
      <label>{t('propertyCheck.catalogScope')}<select value={literalOnly ? 'literal' : 'all'} onChange={e => setLiteralOnly(e.target.value === 'literal')}><option value="all">{t('propertyCheck.catalogAll')}</option><option value="literal">{t('propertyCheck.catalogLiteral')}</option></select></label>
      <p>{t('propertyCheck.catalogMatches')}: {filteredProperties.length} / {options.properties.length}. {t('propertyCheck.catalogScopeHelp')}</p>
      <label>{t('propertyCheck.property')}<select ref={propertySelect} value={property} onChange={e => { setProperty(e.target.value); setSelectionEdited(true); setReport(null); setError(null); }}><option value="">—</option>{property && !selected && <option value={property}>{property}</option>}{visibleProperties.map(p => <option key={p.iri} value={p.iri}>{p.iri}</option>)}</select></label>
      {selected?.ranges.some(r => ['http://www.w3.org/2001/XMLSchema#dateTime', 'http://www.w3.org/2001/XMLSchema#time'].includes(r.value)) && <p>{t('propertyCheck.temporalHelp')}</p>}
      {selected?.ranges.some(r => isRestrictedIntegerRange(r.value)) && <p>{t('propertyCheck.integerHelp')}</p>}
      {selected && <p>Domain: {selected.domains.map(d => d.value).join(', ') || '—'}<br />Range: {selected.ranges.map(r => r.value).join(', ') || '—'}</p>}
      <p>{t('propertyCheck.valueRulesHelp')}</p>
      {column !== '' && <ColumnLiteralProfile key={JSON.stringify([jobBase, headersKey, options.revision, column])} jobBase={jobBase} headers={headers} revision={options.revision} columnIndex={Number(column)} policy={valuePolicy} canApply={!!property} onChoose={updatePolicy} t={t} />}
      <LiteralLanguageInput value={language} required={selected?.ranges.length === 1 && selected.ranges[0].value === RDF_LANG_STRING} onChange={updateLanguage} t={t} />
      {languageEdited && <button type="button" onClick={() => { setLanguage(active?.language ?? ''); setLanguageEdited(false); setReport(null); setConfirmed(false); }}>{t('literalLanguage.restore')}</button>}
      {column !== '' && <PropertyCandidateComparison key={JSON.stringify([jobBase, headersKey, options.revision, column, canonicalPolicy, canonicalLanguage, invalidPolicy, invalidLanguage, filteredProperties.slice(0, 10).map(p => p.iri)])} jobBase={jobBase} headers={headers} revision={options.revision} columnIndex={Number(column)} propertyIRIs={filteredProperties.slice(0, 10).map(p => p.iri)} language={canonicalLanguage} policy={canonicalPolicy} invalid={invalidPolicy || invalidLanguage} t={t} />}
      <LiteralPolicyPresets onChoose={updatePolicy} t={t} />
      <LiteralPolicyTransfer key={JSON.stringify([jobBase, headersKey, column, property])} policy={valuePolicy} invalid={invalidPolicy} onChoose={updatePolicy} onLoadingChange={onTemplateLoadingChange} t={t} />
      <label><input type="checkbox" role="switch" checked={Boolean(valuePolicy?.required)} onChange={e => changePolicy('required', e.target.checked)} />{t('propertyCheck.required')}</label>
      <label><input type="checkbox" role="switch" checked={Boolean(valuePolicy?.uniqueValues)} onChange={e => changePolicy('uniqueValues', e.target.checked)} />{t('propertyCheck.uniqueValues')}</label>
      <LiteralNumericRange range={valuePolicy?.numericRange} onChange={numericRange => updatePolicy({ ...valuePolicy, numericRange })} t={t} />
      <LiteralAllowedValues values={valuePolicy?.allowedValues} onChange={allowedValues => updatePolicy({ ...valuePolicy, allowedValues })} t={t} />
      <LiteralLengthRange range={valuePolicy?.lengthRange} onChange={lengthRange => updatePolicy({ ...valuePolicy, lengthRange })} t={t} />
      <LiteralLexicalRules rules={valuePolicy?.lexicalRules} onChange={lexicalRules => updatePolicy({ ...valuePolicy, lexicalRules })} t={t} />
      {invalidPolicy && <p role="alert">{t(invalidLexical ? 'propertyCheck.lexicalError' : invalidLength ? 'propertyCheck.lengthError' : invalidAllowedValues ? 'propertyCheck.allowedValuesError' : 'propertyCheck.numericRangeError')}</p>}
      {policyEdited && <button type="button" onClick={() => { setValuePolicy(active?.valuePolicy); setPolicyEdited(false); setReport(null); setConfirmed(false); }}>{t('propertyCheck.restoreRules')}</button>}
      <label>{t('propertyReview.actor')}<ActorInput maxLength={200} value={actor} onChange={e => { setActor(e.target.value); setConfirmed(false); }} /></label>
      <label>{t('propertyReview.rationale')}<textarea maxLength={2000} value={rationale} onChange={e => { setRationale(e.target.value); setConfirmed(false); }} /></label>
      <button type="button" disabled={column === '' || !selected || invalidPolicy || invalidLanguage} onClick={() => void run(true)}>{t('propertyCheck.check')}</button>
    </fieldset>}
    {options && column !== '' && (!disabled || busy) && <ImportedPropertyRanking jobBase={jobBase} headers={headers} revision={options.revision} ontologyImportId={options.ontologyImportId}
      columnIndex={Number(column)} policy={canonicalPolicy} language={canonicalLanguage} disabled={disabled || busy || invalidPolicy || invalidLanguage} onBusyChange={checkpoint.onAssistanceChange} t={t}
      onChoose={propertyIRI => {
        if (disabled || busy || invalidPolicy || invalidLanguage || !options.properties.some(entry => entry.iri === propertyIRI)) return;
        setProperty(propertyIRI); setSelectionEdited(true); setReport(null); setConfirmed(false); setSaved(false); setError(null);
        requestAnimationFrame(() => { propertySelect.current?.focus({ preventScroll: true }); propertySelect.current?.scrollIntoView({ block: 'center' }); });
      }} />}
    {busy && <p role="status">{t('propertyCheck.busy')}</p>}
    {error && <p role="alert">{t(`propertyCheck.${error}`)}</p>}
    {saved && <p role="status">{t('propertyReview.saved')}</p>}
    {report && !disabled && <div>
      <p role="status">{t(`propertyCheck.status.${report.assessment.status}`)}</p>
      <p>{t('propertyCheck.snapshot')}</p>
      {report.assessment.literalLanguageVersion && <p>{t('literalLanguage.input')}: <code>{report.assessment.language ?? t('literalLanguage.none')}</code></p>}
      {report.assessment.literalDatatype && <p>{t('literalLanguage.datatype')}: <code>{report.assessment.literalDatatype}</code></p>}
      <OntologyReasoningEvidence reasoning={report.assessment.ontologyReasoning} proofs={report.assessment.classProofs} t={t} />
      <OntologyClassCheckEvidence report={report.assessment.classCheck} t={t} />
      {report.assessment.constraints && <div>
        {report.assessment.constraints.invalidCharacterValues !== undefined && <>
          <p>{t('propertyCheck.invalidCharacters')}: {report.assessment.constraints.invalidCharacterValues} · {t('propertyCheck.missingPrefixes')}: {report.assessment.constraints.missingPrefixValues} · {t('propertyCheck.missingSuffixes')}: {report.assessment.constraints.missingSuffixValues} · {t('propertyCheck.outerWhitespaceValues')}: {report.assessment.constraints.outerWhitespaceValues}</p>
          <LiteralPolicySummary policy={{ lexicalRules: report.assessment.valuePolicy?.lexicalRules }} t={t} />
        </>}
        {report.assessment.constraints.tooShortValues !== undefined && <p>{t('propertyCheck.tooShort')}: {report.assessment.constraints.tooShortValues} · {t('propertyCheck.tooLong')}: {report.assessment.constraints.tooLongValues}</p>}
        {report.assessment.valuePolicy?.lengthRange && <LiteralPolicySummary policy={{ lengthRange: report.assessment.valuePolicy.lengthRange }} t={t} />}
        <p>{t('propertyCheck.missingRequired')}: {report.assessment.constraints.missingRequired} · {t('propertyCheck.duplicateRows')}: {report.assessment.constraints.duplicateRows} · {t('propertyCheck.duplicatedValues')}: {report.assessment.constraints.duplicatedValues}</p>
        {report.assessment.constraints.disallowedValues !== undefined && <p>{t('propertyCheck.disallowedValues')}: {report.assessment.constraints.disallowedValues}</p>}
        {report.assessment.valuePolicy?.allowedValues && <details><summary>{t('propertyCheck.reviewedAllowedValues')}</summary><ul>{report.assessment.valuePolicy.allowedValues.map(value => <li key={value}><code>{JSON.stringify(value)}</code></li>)}</ul></details>}
        {report.assessment.constraints.invalidNumericValues !== undefined && <p>{t('propertyCheck.invalidNumericValues')}: {report.assessment.constraints.invalidNumericValues} · {t('propertyCheck.outsideNumericRange')}: {report.assessment.constraints.outsideNumericRange}</p>}
        {report.assessment.valuePolicy?.numericRange && <p>{t('propertyCheck.reviewedRange')}: <code>{report.assessment.valuePolicy.numericRange.min === undefined || report.assessment.valuePolicy.numericRange.minInclusive === false ? '(' : '['}{report.assessment.valuePolicy.numericRange.min ?? '−∞'} … {report.assessment.valuePolicy.numericRange.max ?? '+∞'}{report.assessment.valuePolicy.numericRange.max === undefined || report.assessment.valuePolicy.numericRange.maxInclusive === false ? ')' : ']'}</code></p>}
        {report.assessment.constraints.findings.length > 0 && <ul aria-label={t('propertyCheck.constraintFindings')}>{report.assessment.constraints.findings.map(f => <li key={`${f.row}:${f.reason}`}>{t('rowModel.row')} {f.row}: {t(`propertyCheck.reason.${f.reason}`)}{f.firstRow !== undefined && <> {t('propertyCheck.firstRow')}: {f.firstRow}</>}{f.length !== undefined && <> {t('propertyCheck.measuredLength')}: {f.length}</>}</li>)}</ul>}
      </div>}
      {report.assessment.integerBounds && <p>{t('propertyCheck.integerBounds')}: {report.assessment.integerBounds.min ?? '−∞'} … {report.assessment.integerBounds.max ?? '+∞'}</p>}
      {report.assessment.temporalCounts && <p>{t('propertyCheck.withTimezone')}: {report.assessment.temporalCounts.withTimezone} · {t('propertyCheck.withoutTimezone')}: {report.assessment.temporalCounts.withoutTimezone}</p>}
      {report.assessment.conditionalClasses && <p>{t('rowModel.conditionalChecks')} {t('rowModel.sourceTypeFailures')}: {report.assessment.domainMismatchRows}</p>}
      <TypeFindings findings={report.assessment.domainFindings} t={t} />
      <p>{t('propertyReview.current')}: <code>{options?.appliedProperties[Number(column)]?.propertyIRI ?? '—'}</code> / <code>{JSON.stringify(options?.appliedProperties[Number(column)]?.datatype ?? null)}</code>
        {options?.appliedProperties[Number(column)]?.language && <> <code>@{options.appliedProperties[Number(column)].language}</code></>}</p>
      <p>{t('propertyCheck.class')}: <code>{(report.assessment.classIRIs ?? [report.assessment.classIRI]).join(' + ')}</code><br />{t('propertyCheck.property')}: <code>{report.assessment.propertyIRI}</code></p>
      <ul>{Object.entries(report.assessment.counts).map(([name, count]) => <li key={name}>{t(`propertyCheck.count.${name}` as Parameters<TFunction>[0])}: {count}</li>)}</ul>
      <ul>{report.assessment.reasons.map(reason => <li key={reason}>{t(`propertyCheck.reason.${reason}` as Parameters<TFunction>[0])}</li>)}</ul>
      {report.assessment.findings.length > 0 && <table><caption>{t('propertyCheck.findings')}</caption><thead><tr><th>{t('rowModel.row')}</th><th>{t('propertyCheck.value')}</th></tr></thead><tbody>{report.assessment.findings.map(f => <tr key={f.row}><td>{f.row}</td><td><code>{f.value}</code> ({t(`propertyCheck.count.${f.result}`)}){f.reason && <>: {t(`propertyCheck.reason.${f.reason}`)}</>}</td></tr>)}</tbody></table>}
      <fieldset disabled={busy}>
        <label>{t('propertyReview.action')}<select value={action} onChange={e => { setAction(e.target.value); setConfirmed(false); }}>
          <option value="accepted" disabled={report.assessment.status !== 'compatible-within-scope'}>{t('propertyReview.accepted')}</option>
          <option value="rejected" disabled={!!active}>{t('propertyReview.rejected')}</option>
          <option value="removed" disabled={!active || policyEdited}>{t('propertyReview.removed')}</option>
        </select></label>
        <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{t('propertyReview.confirm')}</label>
        <button type="button" disabled={!confirmed || !actor.trim() || !rationale.trim() || (action === 'accepted' && report.assessment.status !== 'compatible-within-scope') || (action === 'rejected' && !!active) || (action === 'removed' && !active)} onClick={() => void save()}>{t('propertyReview.save')}</button>
      </fieldset>
    </div>}
    {options && <details className="propertyReviewHistory"><summary>{t('propertyReview.history')} ({options.historyCount})</summary>
      <ol reversed start={options.historyCount}>{options.history.map((h, i) => <li key={i} data-review-action={h.action}>
        <p>{h.timestamp} · {h.actor} · {h.columnIndex + 1} · <code>{h.propertyIRI}</code> · {t(`propertyReview.${h.action}`)} · {h.rationale}</p>
        <p>{t('propertyReview.assessedRange')}: <code>{h.range ?? '—'}</code><br />{t('propertyReview.csvwDatatype')}: <code>{h.datatype || '—'}</code></p>
        <LiteralPolicySummary policy={h.valuePolicy} t={t} />
        {h.language && <p>{t('literalLanguage.input')}: <code>{h.language}</code></p>}
      </li>)}</ol>
    </details>}
  </section>;
}
