import { useCallback, useEffect, useRef, useState } from 'react';
import { loadLocale, type Locale } from './i18n.js';

/** Commit only the latest requested, successfully loaded language; preserve the mounted application. */
export function useLocale(initialLocale: Locale) {
  const [locale, commitLocale] = useState(initialLocale);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const mounted = useRef(true), generation = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; generation.current++; };
  }, []);

  const setLocale = useCallback((requested: Locale) => {
    if (!mounted.current) return;
    const current = ++generation.current;
    setError(false);
    if (requested === locale) {
      // A prior successful selection may already be queued before React renders its new value.
      commitLocale(requested); setLoading(false); return;
    }
    setLoading(true);
    void loadLocale(requested).then(() => {
      if (mounted.current && generation.current === current) {
        commitLocale(requested); setLoading(false);
      }
    }, () => {
      if (mounted.current && generation.current === current) {
        setLoading(false); setError(true);
      }
    });
  }, [locale]);

  return { locale, setLocale, loading, error };
}

export type LocaleControl = ReturnType<typeof useLocale>;
