import { readFile, realpath, lstat, writeFile, rename, rm } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import { LEXICAL_LITERAL_CONSTRAINT_VERSION, LENGTH_LITERAL_CONSTRAINT_VERSION, ALLOWED_LITERAL_CONSTRAINT_VERSION, NUMERIC_LITERAL_CONSTRAINT_VERSION, LITERAL_CONSTRAINT_VERSION, normalizeLiteralValuePolicy, INTEGER_LITERAL_VERSION, TEMPORAL_LITERAL_VERSION, parseCsvBuffer, previewRowSubjects, ROW_SUBJECT_MODEL_VERSION, COMPOSITE_ROW_SUBJECT_MODEL_VERSION, rowSubjectModelVersion, checkOntologyProperty, ontologyApplicabilityVersion, rowSubjectClasses, rowSubjectDeclaredClasses } from '@sodpub/core';
import { readOntologyImportsUnlocked } from './ontologyImports.js';
import { withMetadataLock, MetadataRevisionConflict } from './metadataMutation.js';
import { markPackageStale } from './packageRefresh.js';
import { readImportedPropertyReviews, type ImportedPropertyReview } from './importedPropertyReviews.js';
import { persistMetadataApproval } from './officialMetadataValidation.js';
import { refreshFinalPublicationDecision } from './signoff.js';
import { refreshCkanMetadataArtifacts } from './ckanMetadata.js';
import { readRowRelationReviews } from './rowRelationReviews.js';
import { readTargetRelationReviews } from './targetRelationReviews.js';
import { profileLiteralColumn, hasLiteralConstraintViolations } from '@sodpub/core';
import { ontologyHierarchyMode } from '@sodpub/core';
import { normalizeLiteralLanguage } from '@sodpub/core';
import { readCheckpointBytes, rankImportedPropertyNames, isPropertyRankingObservation, PROPERTY_RANKING_LIMITS, type PropertyRankingObservation } from '@sodpub/core';

const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
type Review = { model: ReturnType<typeof previewRowSubjects>; sourceSha256: string; csvwSha256: string; actor: string; rationale: string; timestamp: string };
type Saved = { schemaVersion: 'sodpub-row-subject-reviews-1'; reviews: Review[] };

