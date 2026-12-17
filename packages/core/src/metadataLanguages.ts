/** Browser-safe, explicit language variants of dataset metadata; never automatic translation. */
export const METADATA_LANGUAGES_VERSION = 'sodpub-metadata-languages-1' as const;
export const METADATA_LANGUAGE_LIMITS = { translations: 12, tag: 63, title: 1000, description: 20000, keywords: 50, keyword: 200, bytes: 64 * 1024 } as const;
export type MetadataTranslation = { language: string; title?: string; description?: string; keywords?: string[] };
export type MetadataLanguageOptions = { metadataLanguage?: string | null; translations?: MetadataTranslation[] };
export type MetadataLanguageForm = { primaryLanguage: string; translations: Array<{ language: string; title: string; description: string; keywords: string }> };
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);

/** Intl-supported language/script/region/variant tags; extensions and private-use tags are outside this policy. */
export function normalizeMetadataLanguageTag(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || value.length > METADATA_LANGUAGE_LIMITS.tag || value !== value.trim() || !/^[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*$/.test(value)) throw new Error('metadataLanguages.invalidTag');
  try {
    const canonical = Intl.getCanonicalLocales(value)[0];
    if (!canonical || new Intl.Locale(canonical).baseName !== canonical) throw new Error();
    return canonical.toLowerCase();
  } catch { throw new Error('metadataLanguages.invalidTag'); }
}

export function normalizeMetadataLanguageOptions(input: { metadataLanguage?: unknown; translations?: unknown }): MetadataLanguageOptions {
  const metadataLanguage = normalizeMetadataLanguageTag(input.metadataLanguage), entries = input.translations ?? [];
  if (!Array.isArray(entries) || entries.length > METADATA_LANGUAGE_LIMITS.translations || input.translations === null) throw new Error('metadataLanguages.invalidTranslations');
  const seen = new Set<string>(metadataLanguage ? [metadataLanguage] : []);
  const translations = entries.map(entry => {
    if (!object(entry) || Object.keys(entry).some(key => !['language', 'title', 'description', 'keywords'].includes(key))) throw new Error('metadataLanguages.invalidTranslations');
    const language = normalizeMetadataLanguageTag(entry.language);
    if (!language) throw new Error('metadataLanguages.invalidTag');
    if (seen.has(language)) throw new Error('metadataLanguages.duplicateLanguage');
    seen.add(language);
    const result: MetadataTranslation = { language };
    for (const [field, maximum] of [['title', METADATA_LANGUAGE_LIMITS.title], ['description', METADATA_LANGUAGE_LIMITS.description]] as const) {
      const value = entry[field];
      if (value !== undefined && (typeof value !== 'string' || value.length > maximum || value !== '' && !value.trim())) throw new Error('metadataLanguages.invalidText');
      if (typeof value === 'string' && value !== '') result[field] = value;
    }
    if (entry.keywords !== undefined) {
      if (!Array.isArray(entry.keywords) || entry.keywords.length > METADATA_LANGUAGE_LIMITS.keywords
        || entry.keywords.some(word => typeof word !== 'string' || !word.trim() || /[\r\n]/.test(word) || word.length > METADATA_LANGUAGE_LIMITS.keyword)) throw new Error('metadataLanguages.invalidKeywords');
      const keywords = [...new Set(entry.keywords.map(word => (word as string).trim()))];
      if (keywords.length) result.keywords = keywords;
    }
    if (!result.title && !result.description && !result.keywords?.length) throw new Error('metadataLanguages.emptyTranslation');
    return result;
  }).sort((a, b) => a.language < b.language ? -1 : a.language > b.language ? 1 : 0);
  const result = { ...(metadataLanguage ? { metadataLanguage } : {}), ...(translations.length ? { translations } : {}) };
  if (new TextEncoder().encode(JSON.stringify(result)).byteLength > METADATA_LANGUAGE_LIMITS.bytes) throw new Error('metadataLanguages.tooLarge');
  return result;
}

export const emptyMetadataLanguageForm = (): MetadataLanguageForm => ({ primaryLanguage: '', translations: [] });
export function metadataLanguagesToForm(input: MetadataLanguageOptions): MetadataLanguageForm {
  return { primaryLanguage: input.metadataLanguage ?? '', translations: (input.translations ?? []).map(entry => ({ language: entry.language,
    title: entry.title ?? '', description: entry.description ?? '', keywords: entry.keywords?.join('\n') ?? '' })) };
}
export function metadataLanguagesFromForm(form: MetadataLanguageForm): MetadataLanguageOptions {
  return normalizeMetadataLanguageOptions({ metadataLanguage: form.primaryLanguage,
    translations: form.translations.map(entry => ({ language: entry.language, title: entry.title, description: entry.description,
      keywords: entry.keywords.split(/\r?\n/).map(value => value.trim()).filter(Boolean) })) });
}
/** Structural recovery check deliberately preserves incomplete/invalid language selections and text. */
export function isMetadataLanguageForm(value: unknown): value is MetadataLanguageForm {
  const text = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
  return object(value) && Object.keys(value).length === 2 && text(value.primaryLanguage, METADATA_LANGUAGE_LIMITS.tag)
    && Array.isArray(value.translations) && value.translations.length <= METADATA_LANGUAGE_LIMITS.translations
    && value.translations.every(entry => object(entry) && Object.keys(entry).length === 4
      && text(entry.language, METADATA_LANGUAGE_LIMITS.tag) && text(entry.title, METADATA_LANGUAGE_LIMITS.title)
      && text(entry.description, METADATA_LANGUAGE_LIMITS.description) && text(entry.keywords, METADATA_LANGUAGE_LIMITS.keywords * (METADATA_LANGUAGE_LIMITS.keyword + 2)));
}

export function metadataLanguageObservation(input: MetadataLanguageOptions) {
  const normalized = normalizeMetadataLanguageOptions(input);
  return normalized.metadataLanguage || normalized.translations?.length ? { methodVersion: METADATA_LANGUAGES_VERSION,
    primaryLanguage: normalized.metadataLanguage ?? null, translationLanguages: normalized.translations?.map(entry => entry.language) ?? [] } : undefined;
}
