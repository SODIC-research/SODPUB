// Compatibility export; authoritative text definitions live in the language catalogs.
import { semanticMappingTranslations as de } from '../locales/de.js';
import { semanticMappingTranslations as en } from '../locales/en.js';
import type { LocaleCatalog } from '../locales/types.js';
export const semanticMappingTranslations = (locale: 'de' | 'en'): LocaleCatalog['semanticMappingTranslations'] => ({ ...(locale === 'de' ? de : en) });
