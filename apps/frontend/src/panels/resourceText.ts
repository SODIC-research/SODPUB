// Compatibility export; authoritative text definitions live in the language catalogs.
import { resourceText as de } from '../locales/de.js';
import { resourceText as en } from '../locales/en.js';
import type { LocaleCatalog } from '../locales/types.js';
export const resourceText: { de: LocaleCatalog['resourceText']; en: LocaleCatalog['resourceText'] } = { de, en };
