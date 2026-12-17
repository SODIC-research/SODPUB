import { useEffect, useRef, useState } from 'react';
import type { explainTargetRelationRow, previewTargetRowRelation } from '../../../../services/api/src/targetRowRelations.js';
import { NestedPresenceRowObservation } from './NestedPresenceRow.js';
import { ReferencePolicySummary } from './ReferencePolicy.js';
import type { TFunction } from '../i18n.js';
import { OntologyReasoningEvidence } from './OntologyReasoningEvidence.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { REFERENCE_VALUE_ISSUES } from '../../../../packages/core/src/referenceValues.js';
import { SHARED_RESOURCE_RELATION_VERSION } from '../../../../packages/core/src/sharedResourceRelations.js';
import { SHARED_RESOURCE_VIEW_VERSION } from '../../../../packages/core/src/sharedResourceContext.js';

type Preview = Awaited<ReturnType<typeof previewTargetRowRelation>>;
type Observation = Awaited<ReturnType<typeof explainTargetRelationRow>>;
const resolutions = ['empty-reference', 'incomplete-reference', 'invalid-reference', 'target-row-missing', 'target-child-absent', 'resolved-child', 'source-child-absent', 'resolved-primary'] as const;
function Membership({ value, t }: { value: Observation['applicability']['domain']; t: TFunction }) {
  return <div><p>{t(`targetChild.membership.${value.status}`)}</p>
    <OntologyReasoningEvidence reasoning={value.ontologyReasoning} proofs={value.classProofs} t={t} />
    {!!value.requiredClassIRIs.length && <p>{t('targetChild.requiredClasses')}: <code>{value.requiredClassIRIs.join(' + ')}</code></p>}
    {!!value.missingClassIRIs.length && <p role="alert">{t('targetChild.missingClasses')}: <code>{value.missingClassIRIs.join(' + ')}</code></p>}
    {value.unsupportedTerms > 0 && <p>{t('targetChild.unsupportedTerms')}: {value.unsupportedTerms}</p>}
  </div>;
}
export function TargetRelationRowExplorer({ jobBase, headers, preview, disabled, onBusyChange, onConflict, t }: {
  jobBase: string; headers: Record<string, string>; preview: Preview; disabled: boolean;
  onBusyChange: (busy: boolean) => void; onConflict: () => void; t: TFunction;
}) {
  const [row, setRow] = useState('1'), [busy, setBusy] = useState(false), [storedReport, setReport] = useState<{ binding: string; value: Observation } | null>(null), [error, setError] = useState<'error' | 'conflict' | null>(null);
  const [referenceIndex, setReferenceIndex] = useState('1');
  const listMode = !!preview.assessment.referencePolicy?.referenceValues;
  const sharedMode = preview.assessment.methodVersion === SHARED_RESOURCE_RELATION_VERSION;
  const request = useRef<AbortController | null>(null);
  const binding = JSON.stringify([jobBase, headers, preview.revision, preview.assessmentRevision, preview.source.jobId, preview.target.jobId, preview.assessment.sourceResource?.key, preview.assessment.targetResource?.key, disabled]);
  const live = useRef(binding); live.current = binding;
  const report = storedReport?.binding === binding ? storedReport.value : null;
  const valid = /^[1-9][0-9]{0,5}$/u.test(row) && Number(row) <= preview.assessment.rowCount && Number(row) <= 100000
    && (!listMode || /^[1-9][0-9]?$/u.test(referenceIndex) && Number(referenceIndex) <= 64);
  useEffect(() => {
    request.current?.abort(); request.current = null; setBusy(false); onBusyChange(false); setReport(null); setError(null); setRow('1'); setReferenceIndex('1');
    return () => { request.current?.abort(); request.current = null; onBusyChange(false); };
  }, [binding, onBusyChange]);
  const load = async () => {
    if (disabled || !valid || request.current || (!preview.assessment.targetResource && !preview.assessment.sourceResource)) return;
    const controller = new AbortController(), captured = binding; request.current = controller; setBusy(true); onBusyChange(true); setReport(null); setError(null);
    const number = Number(row), assessment = preview.assessment;
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]);
      const response = await fetch(jobBase + '/target-relations/explain-row', { method: 'POST', signal, cache: 'no-store', redirect: 'error',
        headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ targetJobId: preview.target.jobId, targetResourceKey: assessment.targetResource?.key, sourceResourceKey: assessment.sourceResource?.key,
          revision: preview.revision, assessmentRevision: preview.assessmentRevision, columnIndex: assessment.columnIndex, columnIndices: assessment.columnIndices,
          propertyIRI: assessment.propertyIRI, referencePolicy: assessment.referencePolicy, row: number, ...(listMode ? { referenceIndex: Number(referenceIndex) } : {}) }) });
      if (controller.signal.aborted || live.current !== captured || request.current !== controller) { await response.body?.cancel(); return; }
      if (response.status === 409) { await response.body?.cancel(); if (live.current === captured && request.current === controller) { setError('conflict'); onConflict(); } return; }
      if (!response.ok) { await response.body?.cancel(); throw new Error(); }
      const bytes = await readWorkbenchDraftBytes(response, 64 * 1024, signal);
      const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); if (controller.signal.aborted || live.current !== captured || request.current !== controller) return;
      if (value.schemaVersion !== (sharedMode ? 'sodpub-target-relation-row-explanation-4' : listMode ? 'sodpub-target-relation-row-explanation-3' : assessment.sourceResource ? 'sodpub-target-relation-row-explanation-2' : 'sodpub-target-relation-row-explanation-1') || value.observationOnly !== true || value.revision !== preview.revision || value.assessmentRevision !== preview.assessmentRevision
        || value.source?.jobId !== preview.source.jobId || value.target?.jobId !== preview.target.jobId || value.targetResource?.key !== assessment.targetResource?.key || value.sourceResource?.key !== assessment.sourceResource?.key || value.row !== number
        || value.propertyIRI !== assessment.propertyIRI || !resolutions.includes(value.resolution) || !Array.isArray(value.referenceColumns)
        || JSON.stringify(value.referencePolicy) !== JSON.stringify(assessment.referencePolicy)
        || (listMode && (!value.referenceList || value.referenceList.referenceIndex !== Number(referenceIndex)
          || !Number.isSafeInteger(value.referenceList.references) || value.referenceList.references < 0 || value.referenceList.references > 64
          || (value.referenceList.references > 0 && value.referenceList.referenceIndex > value.referenceList.references)
          || (value.referenceList.references === 0 && value.referenceList.referenceIndex !== 1)
          || (value.referenceList.issue !== undefined && (!REFERENCE_VALUE_ISSUES.includes(value.referenceList.issue) || value.referenceList.references !== 0 || value.referenceList.referenceIndex !== 1))
          || (value.referenceList.invalidReferenceIndex !== undefined && (!Number.isSafeInteger(value.referenceList.invalidReferenceIndex) || value.referenceList.invalidReferenceIndex < 1 || value.referenceList.invalidReferenceIndex > 64 || value.referenceList.issue === undefined))
          || !Array.isArray(value.referenceComponents) || value.referenceComponents.length !== (assessment.columnIndices?.length ?? 1)
          || value.referenceComponents.some((component: unknown) => typeof component !== 'string' || component.length > 200)))
        || !Array.isArray(value.sourceClassIRIs) || !Array.isArray(value.applicability?.domain?.missingClassIRIs) || !Array.isArray(value.applicability?.range?.missingClassIRIs) || !value.referenceChecks
        || JSON.stringify(value.referenceColumns.map((entry: { columnIndex: number }) => entry.columnIndex)) !== JSON.stringify(assessment.columnIndices ?? [assessment.columnIndex])
        || (assessment.sourceResource && (value.sourcePresence?.row !== number || value.sourcePresence?.key !== assessment.sourceResource.key || !Array.isArray(value.sourcePresence?.ancestors) || !Array.isArray(value.sourcePresence?.own?.conditions) || !Array.isArray(value.sourcePresence?.literalCells)))
        || (value.targetRow !== undefined && (!Number.isSafeInteger(value.targetRow) || value.targetRow < 1 || value.targetRow > 100000
          || (assessment.targetResource && (value.presence?.row !== value.targetRow || value.presence?.key !== assessment.targetResource.key || !Array.isArray(value.presence?.ancestors) || !Array.isArray(value.presence?.own?.conditions) || !Array.isArray(value.presence?.literalCells)))))) throw new Error();
      if (sharedMode && (value.identityInterpretation !== SHARED_RESOURCE_VIEW_VERSION
        || (assessment.referencePolicy?.required && value.sourcePresent !== false && typeof value.sourceRequiredSatisfied !== 'boolean')
        || value.targetReferenceUse && (!Number.isSafeInteger(value.targetReferenceUse.distinctSourceEntities) || value.targetReferenceUse.distinctSourceEntities < 1
          || value.targetReferenceUse.references !== value.targetReferenceUse.distinctSourceEntities || !Number.isSafeInteger(value.targetReferenceUse.referenceOccurrences)
          || value.targetReferenceUse.referenceOccurrences < value.targetReferenceUse.references || value.targetReferenceUse.referenceOccurrences > 100000))) throw new Error();
      setReport({ binding: captured, value });
    } catch { if (!controller.signal.aborted && live.current === captured && request.current === controller) setError('error'); }
    finally { if (request.current === controller) { request.current = null; setBusy(false); onBusyChange(false); } }
  };
  const download = () => {
    if (!report || disabled || request.current) return;
    try {
      const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'sodpub-reference-' + (report.sourceResource?.key ?? 'primary') + '-to-' + (report.targetResource?.key ?? 'primary') + '-source-row-' + report.row + (report.referenceList ? '-item-' + report.referenceList.referenceIndex : '') + '.json';
      try { anchor.click(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    } catch { setError('error'); }
  };
  return <details><summary>{t('targetChild.explainHeading')}</summary><p>{t('targetChild.explainHelp')}</p>
    <label>{t('targetChild.explainRow')} (1–{preview.assessment.rowCount})<input type="text" inputMode="numeric" maxLength={6} value={row} disabled={disabled || busy} aria-invalid={!valid} onChange={event => { setRow(event.target.value); setReferenceIndex('1'); setReport(null); setError(null); }} /></label>
    {listMode && <label>{t('referenceList.explain')}<input type="text" inputMode="numeric" maxLength={2} value={referenceIndex} disabled={disabled || busy} aria-invalid={!valid} onChange={event => { setReferenceIndex(event.target.value); setReport(null); setError(null); }} /></label>}
    {!valid && <p role="alert">{t('nested.explain.invalidRow')}</p>}
    <button type="button" disabled={disabled || busy || !valid} onClick={() => void load()}>{t('targetChild.explainLoad')}</button>
    {busy && <p role="status">{t('targetChild.explainBusy')}</p>}{error && <p role="alert">{t(error === 'conflict' ? 'targetChild.explainConflict' : 'targetChild.explainError')}</p>}
    {report && <><p role="status">{t(`targetChild.resolution.${report.resolution}`)}</p>
      {report.referenceList && <><p>{t('referenceList.item')}: {report.referenceList.referenceIndex} / {report.referenceList.references}</p>
        {report.referenceList.issue && <p role="alert">{t(`relation.finding.${report.referenceList.issue}`)}</p>}
        <p>{t('referenceList.decoded')}: <code>{JSON.stringify(report.referenceComponents)}</code></p></>}
      <p>{t('relation.from')}: {report.row}{report.sourceIRI && <> · <code>{report.sourceIRI}</code></>}</p>
      {report.targetRow !== undefined && <p>{t('relation.to')}: {report.targetRow}{report.targetIRI && <> · <code>{report.targetIRI}</code></>}</p>}
      <table><caption>{t('targetChild.explainReferences')}</caption><thead><tr><th>{t('instanceRdf.column')}</th><th>{t('relation.value')}</th></tr></thead><tbody>{report.referenceColumns.map(cell => <tr key={cell.columnIndex}><td>{cell.columnIndex + 1}: {cell.columnName}</td><td><code>{JSON.stringify(cell.value)}</code>{cell.truncated && <> · {t('nested.condition.truncated')}</>}</td></tr>)}</tbody></table>
      <p>{t('targetChild.wholeStatus')}: {t(`relation.status.${report.wholeAssessmentStatus}`)}</p>
      <p>{t('targetChild.actualSourceTypes')}: <code>{report.sourceClassIRIs.join(' + ') || '—'}</code></p>
      <h6>{t('targetChild.domain')}</h6><Membership value={report.applicability.domain} t={t} />
      {report.targetClassIRIs && <p>{t('targetChild.actualTargetTypes')}: <code>{report.targetClassIRIs.join(' + ')}</code></p>}
      <h6>{t('targetChild.range')}</h6><Membership value={report.applicability.range} t={t} />
      {report.sourceOverlapsTargetEntities && <p role="alert">{t('targetChild.sourceOverlap')}</p>}
      <p><ReferencePolicySummary policy={report.referencePolicy} t={t} /></p>
      {report.targetReferenceUse && <p>{t(sharedMode ? 'nested.own.referenceSources' : 'targetChild.referenceUse')}: {report.targetReferenceUse.references} · {t('targetChild.firstReference')}: {report.targetReferenceUse.firstSourceRow}
        {'referenceOccurrences' in report.targetReferenceUse && <> · {t('nested.own.referenceOccurrences')}: {report.targetReferenceUse.referenceOccurrences}</>}</p>}
      {sharedMode && <p>{t('nested.own.requiredUnit')}</p>}
      {Object.keys(report.referenceChecks).length > 0 && <><p>{t('targetChild.rowRuleScope')}</p><ul>{Object.entries(report.referenceChecks).map(([rule, check]) => <li key={rule}>{t(`targetChild.rule.${rule}` as Parameters<TFunction>[0])}: {t(check.satisfied ? 'nested.yes' : 'nested.no')}</li>)}</ul></>}
      {report.sourcePresence && <><h6>{t('sourceChild.explainPresence')}</h6><NestedPresenceRowObservation report={report.sourcePresence} t={t} /></>}
      {report.absentSourceReference && <p role="alert">{t('sourceChild.absentHelp')}</p>}
      {report.presence && <><h6>{t('targetChild.explainPresence')}</h6><NestedPresenceRowObservation report={report.presence} t={t} /></>}
      <p>{t('targetChild.explainSnapshot')} · {report.observedAt}</p>
      <button type="button" disabled={disabled || busy} onClick={download}>{t('targetChild.explainDownload')}</button>
    </>}
  </details>;
}
