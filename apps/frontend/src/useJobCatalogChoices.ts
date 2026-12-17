import { useEffect, useRef, useState } from 'react';
import { JOB_INVENTORY_LIMITS, type JobInventorySummary } from '../../../packages/core/src/jobInventoryProtocol.js';
import { readJobInventory, JobInventoryReadError } from './jobInventoryClient.js';
import { ApiJsonReadError } from './apiJsonRead.js';
type Choice = JobInventorySummary & { jobId: string };
/** Optional global tools need a complete set of labels, never a page silently presented as every job. */
export function useJobCatalogChoices(base: string, headers: Record<string, string>, enabled: boolean) {
  const [reload, setReload] = useState(0), headersKey = JSON.stringify(headers), key = JSON.stringify([base, headersKey, enabled, reload]);
  const context = useRef(key); context.current = key;
  const [snapshot, setSnapshot] = useState<{ key: string; jobs: Choice[]; indexedAt: string | null; error: string | null; unavailable: number } | null>(null);
  useEffect(() => {
    if (!enabled) { setSnapshot(null); return; }
    const local = new AbortController(), signal = AbortSignal.any([local.signal, AbortSignal.timeout(300000)]);
    const current = () => !local.signal.aborted && context.current === key;
    setSnapshot(null);
    void (async () => {
      const jobs: Choice[] = [], seen = new Set<string>(); let cursor: string | null = null, revision: string | null = null, offset = 0,
        total = 0, bytes = 0, indexedAt: string | null = null, unavailable = 0;
      do {
        const page = await readJobInventory(base, { text: '', status: 'all', limit: JOB_INVENTORY_LIMITS.maximumPageSize }, cursor, offset, revision, reload > 0 && offset === 0, JSON.parse(headersKey), signal);
        signal.throwIfAborted(); bytes += new TextEncoder().encode(JSON.stringify(page)).byteLength;
        if (bytes > 64 * 1024 * 1024 || page.totalJobs > JOB_INVENTORY_LIMITS.rootEntries || offset > 0 && (page.totalJobs !== total || page.unavailableJobs !== unavailable)) throw new ApiJsonReadError('too-large');
        revision = page.revision; indexedAt ??= page.indexedAt; total = page.totalJobs; unavailable = page.unavailableJobs;
        for (const row of page.items) { if (seen.has(row.jobId)) throw new ApiJsonReadError('error'); seen.add(row.jobId); if (row.job) jobs.push({ jobId: row.jobId, ...row.job }); }
        offset += page.items.length; cursor = page.nextCursor;
      } while (cursor);
      if (seen.size !== total || jobs.length + unavailable !== total) throw new ApiJsonReadError('error');
      if (current()) setSnapshot({ key, jobs, indexedAt, unavailable, error: null });
    })().catch(error => { if (current()) setSnapshot({ key, jobs: [], indexedAt: null, unavailable: 0,
      error: signal.aborted ? 'timeout' : error instanceof JobInventoryReadError ? error.reason : error instanceof ApiJsonReadError ? error.status : 'error' }); });
    return () => local.abort();
  }, [base, headersKey, enabled, reload, key]);
  const current = snapshot?.key === key ? snapshot : null;
  return { jobs: current?.jobs ?? [], indexedAt: current?.indexedAt ?? null, unavailable: current?.unavailable ?? 0,
    loading: enabled && !current, error: current?.error ?? null, confirmed: !!current && !current.error, refresh: () => setReload(n => n + 1) };
}
