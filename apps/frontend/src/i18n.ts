import type { LocaleCatalog, TranslationKey } from './locales/types.js';
export type { TranslationKey } from './locales/types.js';
export type Locale = 'de' | 'en';
export type TFunction = (key: TranslationKey) => string;

const catalogs: Partial<Record<Locale, LocaleCatalog>> = {};
const pending: Partial<Record<Locale, Promise<LocaleCatalog>>> = {};

/** Public text only. Concurrent requests share one import; failure never changes the current UI language. */
export async function loadLocale(locale: Locale): Promise<void> {
  if (locale !== 'de' && locale !== 'en') throw new Error('Unknown UI language');
  if (catalogs[locale]) return;
  const loading = pending[locale] ??= (locale === 'de' ? import('./locales/de.js') : import('./locales/en.js'))
    .then(catalog => { catalogs[locale] = catalog; return catalog; });
  try { await loading; }
  finally { if (pending[locale] === loading) delete pending[locale]; }
}

function loaded(locale: Locale): LocaleCatalog {
  const catalog = catalogs[locale];
  if (!catalog) throw new Error('Load the UI language before requesting its text');
  return catalog;
}

export const localeText = <Group extends keyof LocaleCatalog>(locale: Locale, group: Group): LocaleCatalog[Group] => loaded(locale)[group];

/** Synchronous text access remains available after explicit loading, including named legacy entry points. */
export const translations = {
  get de() { return loaded('de').messages; },
  get en() { return loaded('en').messages; }
};

export const nextLocale = (locale: Locale): Locale => locale === 'de' ? 'en' : 'de';
export const createTranslator = (locale: Locale): TFunction => {
  const dictionary = loaded(locale).messages;
  return key => dictionary[key] ?? catalogs.de?.messages[key];
};

export const localeFlags: Record<Locale, string> = {
  de: "🇩🇪",
  en: "🇬🇧"
};
