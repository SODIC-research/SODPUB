import { createHash, randomUUID } from 'node:crypto';
import { writeFile, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { inspectRowRelation, ROW_RELATION_VERSION, COMPOSITE_ROW_RELATION_VERSION, rowRelationMethodVersion, rowSubjectClasses, rowRelationKey, CARDINALITY_ROW_RELATION_VERSION, COVERAGE_ROW_RELATION_VERSION } from '@sodpub/core';
import { loadRowSubjectContextUnlocked, rowSubjectOntologyHierarchy } from './rowSubjectModels.js';
import { withMetadataLock, MetadataRevisionConflict } from './metadataMutation.js';
import { markPackageStale } from './packageRefresh.js';
import type { RowRelationReview } from './rowRelationReviews.js';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');
type Context = Awaited<ReturnType<typeof loadRowSubjectContextUnlocked>>;
function assessActive(data: Context, entry: RowRelationReview) {
  const definition = data.state.current?.model.definition;
  if (!definition || data.state.stale || entry.sourceSha256 !== data.sourceSha256 || entry.csvwSha256 !== data.csvwSha256
    || JSON.stringify(entry.definition) !== JSON.stringify(definition) || entry.assessment?.methodVersion !== rowRelationMethodVersion(definition, undefined, entry.referencePolicy)) return null;
  const ontology = data.imports.imports.find(i => i.importId === definition.ontologyImportId);
  const property = ontology?.status === 'available' ? ontology.inspection.properties.find(p => p.iri === entry.propertyIRI) : null;
  if (!property) return null;
  const assessment = inspectRowRelation(data.csv, definition, entry.columnIndex, property, entry.columnIndices, undefined, entry.referencePolicy, { source: rowSubjectOntologyHierarchy(data, definition) });
  return assessment.status === 'compatible-within-scope' && JSON.stringify(assessment) === JSON.stringify(entry.assessment) ? assessment : null;
}
/** Revalidate retained decisions before any RDF preview, generation or download. Caller holds metadata lock. */
export function validatedRowRelations(data: Context) {
  return data.relations.active.map(entry => {
    if (!assessActive(data, entry)) throw new MetadataRevisionConflict('Recheck or remove stale row relationships');
    return { columnIndex: entry.columnIndex, ...(entry.columnIndices ? { columnIndices: entry.columnIndices } : {}), propertyIRI: entry.propertyIRI, referencePolicy: entry.referencePolicy };
  });
}

async function context(jobDir: string, sharedData?: Context) {
  const data = sharedData ?? await loadRowSubjectContextUnlocked(jobDir), current = data.state.current;
  if (!current || data.state.stale || !current.model.valid) throw new MetadataRevisionConflict('A current reviewed row model is required');
  const source = data.imports.imports.find(i => i.importId === current.model.definition.ontologyImportId);
  if (!source || source.status !== 'available') throw new MetadataRevisionConflict('Row ontology unavailable');
  const properties = source.inspection.properties.filter(p => p.types.includes('http://www.w3.org/2002/07/owl#ObjectProperty'));
  const revision = createHash('sha256').update(JSON.stringify([CARDINALITY_ROW_RELATION_VERSION, COVERAGE_ROW_RELATION_VERSION, ROW_RELATION_VERSION, COMPOSITE_ROW_RELATION_VERSION, data.state.revision, source.importId, rowRelationMethodVersion(current.model.definition)])).digest('hex');
  return { data, definition: current.model.definition, options: { schemaVersion: 'sodpub-row-relation-options-1' as const,
    revision, classIRI: current.model.definition.classIRI, classIRIs: rowSubjectClasses(current.model.definition), identifierColumnIndex: current.model.definition.columnIndex,
    ontologyImportId: source.importId, columns: data.state.columns, properties,
    supportsReferences: true,
    identifierColumnIndices: current.model.definition.columnIndices ?? [current.model.definition.columnIndex],
    activeAssignments: data.relations.active.map(entry => ({ columnIndex: entry.columnIndex, columnIndices: entry.columnIndices, propertyIRI: entry.propertyIRI, referencePolicy: entry.referencePolicy, stale: !assessActive(data, entry) })),
    history: data.relations.history.slice(-20).reverse().map(({ action, columnIndex, columnIndices, propertyIRI, referencePolicy, actor, rationale, timestamp }) => ({ action, columnIndex, columnIndices, propertyIRI, referencePolicy, actor, rationale, timestamp })),
    historyCount: data.relations.history.length } };
}
/** Caller must already hold the source job metadata lock. */
export const readRowRelationOptionsUnlocked = async (jobDir: string, sharedData?: Context) => (await context(jobDir, sharedData)).options;
export const readRowRelationOptions = (jobDir: string) => withMetadataLock(jobDir, () => readRowRelationOptionsUnlocked(jobDir));
export const previewRowRelation = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  const { data, definition, options } = await context(jobDir);
  if (input.revision !== options.revision) throw new MetadataRevisionConflict('Relation context changed');
  const property = options.properties.find(p => p.iri === input.propertyIRI);
  if (!property) throw new Error('Choose an object property from the row model ontology');
  const assessment = inspectRowRelation(data.csv, definition, input.columnIndex as number, property, input.columnIndices, undefined, input.referencePolicy, { source: rowSubjectOntologyHierarchy(data, definition) });
  return { revision: options.revision, ontologyImportId: options.ontologyImportId,
    assessmentRevision: hash(JSON.stringify([options.revision, rowRelationKey(assessment), property.iri, assessment.referencePolicy ?? null])), assessment };
});

