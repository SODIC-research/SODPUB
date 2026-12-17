import { useEffect, useState } from "react";
import { useAuthenticatedIdentity } from './authentication.js';
import { requiresIndividualReview } from "../../../packages/core/src/reviewPolicy.js";
import { initialReviewDrafts, type ReviewDraft, type ReviewDrafts, type ReviewSuggestion } from "./review.js";

const validDrafts = (value: unknown, suggestions: ReviewSuggestion[]): value is ReviewDrafts => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entries = Object.entries(value);
  return entries.length === suggestions.length && suggestions.every(s => Object.hasOwn(value, s.id)) && entries.every(([, d]) =>
    d && typeof d === "object" && !Array.isArray(d) && [true, false, null].includes(d.accepted)
    && typeof d.newValue === "string" && typeof d.rationale === "string");
};

/** Tab-local recovery only: a recovered draft is never submitted automatically. */
export function useReviewDraft(apiBase: string, jobId: string | undefined, status: string | undefined,
  suggestions: ReviewSuggestion[], loading: boolean, error: string | null) {
  const principal = useAuthenticatedIdentity();
  const key = `sodpub-review-draft-v1:${JSON.stringify([apiBase, jobId, ...(principal ? [principal.principalId] : [])])}`;
  const version = JSON.stringify(suggestions);
  const [drafts, setDrafts] = useState<ReviewDrafts>({});
  const [recovery, setRecovery] = useState<ReviewDrafts | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [incompatible, setIncompatible] = useState(false);
  const [readyVersion, setReadyVersion] = useState<string | null>(null);
  const identity = JSON.stringify([key, version, status]);

  useEffect(() => {
    if (!jobId) return;
    if (status === "completed") {
      try { sessionStorage.removeItem(key); } catch { setStorageError(true); }
    }
    if (loading || error) return;
    setDrafts(initialReviewDrafts(suggestions));
    setRecovery(null); setIncompatible(false); setReadyVersion(identity);
    if (status !== "awaiting_review") return;
    try {
      const raw = sessionStorage.getItem(key);
      if (!raw) return;
      let saved;
      try { saved = JSON.parse(raw); } catch { setIncompatible(true); return; }
      if (saved?.schemaVersion !== 1 || saved.version !== version || !validDrafts(saved.drafts, suggestions)) {
        setIncompatible(true); return;
      }
      setRecovery(saved.drafts);
    } catch { setStorageError(true); }
  }, [identity, loading, error]);

  const save = (next: ReviewDrafts) => {
    if (readyVersion !== identity || loading || error || status !== "awaiting_review") return;
    setDrafts(next); setRecovery(null); setIncompatible(false);
    try {
      sessionStorage.setItem(key, JSON.stringify({ schemaVersion: 1, version, drafts: next }));
      setStorageError(false);
    } catch { setStorageError(true); }
  };
  return {
    drafts, recovery: Boolean(recovery), incompatible, storageError,
    validateServer: (value: unknown): value is ReviewDrafts => validDrafts(value, suggestions),
    restoreServer: (value: ReviewDrafts) => {
      if (readyVersion !== identity || loading || error || status !== 'awaiting_review' || !validDrafts(value, suggestions)) return false;
      save(value); return true;
    },
    loading: Boolean(jobId) && (loading || readyVersion !== identity),
    change: (id: string, patch: Partial<ReviewDraft>) => save({ ...drafts, [id]: { ...drafts[id], ...patch } }),
    setAll: (accepted: boolean) => save(Object.fromEntries(suggestions.map(s => [s.id, {
      ...(drafts[s.id] ?? { newValue: s.newValue, rationale: "" }),
      accepted: accepted && requiresIndividualReview(s) ? drafts[s.id]?.accepted ?? null : accepted
    }]))),
    restore: () => { if (recovery) { setDrafts(recovery); setRecovery(null); } },
    discard: () => {
      setDrafts(initialReviewDrafts(suggestions)); setRecovery(null); setIncompatible(false);
      try { sessionStorage.removeItem(key); setStorageError(false); } catch { setStorageError(true); }
    }
  };
}
