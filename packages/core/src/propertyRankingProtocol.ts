import { normalizeLiteralValuePolicy, type LiteralValuePolicy } from './literalConstraints.js';
import { isCanonicalLiteralLanguage } from './literalLanguage.js';
export const IMPORTED_PROPERTY_RANKING_METHOD = 'sodpub-imported-property-ranking-1' as const;
export const PROPERTY_RANKING_LIMITS = { properties: 200, shortlist: 10, minimumScore: 30, rows: 100000, sourceBytes: 8 * 1024 * 1024,
  responseBytes: 512 * 1024, termUnits: 8192, headerUnits: 2000, totalTermUnits: 4 * 1024 * 1024, previewUnits: 160 } as const;
export type PropertyNameMatch = {
  source: 'label' | 'local-name'; language: string; term: { text: string; truncated: boolean }; kind: 'exact' | 'token-overlap' | 'trigram-overlap';
  sharedTokens: number; headerTokens: number; termTokens: number; sharedTrigrams: number; headerTrigrams: number; termTrigrams: number;
};
export type RankedPropertyName = { propertyIRI: string; lexicalScore: number; match: PropertyNameMatch; literalRangeSupported: boolean };
export type RankedPropertyAssessment = {
  methodVersion: string; status: 'invalid-values' | 'compatible-within-scope' | 'needs-modeling'; domain: 'direct-match' | 'hierarchy-match' | 'unproven';
  range: string | null; domainMismatchRows: number | null; counts: { empty: number; valid: number; invalid: number; unassessed: number }; valueRulesFailed: boolean; reasons: string[];
};
export type PropertyRankingObservation = {
  schemaVersion: 'sodpub-property-ranking-observation-1'; methodVersion: typeof IMPORTED_PROPERTY_RANKING_METHOD; revision: string; observationRevision: string;
  observedAt: string; sourceSha256: string; csvwSha256: string; ontologyImportId: string; reasoningMode: 'direct' | 'named-rdfs' | 'named-equivalence' | 'named-disjointness';
  columnIndex: number; columnName: string; sourceColumnName: string; rowCount: number; language?: string; valuePolicy?: LiteralValuePolicy;
  catalogProperties: number; matchedProperties: number; shortlistComplete: boolean; candidates: Array<RankedPropertyName & { assessment: RankedPropertyAssessment }>;
  assignmentsApplied: false; decisionsApplied: false; remoteLookups: false;
};
const record = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const keys = (value: object, allowed: string[]) => Object.keys(value).every(key => allowed.includes(key));
const hash = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const integer = (value: unknown, max = Number.MAX_SAFE_INTEGER): value is number => Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= max;
const iri = (value: unknown) => typeof value === 'string' && value.length <= PROPERTY_RANKING_LIMITS.termUnits && /^[A-Za-z][A-Za-z0-9+.-]*:[^\s\x00-\x1f\x7f]*$/.test(value);
export function isPropertyRankingObservation(value: unknown): value is PropertyRankingObservation {
  if (!record(value) || !keys(value, ['schemaVersion', 'methodVersion', 'revision', 'observationRevision', 'observedAt', 'sourceSha256', 'csvwSha256', 'ontologyImportId', 'reasoningMode', 'columnIndex', 'columnName', 'sourceColumnName', 'rowCount', 'language', 'valuePolicy', 'catalogProperties', 'matchedProperties', 'shortlistComplete', 'candidates', 'assignmentsApplied', 'decisionsApplied', 'remoteLookups'])) return false;
  const item = value as PropertyRankingObservation, limits = PROPERTY_RANKING_LIMITS;
  if (item.schemaVersion !== 'sodpub-property-ranking-observation-1' || item.methodVersion !== IMPORTED_PROPERTY_RANKING_METHOD || !isCanonicalLiteralLanguage(item.language)
    || ![item.revision, item.observationRevision, item.sourceSha256, item.csvwSha256, item.ontologyImportId].every(hash)
    || typeof item.observedAt !== 'string' || !Number.isFinite(Date.parse(item.observedAt)) || !['direct', 'named-rdfs', 'named-equivalence', 'named-disjointness'].includes(item.reasoningMode)
    || !integer(item.columnIndex) || typeof item.columnName !== 'string' || typeof item.sourceColumnName !== 'string' || item.columnName.length > limits.headerUnits || item.sourceColumnName.length > limits.headerUnits
    || !integer(item.rowCount, limits.rows) || !integer(item.catalogProperties, limits.properties) || !integer(item.matchedProperties, item.catalogProperties)
    || item.shortlistComplete !== (item.matchedProperties <= limits.shortlist) || !Array.isArray(item.candidates) || item.candidates.length !== Math.min(item.matchedProperties, limits.shortlist)
    || item.assignmentsApplied !== false || item.decisionsApplied !== false || item.remoteLookups !== false) return false;
  try { if (item.valuePolicy !== undefined && JSON.stringify(normalizeLiteralValuePolicy(item.valuePolicy)) !== JSON.stringify(item.valuePolicy)) return false; } catch { return false; }
  const seen = new Set<string>();
  for (const [index, candidate] of item.candidates.entries()) {
    if (!record(candidate) || !keys(candidate, ['propertyIRI', 'lexicalScore', 'match', 'literalRangeSupported', 'assessment']) || !iri(candidate.propertyIRI) || seen.has(candidate.propertyIRI)
      || !integer(candidate.lexicalScore, 100) || candidate.lexicalScore < limits.minimumScore || typeof candidate.literalRangeSupported !== 'boolean') return false;
    const previous = item.candidates[index - 1];
    if (previous && (previous.lexicalScore < candidate.lexicalScore || previous.lexicalScore === candidate.lexicalScore && previous.propertyIRI >= candidate.propertyIRI)) return false;
    seen.add(candidate.propertyIRI);
    const match = candidate.match, assessment = candidate.assessment;
    if (!record(match) || !keys(match, ['source', 'language', 'term', 'kind', 'sharedTokens', 'headerTokens', 'termTokens', 'sharedTrigrams', 'headerTrigrams', 'termTrigrams'])
      || !['label', 'local-name'].includes(match.source) || typeof match.language !== 'string' || match.language.length > 64 || !record(match.term) || !keys(match.term, ['text', 'truncated'])
      || typeof match.term.text !== 'string' || match.term.text.length > limits.previewUnits || typeof match.term.truncated !== 'boolean' || !['exact', 'token-overlap', 'trigram-overlap'].includes(match.kind)
      || ![match.sharedTokens, match.headerTokens, match.termTokens, match.sharedTrigrams, match.headerTrigrams, match.termTrigrams].every(number => integer(number, limits.termUnits))
      || match.sharedTokens > Math.min(match.headerTokens, match.termTokens) || match.sharedTrigrams > Math.min(match.headerTrigrams, match.termTrigrams)) return false;
    const expected = match.kind === 'exact' ? 100 : match.kind === 'token-overlap' ? Math.floor(90 * match.sharedTokens / (match.headerTokens + match.termTokens - match.sharedTokens))
      : Math.floor(140 * match.sharedTrigrams / (match.headerTrigrams + match.termTrigrams));
    if (!Number.isFinite(expected) || expected !== candidate.lexicalScore) return false;
    if (!record(assessment) || !keys(assessment, ['methodVersion', 'status', 'domain', 'range', 'domainMismatchRows', 'counts', 'valueRulesFailed', 'reasons'])
      || typeof assessment.methodVersion !== 'string' || !/^sodpub-ontology-applicability-(?:[1-9]|1[0-4])$/.test(assessment.methodVersion)
      || !['invalid-values', 'compatible-within-scope', 'needs-modeling'].includes(assessment.status) || !['direct-match', 'hierarchy-match', 'unproven'].includes(assessment.domain)
      || !(assessment.range === null || iri(assessment.range)) || !(assessment.domainMismatchRows === null || integer(assessment.domainMismatchRows, item.rowCount))
      || !record(assessment.counts) || Object.keys(assessment.counts).length !== 4 || !keys(assessment.counts, ['empty', 'valid', 'invalid', 'unassessed'])
      || Object.values(assessment.counts).some(count => !integer(count, item.rowCount)) || Object.values(assessment.counts).reduce((sum, count) => sum + count, 0) !== item.rowCount
      || typeof assessment.valueRulesFailed !== 'boolean' || !Array.isArray(assessment.reasons) || assessment.reasons.length > 64 || assessment.reasons.some(reason => typeof reason !== 'string' || reason.length > 256)) return false;
    if (assessment.status === 'compatible-within-scope' && (!candidate.literalRangeSupported || assessment.domain === 'unproven' || assessment.counts.valid === 0 || assessment.counts.invalid > 0 || assessment.counts.unassessed > 0 || assessment.valueRulesFailed)) return false;
  }
  return true;
}
