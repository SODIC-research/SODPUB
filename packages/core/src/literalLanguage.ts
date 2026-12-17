import { normalizeMetadataLanguageTag } from './metadataLanguages.js';

export const LITERAL_LANGUAGE_VERSION = 'sodpub-literal-language-1' as const;
export const RDF_LANG_STRING = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#langString';
export const RDFS_LITERAL = 'http://www.w3.org/2000/01/rdf-schema#Literal';
export const literalLanguageSchema = { type: 'string', minLength: 2, maxLength: 63,
  pattern: '^(?![uU][nN][dD]$)[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$',
  description: 'Explicit fixed language for rdf:langString values, including an explicitly selected language-text representation under a generic rdfs:Literal range. Uses the existing Intl-supported language/script/region/variant subset, without extensions, private-use tags or the CSVW und marker. Canonicalized to lowercase; omission never infers a language.' };
const xsd = 'http://www.w3.org/2001/XMLSchema#';

/** Metadata's supported tag subset, excluding CSVW's und (unspecified) marker. No inference. */
export function normalizeLiteralLanguage(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  const language = normalizeMetadataLanguageTag(value);
  if (!language || language === 'und') throw new Error('Explicit literal language other than und required');
  return language;
}

export function isCanonicalLiteralLanguage(value: unknown): boolean {
  try { return value === normalizeLiteralLanguage(value); } catch { return false; }
}

/** datatype is the CSV/XSD primitive; a language qualifier changes the actual RDF datatype. */
export function literalDatatypeIRI(datatype: string, languageInput?: unknown): string {
  const language = normalizeLiteralLanguage(languageInput);
  if (language && datatype !== 'string') throw new Error('Language qualifiers require string values');
  return language ? RDF_LANG_STRING : xsd + datatype;
}

export const literalLanguageStatus = (range: string | null, language?: string) => range === RDF_LANG_STRING
  ? language ? 'specified' as const : 'required' as const
  : range === RDFS_LITERAL && language ? 'specified' as const : language ? 'range-mismatch' as const : 'not-applied' as const;

/** Additive model capability; retained legacy inspection bytes remain untouched. */
export function supportsLanguageLiteralProperty(property: { ranges: readonly { kind: string; value: string }[]; reasons: readonly string[] }): boolean {
  return property.ranges.length === 1 && property.ranges[0].kind === 'NamedNode' && [RDF_LANG_STRING, RDFS_LITERAL].includes(property.ranges[0].value)
    && property.reasons.every(reason => reason === 'unsupported-or-missing-literal-range');
}
