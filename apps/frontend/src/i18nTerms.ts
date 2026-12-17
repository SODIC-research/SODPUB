import { DATA_THEMES, type DataThemeCode } from '../../../packages/core/src/dataThemes.js';
import { SEMANTIC_TERMS, type SemanticTermId } from '../../../packages/core/src/semanticMapping.js';
type Locale = 'de' | 'en';

export const themeTranslations = (locale: Locale) => Object.fromEntries(DATA_THEMES.map((theme) => [`publication.theme.${theme.code}`, theme[locale]])) as Record<`publication.theme.${DataThemeCode}`, string>;

export const semanticTermTranslations = (locale: Locale) => ({
  ...Object.fromEntries(SEMANTIC_TERMS.map((term) => [`mapping.term.${term.id}`, term[locale]])) as Record<`mapping.term.${SemanticTermId}`, string>,
  ...Object.fromEntries(SEMANTIC_TERMS.map((term) => [`mapping.context.${term.id}`, term.context[locale]])) as Record<`mapping.context.${SemanticTermId}`, string>
});
