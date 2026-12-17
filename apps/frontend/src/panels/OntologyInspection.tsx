import type { TFunction } from '../i18n.js';
import { supportsLanguageLiteralProperty } from '../../../../packages/core/src/literalLanguage.js';
import type { previewOntology } from '../../../../services/api/src/ontologyImports.js';
import type { OntologyBundleManifest } from '../../../../packages/core/src/ontologyBundleProtocol.js';
import { OntologyBundleEvidence, OntologyPathSteps } from './OntologyReasoningEvidence.js';
type Preview = ReturnType<typeof previewOntology>;

export default function OntologyInspection({ value, t }: { value: Preview['inspection'] & { bundle?: OntologyBundleManifest }; t: TFunction }) {
  return <div>
    <OntologyBundleEvidence manifest={value.bundle} t={t} />
    <p>Base IRI: <code>{value.baseIRI}</code></p>
    <p>SHA-256: <code>{value.sourceSha256}</code></p>
    <p>{t('ontology.classes')}: {value.classes.length} · {t('ontology.properties')}: {value.properties.length} · {t('ontology.statements')}: {value.statements}</p>
    {value.hierarchy && <div className="ontologyHierarchyEvidence"><p role="status">{t('disjointness' in value.hierarchy ? 'ontology.disjointnessActive' : 'equivalences' in value.hierarchy ? 'ontology.equivalenceActive' : 'ontology.hierarchyActive')}</p><p>{t('disjointness' in value.hierarchy ? 'ontology.disjointnessScope' : 'equivalences' in value.hierarchy ? 'ontology.equivalenceScope' : 'ontology.hierarchyScope')}</p>
      {'disjointness' in value.hierarchy && <details><summary>{t('ontology.disjointnessAxioms')} ({value.hierarchy.disjointness.classAxioms.length})</summary>
        <ul>{value.hierarchy.disjointness.classAxioms.slice(0, 20).map(([a, b]) => <li key={JSON.stringify([a, b])}><code>{a} owl:disjointWith {b}</code></li>)}</ul>
        {value.hierarchy.disjointness.unsupportedClassDeclarations > 0 && <p>{t('ontology.disjointnessUnsupported')}: {value.hierarchy.disjointness.unsupportedClassDeclarations}</p>}
      </details>}
      <details><summary>{t('ontology.hierarchyExamples')}</summary><ul>{value.hierarchy.classEdges.slice(0, 20).map(([child, parent]) => <li key={child + parent}><code>{child} → {parent}</code></li>)}
        {value.hierarchy.propertyEdges.slice(0, 20).map(([child, parent]) => <li key={child + parent}><code>{child} → {parent}</code></li>)}</ul></details>
      {'equivalences' in value.hierarchy && <details><summary>{t('ontology.equivalenceExamples')} ({value.hierarchy.equivalences.classAxioms.length} / {value.hierarchy.equivalences.propertyAxioms.length})</summary>
        <ul>{value.hierarchy.equivalences.classAxioms.slice(0, 20).map(([a, b]) => <li key={JSON.stringify(['class', a, b])}><code>{a} ↔ {b}</code> · owl:equivalentClass</li>)}
          {value.hierarchy.equivalences.propertyAxioms.slice(0, 20).map(([a, b]) => <li key={JSON.stringify(['property', a, b])}><code>{a} ↔ {b}</code> · owl:equivalentProperty</li>)}</ul>
        {value.hierarchy.equivalences.unsupportedClassAxioms > 0 && <p>{t('ontology.equivalenceUnsupported')}</p>}
      </details>}
      {(value.hierarchy.unsupportedClassEdges > 0 || value.hierarchy.unsupportedPropertySubjects.length > 0) && <p>{t('ontology.hierarchyUnsupported')}</p>}
    </div>}
    {value.imports.length > 0 && <p>{t('ontology.unresolved')}: {value.imports.join(', ')}</p>}
    <details><summary>{t('ontology.classes')}</summary><ul>{value.classes.map(c => <li key={c.iri}><code>{c.iri}</code> {c.labels.map(v => v.value).join(' / ')}</li>)}</ul></details>
    <div className="literalExportTable"><table><thead><tr><th>{t('ontology.property')}</th><th>{value.hierarchy ? t('ontology.effectiveDomain') : 'Domain'}</th><th>{value.hierarchy ? t('ontology.effectiveRange') : 'Range'}</th><th>{t('ontology.assessment')}</th></tr></thead>
      <tbody>{value.properties.map(p => <tr key={p.iri}><td><code>{p.iri}</code><p>{p.labels.map(v => v.value + (v.language ? ' @' + v.language : '')).join(' / ')}</p></td>
        <td>{p.domains.map(v => v.value).join(', ') || '—'}</td><td>{p.ranges.map(v => v.value).join(', ') || '—'}</td>
        <td>{t(supportsLanguageLiteralProperty(p) ? 'literalLanguage.ontology' : p.literalRangeSupported ? 'ontology.literal' : 'ontology.complex')} {p.reasons.filter(reason => !supportsLanguageLiteralProperty(p) || reason !== 'unsupported-or-missing-literal-range').map(reason => <p key={reason}>{t(`ontology.reason.${reason}` as Parameters<TFunction>[0])}</p>)}
          {value.hierarchy && <details><summary>{t('ontology.declaredConstraints')}</summary><p>Domain: {p.declaredDomains?.map(term => term.value).join(', ') || '—'}</p><p>Range: {p.declaredRanges?.map(term => term.value).join(', ') || '—'}</p></details>}
          {!!p.inheritedFrom?.length && <details><summary>{t('ontology.inheritedProperties')}</summary><ul>{p.inheritedFrom.map(entry => <li key={entry.propertyIRI}><code>{entry.path.join(' → ')}</code><OntologyPathSteps steps={entry.steps} t={t} /></li>)}</ul></details>}</td></tr>)}</tbody></table></div>
  </div>;
}
