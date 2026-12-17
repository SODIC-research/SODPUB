import { lstat, opendir } from 'node:fs/promises';
import path from 'node:path';
import { readCheckpointBytes, INITIAL_EXECUTION_MONITOR_LIMITS as limits, executionMonitorUuid, executionMatchesFilter, executionNeedsAttention, executionAwaitsReview,
  INITIAL_EXECUTION_FILTERS, isJobManifest, type InitialExecutionRow, type InitialExecutionPage, type InitialExecutionPhase, type SodpubJobManifest, type ZeebePipelineStep } from '@sodpub/core';

type ExecutionInput = { jobId: string; operation: 'prepare' | 'complete'; phase: string; attempt: number; implementation: string; updatedAt: string;
  progress?: { step: string; status: 'started' | 'completed' | 'failed'; timestamp: string };
  zeebe?: { protocol: 'sodpub-zeebe-1' | 'sodpub-zeebe-2'; activeTask?: ZeebePipelineStep; tasks?: Partial<Record<ZeebePipelineStep, { receiptSha256?: string }>> } };
type Execution = Pick<InitialExecutionRow, 'jobId' | 'managed' | 'phase' | 'operation' | 'engine' | 'protocol' | 'attempt' | 'progress' | 'task' | 'updatedAt' | 'journalObservedAt'> & { implementation: string };
type Retained = { title: InitialExecutionRow['title']; fileName: InitialExecutionRow['fileName']; createdAt: string | null; manifestStatus: string | null; manifestUpdatedAt: string | null;
  manifestIssue: InitialExecutionRow['issue']; journalIssue: boolean; missing: boolean; execution: Execution | null };
export class InitialExecutionMonitorError extends Error { constructor(message: string, readonly status: number) { super(message); } }
const time = (value: unknown): value is string => typeof value === 'string' && Number.isFinite(Date.parse(value));
const preview = (value: string) => ({ text: value.slice(0, limits.previewUnits), truncated: value.length > limits.previewUnits });

