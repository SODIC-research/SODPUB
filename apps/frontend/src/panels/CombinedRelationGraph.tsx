import type { inspectCombinedRelationGraph } from '../../../../packages/core/src/combinedRelationGraph.js';
import type { TFunction } from '../i18n.js';
import { PrimarySourceCoverage } from './PrimarySourceCoverage.js';
import { ReferenceItem } from './ReferencePolicy.js';

export function CombinedRelationGraph({ report, t }: { report?: ReturnType<typeof inspectCombinedRelationGraph>; t: TFunction }) {
  if (!report) return null;
  return <section aria-label={t('instanceRdf.combinedHeading')}>
    <h4>{t('instanceRdf.combinedHeading')}</h4>
    <p>{t('instanceRdf.combinedScope')}</p>
    {report.primarySourceCoverage && <PrimarySourceCoverage report={report.primarySourceCoverage} t={t} />}
    {report.connectivity && <section aria-label={t('instanceRdf.connectivityHeading')}>
      <p>{t('instanceRdf.connectivityScope')}</p>
      <p>{t('instanceRdf.connectivityEntities')}: {report.connectivity.entities} · {t('instanceRdf.connectivityGroups')}: {report.connectivity.groups} · {t('instanceRdf.connectivityIsolated')}: {report.connectivity.isolatedEntities} · {t('instanceRdf.connectivityLargest')}: {report.connectivity.largestGroup}</p>
      <details><summary>{t('instanceRdf.connectivityFindings')}</summary><table><caption>{t('instanceRdf.connectivityFindings')}</caption><thead><tr><th scope="col">{t('instanceRdf.connectivityRepresentative')}</th><th scope="col">{t('instanceRdf.connectivityEntities')}</th><th scope="col">{t('instanceRdf.connectivityIsolated')}</th></tr></thead><tbody>{report.connectivity.findings.map(group => <tr key={group.representativeIRI}><td><code>{group.representativeIRI}</code></td><td>{group.entities}</td><td>{group.isolated ? t('instanceRdf.connectivityYes') : t('instanceRdf.connectivityNo')}</td></tr>)}</tbody></table></details>
    </section>}
    <p>{t('instanceRdf.participatingEntities')}: {report.participatingEntities} · {t('instanceRdf.combinedReferences')}: {report.resolvedReferences} · {t('instanceRdf.distinctRelations')}: {report.distinctRelations}</p>
    {report.outgoingTargets && <p>{t('instanceRdf.outgoingSources')}: {report.outgoingTargets.referencingEntities} · {t('instanceRdf.outgoingObserved')}: {report.outgoingTargets.maximum}</p>}
    <p>{t('instanceRdf.cyclicGroups')}: {report.cyclicGroups} · {t('instanceRdf.cyclicEntities')}: {report.cyclicEntities} · {t('instanceRdf.cyclicReferences')}: {report.cyclicReferences} · {t('instanceRdf.cyclicRelations')}: {report.cyclicRelations}</p>
    {report.cyclicGroups > 0 && <p>{t('instanceRdf.combinedCyclesHelp')}</p>}
    {report.findings.length > 0 && <div className="literalExportTable"><table>
      <caption>{t('instanceRdf.combinedFindings')}</caption>
      <thead><tr><th scope="col">{t('rowModel.row')}</th><th scope="col">{t('relation.from')}</th><th scope="col">{t('instanceRdf.column')}</th><th scope="col">{t('relation.property')}</th><th scope="col">{t('relation.targetIRI')}</th><th scope="col">{t('targetRelation.target')}</th></tr></thead>
      <tbody>{report.findings.map((finding, i) => <tr key={i}>
        <th scope="row">{finding.row}<ReferenceItem index={finding.referenceIndex} t={t} /></th><td><code>{finding.sourceIRI}</code></td><td>{finding.columnIndices.map(index => index + 1).join(' / ')}</td>
        <td><code>{finding.propertyIRI}</code>{finding.nestedRelationKey && <p>{t('nr.heading')}: {finding.nestedRelationKey}</p>}{finding.sourceNestedResourceKey && <p>{t('sourceChild.selected')}: {finding.sourceNestedResourceKey}</p>}</td><td><code>{finding.targetIRI}</code></td><td>{finding.targetJobId ?? t('instanceRdf.currentDataset')}{finding.targetNestedResourceKey && <p>{t('targetChild.selected')}: {finding.targetNestedResourceKey}</p>}</td>
      </tr>)}</tbody>
    </table></div>}
  </section>;
}
