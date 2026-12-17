import { JOB_MANIFEST_STATUSES } from './jobManifest.js';
import { preservationHash } from './installationPreservationProtocol.js';

export const JOB_INVENTORY_LIMITS = { rootEntries: 20000, manifestBytes: 4 * 1024 * 1024, discoveryBytes: 64 * 1024 * 1024,
  responseBytes: 1024 * 1024, pageSize: 50, maximumPageSize: 100, queryLength: 200, cacheMs: 180000, readMs: 90000, active: 2 } as const;
export const JOB_INVENTORY_FILTERS = ['all', ...JOB_MANIFEST_STATUSES, 'unavailable'] as const;
export type JobInventoryFilter = typeof JOB_INVENTORY_FILTERS[number];
export type JobInventoryQuery = { text: string; status: JobInventoryFilter; limit: number };
export type JobInventorySummary = { title: string; originalFileName: string; status: typeof JOB_MANIFEST_STATUSES[number]; createdAt: string; updatedAt: string; abbreviated: boolean };
export type JobInventoryIssue = 'missing' | 'unreadable' | 'unsafe' | 'too-large' | 'invalid';
export type JobInventoryRow = { jobId: string; job: JobInventorySummary | null; issue: JobInventoryIssue | null };
export type JobInventoryPage = { schemaVersion: 'sodpub-job-inventory-1'; indexedAt: string; observedAt: string; revision: string;
  scope: 'indexed-job-summaries'; order: 'created-desc-id-asc'; query: JobInventoryQuery; totalJobs: number; matchingJobs: number; unavailableJobs: number;
  offset: number; items: JobInventoryRow[]; nextCursor: string | null };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
export const jobInventoryId = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(v);
const date = (v: unknown) => typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v));
const count = (v: unknown) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= JOB_INVENTORY_LIMITS.rootEntries;
export function isJobInventoryQuery(v: unknown): v is JobInventoryQuery {
  return object(v) && exact(v, ['text', 'status', 'limit']) && typeof v.text === 'string' && v.text.length <= JOB_INVENTORY_LIMITS.queryLength && !v.text.includes('\0')
    && typeof v.status === 'string' && (JOB_INVENTORY_FILTERS as readonly string[]).includes(v.status) && Number.isSafeInteger(v.limit) && Number(v.limit) >= 1 && Number(v.limit) <= JOB_INVENTORY_LIMITS.maximumPageSize;
}
export function isJobInventoryRow(v: unknown): v is JobInventoryRow {
  if (!object(v) || !exact(v, ['jobId', 'job', 'issue']) || !jobInventoryId(v.jobId)) return false;
  if (v.job === null) return typeof v.issue === 'string' && ['missing', 'unreadable', 'unsafe', 'too-large', 'invalid'].includes(v.issue);
  const j = v.job;
  return v.issue === null && object(j) && exact(j, ['title', 'originalFileName', 'status', 'createdAt', 'updatedAt', 'abbreviated'])
    && typeof j.title === 'string' && j.title.length <= 512 && typeof j.originalFileName === 'string' && j.originalFileName.length <= 256
    && typeof j.status === 'string' && (JOB_MANIFEST_STATUSES as readonly string[]).includes(j.status) && date(j.createdAt) && date(j.updatedAt) && typeof j.abbreviated === 'boolean';
}
export function isJobInventoryPage(v: unknown): v is JobInventoryPage {
  if (!object(v) || !exact(v, ['schemaVersion', 'indexedAt', 'observedAt', 'revision', 'scope', 'order', 'query', 'totalJobs', 'matchingJobs', 'unavailableJobs', 'offset', 'items', 'nextCursor'])
    || v.schemaVersion !== 'sodpub-job-inventory-1' || !date(v.indexedAt) || !date(v.observedAt) || !preservationHash(v.revision)
    || v.scope !== 'indexed-job-summaries' || v.order !== 'created-desc-id-asc' || !isJobInventoryQuery(v.query)
    || !count(v.totalJobs) || !count(v.matchingJobs) || !count(v.unavailableJobs) || !count(v.offset) || Number(v.matchingJobs) > Number(v.totalJobs)
    || Number(v.unavailableJobs) > Number(v.totalJobs) || Number(v.offset) > Number(v.matchingJobs) || !Array.isArray(v.items)
    || v.items.length !== Math.min(v.query.limit, Number(v.matchingJobs) - Number(v.offset)) || !v.items.every(isJobInventoryRow)
    || new Set(v.items.map(r => r.jobId)).size !== v.items.length) return false;
  return Number(v.offset) + v.items.length < Number(v.matchingJobs)
    ? typeof v.nextCursor === 'string' && /^[A-Za-z0-9_-]{1,512}$/.test(v.nextCursor) : v.nextCursor === null;
}