export const reviewRowRelation = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (input.confirmed !== true || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.length > 200
    || typeof input.rationale !== 'string' || !input.rationale.trim() || input.rationale.length > 2000
    || !['accepted', 'rejected', 'removed'].includes(input.action as string)) throw new Error('Explicit relation decision, actor and rationale required');
  const { data, definition, options } = await context(jobDir);
  if (input.revision !== options.revision) throw new MetadataRevisionConflict('Relation context changed');
  const action = input.action as RowRelationReview['action'];
  const reference = { columnIndex: input.columnIndex as number, columnIndices: input.columnIndices as number[] | undefined };
  if (input.columnIndices !== undefined && !Array.isArray(input.columnIndices)) throw new Error('Invalid reference columns');
  const active = data.relations.active.find(r => rowRelationKey(r) === rowRelationKey(reference));
  let assessment: RowRelationReview['assessment'] = null;
  if (action === 'removed') {
    // Removal remains possible when the old property or column is no longer offered.
    if (!active || active.columnIndex !== input.columnIndex || active.propertyIRI !== input.propertyIRI) throw new Error('No matching relationship to remove');
  } else {
    const property = options.properties.find(p => p.iri === input.propertyIRI);
    if (!property) throw new Error('Choose an object property from the row model ontology');
    assessment = inspectRowRelation(data.csv, definition, input.columnIndex as number, property, input.columnIndices, undefined, input.referencePolicy, { source: rowSubjectOntologyHierarchy(data, definition) });
    if (input.assessmentRevision !== hash(JSON.stringify([options.revision, rowRelationKey(assessment), property.iri, assessment.referencePolicy ?? null]))) throw new MetadataRevisionConflict('Relation assessment changed');
    if (action === 'accepted' && assessment.status !== 'compatible-within-scope') throw new Error('Relationship does not pass applicability checks');
    if (action === 'rejected' && active?.propertyIRI === property.iri) throw new Error('Remove an active relationship explicitly');
  }
  if (data.relations.history.length >= 200) throw new Error('Relationship review history is full');
  const review: RowRelationReview = { action, columnIndex: input.columnIndex as number, propertyIRI: input.propertyIRI as string,
    ...((action === 'removed' ? active?.columnIndices : assessment?.columnIndices) ? { columnIndices: [...(action === 'removed' ? active!.columnIndices! : assessment!.columnIndices!)] } : {}),
    actor: input.actor.trim(), rationale: input.rationale.trim(), timestamp: new Date().toISOString(),
    sourceSha256: data.sourceSha256, csvwSha256: data.csvwSha256, definition, assessment, ...((action === 'removed' ? active?.referencePolicy : assessment?.referencePolicy) ? { referencePolicy: action === 'removed' ? active!.referencePolicy : assessment!.referencePolicy } : {}) };
  const contents = JSON.stringify({ schemaVersion: 'sodpub-row-relation-reviews-1', reviews: [...data.relations.history, review] }, null, 2);
  if (Buffer.byteLength(contents) > 4 * 1024 * 1024) throw new Error('Relationship review history too large');
  await markPackageStale(jobDir, 'Row relationship reviewed; refresh ZIP and regenerate instance RDF');
  const temporary = path.join(path.dirname(data.relations.file), randomUUID() + '.tmp');
  try { await writeFile(temporary, contents, { flag: 'wx' }); await rename(temporary, data.relations.file); }
  finally { await rm(temporary, { force: true }); }
  return { saved: true, action };
});
