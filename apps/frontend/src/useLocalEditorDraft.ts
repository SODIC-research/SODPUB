import { useEffect, useRef, useState } from 'react';
import { useAuthenticatedIdentity } from './authentication.js';

/** Recovery copies are bound to the server revision, never to an approval. */
export function useLocalEditorDraft<T>(kind: string, jobBase: string, revision: string | undefined,
  validate: (value: unknown) => value is T) {
  const principal = useAuthenticatedIdentity();
  const key = `sodpub-editor-draft-v1:${JSON.stringify([kind, jobBase, ...(principal ? [principal.principalId] : [])])}`;
  const validator = useRef(validate); validator.current = validate;
  const [copy, setCopy] = useState<T | null>(null);
  const [incompatible, setIncompatible] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [loaded, setLoaded] = useState<string | null>(null);
  const identity = JSON.stringify([key, revision]);
  useEffect(() => {
    setCopy(null); setIncompatible(false);
    if (!revision) return;
    setLoaded(identity);
    try {
      const raw = sessionStorage.getItem(key);
      if (!raw) return;
      let saved;
      try { saved = JSON.parse(raw); } catch { setIncompatible(true); return; }
      if (saved?.schemaVersion !== 1 || saved.revision !== revision || !validator.current(saved.data)) {
        setIncompatible(true); return;
      }
      setCopy(saved.data);
    } catch { setStorageError(true); }
  }, [identity]);
  const clear = () => {
    setCopy(null); setIncompatible(false);
    try { sessionStorage.removeItem(key); setStorageError(false); } catch { setStorageError(true); }
  };
  return {
    copy, incompatible, storageError, ready: Boolean(revision) && loaded === identity,
    blocked: Boolean(copy) || incompatible || loaded !== identity,
    save: (data: T) => {
      if (!revision || loaded !== identity) return;
      try { sessionStorage.setItem(key, JSON.stringify({ schemaVersion: 1, revision, data })); setStorageError(false); }
      catch { setStorageError(true); }
    },
    take: () => { const result = copy; setCopy(null); return result; },
    adopt: (data: T) => {
      if (!revision || loaded !== identity || !validator.current(data)) return false;
      setCopy(null); setIncompatible(false);
      try { sessionStorage.setItem(key, JSON.stringify({ schemaVersion: 1, revision, data })); setStorageError(false); }
      catch { setStorageError(true); }
      return true;
    },
    clear
  };
}
