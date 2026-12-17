import { readFile, lstat, realpath } from 'node:fs/promises';
import path from 'node:path';
import type { inspectRowRelation, RowSubjectDefinition } from '@sodpub/core';
import { rowRelationKey, isCanonicalReferencePolicy, type ReferencePolicy } from '@sodpub/core';

export type RowRelationReview = {
  action: 'accepted' | 'rejected' | 'removed'; columnIndex: number; columnIndices?: number[]; propertyIRI: string; referencePolicy?: ReferencePolicy;
  actor: string; rationale: string; timestamp: string; sourceSha256: string; csvwSha256: string;
  definition: RowSubjectDefinition; assessment: ReturnType<typeof inspectRowRelation> | null;
};
/** Caller holds the job metadata lock. No writes. */
export async function readRowRelationReviews(jobDir: string) {
  const root = await realpath(jobDir), directory = await realpath(path.join(root, 'metadata'));
  const relative = path.relative(root, directory);
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) throw new Error('Invalid relation review directory');
  const file = path.join(directory, 'row-relation-reviews.json');
  const info = await lstat(file).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (info && (!info.isFile() || info.isSymbolicLink() || info.size > 4 * 1024 * 1024)) throw new Error('Invalid relation review file');
  const bytes = info ? await readFile(file) : null;
  const record = bytes ? JSON.parse(bytes.toString('utf8')) : null;
  if (bytes && (!record || record.schemaVersion !== 'sodpub-row-relation-reviews-1')) throw new Error('Unknown relation review schema');
  const history: RowRelationReview[] = record ? record.reviews : [];
  if (!Array.isArray(history) || history.length > 200 || history.some(r => !r || !['accepted', 'rejected', 'removed'].includes(r.action)
    || !Number.isInteger(r.columnIndex) || r.columnIndex < 0 || typeof r.propertyIRI !== 'string' || !r.propertyIRI
    || (r.columnIndices !== undefined && (!Array.isArray(r.columnIndices) || r.columnIndices.length < 2 || r.columnIndices.length > 4 || r.columnIndices[0] !== r.columnIndex
      || new Set(r.columnIndices).size !== r.columnIndices.length || r.columnIndices.some(index => !Number.isInteger(index) || index < 0)))
    || typeof r.actor !== 'string' || !r.actor.trim() || typeof r.rationale !== 'string' || !r.rationale.trim() || typeof r.timestamp !== 'string'
    || !/^[a-f0-9]{64}$/.test(r.sourceSha256) || !/^[a-f0-9]{64}$/.test(r.csvwSha256) || !r.definition
    || (r.action !== 'removed' && (!r.assessment || r.assessment.columnIndex !== r.columnIndex || r.assessment.propertyIRI !== r.propertyIRI))
    || (r.action !== 'removed' && JSON.stringify(r.assessment?.columnIndices) !== JSON.stringify(r.columnIndices))
    || !isCanonicalReferencePolicy(r.referencePolicy)
    || (r.action !== 'removed' && JSON.stringify(r.referencePolicy) !== JSON.stringify(r.assessment?.referencePolicy))
    || (r.action === 'accepted' && r.assessment?.status !== 'compatible-within-scope'))) throw new Error('Damaged relation reviews');
  const active = new Map<string, RowRelationReview>();
  for (const review of history) {
    const key = rowRelationKey(review);
    if (review.action === 'accepted') active.set(key, review);
    if (review.action === 'removed') {
      if (active.get(key)?.propertyIRI !== review.propertyIRI || JSON.stringify(active.get(key)?.referencePolicy) !== JSON.stringify(review.referencePolicy)) throw new Error('Invalid relation removal history');
      active.delete(key);
    }
  }
  return { file, bytes, history, active: [...active.values()] };
}
