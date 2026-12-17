import type { TargetResourceSummary as Resource, TargetRelationAssessment } from '../../../../packages/core/src/nestedResourceTarget.js';
import type { TFunction } from '../i18n.js';
import type { readTargetRelationOptions } from '../../../../services/api/src/targetRowRelations.js';
import { NestedAncestorReviews } from './NestedHierarchy.js';

export function TargetResourceSummary({ resource, t, role = 'target' }: { resource?: Resource; t: TFunction; role?: 'source' | 'target' }) {
  if (!resource) return null;
  return <div>
    <p>{t(role === 'source' ? 'sourceChild.selected' : 'targetChild.selected')}: <strong>{resource.key}</strong> · {t('nested.hierarchy.depth')}: {resource.depth}<br /><code>{resource.classIRI}</code> · <code>{resource.iriPrefix}</code></p>
    <p>{t(role === 'source' ? 'sourceChild.originalRows' : 'targetChild.originalRows')}: {resource.originalRows} · {t(role === 'source' ? 'sourceChild.emittedRows' : 'targetChild.emittedRows')}: {resource.emittedRows} · {t(role === 'source' ? 'sourceChild.omittedRows' : 'targetChild.omittedRows')}: {resource.omittedRows}</p>
    {resource.emittedEntities !== undefined && <p>{t('nested.own.entities')}: {resource.emittedEntities} · {t('nested.own.repeated')}: {resource.sharedOccurrences ?? 0}</p>}
    <p>{t(resource.emittedEntities !== undefined ? 'nested.own.referenceScope' : role === 'source' ? 'sourceChild.rowScope' : 'targetChild.rowScope')}</p>
  </div>;
}
export function TargetChildReviewEvidence({ review, t, role = 'target' }: { review?: Awaited<ReturnType<typeof readTargetRelationOptions>>['target']['childReview']; t: TFunction; role?: 'source' | 'target' }) {
  if (!review) return null;
  return <details><summary>{t(role === 'source' ? 'sourceChild.reviewEvidence' : 'targetChild.reviewEvidence')}</summary>
    <p>{review.actor} · {review.timestamp}<br />{review.rationale}</p>
    <p>{t(role === 'source' ? 'sourceChild.historyHash' : 'targetChild.historyHash')}: <code>{review.historySha256}</code></p>
    {review.parentReviewSha256 && <p>{t('targetChild.parentReview')}: {review.parentReviewIndex}<br />SHA-256: <code>{review.parentReviewSha256}</code></p>}
    <NestedAncestorReviews reviews={review.ancestorReviews} t={t} />
    {review.identityBinding && <div><p>{t('nested.own.rowIdentity')}: {(review.identityBinding.childDefinition.columnIndices ?? [review.identityBinding.childDefinition.columnIndex]).map(index => index + 1).join(' / ')}</p>
      <ul>{review.identityBinding.ancestors.map(ancestor => <li key={ancestor.key}>{ancestor.key}: {(ancestor.definition.columnIndices ?? [ancestor.definition.columnIndex]).map(index => index + 1).join(' / ')}</li>)}</ul>
    </div>}
  </details>;
}
export function AbsentSourceChildren({ report, t }: { report: TargetRelationAssessment; t: TFunction }) {
  if (!report.absentSourceReferences) return null;
  return <section aria-label={t('sourceChild.absentHeading')}><p role="alert">{t('sourceChild.absentHeading')}: {report.absentSourceReferences}</p><p>{t('sourceChild.absentHelp')}</p>
    <table><caption>{t('sourceChild.absentFindings')}</caption><thead><tr><th scope="col">{t('rowModel.row')}</th><th scope="col">{t('instanceRdf.column')}</th></tr></thead><tbody>{report.absentSourceFindings?.map(entry => <tr key={entry.row}><th scope="row">{entry.row}</th><td>{entry.nonemptyColumnIndices.map(index => index + 1).join(' / ')}</td></tr>)}</tbody></table>
  </section>;
}
export function AbsentTargetChildren({ report, t }: { report?: TargetRelationAssessment['absentChildTargets']; t: TFunction }) {
  if (!report?.references) return null;
  return <section aria-label={t('targetChild.absentHeading')}>
    <p>{t('targetChild.absentHeading')}: {report.references}</p><p>{t('targetChild.absentHelp')}</p>
    <table><caption>{t('targetChild.absentFindings')}</caption><thead><tr><th scope="col">{t('rowModel.row')}</th><th scope="col">{t('relation.to')}</th></tr></thead>
      <tbody>{report.findings.map((entry, i) => <tr key={i}><th scope="row">{entry.row}{entry.referenceIndex !== undefined && <> · {t('referenceList.item')} {entry.referenceIndex}</>}</th><td>{entry.targetRow}</td></tr>)}</tbody>
    </table>
  </section>;
}
