import { useEffect, useState, type ReactNode } from 'react';
import { loadLocale, type Locale } from './i18n.js';
import { useLocale, type LocaleControl } from './useLocale.js';

type Props = { children: (language: LocaleControl) => ReactNode };

// Public language preference survives authentication-gate remounts; account/job state stays below it.
function LoadedLocale({ initialLocale, children }: Props & { initialLocale: Locale }) {
  const language = useLocale(initialLocale);
  return children(language);
}

function preferredLocale(): Locale {
  try {
    const stored = window.localStorage.getItem('sodpub-language') ?? window.localStorage.getItem('sodpub-locale');
    return stored === 'en' ? 'en' : 'de';
  } catch { return 'de'; }
}

/** Mount authentication/application only after their selected public text catalog is available. */
export default function LocaleBootstrap({ children }: Props) {
  const [locale] = useState(preferredLocale);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => {
    let current = true;
    void loadLocale(locale).then(() => { if (current) setState('ready'); }, () => { if (current) setState('failed'); });
    return () => { current = false; };
  }, [locale]);

  if (state === 'ready') return <LoadedLocale initialLocale={locale}>{children}</LoadedLocale>;
  return <main className="appShell"><section className="glassPanel">
    <h1>SODPUB</h1>
    {state === 'loading' ? <p role="status">SODPUB wird geladen … / Loading SODPUB …</p> : <>
      <p role="alert">Die Sprache konnte nicht geladen werden. / The language could not be loaded.</p>
      <button type="button" className="secondaryAction" onClick={() => window.location.reload()}>Neu laden / Reload</button>
    </>}
  </section></main>;
}
