import path from 'node:path';
import { lstat, opendir, realpath } from 'node:fs/promises';
import { JOB_INVENTORY_LIMITS as limits, jobInventoryId, isJobInventoryQuery, isJobInventoryRow, isJobInventoryPage, isJobManifest,
  type JobInventoryQuery, type JobInventoryRow, type JobInventoryPage, type JobInventoryIssue } from '@sodpub/core';
import { runtimeDirectory, runtimeJson, runtimeDigest as hash } from './nodeRuntimeFiles.js';

export class JobInventoryError extends Error { constructor(public code: string, public status = 503) { super(code); } }
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const missing = (e: unknown) => (e as NodeJS.ErrnoException).code === 'ENOENT';
type Candidate = { id: string; safe: boolean };
type Namespace = { base: string; candidates: Candidate[]; revision: string };
type Snapshot = { namespace: string; indexedAt: string; expiresAt: number; revision: string; rows: JobInventoryRow[]; terms: Map<string, string>; unavailable: number };

/** An in-memory discovery index only. It never becomes execution/metadata truth or writes to the data directory. */
export function createJobInventory(dataDir: string) {
  let cache: Snapshot | null = null, building: { namespace: string; promise: Promise<Snapshot> } | null = null, active = 0;
  const namespace = async (signal: AbortSignal): Promise<Namespace> => {
    const base = await realpath(dataDir); await runtimeDirectory(base); const candidates: Candidate[] = []; let entries = 0;
    const handle = await opendir(base);
    for await (const entry of handle) {
      signal.throwIfAborted(); if (++entries > limits.rootEntries) throw new JobInventoryError('job-inventory-capacity');
      if (jobInventoryId(entry.name)) candidates.push({ id: entry.name, safe: entry.isDirectory() && !entry.isSymbolicLink() });
    }
    candidates.sort((a, b) => a.id.localeCompare(b.id));
    return { base, candidates, revision: hash(JSON.stringify(candidates)) };
  };
  const discover = async (ns: Namespace, signal: AbortSignal): Promise<Snapshot> => {
    const rows: JobInventoryRow[] = [], terms = new Map<string, string>(); let bytes = 0;
    for (const candidate of ns.candidates) {
      signal.throwIfAborted(); let issue: JobInventoryIssue = 'unreadable';
      const row: JobInventoryRow = { jobId: candidate.id, job: null, issue }; terms.set(candidate.id, candidate.id);
      try {
        if (!candidate.safe) { issue = 'unsafe'; throw new Error(); }
        const root = path.join(ns.base, candidate.id); await runtimeDirectory(root);
        const file = path.join(root, 'manifest.json'), info = await lstat(file);
        if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1) { issue = 'unsafe'; throw new Error(); }
        if (info.size > limits.manifestBytes) { issue = 'too-large'; throw new Error(); }
        bytes += info.size; if (bytes > limits.discoveryBytes) throw new JobInventoryError('job-inventory-byte-budget');
        const read = await runtimeJson(file, signal, limits.manifestBytes), manifest = read.value;
        if (!isJobManifest(manifest) || manifest.jobId !== candidate.id) { issue = 'invalid'; throw new Error(); }
        row.job = { title: manifest.title.slice(0, 512), originalFileName: manifest.originalFileName.slice(0, 256), status: manifest.status,
          createdAt: manifest.createdAt, updatedAt: manifest.updatedAt, abbreviated: manifest.title.length > 512 || manifest.originalFileName.length > 256 };
        row.issue = null;
        if (!isJobInventoryRow(row as unknown)) { row.job = null; row.issue = 'invalid'; }
        else terms.set(candidate.id, (candidate.id + '\n' + manifest.title + '\n' + manifest.originalFileName).toLowerCase());
      } catch (error) {
        signal.throwIfAborted(); if (error instanceof JobInventoryError) throw error;
        row.issue = missing(error) ? 'missing' : issue;
      }
      rows.push(row);
    }
    // A namespace change during discovery invalidates the whole observation, rather than returning a positive prefix.
    if ((await namespace(signal)).revision !== ns.revision) throw new JobInventoryError('job-inventory-changed', 409);
    rows.sort((a, b) => (a.job && b.job ? Date.parse(b.job.createdAt) - Date.parse(a.job.createdAt) : a.job ? -1 : b.job ? 1 : 0) || a.jobId.localeCompare(b.jobId));
    const indexedAt = new Date().toISOString();
    return { namespace: ns.revision, indexedAt, expiresAt: Date.now() + limits.cacheMs, revision: hash(JSON.stringify([ns.revision, rows, [...terms]])), rows, terms,
      unavailable: rows.filter(r => !r.job).length };
  };
  const obtain = async (ns: Namespace, force: boolean, signal: AbortSignal) => {
    if (building) {
      if (building.namespace !== ns.revision) throw new JobInventoryError('job-inventory-changed', 409);
      const result = await building.promise; signal.throwIfAborted(); return result;
    }
    if (!force && cache?.namespace === ns.revision && cache.expiresAt > Date.now()) return cache;
    const promise = discover(ns, signal).then(value => { cache = value; return value; }); building = { namespace: ns.revision, promise };
    try { return await promise; } finally { if (building?.promise === promise) building = null; }
  };
  return {
    async readJob(jobId: string, client: AbortSignal) {
      if (!jobInventoryId(jobId)) throw new JobInventoryError('job-inventory-id-invalid', 400);
      if (active >= limits.active) throw new JobInventoryError('job-inventory-busy', 429); active++;
      try {
        const signal = AbortSignal.any([client, AbortSignal.timeout(45000)]), base = await realpath(dataDir);
        await runtimeDirectory(base); await runtimeDirectory(path.join(base, jobId));
        const value = (await runtimeJson(path.join(base, jobId, 'manifest.json'), signal, limits.manifestBytes)).value;
        if (!isJobManifest(value) || value.jobId !== jobId) throw new JobInventoryError('job-inventory-job-invalid', 409);
        if (Buffer.byteLength(JSON.stringify(value)) > limits.manifestBytes) throw new JobInventoryError('job-inventory-job-too-large');
        signal.throwIfAborted(); return value;
      } catch (error) { if (missing(error)) throw new JobInventoryError('job-inventory-job-missing', 404); throw error; }
      finally { active--; }
    },
    async read(input: Record<string, unknown>, client: AbortSignal): Promise<JobInventoryPage> {
      if (active >= limits.active) throw new JobInventoryError('job-inventory-busy', 429); active++;
      try {
        const signal = AbortSignal.any([client, AbortSignal.timeout(limits.readMs)]);
        if (Object.keys(input).some(k => !['q', 'status', 'limit', 'cursor', 'refresh'].includes(k))) throw new JobInventoryError('job-inventory-query-invalid', 400);
        const query: unknown = { text: input.q ?? '', status: input.status ?? 'all', limit: input.limit === undefined ? limits.pageSize : typeof input.limit === 'string' && /^(?:[1-9][0-9]?|100)$/.test(input.limit) ? Number(input.limit) : null };
        if (!isJobInventoryQuery(query) || !(input.refresh === undefined || input.refresh === 'true') || !(input.cursor === undefined || typeof input.cursor === 'string' && /^[A-Za-z0-9_-]{1,512}$/.test(input.cursor))) throw new JobInventoryError('job-inventory-query-invalid', 400);
        let cursor: { revision: string; selection: string; offset: number } | null = null;
        const selection = hash(JSON.stringify(query));
        if (typeof input.cursor === 'string') {
          try {
            const decoded = Buffer.from(input.cursor, 'base64url'); if (decoded.toString('base64url') !== input.cursor) throw new Error();
            const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(decoded));
            if (!object(value) || Object.keys(value).length !== 3 || typeof value.revision !== 'string' || !/^[a-f0-9]{64}$/.test(value.revision)
              || value.selection !== selection || !Number.isSafeInteger(value.offset) || Number(value.offset) < 1 || Number(value.offset) > limits.rootEntries) throw new Error();
            cursor = { revision: value.revision, selection, offset: Number(value.offset) };
          } catch { throw new JobInventoryError('job-inventory-cursor-invalid', 400); }
        }
        const ns = await namespace(signal);
        if (cursor && cache && cache.namespace !== ns.revision) throw new JobInventoryError('job-inventory-changed', 409);
        const index = await obtain(ns, input.refresh === 'true', signal); signal.throwIfAborted();
        if (cursor && cursor.revision !== index.revision) throw new JobInventoryError('job-inventory-changed', 409);
        const text = query.text.toLowerCase(), selected = index.rows.filter(row => {
          const matchesStatus = query.status === 'all' || query.status === 'unavailable' ? query.status === 'all' || !row.job : row.job?.status === query.status;
          return matchesStatus && (!text || index.terms.get(row.jobId)!.includes(text));
        });
        const offset = cursor?.offset ?? 0; if (offset > selected.length) throw new JobInventoryError('job-inventory-cursor-invalid', 400);
        const items = selected.slice(offset, offset + query.limit), next = offset + items.length;
        const value: JobInventoryPage = { schemaVersion: 'sodpub-job-inventory-1', indexedAt: index.indexedAt, observedAt: new Date().toISOString(), revision: index.revision,
          scope: 'indexed-job-summaries', order: 'created-desc-id-asc', query, totalJobs: index.rows.length, matchingJobs: selected.length, unavailableJobs: index.unavailable,
          offset, items, nextCursor: next < selected.length ? Buffer.from(JSON.stringify({ revision: index.revision, selection, offset: next })).toString('base64url') : null };
        if (!isJobInventoryPage(value) || Buffer.byteLength(JSON.stringify(value)) > limits.responseBytes) throw new JobInventoryError('job-inventory-observation-unavailable');
        return value;
      } finally { active--; }
    }
  };
}
