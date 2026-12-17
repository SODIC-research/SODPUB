import { useEffect, useRef, useState } from 'react';
import { ApiJsonReadError, type ApiJsonReadFailure } from './apiJsonRead.js';
import { JOB_WORKSPACE_LIMITS as limits, fetchWorkspaceReview, type WorkspaceJob } from './jobWorkspaceClient.js';
import type { ReviewSuggestion } from './review.js';

export { useJobInventory } from './useJobInventory.js';
const noSuggestions: ReviewSuggestion[] = [];

/** Complete review input bound to one selected job/status/access context. Reloading is a read, never review resubmission. */
export function useJobReview(base: string, job: WorkspaceJob | null, headers: Record<string, string>, enabled = true) {
  const [reload, setReload] = useState(0), [snapshot, setSnapshot] = useState<{ key: string; suggestions: ReviewSuggestion[]; error: ApiJsonReadFailure | null } | null>(null);
  const headersKey = JSON.stringify(headers), canLoad = enabled && !!job && ['awaiting_review', 'completed'].includes(job.status);
  const key = JSON.stringify([base, headersKey, job?.jobId, job?.status, enabled, reload]), context = useRef(key); context.current = key;
  useEffect(() => {
    if (!job || !canLoad) { setSnapshot(null); return; }
    const local = new AbortController(), deadline = AbortSignal.timeout(limits.readDeadlineMs), signal = AbortSignal.any([local.signal, deadline]);
    const current = () => !local.signal.aborted && context.current === key;
    setSnapshot(null);
    void fetchWorkspaceReview(base, job, JSON.parse(headersKey), signal).then(suggestions => {
      signal.throwIfAborted(); if (current()) setSnapshot({ key, suggestions, error: null });
    }).catch(error => { if (current()) setSnapshot({ key, suggestions: [], error: deadline.aborted ? 'timeout' : error instanceof ApiJsonReadError ? error.status : 'error' }); });
    return () => local.abort();
  }, [base, headersKey, key, canLoad]);
  const current = canLoad && snapshot?.key === key ? snapshot : null;
  return { suggestions: current?.suggestions ?? noSuggestions, jobId: current && !current.error ? job?.jobId ?? null : null,
    loading: canLoad && !current, error: current?.error ?? null, reload: () => setReload(value => value + 1) };
}
