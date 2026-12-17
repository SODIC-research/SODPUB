import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiJsonReadError, type ApiJsonReadFailure } from './apiJsonRead.js';
import { fetchWorkspaceJob } from './jobInventoryClient.js';
import { JOB_WORKSPACE_LIMITS as limits, type WorkspaceJob } from './jobWorkspaceClient.js';
export function useCurrentJob(base: string, jobId: string | null, headers: Record<string, string>) {
  const headersKey = JSON.stringify(headers), key = JSON.stringify([base, jobId, headersKey]), context = useRef(key); context.current = key;
  const [snapshot, setSnapshot] = useState<{ key: string; job: WorkspaceJob | null; observedAt: string | null; loading: boolean; error: ApiJsonReadFailure | null } | null>(null);
  const control = useRef<{ key: string; refresh: () => Promise<void> } | null>(null);
  useEffect(() => {
    if (!jobId) { setSnapshot(null); return; }
    const lifetime = new AbortController(); let generation = 0, active: AbortController | null = null, queued: Promise<void> | null = null,
      tail = Promise.resolve(), timer: ReturnType<typeof setTimeout> | undefined;
    const current = () => !lifetime.signal.aborted && context.current === key;
    const update = (job?: WorkspaceJob, error: ApiJsonReadFailure | null = null, loading = false) => {
      if (current()) setSnapshot(previous => current() ? { key, job: job ?? (previous?.key === key ? previous.job : null),
        observedAt: job ? new Date().toISOString() : previous?.key === key ? previous.observedAt : null, loading, error } : previous);
    };
    const refresh = (): Promise<void> => {
      if (!current()) return Promise.reject(new ApiJsonReadError('error')); clearTimeout(timer); generation++; active?.abort(); update(undefined, null, true);
      if (queued) return queued;
      const task = tail.catch(() => undefined).then(async () => {
        queued = null; if (!current()) return;
        const selected = generation, local = new AbortController(), deadline = AbortSignal.timeout(limits.readDeadlineMs); active = local;
        try { const job = await fetchWorkspaceJob(base, jobId, JSON.parse(headersKey), AbortSignal.any([lifetime.signal, local.signal, deadline]));
          if (current() && selected === generation) update(job);
        } catch (error) { if (current() && selected === generation) { update(undefined, deadline.aborted ? 'timeout' : error instanceof ApiJsonReadError ? error.status : 'error'); throw error; } }
        finally { if (active === local) active = null; if (current() && selected === generation) timer = setTimeout(() => { void refresh().catch(() => undefined); }, limits.pollMs); }
      });
      queued = task; tail = task.catch(() => undefined); return task;
    };
    const value = { key, refresh }; control.current = value; void refresh().catch(() => undefined);
    return () => { lifetime.abort(); active?.abort(); clearTimeout(timer); if (control.current === value) control.current = null; };
  }, [base, headersKey, key, jobId]);
  const refresh = useCallback(() => !jobId ? Promise.resolve() : control.current?.key === context.current ? control.current.refresh() : Promise.reject(new ApiJsonReadError('error')), [jobId]);
  const current = snapshot?.key === key ? snapshot : null;
  return { job: current?.job ?? null, observedAt: current?.observedAt ?? null, loading: !!jobId && (current?.loading ?? true), error: current?.error ?? null, refresh };
}
