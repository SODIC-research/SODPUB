import { SODPUB_ZEEBE_STEPS, type ZeebePipelineStep } from './workflowExecution.js';
import { JOB_MANIFEST_BYTE_LIMIT } from './jobManifest.js';

export const INITIAL_EXECUTION_FILTERS = ['all', 'processing', 'awaiting-review', 'needs-attention'] as const;
export type InitialExecutionFilter = typeof INITIAL_EXECUTION_FILTERS[number];
export const INITIAL_EXECUTION_PHASES = ['queued', 'executing', 'awaiting_review', 'completed', 'failed', 'paused', 'cancelled', 'legacy', 'unknown'] as const;
export type InitialExecutionPhase = typeof INITIAL_EXECUTION_PHASES[number];
export const INITIAL_EXECUTION_MONITOR_LIMITS = { jobs: 10000, page: 50, previewUnits: 160, progressUnits: 256, responseBytes: 512 * 1024, manifestBytes: JOB_MANIFEST_BYTE_LIMIT } as const;
export const executionMonitorUuid = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
export type InitialExecutionPreview = { text: string; truncated: boolean };
export type InitialExecutionRow = {
  jobId: string; title: InitialExecutionPreview | null; fileName: InitialExecutionPreview | null; createdAt: string | null;
  managed: boolean | null; phase: InitialExecutionPhase; manifestStatus: string | null; operation: 'prepare' | 'complete' | null;
  engine: 'local' | 'zeebe' | 'legacy' | 'unknown'; protocol: 'sodpub-zeebe-1' | 'sodpub-zeebe-2' | null; attempt: number | null;
  progress: { step: string; status: 'started' | 'completed' | 'failed'; timestamp: string } | null;
  task: { name: ZeebePipelineStep; resultReady: boolean } | null;
  active: boolean; queuePosition: number | null; waitingForBroker: boolean; implementationCurrent: boolean | null;
  issue: 'none' | 'manifest-unavailable' | 'execution-unavailable' | 'unsafe-storage'; updatedAt: string | null; journalObservedAt: string | null;
};
export type InitialExecutionCounts = { processing: number; awaitingReview: number; paused: number; failed: number; attention: number; unavailable: number; legacy: number; implementationChanged: number };
export type InitialExecutionPage = {
  schemaVersion: 'sodpub-initial-execution-page-1'; source: 'api-owned-cache'; observedAt: string; inventoryObservedAt: string; accepting: boolean; retained: number;
  selection: { jobId: string | null; filter: InitialExecutionFilter; before: string | null; total: number; matching: number };
  counts: InitialExecutionCounts; items: InitialExecutionRow[]; hasMore: boolean; nextBefore: string | null;
};
export const executionNeedsAttention = (row: InitialExecutionRow) => row.issue !== 'none' || row.phase === 'failed' || row.phase === 'paused'
  || row.implementationCurrent === false && !['completed', 'cancelled'].includes(row.phase)
  || row.managed === false && ['preparing', 'running', 'failed', 'paused'].includes(row.manifestStatus ?? '');
export const executionAwaitsReview = (row: InitialExecutionRow) => row.phase === 'awaiting_review' || row.managed === false && row.manifestStatus === 'awaiting_review';
export const executionMatchesFilter = (row: InitialExecutionRow, filter: InitialExecutionFilter) => filter === 'all' || filter === 'processing' && ['queued', 'executing'].includes(row.phase)
  || filter === 'awaiting-review' && executionAwaitsReview(row) || filter === 'needs-attention' && executionNeedsAttention(row);