/** Read-only owner projection. It does not authorize mutations or independently rehash job artifacts. */
export function createInitialExecutionMonitor(deps: {
  dataDir: string; safeJobRoot: (jobId: string) => Promise<string>; implementation: () => string;
  runtime: () => { accepting: boolean; activeJobId: string | undefined; queue: string[]; tickets: Set<string> };
  storageIssue: (jobId: string) => boolean;
}) {
  const entries = new Map<string, Retained>(); let inventoryReady = false, inventoryError = false, inventoryObservedAt = new Date().toISOString();
  const entry = (jobId: string) => {
    if (!executionMonitorUuid(jobId)) return undefined;
    let value = entries.get(jobId);
    if (!value) {
      if (entries.size >= limits.jobs) { inventoryError = true; return undefined; }
      value = { title: null, fileName: null, createdAt: null, manifestStatus: null, manifestUpdatedAt: null, manifestIssue: 'manifest-unavailable', journalIssue: true, missing: false, execution: null };
      entries.set(jobId, value); inventoryObservedAt = new Date().toISOString();
    }
    return value;
  };
  const recordManifest = (manifest: SodpubJobManifest) => {
    const value = entry(manifest.jobId); if (!value) return;
    if (!isJobManifest(manifest)) {
      value.manifestIssue = 'manifest-unavailable'; return;
    }
    value.title = preview(manifest.title); value.fileName = preview(manifest.originalFileName); value.createdAt = manifest.createdAt;
    value.manifestStatus = manifest.status; value.manifestUpdatedAt = time(manifest.updatedAt) ? manifest.updatedAt : null; value.manifestIssue = 'none';
  };
  const recordExecution = (state: ExecutionInput) => {
    const value = entry(state.jobId); if (!value) return;
    const progress = state.progress && state.progress.step.length <= limits.progressUnits ? { step: state.progress.step, status: state.progress.status, timestamp: state.progress.timestamp } : null;
    value.execution = { jobId: state.jobId, managed: true, phase: state.phase as InitialExecutionPhase, operation: state.operation,
      engine: state.zeebe ? 'zeebe' : 'local', protocol: state.zeebe?.protocol ?? null, attempt: state.attempt, progress,
      task: state.zeebe?.protocol === 'sodpub-zeebe-2' && state.zeebe.activeTask ? { name: state.zeebe.activeTask, resultReady: Boolean(state.zeebe.tasks?.[state.zeebe.activeTask]?.receiptSha256) } : null,
      updatedAt: state.updatedAt, journalObservedAt: new Date().toISOString(), implementation: state.implementation };
    value.missing = false; value.journalIssue = Boolean(state.progress && !progress);
  };
  const recordJournalFailure = (jobId: string, missing: boolean) => {
    const value = entries.get(jobId); if (!value) return;
    if (missing && !value.execution) { value.missing = true; value.journalIssue = false; }
    else value.journalIssue = true; // A previously observed managed journal cannot become a successful legacy observation.
  };
  const jobNames = async () => {
    const names: string[] = [], directory = await opendir(deps.dataDir);
    for await (const item of directory) {
      if (!executionMonitorUuid(item.name.toLowerCase())) continue;
      if (names.length >= limits.jobs) throw new InitialExecutionMonitorError('Execution inventory exceeds the monitor limit.', 503);
      names.push(item.name);
    }
    return names.sort();
  };
  const discover = async () => {
    try {
      const names = await jobNames(), seen = new Set<string>();
      for (const name of names) {
        const jobId = name.toLowerCase(), value = entry(jobId); if (!value) throw new Error();
        if (seen.has(jobId)) throw new Error('Ambiguous job namespace'); seen.add(jobId);
        const stat = await lstat(path.join(deps.dataDir, name));
        if (name !== jobId || !stat.isDirectory() || stat.isSymbolicLink()) { value.manifestIssue = 'unsafe-storage'; continue; }
        try {
          const root = await deps.safeJobRoot(jobId);
          const manifest = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readCheckpointBytes(path.join(root, 'manifest.json'), limits.manifestBytes))) as SodpubJobManifest;
          if (!manifest || manifest.jobId !== jobId) throw new Error(); recordManifest(manifest);
        } catch { value.manifestIssue = 'manifest-unavailable'; }
      }
      if (JSON.stringify(names) !== JSON.stringify(await jobNames())) throw new Error('Job namespace changed during discovery');
      inventoryReady = true; inventoryObservedAt = new Date().toISOString();
    } catch { inventoryError = true; }
  };
  const row = (jobId: string, value: Retained, runtime: ReturnType<typeof deps.runtime>): InitialExecutionRow => {
    const saved = value.execution;
    const issue = value.manifestIssue !== 'none' ? value.manifestIssue : value.journalIssue || deps.storageIssue(jobId) ? 'execution-unavailable' : 'none';
    const base = saved ? { ...saved } : { jobId, managed: value.missing ? false : null, phase: value.missing ? 'legacy' as const : 'unknown' as const,
      engine: value.missing ? 'legacy' as const : 'unknown' as const, operation: null, protocol: null, attempt: null, progress: null, task: null, updatedAt: value.manifestUpdatedAt, journalObservedAt: null };
    const { implementation: _implementation, ...publicSaved } = base as typeof base & { implementation?: string };
    const position = runtime.queue.indexOf(jobId);
    return { ...publicSaved, title: value.title, fileName: value.fileName, createdAt: value.createdAt, manifestStatus: value.manifestStatus, issue,
      active: Boolean(saved && runtime.activeJobId === jobId), queuePosition: position < 0 ? null : position + 1,
      waitingForBroker: Boolean(saved?.phase === 'queued' && saved.engine === 'zeebe' && !runtime.tickets.has(jobId)), implementationCurrent: saved ? saved.implementation === deps.implementation() : null };
  };
  const list = (input: { filter?: unknown; before?: unknown; jobId?: unknown }): InitialExecutionPage => {
    if (!inventoryReady || inventoryError) throw new InitialExecutionMonitorError('Complete initial-execution inventory is unavailable; no partial page is returned.', 503);
    const filter = input.filter ?? 'all';
    if (typeof filter !== 'string' || !(INITIAL_EXECUTION_FILTERS as readonly string[]).includes(filter)
      || input.before !== undefined && !executionMonitorUuid(input.before) || input.jobId !== undefined && !executionMonitorUuid(input.jobId)) throw new InitialExecutionMonitorError('Invalid execution filter, job UUID or cursor.', 400);
    const runtime = deps.runtime(), selected = [...entries].filter(([jobId]) => !input.jobId || input.jobId === jobId).map(([jobId, value]) => row(jobId, value, runtime));
    selected.sort((a, b) => {
      if (a.createdAt === null && b.createdAt !== null) return -1;
      if (b.createdAt === null && a.createdAt !== null) return 1;
      const difference = a.createdAt && b.createdAt ? Date.parse(b.createdAt) - Date.parse(a.createdAt) : 0;
      return difference || (a.jobId < b.jobId ? -1 : a.jobId > b.jobId ? 1 : 0);
    });
    const counts = { processing: 0, awaitingReview: 0, paused: 0, failed: 0, attention: 0, unavailable: 0, legacy: 0, implementationChanged: 0 };
    for (const value of selected) {
      if (['queued', 'executing'].includes(value.phase)) counts.processing++;
      if (executionAwaitsReview(value)) counts.awaitingReview++;
      if (value.phase === 'paused') counts.paused++;
      if (value.phase === 'failed') counts.failed++;
      if (executionNeedsAttention(value)) counts.attention++;
      if (value.issue !== 'none') counts.unavailable++;
      if (value.managed === false) counts.legacy++;
      if (value.implementationCurrent === false && !['completed', 'cancelled'].includes(value.phase)) counts.implementationChanged++;
    }
    const selectedFilter = filter as InitialExecutionPage['selection']['filter'], matching = selected.filter(item => executionMatchesFilter(item, selectedFilter)).length;
    const cursor = input.before === undefined ? -1 : selected.findIndex(item => item.jobId === input.before);
    if (input.before !== undefined && cursor < 0) throw new InitialExecutionMonitorError('Execution cursor is not in this retained scope.', 400);
    const rest = selected.slice(cursor + 1).filter(item => executionMatchesFilter(item, selectedFilter)), items = rest.slice(0, limits.page), hasMore = rest.length > items.length;
    const page: InitialExecutionPage = { schemaVersion: 'sodpub-initial-execution-page-1', source: 'api-owned-cache', observedAt: new Date().toISOString(), inventoryObservedAt,
      accepting: runtime.accepting, retained: entries.size, selection: { jobId: input.jobId as string ?? null, filter: selectedFilter, before: input.before as string ?? null, total: selected.length, matching },
      counts, items, hasMore, nextBefore: hasMore ? items.at(-1)!.jobId : null };
    if (Buffer.byteLength(JSON.stringify(page)) > limits.responseBytes) throw new InitialExecutionMonitorError('Complete execution page exceeds response limit.', 503);
    return page;
  };
  return { discover, recordManifest, recordExecution, recordJournalFailure, list };
}
