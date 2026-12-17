import { createHash, randomUUID } from 'node:crypto';
import { NESTED_PRESENCE_EXPRESSION_LIMITS, explainNestedResourcePresenceRow } from '@sodpub/core';
import { lstat, readFile, writeFile, rename, rm, realpath } from 'node:fs/promises';
import path from 'node:path';
import { inspectNestedResource, NESTED_RESOURCE_VERSION, NESTED_RESOURCE_MAX_DEPTH, type NestedResourceDefinition } from '@sodpub/core';
import { inspectSharedNestedResource, type SharedNestedResourceDefinition, type SharedChildIdentityBinding } from '@sodpub/core';
import { createSharedResourceContext } from '@sodpub/core';
import { deriveNamedChildSubject, rowSubjectIRIFromRow, SHARED_RESOURCE_VIEW_VERSION, SHARED_CHILD_IDENTITY_LIMITS } from '@sodpub/core';
import { hasSharedIdentity, conflictingChildIdentities } from './semanticIdentity.js';
import { normalizeRetainedChildDefinition, retainedChildAncestors, orderRetainedChildDefinitions, usesSharedChildIdentity, bindRetainedChildIdentity, retainedChildAssessmentIdentityValid } from './nestedIdentityBinding.js';
import { loadRowSubjectContextUnlocked } from './rowSubjectModels.js';
import { withMetadataLock, MetadataRevisionConflict } from './metadataMutation.js';
import { markPackageStale } from './packageRefresh.js';

const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
type Context = Awaited<ReturnType<typeof loadRowSubjectContextUnlocked>>;
type Source = { sourceSha256: string; csvwSha256: string; parentDefinition: NonNullable<Context['state']['current']>['model']['definition']; ontologyImportId: string; parentReviewSha256?: string; parentReviewIndex?: number };
type AncestorReview = { key: string; reviewIndex: number; reviewSha256: string; actor: string; timestamp: string };
type Assessment = ReturnType<typeof inspectNestedResource> & { definition: SharedNestedResourceDefinition; conflictingKeys: string[]; ancestorReviews?: AncestorReview[];
  identityBinding?: SharedChildIdentityBinding; sharedAncestorIdentities?: ReturnType<typeof inspectSharedNestedResource>['sharedAncestorIdentities'] };
export type NestedResourceReview = { action: 'accepted' | 'rejected' | 'removed'; definition: SharedNestedResourceDefinition; contextRevision: string;
  source: Source; assessment: Assessment | null; actor: string; rationale: string; timestamp: string };

function ancestorReviews(definition: NestedResourceDefinition, active: NestedResourceReview[], history: NestedResourceReview[]): AncestorReview[] {
  return retainedChildAncestors(definition, active.map(entry => entry.definition)).map(ancestor => {
    const review = active.find(entry => entry.definition.key === ancestor.key)!;
    const index = history.indexOf(review);
    if (index < 0) throw new Error('Nested ancestor review missing from history');
    return { key: ancestor.key, reviewIndex: index + 1, reviewSha256: hash(JSON.stringify(review)), actor: review.actor, timestamp: review.timestamp };
  });
}

