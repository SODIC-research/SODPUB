import type { inspectCombinedRelationGraph } from '../../../../packages/core/src/combinedRelationGraph.js';
import type { TFunction } from '../i18n.js';

export function PrimarySourceCoverage({ report, t }: { report: ReturnType<typeof inspectCombinedRelationGraph>['primarySourceCoverage']; t: TFunction }) {
  return <section aria-label={t('instanceRdf.sourceCoverageHeading')}>
    <h5>{t('instanceRdf.sourceCoverageHeading')}</h5>
    <p>{t('instanceRdf.sourceCoverageObservation')}</p>
    <p>{t('instanceRdf.sourceCoverageTotal')}: {report.sourceEntities} · {t('instanceRdf.sourceCoverageWith')}: {report.withOutgoingReferences} · {t('instanceRdf.sourceCoverageWithout')}: {report.withoutOutgoingReferences}</p>
    {!!report.findings.length && <details><summary>{t('instanceRdf.sourceCoverageFindings')}</summary><table>
      <caption>{t('instanceRdf.sourceCoverageFindings')}</caption>
      <thead><tr><th scope="col">{t('rowModel.row')}</th><th scope="col">{t('relation.from')}</th></tr></thead>
      <tbody>{report.findings.map(entry => <tr key={entry.sourceIRI}><th scope="row">{entry.row}</th><td><code>{entry.sourceIRI}</code></td></tr>)}</tbody>
    </table></details>}
  </section>;
}
