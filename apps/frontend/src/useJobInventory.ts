import { useCallback, useEffect, useRef, useState } from 'react';
import { JOB_INVENTORY_LIMITS, isJobInventoryQuery, type JobInventoryQuery, type JobInventoryPage, type JobInventoryFilter } from '../../../packages/core/src/jobInventoryProtocol.js';
import { ApiJsonReadError, type ApiJsonReadFailure } from './apiJsonRead.js';
import { readJobInventory, JobInventoryReadError } from './jobInventoryClient.js';
import type { WorkspaceJob } from './jobWorkspaceClient.js';

type Failure = ApiJsonReadFailure | 'changed' | 'unsupported';
type Inventory = { key: string; page: JobInventoryPage | null; query: JobInventoryQuery; loading: boolean; confirmed: boolean; error: Failure | null; previous: boolean };
type Control = { key: string; refresh: (force?: boolean, clear?: boolean) => Promise<void>; restart: () => Promise<void>;
  search: (text: string, status: JobInventoryFilter) => Promise<void>; next: () => Promise<void>; previous: () => Promise<void> };
const initialQuery: JobInventoryQuery = { text: '', status: 'all', limit: JOB_INVENTORY_LIMITS.pageSize };
export function useJobInventory(base: string, headers: Record<string, string>, initialStatus: JobInventoryFilter = 'all') {
  const initial = { ...initialQuery, status: initialStatus };
  const headersKey = JSON.stringify(headers), key = JSON.stringify([base, headersKey, initialStatus]), context = useRef(key); context.current = key;
  const control = useRef<Control | null>(null), [snapshot, setSnapshot] = useState<Inventory | null>(null);
  useEffect(() => {
    const lifetime = new AbortController(); let generation = 0, timer: ReturnType<typeof setTimeout> | undefined;
    let active: AbortController | null = null, tail: Promise<void> = Promise.resolve(), queued: Promise<void> | null = null, forceNeeded = false;
    let query = initial, cursor: string | null = null, offset = 0, revision: string | null = null, page: JobInventoryPage | null = null, confirmed = false;
    let history: { cursor: string | null; offset: number; revision: string | null }[] = [];
    const current = () => !lifetime.signal.aborted && context.current === key;
    const update = (change: (previous: Inventory) => Inventory) => {
      if (current()) setSnapshot(previous => current() ? change(previous?.key === key ? previous : { key, page: null, query, loading: false, confirmed: false, error: null, previous: false }) : previous);
    };
    const refresh = (force = false, clear = false): Promise<void> => {
      if (!current()) return Promise.reject(new ApiJsonReadError('error'));
      clearTimeout(timer); generation++; active?.abort(); forceNeeded ||= force; confirmed = false;
      update(previous => ({ ...previous, query, ...(clear ? { page: null } : {}), loading: true, confirmed: false, error: null, previous: history.length > 0 }));
      if (queued) return queued;
      const task = tail.catch(() => undefined).then(async () => {
        queued = null; if (!current()) return;
        const selected = generation, local = new AbortController(), deadline = AbortSignal.timeout(JOB_INVENTORY_LIMITS.readMs + 5000);
        active = local; const signal = AbortSignal.any([lifetime.signal, local.signal, deadline]); let changed = false;
        try {
          const result = await readJobInventory(base, query, cursor, offset, revision, forceNeeded, JSON.parse(headersKey), signal); signal.throwIfAborted();
          if (current() && selected === generation) { forceNeeded = false; confirmed = true; page = result; update(() => ({ key, page: result, query, loading: false, confirmed: true, error: null, previous: history.length > 0 })); }
        } catch (error) {
          if (!current() || selected !== generation) return;
          const failure: Failure = deadline.aborted ? 'timeout' : error instanceof JobInventoryReadError ? error.reason : error instanceof ApiJsonReadError ? error.status : 'error'; changed = failure === 'changed';
          update(previous => ({ ...previous, loading: false, confirmed: false, error: failure })); throw error;
        } finally {
          if (active === local) active = null;
          if (current() && selected === generation && !changed) timer = setTimeout(() => { void refresh().catch(() => undefined); }, 8000);
        }
      });
      queued = task; tail = task.catch(() => undefined); return task;
    };
    const restart = () => { cursor = null; offset = 0; revision = null; history = []; return refresh(true, true); };
    const value: Control = { key, refresh, restart,
      search: (text, status) => { const next = { text: text.trim(), status, limit: JOB_INVENTORY_LIMITS.pageSize }; if (!isJobInventoryQuery(next)) return Promise.reject(new ApiJsonReadError('error')); query = next; return restart(); },
      next: () => { if (!confirmed || !page?.nextCursor) return Promise.resolve(); history.push({ cursor, offset, revision }); cursor = page.nextCursor; offset = page.offset + page.items.length; revision = page.revision; return refresh(false, true); },
      previous: () => { const previous = history.pop(); if (!previous) return Promise.resolve(); ({ cursor, offset, revision } = previous); return refresh(false, true); }
    };
    control.current = value; void refresh().catch(() => undefined);
    return () => { lifetime.abort(); active?.abort(); clearTimeout(timer); if (control.current === value) control.current = null; };
  }, [base, headersKey, key, initialStatus]);
  const dispatch = useCallback((action: (value: Control) => Promise<void>) => control.current?.key === context.current ? action(control.current) : Promise.reject(new ApiJsonReadError('error')), []);
  const refresh = useCallback(() => dispatch(v => v.refresh(true)), [dispatch]);
  const restart = useCallback(() => dispatch(v => v.restart()), [dispatch]);
  const accept = useCallback((_job: WorkspaceJob) => dispatch(v => v.restart()), [dispatch]);
  const search = useCallback((text: string, status: JobInventoryFilter) => dispatch(v => v.search(text, status)), [dispatch]);
  const next = useCallback(() => dispatch(v => v.next()), [dispatch]), previous = useCallback(() => dispatch(v => v.previous()), [dispatch]);
  const current = snapshot?.key === key ? snapshot : null;
  return { page: current?.page ?? null, query: current?.query ?? initial, loading: current?.loading ?? true, confirmed: current?.confirmed ?? false,
    error: current?.error ?? null, hasPrevious: current?.previous ?? false, refresh, restart, accept, search, next, previous };
}