const time = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value));
const nullableTime = (value: unknown) => value === null || time(value);
const record = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const keys = (value: object, allowed: string[]) => Object.keys(value).every(key => allowed.includes(key));
const preview = (value: unknown) => value === null || record(value) && keys(value, ['text', 'truncated']) && typeof value.text === 'string' && value.text.length <= INITIAL_EXECUTION_MONITOR_LIMITS.previewUnits && typeof value.truncated === 'boolean';
export function isInitialExecutionRow(value: unknown): value is InitialExecutionRow {
  if (!record(value) || !keys(value, ['jobId', 'title', 'fileName', 'createdAt', 'managed', 'phase', 'manifestStatus', 'operation', 'engine', 'protocol', 'attempt', 'progress', 'task', 'active', 'queuePosition', 'waitingForBroker', 'implementationCurrent', 'issue', 'updatedAt', 'journalObservedAt'])) return false;
  const row = value as InitialExecutionRow;
  if (!executionMonitorUuid(row.jobId) || !preview(row.title) || !preview(row.fileName) || !nullableTime(row.createdAt)
    || ![true, false, null].includes(row.managed) || !INITIAL_EXECUTION_PHASES.includes(row.phase)
    || !(row.manifestStatus === null || ['created', 'preparing', 'running', 'awaiting_review', 'completed', 'failed', 'paused', 'cancelled'].includes(row.manifestStatus))
    || !['prepare', 'complete', null].includes(row.operation) || !['local', 'zeebe', 'legacy', 'unknown'].includes(row.engine)
    || !['sodpub-zeebe-1', 'sodpub-zeebe-2', null].includes(row.protocol)
    || !(row.attempt === null || Number.isSafeInteger(row.attempt) && row.attempt >= 0) || typeof row.active !== 'boolean' || typeof row.waitingForBroker !== 'boolean'
    || !(row.queuePosition === null || Number.isSafeInteger(row.queuePosition) && row.queuePosition > 0 && row.queuePosition <= INITIAL_EXECUTION_MONITOR_LIMITS.jobs)
    || ![true, false, null].includes(row.implementationCurrent) || !['none', 'manifest-unavailable', 'execution-unavailable', 'unsafe-storage'].includes(row.issue)
    || !nullableTime(row.updatedAt) || !nullableTime(row.journalObservedAt)) return false;
  if (row.progress !== null && (!record(row.progress) || !keys(row.progress, ['step', 'status', 'timestamp']) || typeof row.progress.step !== 'string'
    || row.progress.step.length > INITIAL_EXECUTION_MONITOR_LIMITS.progressUnits || !['started', 'completed', 'failed'].includes(row.progress.status) || !time(row.progress.timestamp))) return false;
  if (row.task !== null && (!record(row.task) || !keys(row.task, ['name', 'resultReady']) || !SODPUB_ZEEBE_STEPS.includes(row.task.name) || typeof row.task.resultReady !== 'boolean' || row.protocol !== 'sodpub-zeebe-2')) return false;
  if (row.managed === false && (row.phase !== 'legacy' || row.engine !== 'legacy' || row.operation !== null || row.attempt !== null || row.progress !== null || row.task !== null || row.protocol !== null || row.implementationCurrent !== null)) return false;
  if (row.managed === null && (row.phase !== 'unknown' || row.engine !== 'unknown' || row.operation !== null || row.attempt !== null || row.progress !== null || row.task !== null || row.protocol !== null || row.implementationCurrent !== null)) return false;
  if (row.managed === true && (['legacy', 'unknown'].includes(row.phase) || !['local', 'zeebe'].includes(row.engine) || row.operation === null || row.attempt === null || row.implementationCurrent === null
    || row.engine === 'local' && (row.protocol !== null || row.task !== null) || row.engine === 'zeebe' && row.protocol === null)) return false;
  return !(row.waitingForBroker && (row.managed !== true || row.engine !== 'zeebe' || row.phase !== 'queued')) && !(row.active && row.managed !== true);
}
export function isInitialExecutionPage(value: unknown): value is InitialExecutionPage {
  if (!record(value) || !keys(value, ['schemaVersion', 'source', 'observedAt', 'inventoryObservedAt', 'accepting', 'retained', 'selection', 'counts', 'items', 'hasMore', 'nextBefore'])) return false;
  const page = value as InitialExecutionPage;
  if (page.schemaVersion !== 'sodpub-initial-execution-page-1' || page.source !== 'api-owned-cache' || !time(page.observedAt) || !time(page.inventoryObservedAt)
    || typeof page.accepting !== 'boolean' || !Number.isSafeInteger(page.retained) || page.retained < 0 || page.retained > INITIAL_EXECUTION_MONITOR_LIMITS.jobs
    || !record(page.selection) || !keys(page.selection, ['jobId', 'filter', 'before', 'total', 'matching']) || !INITIAL_EXECUTION_FILTERS.includes(page.selection.filter)
    || !(page.selection.jobId === null || executionMonitorUuid(page.selection.jobId)) || !(page.selection.before === null || executionMonitorUuid(page.selection.before))
    || !Number.isSafeInteger(page.selection.total) || page.selection.total < 0 || page.selection.total > page.retained
    || page.selection.jobId !== null && page.selection.total > 1
    || !Number.isSafeInteger(page.selection.matching) || page.selection.matching < 0 || page.selection.matching > page.selection.total
    || !record(page.counts) || !keys(page.counts, ['processing', 'awaitingReview', 'paused', 'failed', 'attention', 'unavailable', 'legacy', 'implementationChanged'])
    || Object.keys(page.counts).length !== 8 || Object.values(page.counts).some(count => !Number.isSafeInteger(count) || count < 0 || count > page.selection.total)
    || !Array.isArray(page.items) || page.items.length > INITIAL_EXECUTION_MONITOR_LIMITS.page || page.items.length > page.selection.matching
    || page.items.some(item => !isInitialExecutionRow(item) || page.selection.jobId !== null && item.jobId !== page.selection.jobId || !executionMatchesFilter(item, page.selection.filter))
    || new Set(page.items.map(item => item.jobId)).size !== page.items.length || typeof page.hasMore !== 'boolean') return false;
  const expectedMatching = page.selection.filter === 'all' ? page.selection.total : page.selection.filter === 'processing' ? page.counts.processing : page.selection.filter === 'awaiting-review' ? page.counts.awaitingReview : page.counts.attention;
  if (page.selection.matching !== expectedMatching) return false;
  return page.hasMore ? page.items.length === INITIAL_EXECUTION_MONITOR_LIMITS.page && page.nextBefore === page.items.at(-1)?.jobId : page.nextBefore === null;
}
