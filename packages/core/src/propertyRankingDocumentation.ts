import { IMPORTED_PROPERTY_RANKING_METHOD, PROPERTY_RANKING_LIMITS as limits } from './propertyRankingProtocol.js';
import { literalLanguageSchema } from './literalLanguage.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' }, iri = { type: 'string', maxLength: limits.termUnits, pattern: '^[A-Za-z][A-Za-z0-9+.-]*:[^\\s\\x00-\\x1f\\x7f]*$' };
const count = { type: 'integer', minimum: 0, maximum: limits.rows }, terms = { type: 'integer', minimum: 0, maximum: limits.termUnits };
export const propertyRankingRequest = (valuePolicy: unknown) => ({ required: true, content: { 'application/json': { schema: {
  type: 'object', additionalProperties: false, required: ['revision', 'columnIndex'], properties: {
    revision: hash, columnIndex: { type: 'integer', minimum: 0 }, valuePolicy, language: literalLanguageSchema
  }, description: 'Current property-options revision and one positional column, with optional common canonical value rules. Read-only local ontology name shortlist and at most ten full-column applicability checks; no semantic probability, assignment or review token. Steward/admin only; completed CSV review and current reviewed row model/import required. Source CSV and CSVW each at most 8 MiB; 100000 data rows.'
} } } });
export const propertyRankingSchemas = (valuePolicy: unknown) => ({
  PropertyRankingMatch: { type: 'object', additionalProperties: false,
    required: ['source', 'language', 'term', 'kind', 'sharedTokens', 'headerTokens', 'termTokens', 'sharedTrigrams', 'headerTrigrams', 'termTrigrams'], properties: {
      source: { enum: ['label', 'local-name'] }, language: { type: 'string', maxLength: 64 }, term: { type: 'object', additionalProperties: false, required: ['text', 'truncated'], properties: {
        text: { type: 'string', maxLength: limits.previewUnits }, truncated: { type: 'boolean' }
      } }, kind: { enum: ['exact', 'token-overlap', 'trigram-overlap'] }, sharedTokens: terms, headerTokens: terms, termTokens: terms,
      sharedTrigrams: terms, headerTrigrams: terms, termTrigrams: terms
    }, description: 'Best name evidence for one property. Full bounded text is matched; a visibly truncated preview is display-only. Scores: normalized equality=100, floor(90*shared unique words/union), or floor(140*shared unique trigrams/sum of set sizes), with at least two shared trigrams and compact names at least four characters. Take maximum; ties prefer token comparison, then retained labels before local IRI names and language/text lexical order.' },
  PropertyRankingAssessment: { type: 'object', additionalProperties: false, required: ['methodVersion', 'status', 'domain', 'range', 'domainMismatchRows', 'counts', 'valueRulesFailed', 'reasons'], properties: {
    methodVersion: { type: 'string', pattern: '^sodpub-ontology-applicability-(?:[1-9]|1[0-4])$' }, status: { enum: ['invalid-values', 'compatible-within-scope', 'needs-modeling'] }, domain: { enum: ['direct-match', 'hierarchy-match', 'unproven'] },
    range: { oneOf: [iri, { type: 'null' }] }, domainMismatchRows: { oneOf: [count, { type: 'null' }] },
    counts: { type: 'object', additionalProperties: false, required: ['empty', 'valid', 'invalid', 'unassessed'], properties: { empty: count, valid: count, invalid: count, unassessed: count } },
    valueRulesFailed: { type: 'boolean' }, reasons: { type: 'array', maxItems: 64, items: { type: 'string', maxLength: 256 } }
  }, description: 'Uses the existing individual property applicability implementation, including current conditional row classes, selected local hierarchy policy and common value rules. This assessment never changes name order or authorizes a review. Counts sum to all original data rows; no row/value samples are included.' },
  PropertyRankingObservation: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'methodVersion', 'revision', 'observationRevision', 'observedAt', 'sourceSha256', 'csvwSha256', 'ontologyImportId', 'reasoningMode', 'columnIndex', 'columnName', 'sourceColumnName', 'rowCount', 'catalogProperties', 'matchedProperties', 'shortlistComplete', 'candidates', 'assignmentsApplied', 'decisionsApplied', 'remoteLookups'],
    properties: {
      schemaVersion: { const: 'sodpub-property-ranking-observation-1' }, methodVersion: { const: IMPORTED_PROPERTY_RANKING_METHOD }, revision: hash,
      observationRevision: { ...hash, description: 'Read observation binding, distinct from an individual assessmentRevision and unusable as a review token.' },
      observedAt: { type: 'string', format: 'date-time' }, sourceSha256: hash, csvwSha256: hash, ontologyImportId: hash, reasoningMode: { enum: ['direct', 'named-rdfs', 'named-equivalence', 'named-disjointness'] },
      columnIndex: { type: 'integer', minimum: 0 }, columnName: { type: 'string', maxLength: limits.headerUnits }, sourceColumnName: { type: 'string', maxLength: limits.headerUnits }, rowCount: count, valuePolicy, language: literalLanguageSchema,
      catalogProperties: { type: 'integer', minimum: 0, maximum: limits.properties }, matchedProperties: { type: 'integer', minimum: 0, maximum: limits.properties }, shortlistComplete: { type: 'boolean' },
      candidates: { type: 'array', maxItems: limits.shortlist, items: { type: 'object', additionalProperties: false, required: ['propertyIRI', 'lexicalScore', 'match', 'literalRangeSupported', 'assessment'], properties: {
        propertyIRI: iri, lexicalScore: { type: 'integer', minimum: limits.minimumScore, maximum: 100 }, match: { $ref: '#/components/schemas/PropertyRankingMatch' }, literalRangeSupported: { type: 'boolean' }, assessment: { $ref: '#/components/schemas/PropertyRankingAssessment' }
      } } }, assignmentsApplied: { const: false }, decisionsApplied: { const: false }, remoteLookups: { const: false }
    }, description: 'At most 512 KiB. Compare the visible source header to every retained literal rdfs:label and local IRI name in the current model ontology. Return names scoring at least 30, ordered by score descending then IRI ascending; assess at most the first ten. shortlistComplete concerns that lexical match set only, not all semantically suitable properties. No assignment, probability calibration, remote lookup or change to the curated ten-property catalog. Individual fresh assessment and explicit review remain required.' }
});
