import { useEffect, useRef, useState } from 'react';
import { INSIGHT_READ_LIMITS, InsightReadError, readInsightJson, type InsightReadPool, type InsightResourceState } from './insightResources.js';

/** No cross-context cache: stale results disappear during render, and obsolete network/body work is aborted on cleanup. */
export function useInsightResource<T>(pool: InsightReadPool, url: string | null, headers: Record<string, string>, revision?: string): InsightResourceState<T> {
  const headersKey = JSON.stringify(headers), key = JSON.stringify([url, headersKey, revision]);
  const context = useRef(key); context.current = key;
  const [remote, setRemote] = useState<{ key: string; state: InsightResourceState<T> } | null>(null);
  useEffect(() => {
    if (!url) { setRemote(null); return; }
    const local = new AbortController(), deadline = AbortSignal.timeout(INSIGHT_READ_LIMITS.deadlineMs), signal = AbortSignal.any([local.signal, deadline]);
    const current = () => !local.signal.aborted && context.current === key;
    const store = (state: InsightResourceState<T>) => { if (current()) setRemote({ key, state }); };
    store({ data: null, status: 'queued', observedAt: null });
    void pool.run(signal, () => readInsightJson<T>(url, JSON.parse(headersKey), signal), () => store({ data: null, status: 'loading', observedAt: null }))
      .then(data => { signal.throwIfAborted(); store({ data, status: 'ready', observedAt: new Date().toISOString() }); })
      .catch(error => store({ data: null, status: deadline.aborted ? 'timeout' : error instanceof InsightReadError ? error.status : 'error', observedAt: null }));
    return () => local.abort();
  }, [pool, url, key, headersKey]);
  if (!url) return { data: null, status: 'idle', observedAt: null };
  return remote?.key === key ? remote.state : { data: null, status: 'queued', observedAt: null };
}
