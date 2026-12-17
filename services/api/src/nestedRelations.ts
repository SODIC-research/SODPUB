import { createHash, randomUUID } from 'node:crypto';
import { lstat, readFile, realpath, writeFile, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { inspectNestedRelation, normalizeNestedRelationDefinition, nestedRelationSelectionKey, nestedRelationMethodVersion, NESTED_RELATION_VERSION, type NestedRelationDefinition } from '@sodpub/core';
import { inspectSharedNestedRelation, SHARED_NESTED_RELATION_VERSION, SHARED_RESOURCE_VIEW_VERSION } from '@sodpub/core';
import { hasSharedIdentity } from './semanticIdentity.js';
import { loadRowSubjectContextUnlocked } from './rowSubjectModels.js';
import { validatedNestedResources } from './nestedResources.js';
import { withMetadataLock, MetadataRevisionConflict } from './metadataMutation.js';
import { markPackageStale } from './packageRefresh.js';

const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
type Data = Awaited<ReturnType<typeof loadRowSubjectContextUnlocked>>;
type Models = Awaited<ReturnType<typeof validatedNestedResources>>;
type Source = { sourceSha256: string; csvwSha256: string; nestedReviewsSha256: string; ontologyImportId: string; rootDefinition: NonNullable<Data['state']['current']>['model']['definition']; identityInterpretation?: typeof SHARED_RESOURCE_VIEW_VERSION };
type Assessment = ReturnType<typeof inspectNestedRelation> & Partial<Pick<ReturnType<typeof inspectSharedNestedRelation>, 'sourceEntities' | 'targetEntities' | 'sameRowAbsentTargets' | 'sourceOccurrenceScope'>> & { conflictingKeys: string[] };
export type NestedRelationReview = { action: 'accepted' | 'rejected' | 'removed'; definition: NestedRelationDefinition; contextRevision: string; source: Source; assessment: Assessment | null; actor: string; rationale: string; timestamp: string };

async function historyUnlocked(jobDir: string) {
  const root = await realpath(jobDir), directory = await realpath(path.join(root, 'metadata')), relative = path.relative(root, directory);
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) throw new Error('Invalid nested relationship directory');
  const file = path.join(directory, 'nested-relation-reviews.json');
  const info = await lstat(file).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (info && (!info.isFile() || info.isSymbolicLink() || info.size > 4 * 1024 * 1024)) throw new Error('Invalid nested relationship history file');
  const bytes = info ? await readFile(file) : null;
  const record = bytes ? JSON.parse(bytes.toString('utf8')) : { schemaVersion: 'sodpub-nested-relation-reviews-1', reviews: [] };
  if (!record || record.schemaVersion !== 'sodpub-nested-relation-reviews-1' || !Array.isArray(record.reviews) || record.reviews.length > 50) throw new Error('Damaged nested relationship history');
  const history = record.reviews as NestedRelationReview[], active = new Map<string, NestedRelationReview>();
  for (const review of history) {
    if (!review || !['accepted', 'rejected', 'removed'].includes(review.action) || typeof review.actor !== 'string' || !review.actor.trim() || review.actor.length > 200
      || typeof review.rationale !== 'string' || !review.rationale.trim() || review.rationale.length > 2000 || typeof review.timestamp !== 'string' || review.timestamp.length > 40 || !Number.isFinite(Date.parse(review.timestamp))
      || !/^[a-f0-9]{64}$/.test(review.contextRevision) || !review.source?.rootDefinition || ![review.source?.sourceSha256, review.source?.csvwSha256, review.source?.nestedReviewsSha256, review.source?.ontologyImportId].every(value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value))
      || review.source.identityInterpretation !== undefined && review.source.identityInterpretation !== SHARED_RESOURCE_VIEW_VERSION
      || JSON.stringify(normalizeNestedRelationDefinition(review.definition, Number.MAX_SAFE_INTEGER)) !== JSON.stringify(review.definition)) throw new Error('Damaged nested relationship decision');
    const previous = active.get(review.definition.key);
    if (review.action === 'removed') {
      if (!previous || review.assessment !== null || review.contextRevision !== previous.contextRevision || JSON.stringify(review.source) !== JSON.stringify(previous.source) || JSON.stringify(review.definition) !== JSON.stringify(previous.definition)) throw new Error('Invalid nested relationship removal');
      active.delete(review.definition.key);
    } else {
      if (!review.assessment || review.assessment.methodVersion !== (review.source.identityInterpretation ? SHARED_NESTED_RELATION_VERSION : nestedRelationMethodVersion(review.definition)) || JSON.stringify(review.assessment.definition) !== JSON.stringify(review.definition) || !Array.isArray(review.assessment.conflictingKeys)
        || (review.action === 'accepted' && review.assessment.status !== 'compatible-within-scope') || (review.action === 'rejected' && previous)) throw new Error('Damaged nested relationship assessment');
      if (review.action === 'accepted') {
        if ([...active.values()].some(entry => entry.definition.key !== review.definition.key && nestedRelationSelectionKey(entry.definition) === nestedRelationSelectionKey(review.definition))) throw new Error('Duplicate nested relationship selection');
        active.set(review.definition.key, review);
      }
    }
    if (active.size > 8) throw new Error('Too many nested relationships');
  }
  return { file, bytes, history, active: [...active.values()], historyRevision: hash(bytes ?? 'no-nested-relation-history') };
}
function contextOf(data: Data, models: Models) {
  if (!data.state.current || data.state.stale || !models.inputs.length || !models.bytes) throw new MetadataRevisionConflict('Current confirmed child models required');
  const rootDefinition = data.state.current.model.definition;
  const ontology = data.imports.imports.find(entry => entry.status === 'available' && entry.importId === rootDefinition.ontologyImportId);
  if (!ontology || ontology.status !== 'available') throw new MetadataRevisionConflict('Current ontology required');
  const source: Source = { sourceSha256: data.sourceSha256, csvwSha256: data.csvwSha256, nestedReviewsSha256: hash(models.bytes), ontologyImportId: ontology.importId, rootDefinition,
    ...(hasSharedIdentity(models.inputs) ? { identityInterpretation: SHARED_RESOURCE_VIEW_VERSION } : {}) };
  // This context protocol stays stable for existing child-source decisions;
  // assessment versions distinguish the new primary-source definitions.
  return { data, models, ontology: ontology.inspection, source, contextRevision: hash(JSON.stringify([NESTED_RELATION_VERSION, data.state.revision, source])) };
}
async function loadContext(jobDir: string, sharedData?: Data) {
  const data = sharedData ?? await loadRowSubjectContextUnlocked(jobDir);
  return contextOf(data, await validatedNestedResources(jobDir, data));
}
function assess(context: ReturnType<typeof contextOf>, history: Awaited<ReturnType<typeof historyUnlocked>>, definition: unknown): Assessment {
  const report = context.source.identityInterpretation ? inspectSharedNestedRelation(context.data.csv, context.source.rootDefinition, context.models.inputs, definition)
    : inspectNestedRelation(context.data.csv, context.source.rootDefinition, context.models.inputs, definition);
  const conflictingKeys = history.active.filter(entry => entry.definition.key !== report.definition.key && nestedRelationSelectionKey(entry.definition) === nestedRelationSelectionKey(report.definition)).map(entry => entry.definition.key).sort();
  return { ...report, ...(conflictingKeys.length ? { status: 'needs-modeling' as const } : {}), conflictingKeys };
}
const revisionOf = (context: ReturnType<typeof contextOf>, history: Awaited<ReturnType<typeof historyUnlocked>>) => hash(JSON.stringify([context.contextRevision, history.historyRevision]));
function current(review: NestedRelationReview, context: ReturnType<typeof contextOf>, history: Awaited<ReturnType<typeof historyUnlocked>>) {
  try { return review.contextRevision === context.contextRevision && JSON.stringify(review.source) === JSON.stringify(context.source) && JSON.stringify(review.assessment) === JSON.stringify(assess(context, history, review.definition)); } catch { return false; }
}
/** Caller must already hold the source metadata lock. */
export async function readNestedRelationOptionsUnlocked(jobDir: string, sharedData?: Data) {
  const history = await historyUnlocked(jobDir); let context: ReturnType<typeof contextOf> | null = null;
  try { context = await loadContext(jobDir, sharedData); } catch { /* Retain source-owned removal without models. */ }
  return { schemaVersion: 'sodpub-nested-relation-options-1' as const, revision: context ? revisionOf(context, history) : null, historyRevision: history.historyRevision,
    context: context ? { columns: context.data.state.columns, rootDefinition: context.source.rootDefinition, models: context.models.inputs.map(entry => entry.definition), properties: context.ontology.properties, source: context.source } : null,
    active: history.active.map(review => ({ ...review, stale: !context || !current(review, context, history) })), historyCount: history.history.length, history: history.history.slice(-20).reverse() };
}
export const readNestedRelationOptions = (jobDir: string) => withMetadataLock(jobDir, () => readNestedRelationOptionsUnlocked(jobDir));
export const previewNestedRelation = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (Object.keys(input).some(key => !['revision', 'definition'].includes(key))) throw new Error('Invalid nested relationship preview');
  const history = await historyUnlocked(jobDir), context = await loadContext(jobDir), revision = revisionOf(context, history);
  if (input.revision !== revision) throw new MetadataRevisionConflict('Nested relationship context changed');
  const assessment = assess(context, history, input.definition);
  if (Buffer.byteLength(JSON.stringify(assessment)) > 512 * 1024) throw new Error('Nested relationship preview exceeds 512 KiB');
  return { revision, assessmentRevision: hash(JSON.stringify([revision, assessment])), assessment };
});
export const reviewNestedRelation = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (Object.keys(input).some(key => !['revision', 'assessmentRevision', 'definition', 'key', 'action', 'actor', 'rationale', 'confirmed'].includes(key)) || !['accepted', 'rejected', 'removed'].includes(input.action as string) || input.confirmed !== true
    || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.length > 200 || typeof input.rationale !== 'string' || !input.rationale.trim() || input.rationale.length > 2000) throw new Error('Explicit nested relationship decision required');
  const history = await historyUnlocked(jobDir); if (history.history.length >= 50) throw new Error('At most 50 nested relationship decisions');
  let review: NestedRelationReview;
  if (input.action === 'removed') {
    if (input.definition !== undefined || input.assessmentRevision !== undefined) throw new Error('Removal requires retained key without definition or assessment revision');
    if (input.revision !== history.historyRevision) throw new MetadataRevisionConflict('Nested relationship history changed; reload before removal');
    const previous = history.active.find(entry => entry.definition.key === input.key); if (!previous) throw new Error('No active nested relationship');
    review = { ...previous, action: 'removed', assessment: null, actor: input.actor.trim(), rationale: input.rationale.trim(), timestamp: new Date().toISOString() };
  } else {
    if (input.key !== undefined) throw new Error('Use checked definition for preview decisions');
    const context = await loadContext(jobDir), revision = revisionOf(context, history);
    if (input.revision !== revision) throw new MetadataRevisionConflict('Nested relationship context changed');
    const assessment = assess(context, history, input.definition);
    if (Buffer.byteLength(JSON.stringify(assessment)) > 512 * 1024) throw new Error('Nested relationship preview exceeds 512 KiB');
    if (input.assessmentRevision !== hash(JSON.stringify([revision, assessment]))) throw new MetadataRevisionConflict('Nested relationship assessment changed');
    if (input.action === 'accepted' && assessment.status !== 'compatible-within-scope') throw new Error('Nested relationship does not pass');
    if (input.action === 'rejected' && history.active.some(entry => entry.definition.key === assessment.definition.key)) throw new Error('Remove active relationship before rejecting replacement');
    if (input.action === 'accepted' && history.active.length >= 8 && !history.active.some(entry => entry.definition.key === assessment.definition.key)) throw new Error('At most eight active nested relationships');
    review = { action: input.action as 'accepted' | 'rejected', definition: assessment.definition, contextRevision: context.contextRevision, source: context.source, assessment, actor: input.actor.trim(), rationale: input.rationale.trim(), timestamp: new Date().toISOString() };
  }
  const contents = JSON.stringify({ schemaVersion: 'sodpub-nested-relation-reviews-1', reviews: [...history.history, review] }, null, 2);
  if (Buffer.byteLength(contents) > 4 * 1024 * 1024) throw new Error('Nested relationship history exceeds 4 MiB');
  await markPackageStale(jobDir, 'Nested relationship decision changed; refresh ZIP evidence');
  const temporary = path.join(path.dirname(history.file), randomUUID() + '.tmp');
  try { await writeFile(temporary, contents, { flag: 'wx' }); await rename(temporary, history.file); } finally { await rm(temporary, { force: true }); }
  return { saved: true, key: review.definition.key, action: review.action };
});
/** Caller holds the source metadata lock; never acquires a nested lock. */
export async function validatedNestedRelations(jobDir: string, data: Data, models: Models) {
  const history = await historyUnlocked(jobDir);
  if (!history.active.length) return { definitions: [] as NestedRelationDefinition[], evidence: [] as NestedRelationReview[], bytes: history.bytes };
  const context = contextOf(data, models);
  if (history.active.some(review => !current(review, context, history))) throw new MetadataRevisionConflict('Nested relationships stale or unassessable; reconfirm or remove by history key');
  return { definitions: history.active.map(review => review.definition), evidence: history.active, bytes: history.bytes };
}
