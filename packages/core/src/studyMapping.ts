import { parseCsvBuffer } from './csv.js';
import { profileCsv } from './profiling.js';
import { createSemanticMappingSuggestions, validateSemanticMappingDecisions, SEMANTIC_CATALOG_VERSION, SEMANTIC_MAPPING_VERSION, SEMANTIC_TERMS } from './semanticMapping.js';
import { readStudyJson, studyAssert, studyHash, studyObject, studyText } from './studyBundle.js';

type Target = { columnIndex: number; sourceName: string; classification: 'assignable' | 'no-assignment' | 'ambiguous'; acceptedPropertyIris: string[]; entityContext: string; evidence: string };
export type MappingReference = {
  schemaVersion: 'sodpub-mapping-reference-1'; datasetId: string; sourceSha256: string;
  evidenceKind: 'synthetic' | 'observed-pilot'; scope: 'direct-column-property';
  assessors: string[]; adjudication: string; targets: Target[];
};
type Capture = ReturnType<typeof captureStudyMappings>;
const ratio = (n: number, d: number) => d === 0 ? null : n / d;
const iri = (value: unknown): value is string => {
  if (!studyText(value) || /\s/.test(value)) return false;
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && !!url.hostname && !url.username && !url.password; }
  catch { return false; }
};
function source(bytes: Uint8Array, datasetId: string) {
  studyAssert(studyText(datasetId), 'mapping dataset ID required');
  const parsed = parseCsvBuffer(bytes);
  studyAssert(parsed.records.length > 0, 'mapping assessment needs data rows');
  return { parsed, datasetId, sourceSha256: studyHash(bytes), header: parsed.sourceHeader ?? parsed.header };
}

/** Source-only sheets do not reveal predictions or invent semantic judgments. */
export function createMappingRatingSheet(bytes: Uint8Array, datasetId: string) {
  const data = source(bytes, datasetId);
  return { schemaVersion: 'sodpub-mapping-rating-sheet-1', status: 'unrated', datasetId,
    sourceSha256: data.sourceSha256, scope: 'direct-column-property', evidenceKind: null,
    assessorId: null, completedAt: null, independenceDeclaration: null,
    targets: data.header.map((sourceName, columnIndex) => ({ columnIndex, sourceName,
      classification: null, acceptedPropertyIris: null, entityContext: null, evidence: null })) };
}

/** Software benchmark of this exact CSV; not a reconstruction of a participant's UI history. */
export function captureStudyMappings(bytes: Uint8Array, datasetId: string) {
  const data = source(bytes, datasetId);
  const suggestions = createSemanticMappingSuggestions(profileCsv(data.parsed), data.parsed.records);
  return { schemaVersion: 'sodpub-mapping-capture-1' as const, datasetId, sourceSha256: data.sourceSha256,
    method: SEMANTIC_MAPPING_VERSION, catalogVersion: SEMANTIC_CATALOG_VERSION,
    catalog: SEMANTIC_TERMS, catalogSha256: studyHash(JSON.stringify(SEMANTIC_TERMS)),
    columns: suggestions.mappings.map(column => ({ columnIndex: column.columnIndex, sourceName: column.sourceName,
      candidates: column.candidates.map(candidate => ({ termId: candidate.termId, propertyIri: candidate.predicate, match: candidate.match })) })) };
}

