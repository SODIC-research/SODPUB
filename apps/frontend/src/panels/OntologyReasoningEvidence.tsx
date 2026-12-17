import type { ClassMembershipProof, OntologyProofStep, ontologyReasoningObservation } from '../../../../packages/core/src/ontologyHierarchy.js';
import type { TFunction } from '../i18n.js';
import type { NamedClassAssignmentReport } from '../../../../packages/core/src/ontologyDisjointness.js';
import type { OntologyBundleManifest } from '../../../../packages/core/src/ontologyBundleProtocol.js';
type Observation = ReturnType<typeof ontologyReasoningObservation>;
export function OntologyReasoningEvidence({ reasoning, proofs, t }: { reasoning?: Observation; proofs?: ClassMembershipProof[]; t: TFunction }) {
  if (!reasoning) return null;
  const disjointness = 'disjointness' in reasoning, equivalence = 'equivalences' in reasoning;
  return <div className="ontologyHierarchyEvidence"><p>{t(disjointness ? 'ontology.disjointnessActive' : equivalence ? 'ontology.equivalenceActive' : 'ontology.hierarchyActive')}</p>
    <p className="muted">{t(disjointness ? 'ontology.disjointnessScope' : equivalence ? 'ontology.equivalenceScope' : 'ontology.hierarchyScope')}</p>
    <OntologyBundleEvidence manifest={reasoning.sourceBundle} t={t} />
    {!!proofs?.length && <details><summary>{t('ontology.classProofs')}</summary><ul>{proofs.map(proof => <li key={JSON.stringify([proof.declaredClassIRI, proof.requiredClassIRI])}>
      <code>{proof.path.join(' → ')}</code>
      <OntologyPathSteps steps={proof.steps} t={t} />
    </li>)}</ul></details>}
  </div>;
}
export function OntologyClassCheckEvidence({ report, t }: { report?: NamedClassAssignmentReport; t: TFunction }) {
  if (!report) return null;
  return <div className="ontologyHierarchyEvidence">
    <p role={report.conflictingRows ? 'alert' : 'status'}>{t(report.conflictingRows ? 'ontology.classConflictFound' : 'ontology.classConflictNotFound')}: {report.conflictingRows} / {report.rowCount}</p>
    <p className="muted">{t('ontology.classConflictScope')}</p>
    <OntologyBundleEvidence manifest={report.sourceBundle} t={t} />
    <details><summary>{t('ontology.classConflictEvidence')}</summary>
      <p><code>{report.methodVersion}</code> · SHA-256: <code>{report.sourceSha256}</code></p>
      <ol>{report.assessments.map((entry, index) => <li key={JSON.stringify(entry.classIRIs)}>
        #{index + 1}: <code>{entry.classIRIs.join(', ')}</code> · {entry.rows} · {t('ontology.classConflictCount')}: {entry.conflictCount}
        {entry.proofs.map(proof => <div key={JSON.stringify(proof.axiom)}>
          <p><code>{proof.axiom[0]} owl:disjointWith {proof.axiom[1]}</code></p>
          <OntologyOriginIds ids={proof.sourceImportIds} t={t} />
          {[proof.left, proof.right].map((path, side) => <div key={side}><code>{path.path.join(' → ')}</code><OntologyPathSteps steps={path.steps} t={t} /></div>)}
        </div>)}
        {entry.proofsTruncated && <p>{t('ontology.classConflictProofLimit')}</p>}
      </li>)}</ol>
      {!!report.findings.length && <p>{t('ontology.classConflictRows')}: {report.findings.map(f => `${f.row} (#${f.classSet + 1})`).join(', ')}{report.findingsTruncated ? ' …' : ''}</p>}
      {report.unsupportedClassDeclarations > 0 && <p>{t('ontology.disjointnessUnsupported')}: {report.unsupportedClassDeclarations}</p>}
    </details>
  </div>;
}
export function OntologyPathSteps({ steps, t }: { steps?: OntologyProofStep[]; t: TFunction }) {
  if (!steps?.length) return null;
  return <details><summary>{t('ontology.pathSteps')}</summary><ol>{steps.map((step, i) => <li key={JSON.stringify([i, step.fromIRI, step.toIRI])}>
    <code>{step.fromIRI} → {step.toIRI}</code><p>{t(step.rule === 'equivalence-symmetry' ? 'ontology.symmetricStep' : 'ontology.declaredStep')} · <code>{step.predicateIRI}</code></p>
    <OntologyOriginIds ids={step.sourceImportIds} t={t} />
  </li>)}</ol></details>;
}
function OntologyOriginIds({ ids, t }: { ids?: string[]; t: TFunction }) {
  return ids?.length ? <p>{t('ontology.bundleStepOrigins')}: {ids.map(id => <code key={id}>{id} </code>)}</p> : null;
}
export function OntologyBundleEvidence({ manifest, t }: { manifest?: OntologyBundleManifest; t: TFunction }) {
  if (!manifest) return null;
  return <details className="ontologyHierarchyEvidence"><summary>{t('ontology.bundleEvidence')} ({manifest.sources.length})</summary>
    <p>{t('ontology.bundleScope')}</p>
    <p>{t('ontology.bundleStatements')}: {manifest.distinctStatements} / {manifest.parsedStatements} · {t('ontology.bundleDuplicates')}: {manifest.duplicateStatements}</p>
    <p>{t('ontology.hierarchyMode')}: <code>{manifest.hierarchyMode}</code> · <code>{manifest.policyVersion}</code></p>
    <ul>{manifest.sources.map(source => <li key={source.importId}>
      <strong>{source.sourceName || source.importId}</strong> · <code>{source.hierarchyMode}</code>
      <p>{t('ontology.bundleOriginalId')}: <code>{source.importId}</code></p>
      <p>{t('ontology.bundleRecordHash')}: <code>{source.recordSha256}</code></p>
      <p>Turtle SHA-256: <code>{source.sourceSha256}</code> · Base: <code>{source.baseIRI}</code></p>
    </li>)}</ul>
    <p>{t('ontology.bundleSourceSet')}: <code>{manifest.sourceSetSha256}</code></p>
    <p>{t('ontology.bundleDerivedHash')}: <code>{manifest.derivedSha256}</code></p>
  </details>;
}
export function OntologyRelationReasoningEvidence({ reasoning, proofs, t }: { reasoning?: { source?: Observation; target?: Observation };
  proofs?: { source: ClassMembershipProof[]; target: ClassMembershipProof[] }; t: TFunction }) {
  if (!reasoning) return null;
  return <details className="ontologyHierarchyEvidence"><summary>{t('ontology.relationReasoning')}</summary>
    <h5>{t('ontology.sourceReasoning')}</h5>{reasoning.source ? <OntologyReasoningEvidence reasoning={reasoning.source} proofs={proofs?.source} t={t} /> : <p>{t('ontology.modeDirect')}</p>}
    <h5>{t('ontology.targetReasoning')}</h5>{reasoning.target ? <OntologyReasoningEvidence reasoning={reasoning.target} proofs={proofs?.target} t={t} /> : <p>{t('ontology.modeDirect')}</p>}
  </details>;
}
