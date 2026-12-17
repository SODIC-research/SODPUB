import { createHash, randomUUID } from 'node:crypto';
import { readFile, lstat, realpath, writeFile, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { rowRelationKey, rowRelationMethodVersion, isCanonicalReferencePolicy, deriveNamedChildSubject, SHARED_RESOURCE_RELATION_VERSION, SHARED_RESOURCE_VIEW_VERSION, validTargetResourceKey, targetChildRelationMethodVersion, sourceChildRelationMethodVersion, type TargetRelationAssessment, type RowSubjectDefinition, type ReferencePolicy, type previewRowSubjects } from '@sodpub/core';
import { normalizeRetainedChildDefinition, retainedChildAssessmentIdentityValid } from './nestedIdentityBinding.js';
import type { NestedResourceReview } from './nestedResources.js';
import { markPackageStale } from './packageRefresh.js';

export const targetJobIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const targetEvidenceHash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export type TargetSnapshot = {
  sourceSha256: string; csvwSha256: string;
  review: { model: ReturnType<typeof previewRowSubjects>; sourceSha256: string; csvwSha256: string; actor: string; rationale: string; timestamp: string };
  nestedResource?: { key: string; reviewsSha256: string; review: NestedResourceReview; identityInterpretation?: typeof SHARED_RESOURCE_VIEW_VERSION };
};
export type TargetRelationReview = {
  action: 'accepted' | 'rejected' | 'removed'; targetJobId: string;
  columnIndex: number; columnIndices?: number[]; propertyIRI: string; referencePolicy?: ReferencePolicy; targetResourceKey?: string; sourceResourceKey?: string;
  actor: string; rationale: string; timestamp: string;
  source: TargetSnapshot; target: TargetSnapshot;
  assessment: TargetRelationAssessment | null;
};
export const targetRelationKey = (entry: Pick<TargetRelationReview, 'targetJobId' | 'columnIndex' | 'columnIndices' | 'targetResourceKey' | 'sourceResourceKey'>) => JSON.stringify([entry.targetJobId, rowRelationKey(entry), ...(entry.targetResourceKey !== undefined ? [entry.targetResourceKey] : []), ...(entry.sourceResourceKey !== undefined ? [{ sourceResourceKey: entry.sourceResourceKey }] : [])]);
export function targetSnapshotDefinition(snapshot: TargetSnapshot): RowSubjectDefinition {
  const root = snapshot.review.model.definition, nested = snapshot.nestedResource;
  return nested ? deriveNamedChildSubject(root, nested.review.definition) : root;
}
const assessmentMethod = (review: TargetRelationReview) => review.source.nestedResource?.identityInterpretation || review.target.nestedResource?.identityInterpretation
  || review.source.nestedResource?.review.assessment?.identityBinding || review.target.nestedResource?.review.assessment?.identityBinding
  ? SHARED_RESOURCE_RELATION_VERSION : review.sourceResourceKey !== undefined ? sourceChildRelationMethodVersion(review.referencePolicy) : review.targetResourceKey !== undefined ? targetChildRelationMethodVersion(review.referencePolicy)
  : rowRelationMethodVersion(review.source.review.model.definition, review.target.review.model.definition, review.referencePolicy);
const digest = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
function validNestedSnapshot(value: TargetSnapshot) {
  if (value.nestedResource === undefined) return true;
  try {
    const nested = value.nestedResource, review = nested.review;
    const assessment = review?.assessment, ancestors = assessment?.ancestorReviews;
    return validTargetResourceKey(nested.key) && digest(nested.reviewsSha256) && review?.action === 'accepted' && review.definition.key === nested.key
      && (nested.identityInterpretation === undefined || nested.identityInterpretation === SHARED_RESOURCE_VIEW_VERSION)
      && (review.assessment?.identityBinding === undefined || nested.identityInterpretation === SHARED_RESOURCE_VIEW_VERSION)
      && JSON.stringify(normalizeRetainedChildDefinition(review.definition)) === JSON.stringify(review.definition)
      && retainedChildAssessmentIdentityValid(review)
      && review.assessment?.status === 'compatible-within-scope' && review.assessment.childIdentityValid === true
      && Number.isSafeInteger(assessment?.rowCount) && assessment!.rowCount > 0 && assessment!.rowCount <= 100000
      && (assessment?.presenceReport === undefined || Number.isSafeInteger(assessment.presenceReport.includedRows) && assessment.presenceReport.includedRows > 0 && assessment.presenceReport.includedRows <= assessment.rowCount)
      && (review.definition.parentKey ? Array.isArray(ancestors) && ancestors.length > 0 && ancestors.length <= 2
        && ancestors.every(entry => validTargetResourceKey(entry.key) && Number.isSafeInteger(entry.reviewIndex) && entry.reviewIndex > 0 && entry.reviewIndex <= 50
          && digest(entry.reviewSha256) && typeof entry.actor === 'string' && entry.actor.length <= 200 && typeof entry.timestamp === 'string' && entry.timestamp.length <= 40) : ancestors === undefined)
      && JSON.stringify(review.assessment.definition) === JSON.stringify(review.definition) && JSON.stringify(review.assessment.childDefinition) === JSON.stringify(targetSnapshotDefinition(value))
      && review.source.sourceSha256 === value.sourceSha256 && review.source.csvwSha256 === value.csvwSha256
      && review.source.ontologyImportId === value.review.model.definition.ontologyImportId && JSON.stringify(review.source.parentDefinition) === JSON.stringify(value.review.model.definition)
      && digest(review.contextRevision)
      && (review.source.parentReviewSha256 === undefined ? review.source.parentReviewIndex === undefined : (review.source.parentReviewSha256 === targetEvidenceHash(value.review)
        && Number.isSafeInteger(review.source.parentReviewIndex) && review.source.parentReviewIndex! >= 1 && review.source.parentReviewIndex! <= 50
        && review.contextRevision === targetEvidenceHash(['sodpub-nested-context-2', review.source])))
      && typeof review.actor === 'string' && !!review.actor.trim() && review.actor.length <= 200 && typeof review.rationale === 'string' && !!review.rationale.trim() && review.rationale.length <= 2000
      && typeof review.timestamp === 'string' && review.timestamp.length <= 40 && Number.isFinite(Date.parse(review.timestamp));
  } catch { return false; }
}
function validSnapshot(value: TargetSnapshot, nestedAllowed = false) {
  return value && digest(value.sourceSha256) && digest(value.csvwSha256) && value.review?.model?.valid === true
    && !!value.review.model.definition && value.review.sourceSha256 === value.sourceSha256 && value.review.csvwSha256 === value.csvwSha256
    && typeof value.review.actor === 'string' && typeof value.review.rationale === 'string' && typeof value.review.timestamp === 'string'
    && (nestedAllowed ? validNestedSnapshot(value) : value.nestedResource === undefined);
}
/** Caller holds source metadata lock (except the optimistic export lock discovery). */
export async function readTargetRelationReviews(jobDir: string) {
  const root = await realpath(jobDir), directory = await realpath(path.join(root, 'metadata'));
  const relative = path.relative(root, directory);
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) throw new Error('Invalid target review directory');
  const file = path.join(directory, 'target-relation-reviews.json');
  const info = await lstat(file).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (info && (!info.isFile() || info.isSymbolicLink() || info.size > 4 * 1024 * 1024)) throw new Error('Invalid target review file');
  const bytes = info ? await readFile(file) : null, record = bytes ? JSON.parse(bytes.toString('utf8')) : null;
  if (bytes && (!record || record.schemaVersion !== 'sodpub-target-relation-reviews-1')) throw new Error('Unknown target review schema');
  const history: TargetRelationReview[] = record ? record.reviews : [];
  if (!Array.isArray(history) || history.length > 200 || history.some(r => !r || !['accepted', 'rejected', 'removed'].includes(r.action)
    || typeof r.targetJobId !== 'string' || !targetJobIdPattern.test(r.targetJobId)
    || !Number.isInteger(r.columnIndex) || r.columnIndex < 0 || typeof r.propertyIRI !== 'string' || !r.propertyIRI
    || (r.columnIndices !== undefined && (!Array.isArray(r.columnIndices) || r.columnIndices.length < 2 || r.columnIndices.length > 4
      || r.columnIndices[0] !== r.columnIndex || new Set(r.columnIndices).size !== r.columnIndices.length || r.columnIndices.some(i => !Number.isInteger(i) || i < 0)))
    || typeof r.actor !== 'string' || !r.actor.trim() || r.actor.length > 200 || typeof r.rationale !== 'string' || !r.rationale.trim() || r.rationale.length > 2000 || typeof r.timestamp !== 'string'
    || !validSnapshot(r.source, true) || !validSnapshot(r.target, true)
    || (r.sourceResourceKey !== undefined && !validTargetResourceKey(r.sourceResourceKey)) || r.sourceResourceKey !== r.source.nestedResource?.key
    || (r.targetResourceKey !== undefined && !validTargetResourceKey(r.targetResourceKey)) || r.targetResourceKey !== r.target.nestedResource?.key
    || (r.action !== 'removed' && (!r.assessment || r.assessment.methodVersion !== assessmentMethod(r)
      || r.assessment.columnIndex !== r.columnIndex || r.assessment.propertyIRI !== r.propertyIRI || JSON.stringify(r.assessment.columnIndices) !== JSON.stringify(r.columnIndices)))
    || (r.action !== 'removed' && r.targetResourceKey !== r.assessment?.targetResource?.key)
    || (r.action !== 'removed' && r.sourceResourceKey !== r.assessment?.sourceResource?.key)
    || !isCanonicalReferencePolicy(r.referencePolicy)
    || (r.action !== 'removed' && JSON.stringify(r.referencePolicy) !== JSON.stringify(r.assessment?.referencePolicy))
    || (r.action === 'accepted' && r.assessment?.status !== 'compatible-within-scope'))) throw new Error('Damaged target relationship reviews');
  const active = new Map<string, TargetRelationReview>();
  for (const review of history) {
    const key = targetRelationKey(review);
    if (review.action === 'accepted') active.set(key, review);
    if (review.action === 'removed') {
      if (active.get(key)?.propertyIRI !== review.propertyIRI || JSON.stringify(active.get(key)?.referencePolicy) !== JSON.stringify(review.referencePolicy)) throw new Error('Invalid target removal history');
      active.delete(key);
    }
  }
  return { file, bytes, revision: targetEvidenceHash(bytes?.toString('utf8') ?? null), history, active: [...active.values()] };
}
export async function appendTargetRelationReview(jobDir: string, store: Awaited<ReturnType<typeof readTargetRelationReviews>>, review: TargetRelationReview) {
  if (store.history.length >= 200) throw new Error('Target relationship history is full');
  const contents = JSON.stringify({ schemaVersion: 'sodpub-target-relation-reviews-1', reviews: [...store.history, review] }, null, 2);
  if (Buffer.byteLength(contents) > 4 * 1024 * 1024) throw new Error('Target relationship history exceeds 4 MiB');
  await markPackageStale(jobDir, 'Target relationship reviewed; refresh ZIP and regenerate instance RDF');
  const temporary = path.join(path.dirname(store.file), randomUUID() + '.tmp');
  try { await writeFile(temporary, contents, { flag: 'wx' }); await rename(temporary, store.file); }
  finally { await rm(temporary, { force: true }); }
}
