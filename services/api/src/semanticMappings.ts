import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  createSemanticMappingSuggestions, parseCsvBuffer, profileCsv, SEMANTIC_CATALOG_VERSION, SEMANTIC_MAPPING_VERSION,
  SEMANTIC_TERMS, validateSemanticMappingDecisions, type PublicationMetadataDraft, type SemanticMappingDecision
} from '@sodpub/core';
import { metadataHash, persistMetadataApproval } from './officialMetadataValidation.js';
import { MetadataRevisionConflict, withMetadataLock } from './metadataMutation.js';
import { markPackageStale, refreshEvidencePackageArchive } from './packageRefresh.js';
import { refreshFinalPublicationDecision } from './signoff.js';
import { refreshCkanMetadataArtifacts } from './ckanMetadata.js';
import { readImportedPropertyReviews } from './importedPropertyReviews.js';

type ReviewEntry = {
  timestamp: string; actor: string; rationale: string; sourceSha256: string; csvwSha256: string;
  methodVersion: string; catalogVersion: string; decisions: SemanticMappingDecision[];
  datatypeOverrides?: Array<'string' | null>; datatypePolicyVersion?: string;
};
type SavedReview = ReviewEntry & { history: ReviewEntry[] };
const reviewFile = 'metadata/semantic-mapping-review.json';
const datatypePolicyVersion = 'sodpub-column-datatypes-1';
function validateDatatypes(input: unknown, count: number): Array<'string' | null> {
  if (!Array.isArray(input) || input.length !== count || input.some(value => value !== null && value !== 'string')) {
    throw new Error('One datatype choice per column is required: null (automatic) or string (text).');
  }
  return [...input];
}

async function load(jobDir: string) {
  const imported = await readImportedPropertyReviews(jobDir);
  const [source, csvwBytes, draftBytes, savedBytes] = await Promise.all([
    readFile(path.join(jobDir, 'improved/dataset_improved.csv')),
    readFile(path.join(jobDir, 'metadata/csvw-metadata.json')),
    readFile(path.join(jobDir, 'metadata-stewardship/publication-metadata-draft.json')),
    readFile(path.join(jobDir, reviewFile)).catch((error) => { if (error.code === 'ENOENT') return null; throw error; })
  ]);
  const csvw = JSON.parse(csvwBytes.toString('utf8')) as { dialect?: { delimiter?: string }; tableSchema: { columns: Array<Record<string, unknown>> } };
  const parsed = parseCsvBuffer(source, { delimiter: csvw.dialect?.delimiter });
  const profile = profileCsv(parsed);
  const automaticSuggestions = createSemanticMappingSuggestions(profile, parsed.records);
  const textSuggestions = createSemanticMappingSuggestions({ ...profile,
    columns: profile.columns.map(column => ({ ...column, datatype: 'string' as const })) }, parsed.records);
  if (!Array.isArray(csvw.tableSchema?.columns) || csvw.tableSchema.columns.length !== profile.columns.length ||
      csvw.tableSchema.columns.some((column, index) => column.name !== profile.columns[index].name)) {
    throw new Error('CSVW columns do not match the improved CSV. Regenerate the job before mapping columns.');
  }
  const saved: SavedReview | null = savedBytes ? JSON.parse(savedBytes.toString('utf8')) : null;
  const sourceSha256 = metadataHash(source);
  const current = saved?.sourceSha256 === sourceSha256 && saved.csvwSha256 === metadataHash(csvwBytes) &&
    saved.methodVersion === SEMANTIC_MAPPING_VERSION && saved.catalogVersion === SEMANTIC_CATALOG_VERSION &&
    (saved.datatypePolicyVersion === undefined || saved.datatypePolicyVersion === datatypePolicyVersion);
  const datatypeOverrides = current && saved.datatypeOverrides !== undefined
    ? validateDatatypes(saved.datatypeOverrides, profile.columns.length) : profile.columns.map(() => null);
  const forDatatypes = (overrides: Array<'string' | null>) => ({ ...automaticSuggestions, datatypePolicyVersion,
    datatypeOverrides: overrides, inferredDatatypes: profile.columns.map(column => column.datatype),
    mappings: automaticSuggestions.mappings.map((column, index) => overrides[index] === 'string' ? textSuggestions.mappings[index] : column) });
  const suggestions = forDatatypes(datatypeOverrides);
  const decisions = current ? validateSemanticMappingDecisions(saved.decisions, suggestions) :
    suggestions.mappings.map(({ columnIndex }) => ({ columnIndex, decision: 'pending' as const, termId: null }));
  const revision = metadataHash(JSON.stringify([sourceSha256, metadataHash(csvwBytes), metadataHash(draftBytes),
    savedBytes ? metadataHash(savedBytes) : null, SEMANTIC_MAPPING_VERSION, SEMANTIC_CATALOG_VERSION, datatypePolicyVersion]));
  const state = {
    importedMappingCount: imported.active.length,
    revision, sourceSha256, methodVersion: SEMANTIC_MAPPING_VERSION, catalogVersion: SEMANTIC_CATALOG_VERSION,
    suggestions, terms: SEMANTIC_TERMS, decisions, stale: Boolean(saved && !current),
    datatypeOverrides, datatypePolicyVersion,
    datatypeOptions: automaticSuggestions.mappings.map((automatic, index) => ({ automatic, text: textSuggestions.mappings[index] })),
    columnEvidence: profile.columns.map((column, columnIndex) => ({ columnIndex,
      examples: column.examples.slice(0, 5).map(value => value.slice(0, 200)),
      missingCount: column.missingCount, nonEmptyCount: column.nonEmptyCount, distinctCount: column.distinctCount })),
    appliedProperties: csvw.tableSchema.columns.map((column) => column.propertyUrl ?? null),
    history: saved ? [...saved.history, { ...saved, history: undefined }] : []
  };
  return { state, csvw, saved, draftBytes, forDatatypes };
}

