import { createHash } from 'node:crypto';
import { normalizeNestedResourceDefinition, normalizeSharedNestedResourceDefinition, nestedResourceAncestorKeys,
  createSharedChildIdentityBinding, isSharedChildIdentityBinding, SHARED_NESTED_RESOURCE_VERSION, SHARED_CHILD_IDENTITY_PLAN_VERSION,
  nestedResourceMethodVersion, type SharedNestedResourceDefinition, type RowSubjectDefinition, type SharedChildIdentityBinding } from '@sodpub/core';
import type { NestedResourceReview } from './nestedResources.js';

const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
/** Canonical reviewed-input and retained-evidence reader. Legacy definitions
 * retain the ordinary interpretation; own policies use the explicit contract. */
export function normalizeRetainedChildDefinition(value: unknown, columns = Number.MAX_SAFE_INTEGER): SharedNestedResourceDefinition {
  const own = !!value && typeof value === 'object' && !Array.isArray(value) && (value as Record<string, unknown>).identity !== undefined;
  return own ? normalizeSharedNestedResourceDefinition(value, Math.min(columns, 20000)) : normalizeNestedResourceDefinition(value, columns);
}
export function retainedChildAncestors(definition: SharedNestedResourceDefinition, models: SharedNestedResourceDefinition[], columns = Number.MAX_SAFE_INTEGER) {
  return nestedResourceAncestorKeys(definition, models).map(key => normalizeRetainedChildDefinition(models.find(model => model.key === key)!, columns));
}
export function orderRetainedChildDefinitions(models: SharedNestedResourceDefinition[], columns = Number.MAX_SAFE_INTEGER) {
  if (!Array.isArray(models) || models.length > 4) throw new Error('At most four retained child models');
  const canonical = models.map(model => normalizeRetainedChildDefinition(model, columns));
  return canonical.map(definition => ({ definition, depth: retainedChildAncestors(definition, canonical, columns).length })).sort((a, b) => a.depth - b.depth).map(entry => entry.definition);
}
export function usesSharedChildIdentity(definition: SharedNestedResourceDefinition, models: SharedNestedResourceDefinition[]) {
  return !!definition.identity || retainedChildAncestors(definition, models).some(ancestor => ancestor.identity !== undefined);
}
export function bindRetainedChildIdentity(root: RowSubjectDefinition, definition: SharedNestedResourceDefinition, active: NestedResourceReview[], history: NestedResourceReview[]): SharedChildIdentityBinding {
  return createSharedChildIdentityBinding(root, definition, retainedChildAncestors(definition, active.map(review => review.definition)).map(ancestor => {
    const original = active.find(review => review.definition.key === ancestor.key)!;
    const index = history.indexOf(original);
    if (original.action !== 'accepted' || index < 0) throw new Error('Original accepted ancestor decision required for identity binding');
    return { definition: ancestor, reviewIndex: index + 1, reviewSha256: hash(original) };
  }));
}

/** Validate a retained binding's structure and, for source history replay, its
 * exact original ancestor hashes/indices. Snapshots cannot prove unseen ancestor
 * bytes: current target revalidation under ordered locks remains mandatory. */
export function retainedChildAssessmentIdentityValid(review: NestedResourceReview, active?: NestedResourceReview[], history?: NestedResourceReview[]) {
  try {
    const assessment = review.assessment;
    if (!assessment) return false;
    const binding = assessment.identityBinding;
    const expectedShared = active ? usesSharedChildIdentity(review.definition, active.map(entry => entry.definition)) : !!review.definition.identity || binding !== undefined;
    if (!expectedShared) return assessment.methodVersion === nestedResourceMethodVersion(review.definition) && binding === undefined
      && assessment.sharedAncestorIdentities === undefined && assessment.sharedIdentity === undefined;
    if (!Number.isSafeInteger(assessment.rowCount) || assessment.rowCount < 1 || assessment.rowCount > 100000
      || !/^[a-f0-9]{64}$/.test(review.source.parentReviewSha256 ?? '') || !Number.isSafeInteger(review.source.parentReviewIndex)
      || review.source.parentReviewIndex! < 1 || review.source.parentReviewIndex! > 50
      || assessment.methodVersion !== SHARED_NESTED_RESOURCE_VERSION || !isSharedChildIdentityBinding(binding, review.source.parentDefinition, review.definition)
      || !same(assessment.childDefinition, binding.childDefinition)) return false;
    if (active && (!history || !same(binding, bindRetainedChildIdentity(review.source.parentDefinition, review.definition, active, history)))) return false;
    const ancestors = binding.ancestors.length ? binding.ancestors.map(ancestor => ({ key: ancestor.key, definition: ancestor.definition, ...(ancestor.identity ? { identity: ancestor.identity } : {}) })) : undefined;
    if (!same(assessment.sharedAncestorIdentities, ancestors)) return false;
    const retainedAncestors = assessment.ancestorReviews?.map(ancestor => ({ key: ancestor.key, reviewIndex: ancestor.reviewIndex, reviewSha256: ancestor.reviewSha256 }));
    const boundAncestors = binding.ancestors.length ? binding.ancestors.map(ancestor => ({ key: ancestor.key, reviewIndex: ancestor.reviewIndex, reviewSha256: ancestor.reviewSha256 })) : undefined;
    if (!same(retainedAncestors, boundAncestors) || review.action === 'accepted' && assessment.childIdentityValid !== true) return false;
    const parentDefinition = binding.ancestors.at(-1)?.definition;
    if (parentDefinition && !same(assessment.hierarchy?.parentDefinition, parentDefinition)) return false;
    if (!review.definition.identity) return assessment.sharedIdentity === undefined;
    const plan = assessment.sharedIdentity;
    const count = (value: unknown, maximum = 100000) => Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= maximum;
    return !!plan && plan.schemaVersion === SHARED_CHILD_IDENTITY_PLAN_VERSION && same(plan.identity, review.definition.identity)
      && same(plan.subjectDefinition, binding.childDefinition) && count(plan.occurrences, assessment.rowCount) && count(plan.candidateEntities, plan.occurrences)
      && count(plan.repeatedOccurrences, plan.occurrences) && plan.candidateEntities + plan.repeatedOccurrences === plan.occurrences
      && count(plan.sharedEntities, plan.candidateEntities) && count(plan.conflictingEntities, plan.candidateEntities)
      && count(plan.conflictingOccurrences, plan.repeatedOccurrences) && count(plan.conflictingCells, plan.conflictingOccurrences * 8)
      && plan.valuesConsistent === (plan.conflictingOccurrences === 0) && typeof plan.identityValid === 'boolean'
      && plan.occurrences === (assessment.presenceReport?.includedRows ?? assessment.rowCount)
      && (review.action !== 'accepted' || plan.identityValid && plan.valuesConsistent && assessment.childIdentityValid);
  } catch { return false; }
}