function validateReference(value: unknown, bytes: Uint8Array): MappingReference {
  studyAssert(studyObject(value) && value.schemaVersion === 'sodpub-mapping-reference-1' && studyText(value.datasetId), 'mapping reference schema and dataset ID required');
  const data = source(bytes, value.datasetId);
  studyAssert(value.sourceSha256 === data.sourceSha256 && value.scope === 'direct-column-property', 'mapping reference source hash or scope mismatch');
  studyAssert(value.evidenceKind === 'synthetic' || value.evidenceKind === 'observed-pilot', 'declare mapping evidence kind');
  studyAssert(Array.isArray(value.assessors) && value.assessors.length >= 2 && value.assessors.every(studyText)
    && new Set(value.assessors).size === value.assessors.length && studyText(value.adjudication), 'mapping reference requires two distinct assessors and adjudication evidence');
  studyAssert(Array.isArray(value.targets) && value.targets.length === data.header.length, 'every source column requires one mapping reference');
  const seen = new Set<number>();
  for (const target of value.targets) {
    studyAssert(studyObject(target) && Number.isInteger(target.columnIndex), 'invalid mapping reference coordinate');
    const index = target.columnIndex as number;
    studyAssert(index >= 0 && index < data.header.length && !seen.has(index) && target.sourceName === data.header[index], 'duplicate, unknown or mismatched mapping reference column');
    seen.add(index);
    studyAssert(['assignable', 'no-assignment', 'ambiguous'].includes(String(target.classification))
      && Array.isArray(target.acceptedPropertyIris) && target.acceptedPropertyIris.every(iri)
      && new Set(target.acceptedPropertyIris).size === target.acceptedPropertyIris.length
      && studyText(target.entityContext) && studyText(target.evidence), 'mapping judgment needs classification, unique property IRIs, entity context and evidence');
    studyAssert(target.classification === 'assignable' ? target.acceptedPropertyIris.length > 0 : target.acceptedPropertyIris.length === 0,
      'assignable columns need accepted properties; no-assignment and ambiguous columns must have empty lists');
  }
  return value as unknown as MappingReference;
}

/** Evaluate retained current decisions, verifying that the corresponding CSVW actually contains them. */
export function scoreMappingReview(referenceValue: unknown, bytes: Uint8Array, reviewValue: unknown, csvwBytes: Uint8Array) {
  const reference = validateReference(referenceValue, bytes);
  studyAssert(studyObject(reviewValue) && reviewValue.sourceSha256 === reference.sourceSha256, 'review source mismatch');
  studyAssert(reviewValue.methodVersion === SEMANTIC_MAPPING_VERSION && reviewValue.catalogVersion === SEMANTIC_CATALOG_VERSION, 'unsupported review method/catalog');
  studyAssert(studyText(reviewValue.actor) && studyText(reviewValue.rationale) && studyText(reviewValue.timestamp)
    && Number.isFinite(Date.parse(reviewValue.timestamp)) && new Date(reviewValue.timestamp).toISOString() === reviewValue.timestamp, 'review actor, rationale and canonical UTC timestamp required');
  studyAssert(reviewValue.csvwSha256 === studyHash(csvwBytes), 'review CSVW hash mismatch');
  const csvw = readStudyJson(csvwBytes);
  studyAssert(studyObject(csvw) && studyObject(csvw.tableSchema) && Array.isArray(csvw.tableSchema.columns)
    && csvw.tableSchema.columns.length === reference.targets.length, 'review CSVW column structure mismatch');
  studyAssert(csvw.propertyUrl === undefined && csvw.tableSchema.propertyUrl === undefined, 'inherited CSVW property assignments are unsupported for this review format');
  const parsed = parseCsvBuffer(bytes);
  const csvwColumns = csvw.tableSchema.columns;
  const suggestions = createSemanticMappingSuggestions(profileCsv(parsed), parsed.records);
  const decisions = validateSemanticMappingDecisions(reviewValue.decisions, suggestions);
  const targets = new Map(reference.targets.map(target => [target.columnIndex, target]));
  const columns = decisions.map(decision => {
    const target = targets.get(decision.columnIndex)!;
    const propertyIri = decision.decision === 'accepted' ? SEMANTIC_TERMS.find(term => term.id === decision.termId)!.iri : null;
    const column = csvwColumns[decision.columnIndex];
    studyAssert(studyObject(column) && column.name === suggestions.mappings[decision.columnIndex].column
      && (propertyIri === null ? column.propertyUrl === undefined : column.propertyUrl === propertyIri), 'CSVW column/property differs from saved decision');
    const decidable = target.classification !== 'ambiguous';
    return { columnIndex: decision.columnIndex, sourceName: target.sourceName, decision: decision.decision, propertyIri,
      classification: target.classification, entityContext: target.entityContext, evidence: target.evidence,
      correctAssignment: decidable && decision.decision === 'accepted' ? target.acceptedPropertyIris.includes(propertyIri!) : null,
      correctRejection: decidable && decision.decision === 'rejected' ? target.classification === 'no-assignment' : null };
  });
  const assessed = columns.filter(column => column.classification !== 'ambiguous');
  const counts = {
    totalColumns: columns.length, ambiguousColumns: columns.length - assessed.length,
    acceptedColumns: columns.filter(column => column.decision === 'accepted').length,
    rejectedColumns: columns.filter(column => column.decision === 'rejected').length,
    pendingColumns: columns.filter(column => column.decision === 'pending').length,
    assessedAcceptedColumns: assessed.filter(column => column.decision === 'accepted').length,
    correctAssignments: assessed.filter(column => column.correctAssignment === true).length,
    incorrectAssignments: assessed.filter(column => column.correctAssignment === false).length,
    assignableColumns: assessed.filter(column => column.classification === 'assignable').length,
    rejectedAssignableColumns: assessed.filter(column => column.classification === 'assignable' && column.decision === 'rejected').length,
    noAssignmentColumns: assessed.filter(column => column.classification === 'no-assignment').length,
    correctRejections: assessed.filter(column => column.correctRejection === true).length,
    assessedPendingColumns: assessed.filter(column => column.decision === 'pending').length
  };
  return { schemaVersion: 'sodpub-mapping-review-score-1', method: 'sodpub-reference-mapping-review-1', status: 'scored',
    datasetId: reference.datasetId, sourceSha256: reference.sourceSha256, evidenceKind: reference.evidenceKind,
    mappingMethod: reviewValue.methodVersion, catalogVersion: reviewValue.catalogVersion,
    reviewedAt: reviewValue.timestamp, csvwSha256: studyHash(csvwBytes), counts,
    rates: { assignmentPrecision: ratio(counts.correctAssignments, counts.assessedAcceptedColumns),
      assignableCoverage: ratio(counts.correctAssignments, counts.assignableColumns),
      justifiedRejectionRate: ratio(counts.correctRejections, counts.noAssignmentColumns) }, columns };
}

