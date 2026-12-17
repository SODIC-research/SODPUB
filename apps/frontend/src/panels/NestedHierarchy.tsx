import { nestedResourceAncestorKeys } from '../../../../packages/core/src/nestedResourceHierarchy.js';
import type { NestedResourceDefinition } from '../../../../packages/core/src/nestedResourceDefinition.js';
import type { previewNestedResource } from '../../../../services/api/src/nestedResources.js';
import type { TFunction } from '../i18n.js';

type Assessment = Awaited<ReturnType<typeof previewNestedResource>>['assessment'];
export function selectableNestedParents<T extends { definition: NestedResourceDefinition; stale: boolean }>(definition: NestedResourceDefinition, models: T[]): T[] {
  return models.filter(parent => {
    if (parent.stale || parent.definition.key === definition.key) return false;
    const candidate = { key: definition.key, parentKey: parent.definition.key };
    const forest = [...models.filter(entry => entry.definition.key !== definition.key).map(entry => entry.definition), candidate];
    try { for (const node of forest) nestedResourceAncestorKeys(node, forest); return true; }
    catch { return false; }
  });
}
export function NestedHierarchySummary({ hierarchy, t }: { hierarchy: NonNullable<Assessment['hierarchy']>; t: TFunction }) {
  return <div><p>{t('nested.hierarchy.depth')}: {hierarchy.depth} · {t('nested.hierarchy.absentRows')}: {hierarchy.ancestorAbsentRows}</p>
    <ol>{hierarchy.ancestors.map(entry => <li key={entry.key}><strong>{entry.key}</strong>: <code>{entry.classIRI}</code><br /><code>{entry.iriPrefix}</code></li>)}</ol>
    <p>{t('nested.hierarchy.parentClass')}: <code>{hierarchy.parentDefinition.classIRI}</code></p>
  </div>;
}
export function NestedAncestorReviews({ reviews, t }: { reviews?: Assessment['ancestorReviews']; t: TFunction }) {
  if (!reviews?.length) return null;
  return <details><summary>{t('nested.hierarchy.reviews')}</summary>{reviews.map(entry => <p key={entry.key}><strong>{entry.key}</strong> · {t('nested.hierarchy.reviewIndex')}: {entry.reviewIndex}<br />{entry.actor} · {entry.timestamp}<br />SHA-256: <code>{entry.reviewSha256}</code></p>)}</details>;
}
