import { CSV_REVIEW_LIMITS, csvReviewJobId, type CsvReviewContext, type CsvReviewWorkspaceObservation } from './csvReviewWorkspace.js';
import { nativeStartUuid } from './nativeStartProtocol.js';
import { preservationHash } from './installationPreservationProtocol.js';

export const CSV_REVIEW_RESUMPTION_LIMITS = { catalogBytes: 1024 * 1024, snapshotBytes: 256 * 1024 * 1024, maximumPage: 50 } as const;
export type CsvReviewWorkspaceEntry = { workspaceId: string; jobId: string; sourceRevision: string; createdAt: string; total: number;
  intent: { bytes: number; sha256: string } };
export type CsvReviewWorkspaceCatalog = { schemaVersion: 'sodpub-csv-review-catalog-1'; observedAt: string; revision: string;
  principalId: string | null; jobId: string | null; unassigned: boolean; offset: number; limit: number; total: number; items: CsvReviewWorkspaceEntry[] };
export type CsvReviewSnapshotFile = { name: string; bytes: number; sha256: string; content: string };
/** Private exact UTF-8 journal bytes. Original CSV/proposals and execution evidence remain separately bound inputs. */
export type CsvReviewWorkspaceSnapshot = { schemaVersion: 'sodpub-csv-review-snapshot-1'; exportedAt: string;
  context: CsvReviewContext; workspace: CsvReviewWorkspaceObservation; files: CsvReviewSnapshotFile[] };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, names: string[]) => Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
const count = (v: unknown, max: number) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= max;
export function isCsvReviewWorkspaceEntry(v: unknown): v is CsvReviewWorkspaceEntry {
  return object(v) && keys(v, ['workspaceId', 'jobId', 'sourceRevision', 'createdAt', 'total', 'intent']) && nativeStartUuid(v.workspaceId) && csvReviewJobId(v.jobId)
    && preservationHash(v.sourceRevision) && typeof v.createdAt === 'string' && v.createdAt.length <= 40 && Number.isFinite(Date.parse(v.createdAt))
    && count(v.total, CSV_REVIEW_LIMITS.suggestions) && object(v.intent) && keys(v.intent, ['bytes', 'sha256'])
    && count(v.intent.bytes, 65536) && preservationHash(v.intent.sha256);
}
export function isCsvReviewWorkspaceCatalog(v: unknown): v is CsvReviewWorkspaceCatalog {
  return object(v) && keys(v, ['schemaVersion', 'observedAt', 'revision', 'principalId', 'jobId', 'unassigned', 'offset', 'limit', 'total', 'items'])
    && v.schemaVersion === 'sodpub-csv-review-catalog-1' && typeof v.observedAt === 'string' && v.observedAt.length <= 40 && Number.isFinite(Date.parse(v.observedAt))
    && preservationHash(v.revision) && (v.principalId === null || nativeStartUuid(v.principalId)) && (v.jobId === null || csvReviewJobId(v.jobId))
    && typeof v.unassigned === 'boolean' && count(v.offset, CSV_REVIEW_LIMITS.workspaces) && count(v.total, CSV_REVIEW_LIMITS.workspaces)
    && Number(v.offset) <= Number(v.total) && Number.isSafeInteger(v.limit) && Number(v.limit) >= 1 && Number(v.limit) <= CSV_REVIEW_RESUMPTION_LIMITS.maximumPage
    && Array.isArray(v.items) && v.items.length === Math.min(Number(v.limit), Number(v.total) - Number(v.offset))
    && v.items.every(item => isCsvReviewWorkspaceEntry(item) && (v.jobId === null || item.jobId === v.jobId))
    && new Set(v.items.map(item => item.workspaceId)).size === v.items.length;
}
