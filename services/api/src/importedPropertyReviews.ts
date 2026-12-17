import { readFile, lstat, realpath } from 'node:fs/promises';
import path from 'node:path';
import type { checkOntologyProperty, LiteralValuePolicy } from '@sodpub/core';
import { ontologyPropertyMethodVersion, isCanonicalLiteralLanguage, isCanonicalLiteralValuePolicy, parseCsvBuffer, checkOntologyProperty as assess, ontologyApplicabilityVersion, rowSubjectDeclaredClasses, rowSubjectModelVersion } from '@sodpub/core';
import { LITERAL_LANGUAGE_VERSION, RDF_LANG_STRING, RDFS_LITERAL, literalLanguageStatus } from '@sodpub/core';
import { readOntologyImportsUnlocked } from './ontologyImports.js';
export type ImportedPropertyReview = {
  language?: string;
  valuePolicy?: LiteralValuePolicy;
  action: 'accepted' | 'rejected' | 'removed'; columnIndex: number; propertyIRI: string; datatype: string;
  actor: string; rationale: string; timestamp: string; ontologyImportId: string; sourceSha256: string;
  csvwBeforeSha256: string; csvwAfterSha256: string; assessment: ReturnType<typeof checkOntologyProperty>;
};
function supportedReviewInterpretation(review: ImportedPropertyReview) {
  const assessment = review.assessment, languageScope = assessment.literalLanguageVersion !== undefined;
  if (!isCanonicalLiteralLanguage(review.language) || review.language !== assessment.language
    || review.action === 'accepted' && review.language !== undefined && (review.datatype !== 'string' || assessment.literalDatatype !== RDF_LANG_STRING || ![RDF_LANG_STRING, RDFS_LITERAL].includes(assessment.range ?? ''))
    || languageScope && (assessment.literalLanguageVersion !== LITERAL_LANGUAGE_VERSION || assessment.languageStatus !== literalLanguageStatus(assessment.range, review.language))
    || !languageScope && review.language !== undefined) return false;
  // Previously rejected rdf:langString candidates had no language interpretation.
  const range = !languageScope && assessment.range === RDF_LANG_STRING ? null : assessment.range;
  return assessment.methodVersion === ontologyPropertyMethodVersion(assessment.classIRIs?.slice(1), assessment.conditionalClasses, review.valuePolicy, range, review.language);
}
export async function readImportedPropertyReviews(jobDir: string) {
  const root = await realpath(jobDir), directory = await realpath(path.join(root, 'metadata'));
  const relative = path.relative(root, directory);
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) throw new Error('Invalid property review directory');
  const file = path.join(directory, 'imported-property-reviews.json');
  const info = await lstat(file).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (info && (!info.isFile() || info.isSymbolicLink() || info.size > 4 * 1024 * 1024)) throw new Error('Invalid property review file');
  const bytes = info ? await readFile(file) : null;
  const record = bytes ? JSON.parse(bytes.toString('utf8')) : null;
  if (record && record.schemaVersion !== 'sodpub-imported-property-reviews-1') throw new Error('Unknown property review schema');
  const history: ImportedPropertyReview[] = record ? record.reviews : [];
  if (!Array.isArray(history) || history.length > 200 || history.some(r => !r || !['accepted', 'rejected', 'removed'].includes(r.action) || !Number.isInteger(r.columnIndex) || r.columnIndex < 0 || typeof r.propertyIRI !== 'string' || typeof r.datatype !== 'string' || typeof r.actor !== 'string' || typeof r.rationale !== 'string' || typeof r.timestamp !== 'string' || !r.assessment || !r.sourceSha256 || !isCanonicalLiteralValuePolicy(r.valuePolicy) || !isCanonicalLiteralLanguage(r.language)
    || JSON.stringify(r.valuePolicy) !== JSON.stringify(r.assessment.valuePolicy) || !supportedReviewInterpretation(r))) throw new Error('Damaged property reviews');
  const active = new Map<number, ImportedPropertyReview>();
  for (const review of history) {
    if (review.action === 'accepted') active.set(review.columnIndex, review);
    if (review.action === 'removed') active.delete(review.columnIndex);
  }
  return { file, bytes, history, active: [...active.values()] };
}
export async function validateImportedPropertyApplication(jobDir: string, application: any, source: Buffer, csvwBytes: Buffer) {
  if (application.schemaVersion !== 'sodpub-imported-property-application-1' || application.methodVersion !== ontologyApplicabilityVersion(application.rowDefinition?.additionalClassIRIs, application.rowDefinition?.conditionalClasses)) throw new Error('Unsupported imported property evidence');
  const reviews = await readImportedPropertyReviews(jobDir);
  if (JSON.stringify(reviews.active.sort((a, b) => a.columnIndex - b.columnIndex)) !== JSON.stringify(application.active)) throw new Error('Imported property decisions changed');
  const rows = JSON.parse(await readFile(path.join(jobDir, 'metadata/row-subject-model.json'), 'utf8'));
  const row = rows.reviews?.at(-1);
  if (!row || row.sourceSha256 !== application.sourceSha256 || row.csvwSha256 !== application.csvwSha256 || row.model.methodVersion !== rowSubjectModelVersion(row.model.definition) || JSON.stringify(row.model.definition) !== JSON.stringify(application.rowDefinition)) throw new Error('Row subject evidence changed');
  const imports = await readOntologyImportsUnlocked(jobDir);
  const ontology = imports.imports.find(i => i.importId === application.rowDefinition.ontologyImportId);
  if (!ontology || ontology.status !== 'available' || !rowSubjectDeclaredClasses(application.rowDefinition).every(iri => ontology.inspection.classes.some(c => c.iri === iri))) throw new Error('Row ontology unavailable');
  const csvw = JSON.parse(csvwBytes.toString('utf8')), csv = parseCsvBuffer(source, { delimiter: csvw.dialect?.delimiter });
  for (const entry of reviews.active) {
    const property = ontology.inspection.properties.find(p => p.iri === entry.propertyIRI);
    const column = csvw.tableSchema.columns[entry.columnIndex];
    if (!property || entry.ontologyImportId !== ontology.importId || entry.sourceSha256 !== application.sourceSha256 || column?.propertyUrl !== entry.propertyIRI || column.datatype !== entry.datatype || column.lang !== entry.language || assess(csv, entry.columnIndex, application.rowDefinition.classIRI, property, application.rowDefinition.additionalClassIRIs, application.rowDefinition.conditionalClasses, entry.valuePolicy, ontology.inspection.hierarchy, entry.language).status !== 'compatible-within-scope') throw new Error('Imported property no longer matches the data or ontology');
  }
}
