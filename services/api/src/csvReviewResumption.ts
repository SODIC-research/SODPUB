import path from 'node:path';
import { realpath } from 'node:fs/promises';
import { CSV_REVIEW_LIMITS, CSV_REVIEW_RESUMPTION_LIMITS, csvReviewJobId, nativeStartUuid, preservationHash,
  isCsvReviewWorkspaceCatalog, type CsvReviewWorkspaceCatalog, type CsvReviewWorkspaceEntry, type VerifiedActor } from '@sodpub/core';
import { runtimeDirectory, runtimeTopEntries, runtimeDigest } from './nodeRuntimeFiles.js';
import { withMetadataLock } from './metadataMutation.js';
import { CsvReviewError } from './csvReviewSources.js';
import type { createCsvReviewJournal } from './csvReviewJournal.js';

export type CsvReviewCatalogQuery = { offset: number; limit: number; jobId: string | null; revision?: string };
/** Header-only discovery: never treats discovery as a current source, journal, draft count or execution assessment. */
export async function readCsvReviewWorkspaceCatalog(dataDir: string, journal: ReturnType<typeof createCsvReviewJournal>, actor: VerifiedActor | null,
  query: CsvReviewCatalogQuery, signal: AbortSignal): Promise<CsvReviewWorkspaceCatalog> {
  signal.throwIfAborted();
  if (!Number.isSafeInteger(query.offset) || query.offset < 0 || query.offset > CSV_REVIEW_LIMITS.workspaces || !Number.isSafeInteger(query.limit)
    || query.limit < 1 || query.limit > CSV_REVIEW_RESUMPTION_LIMITS.maximumPage || query.jobId !== null && !csvReviewJobId(query.jobId)
    || query.revision !== undefined && !preservationHash(query.revision) || query.offset > 0 && query.revision === undefined) throw new CsvReviewError('csv-review-query-invalid', 400);
  const base = await realpath(dataDir); await runtimeDirectory(base); const store = path.join(base, '.csv-review-workspaces');
  return withMetadataLock(store, async () => {
    signal.throwIfAborted();
    const items: CsvReviewWorkspaceEntry[] = []; let unassigned = false;
    if (await journal.exists(store)) {
      await runtimeDirectory(store);
      const entries = await runtimeTopEntries(store, CSV_REVIEW_LIMITS.workspaces);
      for (const entry of entries) {
        signal.throwIfAborted();
        if (!nativeStartUuid(entry.name) || !entry.isDirectory() || entry.isSymbolicLink()) { unassigned = true; continue; }
        try {
          const { header, proof } = await journal.readHeader(entry.name, actor, signal);
          if (query.jobId !== null && header.jobId !== query.jobId) continue;
          items.push({ workspaceId: header.workspaceId, jobId: header.jobId, sourceRevision: header.sourceRevision,
            createdAt: header.at, total: header.total, intent: proof });
        } catch (error) {
          signal.throwIfAborted();
          // An intact different owner's entry is neither listed nor counted. Unattributable prefixes expose no ID/name.
          if (!(error instanceof CsvReviewError && error.status === 403)) unassigned = true;
        }
      }
    }
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.workspaceId.localeCompare(b.workspaceId));
    const revision = runtimeDigest(JSON.stringify([actor?.principalId ?? null, query.jobId, unassigned, items]));
    if (query.revision !== undefined && query.revision !== revision) throw new CsvReviewError('csv-review-catalog-changed');
    if (query.offset > items.length) throw new CsvReviewError('csv-review-query-invalid', 400);
    const result: CsvReviewWorkspaceCatalog = { schemaVersion: 'sodpub-csv-review-catalog-1', observedAt: new Date().toISOString(), revision,
      principalId: actor?.principalId ?? null, jobId: query.jobId, unassigned, offset: query.offset, limit: query.limit,
      total: items.length, items: items.slice(query.offset, query.offset + query.limit) };
    if (!isCsvReviewWorkspaceCatalog(result) || Buffer.byteLength(JSON.stringify(result)) > CSV_REVIEW_RESUMPTION_LIMITS.catalogBytes)
      throw new CsvReviewError('csv-review-catalog-unconfirmed', 503);
    signal.throwIfAborted(); return result;
  });
}