function validateCapture(value: unknown, reference: MappingReference): Capture {
  studyAssert(studyObject(value) && value.schemaVersion === 'sodpub-mapping-capture-1', 'invalid mapping capture schema');
  studyAssert(value.datasetId === reference.datasetId && value.sourceSha256 === reference.sourceSha256, 'mapping capture identity/source mismatch');
  studyAssert(value.method === SEMANTIC_MAPPING_VERSION && value.catalogVersion === SEMANTIC_CATALOG_VERSION,
    'unsupported mapping method/catalog version; use the matching archived evaluator');
  studyAssert(JSON.stringify(value.catalog) === JSON.stringify(SEMANTIC_TERMS)
    && value.catalogSha256 === studyHash(JSON.stringify(SEMANTIC_TERMS)), 'mapping catalog snapshot mismatch');
  studyAssert(Array.isArray(value.columns) && value.columns.length === reference.targets.length, 'mapping capture must cover every column');
  const targets = new Map(reference.targets.map(target => [target.columnIndex, target]));
  const terms = new Map(SEMANTIC_TERMS.map(term => [String(term.id), term.iri]));
  const seen = new Set<number>();
  for (const column of value.columns) {
    studyAssert(studyObject(column) && Number.isInteger(column.columnIndex), 'invalid captured column coordinate');
    const index = column.columnIndex as number;
    studyAssert(targets.has(index) && !seen.has(index) && column.sourceName === targets.get(index)!.sourceName, 'duplicate or mismatched captured column');
    seen.add(index);
    studyAssert(Array.isArray(column.candidates), 'captured candidate list required, even when empty');
    const properties = new Set<string>();
    for (const candidate of column.candidates) {
      studyAssert(studyObject(candidate) && studyText(candidate.termId) && iri(candidate.propertyIri)
        && terms.get(candidate.termId) === candidate.propertyIri && !properties.has(candidate.propertyIri)
        && ['exact-label', 'label-token'].includes(String(candidate.match)), 'invalid or duplicate captured property');
      properties.add(candidate.propertyIri);
    }
  }
  return value as unknown as Capture;
}

