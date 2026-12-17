import { ActorInput, useActorState, useAuthenticatedIdentity } from "../authentication.js";
import { enqueueLocalOperation } from './localOperationsClient.js';
import { normalizeCombinedGraphPolicy } from '../../../../packages/core/src/combinedGraphPolicy.js';
import { ClassRuleReport } from './ConditionalClasses.js';
import { LiteralPolicySummary } from './LiteralPolicySummary.js';
import { CombinedRelationGraph } from './CombinedRelationGraph.js';
import { GraphObservationDownload } from './GraphObservationDownload.js';
import { TargetResourceSummary, TargetChildReviewEvidence } from './TargetResourceSummary.js';
import { InstanceRdfHistory } from './InstanceRdfHistory.js';
import { NestedDefinitionSummary, NestedPresenceReport } from './NestedResourceEditor.js';
import { ChildIdentityAssessment } from './ChildIdentity.js';
import { NestedAncestorReviews, NestedHierarchySummary } from './NestedHierarchy.js';
import { NestedRelationAssessment } from './NestedRelationEditor.js';
import { TargetCardinalityFindings, ReferencePolicySummary, TargetCoverageFindings, ReferenceListSummary } from './ReferencePolicy.js';
import { useEffect, useRef, useState } from 'react';
import type { TFunction, TranslationKey } from '../i18n.js';
import type { previewInstanceRdf } from '../../../../services/api/src/instanceRdf.js';
type Preview = Awaited<ReturnType<typeof previewInstanceRdf>>;
export default function InstanceRdfExport({ jobBase, headers, t, disabled, refreshKey, onDirtyChange, onBusyChange, onChanged }: {
  jobBase: string; headers: Record<string, string>; t: TFunction; disabled: boolean; refreshKey: string;
  onDirtyChange: (dirty: boolean) => void; onBusyChange: (busy: boolean) => void; onChanged: () => void;
}) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const principal = useAuthenticatedIdentity();
  const canWrite = !principal || principal.roles.some(role => role === 'admin' || role === 'data-steward');
  const [actor, setActor, manualActor] = useActorState(), [confirmed, setConfirmed] = useState(false), [busy, setBusy] = useState(false);
  const [rationale, setRationale] = useState('');
  const [acyclic, setAcyclic] = useState(false);
  const [connected, setConnected] = useState(false);
  const [requireOutgoing, setRequireOutgoing] = useState(false);
  const [maximum, setMaximum] = useState('');
  const maximumValid = maximum === '' || (/^(0|[1-9][0-9]{0,5})$/.test(maximum) && Number(maximum) <= 100000);
  const [outgoingMaximum, setOutgoingMaximum] = useState('');
  const outgoingMaximumValid = outgoingMaximum === '' || (/^(0|[1-9][0-9]{0,5})$/.test(outgoingMaximum) && Number(outgoingMaximum) <= 100000);
  const limitsValid = maximumValid && outgoingMaximumValid;
  const [error, setError] = useState<TranslationKey | null>(null), [accepted, setAccepted] = useState(false);
  const request = useRef<AbortController | null>(null), headersKey = JSON.stringify(headers);
  const callbacks = useRef({ onBusyChange, onChanged }); callbacks.current = { onBusyChange, onChanged };
  const draft = Boolean(manualActor || confirmed || rationale || acyclic || connected || requireOutgoing || maximum || outgoingMaximum);
  useEffect(() => { onDirtyChange(draft); return () => onDirtyChange(false); }, [draft, onDirtyChange]);
  const resetDraft = () => { setActor(''); setConfirmed(false); setRationale(''); setAcyclic(false); setConnected(false); setRequireOutgoing(false); setMaximum(''); setOutgoingMaximum(''); setPreview(null); };
  useEffect(() => {
    request.current?.abort(); request.current = null; setPreview(null); setAccepted(false); setError(null); setConfirmed(false); setBusy(false);
    return () => { request.current?.abort(); request.current = null; };
  }, [jobBase, headersKey]);
  useEffect(() => { if (!request.current) { setPreview(null); setConfirmed(false); } }, [refreshKey]);
  useEffect(() => { if (disabled && !request.current) { setPreview(null); setConfirmed(false); } }, [disabled]);
  const run = async (action: 'preview' | 'export') => {
    if (disabled || request.current || !limitsValid || (action === 'export' && (!canWrite || !preview || preview.exportable === false || !confirmed || !actor.trim() || !rationale.trim()))) return;
    const controller = new AbortController(); request.current = controller; setBusy(true); setError(null); setAccepted(false);
    if (action === 'export') callbacks.current.onBusyChange(true);
    try {
      if (action === 'export') {
        await enqueueLocalOperation(jobBase, headers, { kind: 'instance-rdf-export', actor, rationale, expectedRdfRevision: preview!.revision,
          ...(preview!.graphPolicy ? { graphPolicy: preview!.graphPolicy } : {}) }, principal?.principalId);
        if (!controller.signal.aborted) { resetDraft(); setAccepted(true); }
        return;
      }
      const query = new URLSearchParams(); if (acyclic) query.set('acyclic', 'true'); if (connected) query.set('connected', 'true'); if (maximum !== '') query.set('maxIncomingSources', maximum);
      if (outgoingMaximum !== '') query.set('maxOutgoingTargets', outgoingMaximum);
      if (requireOutgoing) query.set('requireOutgoingReferences', 'true');
      const response = await fetch(jobBase + '/instance-rdf/preview' + (query.size ? '?' + query.toString() : ''), {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]), cache: 'no-store', redirect: 'error', headers
      });
      if (response.status === 409) { if (!controller.signal.aborted) { setError('instanceRdf.conflict'); setPreview(null); } return; }
      if (!response.ok) throw new Error();
      const value = await response.json(); if (controller.signal.aborted) return;
      const selectedPolicy = normalizeCombinedGraphPolicy({ acyclic, connected, requireOutgoingReferences: requireOutgoing,
        ...(maximum !== '' ? { maxIncomingSources: Number(maximum) } : {}), ...(outgoingMaximum !== '' ? { maxOutgoingTargets: Number(outgoingMaximum) } : {}) });
      if (value.schemaVersion !== 'sodpub-instance-rdf-preview-1' || !/^[a-f0-9]{64}$/.test(value.revision) || !/^[a-f0-9]{64}$/.test(value.turtleSha256)
        || JSON.stringify(value.graphPolicy) !== JSON.stringify(selectedPolicy) || !Array.isArray(value.mappedColumns) || !Array.isArray(value.excludedColumns)) throw new Error();
      setPreview(value);
    } catch (failure) { if (!controller.signal.aborted) { setError(failure instanceof Error && ['operations.conflict', 'operations.pendingExists', 'operations.pendingInvalid', 'operations.notReady'].includes(failure.message) ? failure.message as TranslationKey : 'instanceRdf.error'); setPreview(null); } }
    finally {
      if (action === 'export') callbacks.current.onBusyChange(false);
      if (request.current === controller) { request.current = null; setBusy(false); setConfirmed(false); if (action === 'export') callbacks.current.onChanged(); }
    }
  };
  return <article id="workflow-destination-rdf" className="insightCard publicationEditor" aria-label={t('instanceRdf.heading')}>
    <h3>{t('instanceRdf.heading')}</h3><p>{t('instanceRdf.scope')}</p>
    {disabled && <p>{t('instanceRdf.disabled')}</p>}
    <label><input type="checkbox" role="switch" checked={acyclic} disabled={disabled || busy} onChange={e => { setAcyclic(e.target.checked); setPreview(null); setAccepted(false); setConfirmed(false); setError(null); }} />{t('instanceRdf.requireCombinedAcyclic')}</label>
    <p>{t('instanceRdf.graphPolicyScope')}</p>
    <label><input type="checkbox" role="switch" checked={connected} disabled={disabled || busy} onChange={e => { setConnected(e.target.checked); setPreview(null); setAccepted(false); setConfirmed(false); setError(null); }} />{t('instanceRdf.requireConnected')}</label>
    <p>{t('instanceRdf.connectivityScope')}</p>
    <label><input type="checkbox" role="switch" checked={requireOutgoing} disabled={disabled || busy} onChange={e => { setRequireOutgoing(e.target.checked); setPreview(null); setAccepted(false); setConfirmed(false); setError(null); }} />{t('instanceRdf.requireOutgoingReferences')}</label>
    <p>{t('instanceRdf.sourceCoverageScope')}</p>
    <label>{t('instanceRdf.incomingMaximum')}<input inputMode="numeric" maxLength={6} value={maximum} disabled={disabled || busy} aria-invalid={!maximumValid} onChange={e => { setMaximum(e.target.value); setPreview(null); setAccepted(false); setConfirmed(false); setError(null); }} /></label>
    <p>{t('instanceRdf.incomingScope')}</p>
    {!maximumValid && <p role="alert">{t('instanceRdf.incomingInvalid')}</p>}
    <label>{t('instanceRdf.outgoingMaximum')}<input inputMode="numeric" maxLength={6} value={outgoingMaximum} disabled={disabled || busy} aria-invalid={!outgoingMaximumValid} onChange={e => { setOutgoingMaximum(e.target.value); setPreview(null); setAccepted(false); setConfirmed(false); setError(null); }} /></label>
    <p>{t('instanceRdf.outgoingScope')}</p>
    {!outgoingMaximumValid && <p role="alert">{t('instanceRdf.incomingInvalid')}</p>}
    <button type="button" disabled={disabled || busy || !limitsValid} onClick={() => void run('preview')}>{t('instanceRdf.preview')}</button>
    {draft && <button type="button" disabled={busy} onClick={resetDraft}>{t('instanceRdf.discard')}</button>}
    {preview && <fieldset disabled={disabled || busy}>
      <p>{t('instanceRdf.class')}: <code>{preview.classIRIs.join(' + ')}</code></p>
      <p>{t('instanceRdf.subjects')}: {preview.subjects} · {t('instanceRdf.triples')}: {preview.triples} · {t('instanceRdf.empty')}: {preview.omittedEmptyValues}</p>
      {!!preview.nestedResourceModels?.length && <section aria-label={t('nested.exportHeading')}>
        <h4>{t('nested.exportHeading')}</h4><p>{t('nested.exportCounts')}: {preview.nestedSubjects} / {preview.allSubjects}</p>
        {preview.nestedResourceModels.map(entry => <div key={entry.definition.key}><NestedDefinitionSummary definition={entry.definition} t={t} />
          <ChildIdentityAssessment report={entry.sharedIdentity} t={t} />
          {entry.sourceOccurrences !== undefined && <p>{t('nested.own.occurrences')}: {entry.sourceOccurrences} · {t('nested.own.entities')}: {entry.subjects}</p>}
          {entry.hierarchy && <NestedHierarchySummary hierarchy={entry.hierarchy} t={t} />}
          {entry.presenceReport && <NestedPresenceReport report={entry.presenceReport} t={t} />}
          <p>{entry.literalColumns.map(column => `${column.columnIndex + 1}: ${column.datatype}${column.language ? ` @${column.language}` : ''}`).join(' · ')}</p>
          <details><summary>{t('nested.examples')}</summary><ul>{entry.examples.map(example => <li key={example.row}><code>{example.parentIRI}</code> → <code>{example.subjectIRI}</code></li>)}</ul></details>
        </div>)}
      </section>}
      {!!preview.nestedResourceEvidence?.length && <details><summary>{t('nested.exportEvidence')}</summary>{preview.nestedResourceEvidence.map(entry => <div key={entry.key}><p><strong>{entry.key}</strong> · {entry.actor} · {entry.timestamp}<br />{entry.rationale}<br />SHA-256: <code>{entry.assessmentSha256}</code></p><NestedAncestorReviews reviews={entry.ancestorReviews} t={t} /></div>)}</details>}
      {!!preview.nestedRelations?.length && <details><summary>{t('nr.heading')}</summary>{preview.nestedRelations.map(entry => <NestedRelationAssessment key={entry.definition.key} report={entry} t={t} />)}</details>}
      {!!preview.nestedRelationEvidence?.length && <details><summary>{t('nr.exportEvidence')}</summary>{preview.nestedRelationEvidence.map(entry => <p key={entry.key}><strong>{entry.key}</strong> · {entry.actor} · {entry.timestamp}<br />{entry.rationale}<br />SHA-256: <code>{entry.assessmentSha256}</code></p>)}</details>}
      {preview.conditionalClassMatches && <details><summary>{t('rowModel.conditionMatches')}</summary>{preview.conditionalClassMatches.map((rule, i) => <ClassRuleReport key={i} rule={rule} t={t} />)}</details>}
      {preview.mappedColumns.length > 0 ? <div className="literalExportTable"><table>
        <caption>{t('instanceRdf.columns')}</caption>
        <thead><tr><th scope="col">{t('instanceRdf.column')}</th><th scope="col">{t('instanceRdf.property')}</th><th scope="col">{t('instanceRdf.datatype')}</th><th scope="col">{t('instanceRdf.valueRules')}</th></tr></thead>
        <tbody>{preview.mappedColumns.map(c => <tr key={c.columnIndex}>
          <th scope="row">{c.columnIndex + 1}</th><td><code>{c.propertyIRI}</code></td><td><code>{c.literalDatatype ?? c.datatype}{c.language ? ` @${c.language}` : ''}</code></td>
          <td><LiteralPolicySummary policy={c.valuePolicy} t={t} /></td>
        </tr>)}</tbody>
      </table></div> : <p>{t('instanceRdf.columns')}: —</p>}
      <p>{t('instanceRdf.relations')}: {preview.emittedRelations} · {t('instanceRdf.emptyReferences')}: {preview.omittedEmptyReferences}</p>
      <p>{t('instanceRdf.relationColumns')}: {preview.relationColumns.map(c => `${(c.columnIndices ?? [c.columnIndex]).map(index => index + 1).join(' / ')}: ${c.propertyIRI}`).join(', ') || '—'}</p>
      <CombinedRelationGraph report={preview.combinedRelations} t={t} />
      <GraphObservationDownload preview={preview} disabled={disabled || busy} t={t} />
      {preview.graphPolicyAssessment && <p role={preview.graphPolicyAssessment.passed ? 'status' : 'alert'}>{t(preview.graphPolicy?.connected || preview.graphPolicy?.requireOutgoingReferences || preview.graphPolicy?.maxIncomingSources !== undefined || preview.graphPolicy?.maxOutgoingTargets !== undefined ? (preview.graphPolicyAssessment.passed ? 'instanceRdf.jointPolicyPassed' : 'instanceRdf.jointPolicyBlocked') : (preview.graphPolicyAssessment.passed ? 'instanceRdf.graphPolicyPassed' : 'instanceRdf.graphPolicyBlocked'))}</p>}
      {preview.graphPolicyAssessment?.primarySourceCoverage && <p>{t('instanceRdf.sourceCoverageSelected')} {t('instanceRdf.sourceCoverageWithout')}: {preview.graphPolicyAssessment.primarySourceCoverage.withoutOutgoingReferences}</p>}
      {preview.graphPolicyAssessment?.outgoingTargets && <section aria-label={t('instanceRdf.outgoingAssessment')}>
        <p>{t('instanceRdf.outgoingMaximum')}: {preview.graphPolicyAssessment.outgoingTargets.maximum} · {t('instanceRdf.incomingObserved')}: {preview.graphPolicyAssessment.outgoingTargets.observedMaximum} · {t('instanceRdf.outgoingViolations')}: {preview.graphPolicyAssessment.outgoingTargets.aboveMaximum}</p>
        {!!preview.graphPolicyAssessment.outgoingTargets.findings.length && <table><caption>{t('instanceRdf.outgoingFindings')}</caption><thead><tr><th>{t('relation.from')}</th><th>{t('instanceRdf.outgoingCount')}</th></tr></thead><tbody>{preview.graphPolicyAssessment.outgoingTargets.findings.map(entry => <tr key={entry.sourceIRI}><td><code>{entry.sourceIRI}</code></td><td>{entry.targets}</td></tr>)}</tbody></table>}
      </section>}
      {preview.graphPolicyAssessment?.incomingSources && <section aria-label={t('instanceRdf.incomingAssessment')}>
        <p>{t('instanceRdf.incomingMaximum')}: {preview.graphPolicyAssessment.incomingSources.maximum} · {t('instanceRdf.incomingObserved')}: {preview.graphPolicyAssessment.incomingSources.observedMaximum} · {t('instanceRdf.incomingViolations')}: {preview.graphPolicyAssessment.incomingSources.aboveMaximum}</p>
        {!!preview.graphPolicyAssessment.incomingSources.findings.length && <table><caption>{t('instanceRdf.incomingFindings')}</caption><thead><tr><th>{t('relation.targetIRI')}</th><th>{t('instanceRdf.incomingCount')}</th></tr></thead><tbody>{preview.graphPolicyAssessment.incomingSources.findings.map(entry => <tr key={entry.targetIRI}><td><code>{entry.targetIRI}</code></td><td>{entry.sources}</td></tr>)}</tbody></table>}
      </section>}
      {!!preview.targetEvidence?.length && <details><summary>{t('targetRelation.snapshot')}</summary>{preview.targetEvidence.map((entry, index) => <p key={index}>
        {t('targetRelation.target')}: {entry.targetJobId} · <code>{entry.targetClassIRIs.join(' + ')}</code> · <code>{entry.targetPrefix}</code><br />
        {entry.actor} · {entry.timestamp} · {entry.rationale}<br />SHA-256: <code>{entry.targetSnapshot}</code>
      </p>)}</details>}
      {preview.targetEvidence?.filter(entry => entry.sourceResourceKey).map((entry, index) => <div key={index}>
        <TargetResourceSummary resource={entry.sourceResource} t={t} role="source" /><TargetChildReviewEvidence review={entry.sourceChildReview} t={t} role="source" />
      </div>)}
      {preview.targetEvidence?.filter(entry => entry.targetResourceKey).map((entry, index) => <div key={index}>
        <p>{t('targetRelation.target')}: {entry.targetJobId}</p><TargetResourceSummary resource={entry.targetResource} t={t} />
        <TargetChildReviewEvidence review={entry.targetChildReview} t={t} />
      </div>)}
      {preview.relationColumns.filter(c => c.referencePolicy).map((entry, i) => <p key={i}><code>{entry.propertyIRI}</code> · {(entry.columnIndices ?? [entry.columnIndex]).map(index => index + 1).join(' / ')} · {entry.sourceResource?.key ?? t('sourceChild.primary')} → {entry.targetJobId ?? ''}{entry.targetResource && <> / {entry.targetResource.key}</>} · <ReferencePolicySummary policy={entry.referencePolicy} t={t} /></p>)}
      {preview.relationColumns.filter(c => c.referenceLists).map((entry, i) => <div key={i}><code>{entry.propertyIRI}</code> · {(entry.columnIndices ?? [entry.columnIndex]).map(index => index + 1).join(' / ')} · {entry.sourceResource?.key ?? t('sourceChild.primary')} → {entry.targetJobId ?? t('instanceRdf.currentDataset')}{entry.targetResource && <> / {entry.targetResource.key}</>}<ReferenceListSummary report={entry.referenceLists} t={t} /></div>)}
      {preview.relationColumns.filter(c => c.targetCoverage).map((entry, i) => <div key={i}><code>{entry.propertyIRI}</code> · {(entry.columnIndices ?? [entry.columnIndex]).map(index => index + 1).join(' / ')} · {entry.targetJobId ?? ''}<TargetCoverageFindings coverage={entry.targetCoverage} t={t} /></div>)}
      {preview.relationColumns.filter(c => c.targetCardinality).map((entry, i) => <div key={i}><code>{entry.propertyIRI}</code><TargetCardinalityFindings report={entry.targetCardinality} t={t} /></div>)}
      <p>{t('instanceRdf.excluded')}: {preview.excludedColumns.map(c => `${c.columnIndex + 1}: ${c.name}`).join(', ') || '—'}</p>
      <details><summary>{t('instanceRdf.sample')}</summary><pre>{preview.sample}</pre></details>
      <p>SHA-256: <code>{preview.turtleSha256}</code></p>
      <label>{t('instanceRdf.actor')}<ActorInput maxLength={200} value={actor} onChange={e => { setActor(e.target.value); setConfirmed(false); }} /></label>
      <label>{t('operations.reason')}<textarea maxLength={2000} value={rationale} onChange={e => { setRationale(e.target.value); setConfirmed(false); }} /></label>
      <p>{t('operations.rdfScope')}</p>
      <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{t('instanceRdf.confirm')}</label>
      <button type="button" disabled={!canWrite || !actor.trim() || !rationale.trim() || !confirmed || preview.exportable === false} onClick={() => void run('export')}>{t('instanceRdf.export')}</button>
    </fieldset>}
    {accepted && <p role="status">{t('operations.accepted')}</p>}
    {busy && <p role="status">{t('instanceRdf.busy')}</p>}
    {error && <p role="alert">{t(error)}</p>}
    <InstanceRdfHistory jobBase={jobBase} headers={headers} disabled={disabled || busy} refreshKey={refreshKey} t={t} />
  </article>;
}
