import { ApiJsonReadError as InsightReadError, fetchApiJson } from '../apiJsonRead.js';
export { ApiJsonReadError as InsightReadError } from '../apiJsonRead.js';
export const INSIGHT_READ_LIMITS = { active: 3, queued: 16, responseBytes: 8 * 1024 * 1024, deadlineMs: 45_000 } as const;
export type InsightReadFailure = import('../apiJsonRead.js').ApiJsonReadFailure;
export type InsightResourceState<T = unknown> = { data: T | null; status: 'idle' | 'queued' | 'loading' | 'ready' | InsightReadFailure; observedAt: string | null };
type Waiting = { signal: AbortSignal; abort: () => void; resolve: (release: () => void) => void; reject: (error: unknown) => void };

/** One bounded FIFO for this workbench's generic reads, across view/job/access changes. Other panels have their own clients. */
export class InsightReadPool {
  private active = 0;
  private waiting: Waiting[] = [];
  private token() {
    this.active++; let released = false;
    return () => { if (released) return; released = true; this.active--; this.pump(); };
  }
  private pump() {
    while (this.active < INSIGHT_READ_LIMITS.active && this.waiting.length) {
      const next = this.waiting.shift()!; next.signal.removeEventListener('abort', next.abort);
      if (next.signal.aborted) next.reject(new InsightReadError('error')); else next.resolve(this.token());
    }
  }
  private acquire(signal: AbortSignal): Promise<() => void> {
    if (signal.aborted) return Promise.reject(new InsightReadError('error'));
    if (!this.waiting.length && this.active < INSIGHT_READ_LIMITS.active) return Promise.resolve(this.token());
    if (this.waiting.length >= INSIGHT_READ_LIMITS.queued) return Promise.reject(new InsightReadError('busy'));
    return new Promise((resolve, reject) => {
      const entry: Waiting = { signal, resolve, reject, abort: () => {
        const i = this.waiting.indexOf(entry); if (i < 0) return;
        this.waiting.splice(i, 1); signal.removeEventListener('abort', entry.abort); reject(new InsightReadError('error')); this.pump();
      } };
      this.waiting.push(entry); signal.addEventListener('abort', entry.abort, { once: true });
      if (signal.aborted) entry.abort();
    });
  }
  async run<T>(signal: AbortSignal, task: () => Promise<T>, admitted: () => void): Promise<T> {
    const release = await this.acquire(signal);
    try { signal.throwIfAborted(); admitted(); return await task(); } finally { release(); }
  }
}

/** Successful JSON transport only, not business-schema validation, approval or a retained evidence receipt. */
export async function readInsightJson<T>(url: string, headers: Record<string, string>, signal: AbortSignal): Promise<T> {
  return fetchApiJson<T>(url, headers, signal, INSIGHT_READ_LIMITS.responseBytes);
}