/** Scores supplied human references; never derives acceptable meanings from the mapper. */
export function scoreStudyMappings(referenceValue: unknown, bytes: Uint8Array, captureValue: unknown | null) {
  const reference = validateReference(referenceValue, bytes);
  const base = { schemaVersion: 'sodpub-mapping-score-1', method: 'sodpub-reference-mapping-1',
    datasetId: reference.datasetId, sourceSha256: reference.sourceSha256, evidenceKind: reference.evidenceKind,
    scope: reference.scope, referenceColumns: reference.targets.length };
  if (captureValue === null) return { ...base, status: 'no-capture' as const, counts: null, rates: null, columns: null };
  const capture = validateCapture(captureValue, reference);
  const catalog = new Set(capture.catalog.map(term => term.iri));
  const targets = new Map(reference.targets.map(target => [target.columnIndex, target]));
  const columns = [...capture.columns].sort((a, b) => a.columnIndex - b.columnIndex).map(column => {
    const target = targets.get(column.columnIndex)!;
    const assessed = target.classification !== 'ambiguous';
    const correctCandidates = column.candidates.filter(candidate => target.acceptedPropertyIris.includes(candidate.propertyIri)).length;
    return { ...column, classification: target.classification, acceptedPropertyIris: target.acceptedPropertyIris,
      entityContext: target.entityContext, evidence: target.evidence,
      inCatalogAssignable: target.classification === 'assignable' && target.acceptedPropertyIris.some(value => catalog.has(value)),
      correctCandidates: assessed ? correctCandidates : null,
      covered: target.classification === 'assignable' ? correctCandidates > 0 : null };
  });
  const evaluated = columns.filter(column => column.classification !== 'ambiguous');
  const assignable = evaluated.filter(column => column.classification === 'assignable');
  const noAssignment = evaluated.filter(column => column.classification === 'no-assignment');
  const singleton = evaluated.filter(column => column.candidates.length === 1);
  const counts = { totalColumns: columns.length, evaluatedColumns: evaluated.length,
    ambiguousColumns: columns.length - evaluated.length,
    ambiguousProposedColumns: columns.filter(column => column.classification === 'ambiguous' && column.candidates.length > 0).length,
    assignableColumns: assignable.length,
    inCatalogAssignableColumns: assignable.filter(column => column.inCatalogAssignable).length,
    outOfCatalogAssignableColumns: assignable.filter(column => !column.inCatalogAssignable).length,
    noAssignmentColumns: noAssignment.length,
    proposedColumns: evaluated.filter(column => column.candidates.length > 0).length,
    assessedCandidates: evaluated.reduce((sum, column) => sum + column.candidates.length, 0),
    correctCandidates: evaluated.reduce((sum, column) => sum + column.correctCandidates!, 0),
    coveredAssignableColumns: assignable.filter(column => column.covered).length,
    abstainedAssignableColumns: assignable.filter(column => column.candidates.length === 0).length,
    noAssignmentAbstentions: noAssignment.filter(column => column.candidates.length === 0).length,
    noAssignmentViolations: noAssignment.filter(column => column.candidates.length > 0).length,
    singletonColumns: singleton.length, correctSingletonColumns: singleton.filter(column => column.correctCandidates === 1).length };
  return { ...base, status: 'scored' as const, mappingMethod: capture.method, catalogVersion: capture.catalogVersion,
    catalogSha256: capture.catalogSha256, counts, rates: {
      candidatePrecision: ratio(counts.correctCandidates, counts.assessedCandidates),
      proposalCoverage: ratio(counts.proposedColumns, counts.evaluatedColumns),
      assignableCoverage: ratio(counts.coveredAssignableColumns, counts.assignableColumns),
      inCatalogAssignableCoverage: ratio(counts.coveredAssignableColumns, counts.inCatalogAssignableColumns),
      noAssignmentAbstentionRate: ratio(counts.noAssignmentAbstentions, counts.noAssignmentColumns),
      singletonPrecision: ratio(counts.correctSingletonColumns, counts.singletonColumns)
    }, columns };
}
