import { IMPORTED_PROPERTY_RANKING_METHOD, PROPERTY_RANKING_LIMITS as limits, type RankedPropertyName, type PropertyNameMatch } from './propertyRankingProtocol.js';
import type { inspectOntology } from './ontologyInspection.js';
import { RDF_LANG_STRING, supportsLanguageLiteralProperty } from './literalLanguage.js';
type Property = ReturnType<typeof inspectOntology>['properties'][number];
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
function normalized(value: string) {
  return value.replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2').replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .normalize('NFKD').toLowerCase().replace(/ß/g, 'ss').replace(/\p{M}+/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/ +/g, ' ');
}
function forms(value: string) {
  const text = normalized(value), tokens = new Set(text.split(' ').filter(Boolean)), compact = [...text.replace(/ /g, '')], trigrams = new Set<string>();
  if (compact.length >= 4) for (let index = 0; index + 2 < compact.length; index++) trigrams.add(compact.slice(index, index + 3).join(''));
  return { text, tokens, trigrams };
}
const intersection = (left: Set<string>, right: Set<string>) => [...left].reduce((count, value) => count + Number(right.has(value)), 0);
const localName = (iri: string) => {
  const tail = iri.slice(Math.max(iri.lastIndexOf('#'), iri.lastIndexOf('/'), iri.lastIndexOf(':')) + 1);
  try { return decodeURIComponent(tail); } catch { return tail; }
};
/** Deterministic local name shortlist. Scores are string priorities, never calibrated probabilities or semantic decisions. */
export function rankImportedPropertyNames(sourceColumnName: string, properties: Property[], language?: string) {
  if (typeof sourceColumnName !== 'string' || sourceColumnName.length > limits.headerUnits || !Array.isArray(properties) || properties.length > limits.properties) throw new Error('Property name ranking exceeds its header/catalog limits');
  const header = forms(sourceColumnName), ranked: RankedPropertyName[] = []; let totalUnits = sourceColumnName.length;
  const ids = new Set<string>();
  for (const property of properties) {
    if (ids.has(property.iri) || property.iri.length > limits.termUnits) throw new Error('Duplicate or oversized property IRI'); ids.add(property.iri);
    const terms = [ ...property.labels.filter(label => label.kind === 'Literal').map(label => ({ source: 'label' as const, value: label.value, language: label.language })),
      { source: 'local-name' as const, value: localName(property.iri), language: '' } ].sort((a, b) => compare(a.source, b.source) || compare(a.language, b.language) || compare(a.value, b.value));
    let best: { score: number; match: PropertyNameMatch } | undefined;
    for (const term of terms) {
      totalUnits += term.value.length;
      if (term.value.length > limits.termUnits || term.language.length > 64 || totalUnits > limits.totalTermUnits) throw new Error('Property name ranking exceeds its term limits');
      const value = forms(term.value), sharedTokens = intersection(header.tokens, value.tokens), sharedTrigrams = intersection(header.trigrams, value.trigrams);
      if (!header.text || !value.text) continue;
      const tokenScore = Math.floor(90 * sharedTokens / (header.tokens.size + value.tokens.size - sharedTokens));
      const trigramScore = sharedTrigrams >= 2 ? Math.floor(140 * sharedTrigrams / (header.trigrams.size + value.trigrams.size)) : 0;
      const exact = header.text === value.text, score = exact ? 100 : Math.max(tokenScore, trigramScore);
      if (score < limits.minimumScore || best && best.score >= score) continue;
      best = { score, match: { source: term.source, language: term.language, term: { text: term.value.slice(0, limits.previewUnits), truncated: term.value.length > limits.previewUnits },
        kind: exact ? 'exact' : tokenScore >= trigramScore ? 'token-overlap' : 'trigram-overlap', sharedTokens, headerTokens: header.tokens.size, termTokens: value.tokens.size,
        sharedTrigrams, headerTrigrams: header.trigrams.size, termTrigrams: value.trigrams.size } };
    }
    if (best) ranked.push({ propertyIRI: property.iri, lexicalScore: best.score, match: best.match, literalRangeSupported: property.literalRangeSupported
      || supportsLanguageLiteralProperty(property) && (property.ranges[0].value === RDF_LANG_STRING || language !== undefined) });
  }
  ranked.sort((a, b) => b.lexicalScore - a.lexicalScore || compare(a.propertyIRI, b.propertyIRI));
  return { methodVersion: IMPORTED_PROPERTY_RANKING_METHOD, catalogProperties: properties.length, matchedProperties: ranked.length, shortlistComplete: ranked.length <= limits.shortlist, candidates: ranked.slice(0, limits.shortlist) };
}