async function historyUnlocked(jobDir: string) {
  const root = await realpath(jobDir), directory = await realpath(path.join(root, 'metadata'));
  const relative = path.relative(root, directory);
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) throw new Error('Invalid nested evidence directory');
  const file = path.join(directory, 'nested-resource-reviews.json');
  const info = await lstat(file).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (info && (!info.isFile() || info.isSymbolicLink() || info.size > 4 * 1024 * 1024)) throw new Error('Invalid nested evidence file');
  const bytes = info ? await readFile(file) : null;
  const record = bytes ? JSON.parse(bytes.toString('utf8')) : { schemaVersion: 'sodpub-nested-resource-reviews-1', reviews: [] };
  if (!record || record.schemaVersion !== 'sodpub-nested-resource-reviews-1' || !Array.isArray(record.reviews) || record.reviews.length > 50) throw new Error('Damaged nested resource history');
  const history = record.reviews as NestedResourceReview[], active = new Map<string, NestedResourceReview>();
  for (const review of history) {
    if (!review || !['accepted', 'rejected', 'removed'].includes(review.action)
      || typeof review.actor !== 'string' || !review.actor.trim() || review.actor.length > 200
      || typeof review.rationale !== 'string' || !review.rationale.trim() || review.rationale.length > 2000
      || typeof review.timestamp !== 'string' || review.timestamp.length > 40 || !Number.isFinite(Date.parse(review.timestamp))
      || !/^[a-f0-9]{64}$/.test(review.contextRevision) || !/^[a-f0-9]{64}$/.test(review.source?.sourceSha256)
      || !/^[a-f0-9]{64}$/.test(review.source?.csvwSha256) || !/^[a-f0-9]{64}$/.test(review.source?.ontologyImportId) || !review.source.parentDefinition
      || (review.source.parentReviewSha256 !== undefined && !/^[a-f0-9]{64}$/.test(review.source.parentReviewSha256))
      || (review.source.parentReviewSha256 === undefined ? review.source.parentReviewIndex !== undefined : !Number.isSafeInteger(review.source.parentReviewIndex) || review.source.parentReviewIndex! < 1 || review.source.parentReviewIndex! > 50)
      || JSON.stringify(normalizeRetainedChildDefinition(review.definition)) !== JSON.stringify(review.definition)) throw new Error('Damaged nested resource review');
    const previous = active.get(review.definition.key);
    if (review.action === 'removed') {
      if (!previous || review.assessment !== null || review.contextRevision !== previous.contextRevision
        || JSON.stringify(review.source) !== JSON.stringify(previous.source) || JSON.stringify(review.definition) !== JSON.stringify(previous.definition)) throw new Error('Invalid nested removal history');
      if ([...active.values()].some(entry => entry.definition.parentKey === review.definition.key)) throw new Error('Nested parent removed before its children');
      active.delete(review.definition.key);
    } else {
      if (!review.assessment || !retainedChildAssessmentIdentityValid(review, [...active.values()], history) || JSON.stringify(review.assessment.definition) !== JSON.stringify(review.definition)
        || !Array.isArray(review.assessment.conflictingKeys) || !Array.isArray(review.assessment.literals)
        || (review.action === 'accepted' && review.assessment.status !== 'compatible-within-scope')) throw new Error('Damaged nested assessment');
      if (review.definition.parentKey) {
        const expected = ancestorReviews(review.definition, [...active.values()], history);
        if (JSON.stringify(review.assessment.ancestorReviews) !== JSON.stringify(expected)
          || expected.some(entry => {
            const parent = active.get(entry.key)!;
            return parent.contextRevision !== review.contextRevision || JSON.stringify(parent.source) !== JSON.stringify(review.source);
          })) throw new Error('Damaged nested ancestor review binding');
      } else if (review.assessment.ancestorReviews !== undefined) throw new Error('Unexpected nested ancestor binding');
      if (review.action === 'rejected' && previous) throw new Error('Remove an active nested model before rejecting its replacement');
      if (review.action === 'accepted') {
        active.set(review.definition.key, review);
        orderRetainedChildDefinitions([...active.values()].map(entry => entry.definition));
      }
    }
    if (active.size > 4) throw new Error('Too many active nested resource models');
  }
  return { file, bytes, history, active: [...active.values()], historyRevision: hash(bytes ?? 'no-nested-resource-history') };
}
function contextOf(data: Context) {
  if (!data.state.current || data.state.stale || !data.state.current.model.valid) throw new MetadataRevisionConflict('Current parent row model required');
  const model = data.state.current.model.definition;
  const source = data.imports.imports.find(entry => entry.status === 'available' && entry.importId === model.ontologyImportId);
  if (!source || source.status !== 'available') throw new MetadataRevisionConflict('Parent ontology unavailable');
  const legacySource: Source = { sourceSha256: data.sourceSha256, csvwSha256: data.csvwSha256, parentDefinition: model, ontologyImportId: source.importId };
  const boundSource: Source = { ...legacySource, parentReviewSha256: hash(JSON.stringify(data.state.current)), parentReviewIndex: data.saved.reviews.length };
  // New reviews bind intrinsic model evidence, excluding unrelated relationship
  // histories. Preserve the original context for replaying earlier decisions.
  return { data, model, ontology: source.inspection, contextRevision: hash(JSON.stringify(['sodpub-nested-context-2', boundSource])), source: boundSource,
    legacyContextRevision: hash(JSON.stringify([NESTED_RESOURCE_VERSION, data.state.revision, source.importId])), legacySource };
}
function assess(context: ReturnType<typeof contextOf>, history: Awaited<ReturnType<typeof historyUnlocked>>, definition: unknown): Assessment {
  const canonical = normalizeRetainedChildDefinition(definition, context.data.csv.header.length);
  const candidates: SharedNestedResourceDefinition[] = [...history.active.filter(entry => entry.definition.key !== canonical.key).map(entry => entry.definition), canonical];
  if (candidates.some(entry => entry.parentKey)) orderRetainedChildDefinitions(candidates);
  const ancestors = retainedChildAncestors(canonical, history.active.map(entry => entry.definition), context.data.csv.header.length);
  const sharedIdentity = usesSharedChildIdentity(canonical, history.active.map(entry => entry.definition));
  if (ancestors.some(entry => !current(history.active.find(review => review.definition.key === entry.key)!, context, history))) throw new MetadataRevisionConflict('Reconfirm current ancestor models before the dependent child');
  const inputs = history.active.map(entry => ({ definition: entry.definition, ontology: context.ontology }));
  const report = sharedIdentity ? inspectSharedNestedResource(context.data.csv, context.model, context.ontology, canonical, inputs)
    : inspectNestedResource(context.data.csv, context.model, context.ontology, canonical, inputs);
  const conflictingKeys = candidates.some(entry => entry.identity) ? conflictingChildIdentities(context.data.csv, context.model, canonical, candidates)
    : history.active.filter(entry => entry.definition.key !== report.definition.key && entry.definition.iriPrefix === report.definition.iriPrefix).map(entry => entry.definition.key).sort();
  return { ...report, ...(conflictingKeys.length ? { status: 'needs-modeling' as const } : {}), conflictingKeys,
    ...(sharedIdentity ? { identityBinding: bindRetainedChildIdentity(context.model, canonical, history.active, history.history) } : {}),
    ...(ancestors.length ? { ancestorReviews: ancestorReviews(canonical, history.active, history.history) } : {}) };
}
function revisionOf(context: ReturnType<typeof contextOf>, history: Awaited<ReturnType<typeof historyUnlocked>>) {
  return hash(JSON.stringify([context.contextRevision, history.historyRevision]));
}
function current(review: NestedResourceReview, context: ReturnType<typeof contextOf>, history: Awaited<ReturnType<typeof historyUnlocked>>) {
  const legacy = review.source.parentReviewSha256 === undefined;
  try { return review.contextRevision === (legacy ? context.legacyContextRevision : context.contextRevision) && JSON.stringify(review.source) === JSON.stringify(legacy ? context.legacySource : context.source)
    && JSON.stringify(review.assessment) === JSON.stringify(assess(context, history, review.definition)); } catch { return false; }
}
function requireCurrentAncestorProtocol(context: ReturnType<typeof contextOf>, history: Awaited<ReturnType<typeof historyUnlocked>>, definition: unknown) {
  const canonical = normalizeRetainedChildDefinition(definition, context.data.csv.header.length);
  if (retainedChildAncestors(canonical, history.active.map(entry => entry.definition), context.data.csv.header.length).some(ancestor => {
    const review = history.active.find(entry => entry.definition.key === ancestor.key)!;
    return review.contextRevision !== context.contextRevision || JSON.stringify(review.source) !== JSON.stringify(context.source);
  })) throw new MetadataRevisionConflict('Reconfirm ancestor models from the top down before creating a review with stable parent binding');
}
/** Caller must already hold the source metadata lock. */
export async function readNestedResourceOptionsUnlocked(jobDir: string, sharedData?: Context) {
  const history = await historyUnlocked(jobDir);
  let context: ReturnType<typeof contextOf> | null = null;
  try { context = contextOf(sharedData ?? await loadRowSubjectContextUnlocked(jobDir)); } catch { /* Keep source-owned removals available. */ }
  return { schemaVersion: 'sodpub-nested-resource-options-1' as const, revision: context ? revisionOf(context, history) : null, supportsOwnChildIdentity: true as const,
    limits: { maxModels: 4, maxDepth: NESTED_RESOURCE_MAX_DEPTH, presenceExpression: NESTED_PRESENCE_EXPRESSION_LIMITS,
      ownIdentity: { maxComponents: SHARED_CHILD_IDENTITY_LIMITS.components, literalConflict: 'reject' as const } },
    historyRevision: history.historyRevision, context: context ? { columns: context.data.state.columns, classes: context.ontology.classes,
      properties: context.ontology.properties, parentDefinition: context.model, source: context.source } : null,
    active: history.active.map(review => ({ ...review, stale: !context || !current(review, context, history),
      depth: retainedChildAncestors(review.definition, history.active.map(entry => entry.definition)).length + 1,
      dependentKeys: history.active.filter(entry => entry.definition.parentKey === review.definition.key).map(entry => entry.definition.key).sort() })), historyCount: history.history.length, history: history.history.slice(-20).reverse() };
}
export const readNestedResourceOptions = (jobDir: string) => withMetadataLock(jobDir, () => readNestedResourceOptionsUnlocked(jobDir));
export const previewNestedResource = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (Object.keys(input).some(key => !['revision', 'definition'].includes(key))) throw new Error('Invalid nested preview input');
  const history = await historyUnlocked(jobDir), context = contextOf(await loadRowSubjectContextUnlocked(jobDir));
  const revision = revisionOf(context, history);
  if (input.revision !== revision) throw new MetadataRevisionConflict('Nested model context changed');
  requireCurrentAncestorProtocol(context, history, input.definition);
  const assessment = assess(context, history, input.definition);
  if (Buffer.byteLength(JSON.stringify(assessment)) > 512 * 1024) throw new Error('Nested preview exceeds 512 KiB');
  return { revision, assessmentRevision: hash(JSON.stringify([revision, assessment.definition, assessment])), assessment };
});
export const explainNestedResourceRow = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (Object.keys(input).some(key => !['revision', 'assessmentRevision', 'definition', 'row'].includes(key)) || !Number.isSafeInteger(input.row) || (input.row as number) < 1 || (input.row as number) > 100000) throw new Error('Current checked model and one source row required');
  const history = await historyUnlocked(jobDir), context = contextOf(await loadRowSubjectContextUnlocked(jobDir)), revision = revisionOf(context, history);
  if (input.revision !== revision) throw new MetadataRevisionConflict('Child row explanation context changed');
  const assessment = assess(context, history, input.definition);
  if (Buffer.byteLength(JSON.stringify(assessment)) > 512 * 1024) throw new Error('Nested preview exceeds 512 KiB');
  const assessmentRevision = hash(JSON.stringify([revision, assessment.definition, assessment]));
  if (input.assessmentRevision !== assessmentRevision) throw new MetadataRevisionConflict('Child row explanation assessment changed');
  const ordinary = (definition: SharedNestedResourceDefinition) => { const { identity: _identity, ...base } = definition; return base; };
  const presence = explainNestedResourcePresenceRow(context.data.csv, ordinary(assessment.definition), input.row as number, history.active.map(entry => ordinary(entry.definition)));
  const subject = deriveNamedChildSubject(context.model, assessment.definition), identityColumns = subject.columnIndices ?? [subject.columnIndex], row = context.data.csv.rows[input.row as number];
  const report = { schemaVersion: assessment.identityBinding ? 'sodpub-nested-row-explanation-2' as const : 'sodpub-nested-row-explanation-1' as const,
    observedAt: new Date().toISOString(), revision, assessmentRevision, sourceSha256: context.data.sourceSha256, csvwSha256: context.data.csvwSha256, ...presence,
    ...(assessment.identityBinding ? { identityInterpretation: SHARED_RESOURCE_VIEW_VERSION, identityBinding: assessment.identityBinding,
      identityDefinition: subject, identityColumnValues: identityColumns.map(columnIndex => ({ columnIndex, value: row[columnIndex].slice(0, 200), ...(row[columnIndex].length > 200 ? { truncated: true as const } : {}) })),
      ...(presence.included && assessment.childIdentityValid ? { subjectIRI: rowSubjectIRIFromRow(subject, row) } : {}),
      identityValidAcrossIncludedOccurrences: assessment.childIdentityValid,
      ...(assessment.sharedIdentity ? { entityCounts: { occurrences: assessment.sharedIdentity.occurrences, candidateEntities: assessment.sharedIdentity.candidateEntities, conflictingEntities: assessment.sharedIdentity.conflictingEntities } } : {}) } : {}) };
  if (Buffer.byteLength(JSON.stringify(report)) > 64 * 1024) throw new Error('Child row explanation exceeds 64 KiB');
  return report;
});
export const reviewNestedResource = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (Object.keys(input).some(key => !['revision', 'assessmentRevision', 'definition', 'key', 'action', 'actor', 'rationale', 'confirmed'].includes(key))
    || !['accepted', 'rejected', 'removed'].includes(input.action as string) || input.confirmed !== true
    || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.length > 200 || typeof input.rationale !== 'string' || !input.rationale.trim() || input.rationale.length > 2000) throw new Error('Explicit nested review confirmation, actor and rationale required');
  const history = await historyUnlocked(jobDir);
  if (history.history.length >= 50) throw new Error('At most 50 nested resource decisions per job');
  let review: NestedResourceReview;
  if (input.action === 'removed') {
    if (input.definition !== undefined || input.assessmentRevision !== undefined) throw new Error('Removal uses only the retained key and history revision');
    if (input.revision !== history.historyRevision) throw new MetadataRevisionConflict('Nested history changed');
    const previous = history.active.find(entry => entry.definition.key === input.key);
    if (!previous) throw new Error('No active nested resource model to remove');
    if (history.active.some(entry => entry.definition.parentKey === previous.definition.key)) throw new Error('Remove or reparent dependent child models before removing their parent');
    review = { ...previous, action: 'removed', assessment: null, actor: input.actor.trim(), rationale: input.rationale.trim(), timestamp: new Date().toISOString() };
  } else {
    if (input.key !== undefined) throw new Error('Preview decisions use the checked definition key');
    const context = contextOf(await loadRowSubjectContextUnlocked(jobDir)), revision = revisionOf(context, history);
    if (input.revision !== revision) throw new MetadataRevisionConflict('Nested model context changed');
    requireCurrentAncestorProtocol(context, history, input.definition);
    const assessment = assess(context, history, input.definition);
    if (Buffer.byteLength(JSON.stringify(assessment)) > 512 * 1024) throw new Error('Nested preview exceeds 512 KiB');
    if (input.assessmentRevision !== hash(JSON.stringify([revision, assessment.definition, assessment]))) throw new MetadataRevisionConflict('Nested assessment changed');
    if (input.action === 'accepted' && assessment.status !== 'compatible-within-scope') throw new Error('Nested model does not pass');
    if (input.action === 'rejected' && history.active.some(entry => entry.definition.key === assessment.definition.key)) throw new Error('Remove active nested model before rejecting a replacement');
    if (input.action === 'accepted' && history.active.length >= 4 && !history.active.some(entry => entry.definition.key === assessment.definition.key)) throw new Error('At most four active nested resource models');
    review = { action: input.action as 'accepted' | 'rejected', definition: assessment.definition, contextRevision: context.contextRevision,
      source: context.source, assessment, actor: input.actor.trim(), rationale: input.rationale.trim(), timestamp: new Date().toISOString() };
  }
  const contents = JSON.stringify({ schemaVersion: 'sodpub-nested-resource-reviews-1', reviews: [...history.history, review] }, null, 2);
  if (Buffer.byteLength(contents) > 4 * 1024 * 1024) throw new Error('Nested history exceeds 4 MiB');
  await markPackageStale(jobDir, 'Nested RDF resource decision changed; refresh ZIP to include evidence');
  const temporary = path.join(path.dirname(history.file), randomUUID() + '.tmp');
  try { await writeFile(temporary, contents, { flag: 'wx' }); await rename(temporary, history.file); }
  finally { await rm(temporary, { force: true }); }
  return { saved: true, key: review.definition.key, action: review.action };
});
/** Internal target discovery; caller holds this job's metadata lock. */
export async function nestedResourceTargetChoicesUnlocked(jobDir: string, data: Context) {
  const history = await historyUnlocked(jobDir), context = contextOf(data);
  const states = history.active.map(review => ({ review, current: current(review, context, history) }));
  const allCurrent = states.every(entry => entry.current);
  return states.map(({ review, current }) => ({ key: review.definition.key, classIRI: review.definition.classIRI, iriPrefix: review.definition.iriPrefix,
    ...(review.definition.parentKey ? { parentKey: review.definition.parentKey } : {}),
    depth: retainedChildAncestors(review.definition, history.active.map(entry => entry.definition)).length + 1,
    stale: !current, selectable: allCurrent, stableParentBinding: review.source.parentReviewSha256 !== undefined }));
}
/** Internal export composition; caller holds the source metadata lock. */
export async function validatedNestedResources(jobDir: string, data: Context) {
  const history = await historyUnlocked(jobDir);
  if (!history.active.length) return { inputs: [], evidence: [] as NestedResourceReview[], bytes: history.bytes };
  const context = contextOf(data);
  if (history.active.some(review => !current(review, context, history))) throw new MetadataRevisionConflict('Nested resource model stale or damaged; reconfirm or remove');
  const inputs = history.active.map(review => ({ definition: review.definition, ontology: context.ontology }));
  if (hasSharedIdentity(inputs)) createSharedResourceContext(data.csv, context.model, inputs);
  return { inputs, evidence: history.active, bytes: history.bytes };
}