async function safeFile(jobDir: string, relative: string, optional = false) {
  const root = await realpath(jobDir), file = path.join(root, relative);
  const parent = await realpath(path.dirname(file));
  const rel = path.relative(root, parent);
  if (rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) throw new Error('Invalid model directory');
  const info = await lstat(file).catch(error => { if (optional && error.code === 'ENOENT') return null; throw error; });
  if (info && (!info.isFile() || info.isSymbolicLink())) throw new Error('Invalid model input file');
  return file;
}
async function load(jobDir: string, maximumInputBytes?: number) {
  if (maximumInputBytes !== undefined) for (const name of ['improved/dataset_improved.csv', 'metadata/csvw-metadata.json']) {
    if ((await lstat(await safeFile(jobDir, name))).size > maximumInputBytes) throw new Error('Model input exceeds the assistance byte limit');
  }
  const imported = await readImportedPropertyReviews(jobDir);
  const relations = await readRowRelationReviews(jobDir);
  const targetRelations = await readTargetRelationReviews(jobDir);
  const sourceFile = await safeFile(jobDir, 'improved/dataset_improved.csv'), csvwFile = await safeFile(jobDir, 'metadata/csvw-metadata.json');
  const source = maximumInputBytes === undefined ? await readFile(sourceFile) : await readCheckpointBytes(sourceFile, maximumInputBytes);
  const csvwBytes = maximumInputBytes === undefined ? await readFile(csvwFile) : await readCheckpointBytes(csvwFile, maximumInputBytes);
  const csvw = JSON.parse(csvwBytes.toString('utf8'));
  const csv = parseCsvBuffer(source, { delimiter: csvw.dialect?.delimiter });
  if (!Array.isArray(csvw.tableSchema?.columns) || csvw.tableSchema.columns.length !== csv.header.length || csvw.tableSchema.columns.some((c: { name?: string }, i: number) => c.name !== csv.header[i])) throw new Error('CSVW does not match CSV');
  const target = await safeFile(jobDir, 'metadata/row-subject-model.json', true);
  const info = await lstat(target).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (info && info.size > 4 * 1024 * 1024) throw new Error('Model history too large');
  const savedBytes = info ? await readFile(target) : null;
  const saved: Saved = savedBytes ? JSON.parse(savedBytes.toString('utf8')) : { schemaVersion: 'sodpub-row-subject-reviews-1', reviews: [] };
  if (saved.schemaVersion !== 'sodpub-row-subject-reviews-1' || !Array.isArray(saved.reviews) || saved.reviews.length > 50 || saved.reviews.some(r => !r?.model?.definition || typeof r.actor !== 'string' || typeof r.timestamp !== 'string' || !r.sourceSha256 || !r.csvwSha256)) throw new Error('Damaged model history');
  const imports = await readOntologyImportsUnlocked(jobDir);
  const classes = imports.imports.flatMap(entry => entry.status === 'available' ? entry.inspection.classes.map(c => ({ importId: entry.importId, iri: c.iri, sourceName: entry.sourceName, labels: c.labels, ...('bundle' in entry.inspection ? { bundleSource: true as const } : {}), ...(entry.inspection.hierarchy ? { reasoningMode: ontologyHierarchyMode(entry.inspection.hierarchy) } : {}) })) : []);
  const sourceSha256 = hash(source), csvwSha256 = hash(csvwBytes);
  const revision = hash(JSON.stringify([ROW_SUBJECT_MODEL_VERSION, COMPOSITE_ROW_SUBJECT_MODEL_VERSION, sourceSha256, csvwSha256, savedBytes ? hash(savedBytes) : null, classes, imported.bytes ? hash(imported.bytes) : null, relations.bytes ? hash(relations.bytes) : null, ...(targetRelations.bytes ? [hash(targetRelations.bytes)] : [])]));
  const current = saved.reviews.at(-1) ?? null;
  const stale = !!current && (current.sourceSha256 !== sourceSha256 || current.csvwSha256 !== csvwSha256 || current.model.methodVersion !== rowSubjectModelVersion(current.model.definition) || !rowSubjectDeclaredClasses(current.model.definition).every(iri => classes.some(c => c.importId === current.model.definition.ontologyImportId && c.iri === iri)));
  const currentOntology = current ? imports.imports.find(entry => entry.status === 'available' && entry.importId === current.model.definition.ontologyImportId) : undefined;
  if (current && !stale && JSON.stringify(previewRowSubjects(csv, current.model.definition, currentOntology?.status === 'available' ? currentOntology.inspection.hierarchy : undefined)) !== JSON.stringify(current.model)) throw new Error('Damaged current model');
  return { source, csvwBytes, csv, csvw, imported, relations, targetRelations, imports, target, saved, sourceSha256, csvwSha256, state: { schemaVersion: 'sodpub-row-subject-state-1' as const, revision, columns: csv.header.map((name, columnIndex) => ({ name, columnIndex })), classes, current, stale, historyCount: saved.reviews.length } };
}
/** Internal export composition; caller must hold the job metadata lock. */
export const loadRowSubjectContextUnlocked = load;
export function rowSubjectOntologyHierarchy(data: Awaited<ReturnType<typeof load>>, definition = data.state.current?.model.definition) {
  const source = data.imports.imports.find(entry => entry.importId === definition?.ontologyImportId);
  return source?.status === 'available' ? source.inspection.hierarchy : undefined;
}
function propertyContext(data: Awaited<ReturnType<typeof load>>) {
  const current = data.state.current;
  if (!current || data.state.stale || !current.model.valid) throw new MetadataRevisionConflict('A current reviewed row model is required');
  const source = data.imports.imports.find(entry => entry.importId === current.model.definition.ontologyImportId && entry.status === 'available');
  if (!source || source.status !== 'available') throw new MetadataRevisionConflict('Model ontology unavailable');
  return { schemaVersion: 'sodpub-property-options-1' as const, revision: hash(JSON.stringify([LEXICAL_LITERAL_CONSTRAINT_VERSION, LENGTH_LITERAL_CONSTRAINT_VERSION, ALLOWED_LITERAL_CONSTRAINT_VERSION, NUMERIC_LITERAL_CONSTRAINT_VERSION, LITERAL_CONSTRAINT_VERSION, INTEGER_LITERAL_VERSION, TEMPORAL_LITERAL_VERSION, data.state.revision, source.importId, ontologyApplicabilityVersion(current.model.definition.additionalClassIRIs, current.model.definition.conditionalClasses)])),
    ...(source.inspection.hierarchy ? { hierarchy: source.inspection.hierarchy } : {}), classIRI: current.model.definition.classIRI, additionalClassIRIs: current.model.definition.additionalClassIRIs, conditionalClasses: current.model.definition.conditionalClasses, classIRIs: rowSubjectClasses(current.model.definition), ontologyImportId: source.importId, columns: data.state.columns, properties: source.inspection.properties,
    appliedProperties: data.csvw.tableSchema.columns.map((c: { propertyUrl?: string; datatype?: unknown; lang?: unknown }) => ({ propertyIRI: c.propertyUrl ?? null, datatype: c.datatype ?? null, ...(typeof c.lang === 'string' ? { language: c.lang } : {}) })),
    activeAssignments: data.imported.active.map(r => ({ columnIndex: r.columnIndex, propertyIRI: r.propertyIRI, datatype: r.datatype, ...(r.language ? { language: r.language } : {}), ...(r.valuePolicy ? { valuePolicy: r.valuePolicy } : {}) })),
    history: data.imported.history.slice(-20).reverse().map(r => ({ action: r.action, columnIndex: r.columnIndex, propertyIRI: r.propertyIRI, datatype: r.datatype, range: r.assessment.range, ...(r.language ? { language: r.language } : {}), ...(r.valuePolicy ? { valuePolicy: r.valuePolicy } : {}), actor: r.actor, rationale: r.rationale, timestamp: r.timestamp })), historyCount: data.imported.history.length };
}
/** Caller must already hold the source job metadata lock. */
export const readRowPropertyOptionsUnlocked = async (jobDir: string) => propertyContext(await load(jobDir));
export const readRowPropertyOptions = (jobDir: string) => withMetadataLock(jobDir, () => readRowPropertyOptionsUnlocked(jobDir));
export const readRowColumnProfile = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (Object.keys(input).some(key => !['revision', 'columnIndex'].includes(key))) throw new Error('Invalid column profile input');
  const data = await load(jobDir), context = propertyContext(data);
  if (input.revision !== context.revision) throw new MetadataRevisionConflict('Property context changed');
  const profile = profileLiteralColumn(data.csv, input.columnIndex as number);
  const result = { schemaVersion: 'sodpub-row-column-profile-1' as const, revision: context.revision, observedAt: new Date().toISOString(),
    sourceSha256: data.sourceSha256, csvwSha256: data.csvwSha256, profile };
  if (Buffer.byteLength(JSON.stringify(result)) > 512 * 1024) throw new Error('Column profile response exceeds 512 KiB');
  return result;
});
export const compareRowProperties = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (Object.keys(input).some(key => !['revision', 'columnIndex', 'propertyIRIs', 'valuePolicy', 'language'].includes(key))) throw new Error('Invalid comparison input');
  const data = await load(jobDir), context = propertyContext(data);
  if (input.revision !== context.revision) throw new MetadataRevisionConflict('Property context changed');
  const iris = input.propertyIRIs;
  if (!Array.isArray(iris) || iris.length < 1 || iris.length > 10 || Array.from(iris).some(value => typeof value !== 'string') || new Set(iris).size !== iris.length) throw new Error('Choose 1 to 10 distinct imported properties');
  if (data.csv.rows.length - 1 > 100000 || data.source.length > 8 * 1024 * 1024) throw new Error('Property comparison exceeds 100000 rows or 8 MiB CSV');
  const valuePolicy = normalizeLiteralValuePolicy(input.valuePolicy), language = normalizeLiteralLanguage(input.language);
  const comparisons = iris.map(iri => {
    const property = context.properties.find(entry => entry.iri === iri);
    if (!property) throw new Error('Choose properties from the current model ontology');
    const assessment = checkOntologyProperty(data.csv, input.columnIndex as number, context.classIRI, property, context.additionalClassIRIs, context.conditionalClasses, valuePolicy, context.hierarchy, language);
    return { propertyIRI: property.iri, methodVersion: assessment.methodVersion, status: assessment.status, domain: assessment.domain,
      range: assessment.range, domainMismatchRows: assessment.domainMismatchRows ?? null, counts: assessment.counts, valueRulesFailed: hasLiteralConstraintViolations(assessment.constraints), reasons: assessment.reasons };
  });
  const result = { schemaVersion: 'sodpub-property-comparison-1' as const, revision: context.revision, observedAt: new Date().toISOString(), columnIndex: input.columnIndex as number,
    sourceSha256: data.sourceSha256, csvwSha256: data.csvwSha256,
    ...(valuePolicy ? { valuePolicy } : {}), ...(language ? { language } : {}), comparisons };
  if (Buffer.byteLength(JSON.stringify(result)) > 512 * 1024) throw new Error('Property comparison response exceeds 512 KiB');
  return result;
});
export const checkRowProperty = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  const data = await load(jobDir), context = propertyContext(data);
  if (input.revision !== context.revision) throw new MetadataRevisionConflict('Property context changed');
  const property = context.properties.find(p => p.iri === input.propertyIRI);
  if (!property) throw new Error('Choose a property from the row model ontology');
  const valuePolicy = normalizeLiteralValuePolicy(input.valuePolicy), language = normalizeLiteralLanguage(input.language);
  return { revision: context.revision, ontologyImportId: context.ontologyImportId,
    assessmentRevision: hash(JSON.stringify([context.revision, input.columnIndex, property.iri, ...(valuePolicy ? [valuePolicy] : []), ...(language ? [{ language }] : [])])),
    assessment: checkOntologyProperty(data.csv, input.columnIndex as number, context.classIRI, property, context.additionalClassIRIs, context.conditionalClasses, valuePolicy, context.hierarchy, language) };
});
/** Read-only name shortlist plus the same full-column applicability used by explicit individual review. */
export const rankRowProperties = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async (): Promise<PropertyRankingObservation> => {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !['revision', 'columnIndex', 'valuePolicy', 'language'].includes(key))) throw new Error('Invalid property ranking input');
  const data = await load(jobDir, PROPERTY_RANKING_LIMITS.sourceBytes), context = propertyContext(data);
  if (input.revision !== context.revision) throw new MetadataRevisionConflict('Property context changed');
  const columnIndex = input.columnIndex as number;
  if (!Number.isInteger(columnIndex) || columnIndex < 0 || columnIndex >= data.csv.header.length || data.csv.records.length > PROPERTY_RANKING_LIMITS.rows) throw new Error('Property ranking column/row limit exceeded');
  const columnName = data.csv.header[columnIndex], sourceColumnName = data.csv.sourceHeader?.[columnIndex] ?? columnName;
  if (columnName.length > PROPERTY_RANKING_LIMITS.headerUnits) throw new Error('Column name exceeds the ranking limit');
  const valuePolicy = normalizeLiteralValuePolicy(input.valuePolicy), language = normalizeLiteralLanguage(input.language), ranked = rankImportedPropertyNames(sourceColumnName, context.properties, language);
  const result: PropertyRankingObservation = { schemaVersion: 'sodpub-property-ranking-observation-1', methodVersion: ranked.methodVersion,
    revision: context.revision, observationRevision: hash(JSON.stringify([ranked.methodVersion, context.revision, columnIndex, valuePolicy ?? null, ...(language ? [{ language }] : [])])),
    observedAt: new Date().toISOString(), sourceSha256: data.sourceSha256, csvwSha256: data.csvwSha256, ontologyImportId: context.ontologyImportId,
    reasoningMode: ontologyHierarchyMode(context.hierarchy), columnIndex, columnName, sourceColumnName, rowCount: data.csv.records.length,
    ...(valuePolicy ? { valuePolicy } : {}), ...(language ? { language } : {}), catalogProperties: ranked.catalogProperties, matchedProperties: ranked.matchedProperties, shortlistComplete: ranked.shortlistComplete,
    candidates: ranked.candidates.map(candidate => {
      const property = context.properties.find(entry => entry.iri === candidate.propertyIRI)!;
      const assessment = checkOntologyProperty(data.csv, columnIndex, context.classIRI, property, context.additionalClassIRIs, context.conditionalClasses, valuePolicy, context.hierarchy, language);
      return { ...candidate, assessment: { methodVersion: assessment.methodVersion, status: assessment.status, domain: assessment.domain, range: assessment.range,
        domainMismatchRows: assessment.domainMismatchRows ?? null, counts: assessment.counts, valueRulesFailed: hasLiteralConstraintViolations(assessment.constraints), reasons: assessment.reasons } };
    }), assignmentsApplied: false, decisionsApplied: false, remoteLookups: false };
  if (!isPropertyRankingObservation(result) || Buffer.byteLength(JSON.stringify(result)) > PROPERTY_RANKING_LIMITS.responseBytes) throw new Error('Property ranking response is unsupported or exceeds its byte limit');
  return result;
});
async function atomicWrite(file: string, contents: string) {
  const temporary = path.join(path.dirname(file), randomUUID() + '.tmp');
  try { await writeFile(temporary, contents, { flag: 'wx' }); await rename(temporary, file); }
  finally { await rm(temporary, { force: true }); }
}
export const reviewRowProperty = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (input.confirmed !== true || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.length > 200 || typeof input.rationale !== 'string' || !input.rationale.trim() || input.rationale.length > 2000 || !['accepted', 'rejected', 'removed'].includes(input.action as string)) throw new Error('Explicit property decision, actor and rationale required');
  const data = await load(jobDir), context = propertyContext(data);
  const property = context.properties.find(p => p.iri === input.propertyIRI);
  if (!property) throw new Error('Unknown property');
  const valuePolicy = normalizeLiteralValuePolicy(input.valuePolicy), language = normalizeLiteralLanguage(input.language);
  const assessment = checkOntologyProperty(data.csv, input.columnIndex as number, context.classIRI, property, context.additionalClassIRIs, context.conditionalClasses, valuePolicy, context.hierarchy, language);
  if (input.assessmentRevision !== hash(JSON.stringify([context.revision, assessment.columnIndex, property.iri, ...(valuePolicy ? [valuePolicy] : []), ...(language ? [{ language }] : [])]))) throw new MetadataRevisionConflict('Property assessment changed');
  const action = input.action as ImportedPropertyReview['action'];
  const column = data.csvw.tableSchema.columns[assessment.columnIndex];
  const active = data.imported.active.find(r => r.columnIndex === assessment.columnIndex);
  if (action === 'removed' && JSON.stringify(valuePolicy) !== JSON.stringify(active?.valuePolicy)) throw new Error('Restore the active value policy before removing its assignment');
  if (action === 'removed' && language !== active?.language) throw new Error('Restore the active literal language before removing its assignment');
  if (action === 'accepted' && assessment.status !== 'compatible-within-scope') throw new Error('Property does not pass applicability checks');
  if (action === 'removed' && (!active || active.propertyIRI !== property.iri || (column.propertyUrl != null && column.propertyUrl !== property.iri))) throw new Error('No matching imported assignment to remove');
  if (action === 'rejected' && active?.propertyIRI === property.iri) throw new Error('Remove an active assignment explicitly');
  if (data.imported.history.length >= 200) throw new Error('Property review history is full');
  const timestamp = new Date().toISOString(), actor = input.actor.trim(), rationale = input.rationale.trim();
  if (action === 'accepted') {
    column.propertyUrl = property.iri; column.datatype = language ? 'string' : assessment.range!.slice('http://www.w3.org/2001/XMLSchema#'.length);
    if (language) column.lang = language; else delete column.lang;
  }
  if (action === 'removed') { delete column.propertyUrl; if (active?.language && column.lang === active.language) delete column.lang; }
  const csvwText = JSON.stringify(data.csvw, null, 2);
  const review: ImportedPropertyReview = { action, columnIndex: assessment.columnIndex, propertyIRI: property.iri, datatype: typeof column.datatype === 'string' ? column.datatype : '',
    actor, rationale, timestamp, ...(language ? { language } : {}), ...(valuePolicy ? { valuePolicy } : {}), ontologyImportId: context.ontologyImportId, sourceSha256: data.sourceSha256,
    csvwBeforeSha256: data.csvwSha256, csvwAfterSha256: action === 'rejected' ? data.csvwSha256 : hash(csvwText), assessment };
  const historyText = JSON.stringify({ schemaVersion: 'sodpub-imported-property-reviews-1', reviews: [...data.imported.history, review] }, null, 2);
  if (Buffer.byteLength(historyText) > 4 * 1024 * 1024) throw new Error('Property review history too large');
  if (action !== 'rejected') {
    if (data.saved.reviews.length >= 50) throw new Error('Row model review history is full');
    const rowReview: Review = { ...data.state.current!, csvwSha256: hash(csvwText), actor, rationale, timestamp };
    const modelText = JSON.stringify({ ...data.saved, reviews: [...data.saved.reviews, rowReview] }, null, 2);
    if (Buffer.byteLength(modelText) > 4 * 1024 * 1024) throw new Error('Row model review history too large');
    const draftFile = await safeFile(jobDir, 'metadata-stewardship/publication-metadata-draft.json');
    const before = JSON.parse(await readFile(draftFile, 'utf8'));
    const activeAfter = data.imported.active.filter(r => r.columnIndex !== review.columnIndex);
    if (action === 'accepted') activeAfter.push(review);
    activeAfter.sort((a, b) => a.columnIndex - b.columnIndex);
    const applicationText = JSON.stringify({ schemaVersion: 'sodpub-imported-property-application-1', methodVersion: ontologyApplicabilityVersion(rowReview.model.definition.additionalClassIRIs, rowReview.model.definition.conditionalClasses),
      sourceSha256: data.sourceSha256, csvwSha256: hash(csvwText), rowDefinition: rowReview.model.definition, active: activeAfter, actor, rationale, timestamp }, null, 2);
    const draft = { ...before, reviewed: false, generatedAt: timestamp, semanticMappingRevision: hash(applicationText), semanticMappingEvidenceKind: 'imported-properties-1' as const };
    const logFile = await safeFile(jobDir, 'metadata-stewardship/metadata-change-log.json');
    const log = JSON.parse(await readFile(logFile, 'utf8'));
    if (!Array.isArray(log.changes)) throw new Error('Invalid metadata change log');
    log.changes.push({ changedAt: timestamp, actor, rationale, reason: 'imported-property-review', before, after: draft });
    await markPackageStale(jobDir, 'Imported property changed; review metadata and refresh ZIP');
    // Invalidate publication approval before changing CSVW; failed writes stay fail-closed.
    await atomicWrite(draftFile, JSON.stringify(draft, null, 2));
    await atomicWrite(logFile, JSON.stringify(log, null, 2));
    await atomicWrite(path.join(jobDir, 'metadata-stewardship/metadata-sync-status.json'), JSON.stringify({ synchronized: false, publicationMetadataReviewed: false, recommendedAction: 'Review metadata and rerun official validation after changing imported properties.' }, null, 2));
    await persistMetadataApproval(jobDir); await refreshFinalPublicationDecision(jobDir);
    await atomicWrite(data.imported.file, historyText);
    await atomicWrite(data.target, modelText);
    await atomicWrite(await safeFile(jobDir, 'metadata/csvw-metadata.json'), csvwText);
    await atomicWrite(await safeFile(jobDir, 'metadata/imported-property-application.json', true), applicationText);
    await refreshCkanMetadataArtifacts(jobDir, draft);
    await persistMetadataApproval(jobDir); await refreshFinalPublicationDecision(jobDir);
  } else {
    await markPackageStale(jobDir, 'Property rejection reviewed; refresh ZIP to include evidence');
    await atomicWrite(data.imported.file, historyText);
  }
  return { saved: true, action, revision: (await load(jobDir)).state.revision };
});
function makePreview(data: Awaited<ReturnType<typeof load>>, input: Record<string, unknown>) {
  const ontology = data.imports.imports.find(entry => entry.status === 'available' && entry.importId === input.ontologyImportId);
  const model = previewRowSubjects(data.csv, input, ontology?.status === 'available' ? ontology.inspection.hierarchy : undefined);
  if (!rowSubjectDeclaredClasses(model.definition).every(iri => data.state.classes.some(c => c.importId === model.definition.ontologyImportId && c.iri === iri))) throw new Error('Select a declared class from a retained ontology');
  return { revision: hash(JSON.stringify([data.state.revision, model.definition, model.methodVersion])), model };
}
export const readRowSubjectModel = (jobDir: string) => withMetadataLock(jobDir, async () => (await load(jobDir)).state);
export const previewRowSubjectModel = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => makePreview(await load(jobDir), input));
export const saveRowSubjectModel = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (input.confirmed !== true || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.length > 200 || typeof input.rationale !== 'string' || !input.rationale.trim() || input.rationale.length > 2000) throw new Error('Confirmation, reviewer and rationale required');
  const data = await load(jobDir), preview = makePreview(data, input);
  if (data.imported.active.length && JSON.stringify(preview.model.definition) !== JSON.stringify(data.state.current?.model.definition)) throw new MetadataRevisionConflict('Remove imported assignments before changing the row subject definition');
  if (input.revision !== preview.revision) throw new MetadataRevisionConflict('Row model preview changed');
  if (!preview.model.valid) throw new Error('Identifiers must be usable and unique; class expressions must have valid numbers and the chosen ontology policy must find no conflicting row classes');
  if (data.saved.reviews.length >= 50) throw new Error('At most 50 row model reviews per job');
  const review: Review = { model: preview.model, sourceSha256: data.sourceSha256, csvwSha256: data.csvwSha256, actor: input.actor.trim(), rationale: input.rationale.trim(), timestamp: new Date().toISOString() };
  const contents = JSON.stringify({ ...data.saved, reviews: [...data.saved.reviews, review] }, null, 2);
  if (Buffer.byteLength(contents) > 4 * 1024 * 1024) throw new Error('Model history too large');
  await markPackageStale(jobDir, 'Row subject model reviewed; refresh ZIP to include evidence');
  const temporary = path.join(path.dirname(data.target), randomUUID() + '.tmp');
  try { await writeFile(temporary, contents, { flag: 'wx' }); await rename(temporary, data.target); }
  finally { await rm(temporary, { force: true }); }
  return { ...preview, saved: true };
});