/** Internal read for callers already holding the same job metadata lock. */
export const readSemanticMappingsUnlocked = async (jobDir: string) => (await load(jobDir)).state;
export const readSemanticMappings = (jobDir: string) => withMetadataLock(jobDir, () => readSemanticMappingsUnlocked(jobDir));

export const saveSemanticMappings = (jobDir: string, packagePath: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (input.confirmed !== true || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.length > 200 ||
      typeof input.rationale !== 'string' || !input.rationale.trim() || input.rationale.length > 2000) {
    throw new Error('Explicit confirmation, actor (max. 200 characters) and rationale (max. 2000 characters) are required.');
  }
  const { state, csvw, saved, draftBytes, forDatatypes } = await load(jobDir);
  if (state.importedMappingCount) throw new MetadataRevisionConflict('Imported properties are active. Remove them in the ontology dialog before using the curated mapper.');
  if (typeof input.revision !== 'string' || input.revision !== state.revision) {
    throw new MetadataRevisionConflict('Dataset, metadata or mappings changed. Reload and review the current columns.');
  }
  const datatypeOverrides = input.datatypeOverrides === undefined ? state.datatypeOverrides
    : validateDatatypes(input.datatypeOverrides, state.suggestions.mappings.length);
  const suggestions = forDatatypes(datatypeOverrides);
  const decisions = validateSemanticMappingDecisions(input.decisions, suggestions);
  for (const decision of decisions) {
    const column = csvw.tableSchema.columns[decision.columnIndex];
    const datatype = suggestions.mappings[decision.columnIndex].inferredDatatype;
    column.datatype = datatype === 'empty' ? 'string' : datatype;
    delete column.propertyUrl;
    if (decision.decision === 'accepted') column.propertyUrl = SEMANTIC_TERMS.find((term) => term.id === decision.termId)!.iri;
  }
  const csvwText = JSON.stringify(csvw, null, 2);
  const timestamp = new Date().toISOString();
  const review: SavedReview = {
    timestamp, actor: input.actor.trim(), rationale: input.rationale.trim(), sourceSha256: state.sourceSha256,
    csvwSha256: metadataHash(csvwText), methodVersion: SEMANTIC_MAPPING_VERSION, catalogVersion: SEMANTIC_CATALOG_VERSION,
    decisions, datatypeOverrides, datatypePolicyVersion, history: saved ? [...saved.history, (({ history, ...entry }) => entry)(saved)] : []
  };
  const reviewText = JSON.stringify(review, null, 2);
  const before = JSON.parse(draftBytes.toString('utf8')) as PublicationMetadataDraft;
  const draft = { ...before, reviewed: false, generatedAt: timestamp, semanticMappingRevision: metadataHash(reviewText), semanticMappingEvidenceKind: 'curated' as const };
  const logFile = path.join(jobDir, 'metadata-stewardship/metadata-change-log.json');
  const log = JSON.parse(await readFile(logFile, 'utf8')) as { changes: unknown[] };
  log.changes.push({ changedAt: timestamp, actor: review.actor, rationale: review.rationale, reason: 'column-semantic-mappings', before, after: draft });
  const manifestFile = path.join(jobDir, 'manifest.json');
  const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
  manifest.artifacts.semanticMappingReview = reviewFile;

  // Invalidate approvals before changing column semantics. A partial write must
  // never leave an old publication approval current. The API's shared lock also
  // serializes metadata edits, validation, connector publication and signoffs.
  await markPackageStale(jobDir, 'column semantic mappings changed');
  await writeFile(path.join(jobDir, 'metadata-stewardship/publication-metadata-draft.json'), JSON.stringify(draft, null, 2));
  await writeFile(logFile, JSON.stringify(log, null, 2));
  await writeFile(path.join(jobDir, 'metadata-stewardship/metadata-sync-status.json'), JSON.stringify({ synchronized: false, publicationMetadataReviewed: false, recommendedAction: 'Review metadata and rerun official validation after changing column semantics.' }, null, 2));
  await persistMetadataApproval(jobDir);
  await refreshFinalPublicationDecision(jobDir);
  await writeFile(path.join(jobDir, 'metadata/csvw-metadata.json'), csvwText);
  await writeFile(path.join(jobDir, 'metadata/semantic-mapping-suggestions.json'), JSON.stringify(suggestions, null, 2));
  await writeFile(path.join(jobDir, reviewFile), reviewText);
  await writeFile(manifestFile, JSON.stringify(manifest, null, 2));
  await refreshCkanMetadataArtifacts(jobDir, draft);
  await persistMetadataApproval(jobDir);
  await refreshFinalPublicationDecision(jobDir);
  const refreshed = await refreshEvidencePackageArchive({ jobDir, packagePath, actor: review.actor, rationale: review.rationale });
  if (!refreshed.validation.valid) throw new Error('Mappings were saved, but package integrity validation failed. Reload and inspect the package-refresh report before using the export.');
  return (await load(jobDir)).state;
});
