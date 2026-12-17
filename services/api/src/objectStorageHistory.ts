import { readdir, lstat, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text = (value: unknown, limit: number) => typeof value === 'string' ? value.slice(0, limit) : null;
type Attempt = { attemptId: string; status: 'sending' | 'uncertain' | 'completed' | 'unavailable';
  timestamp: string | null; bucket: string | null; prefix: string | null; uploadedObjects: number | null; totalObjects: number | null; pendingPath: string | null };

/** Reads local attempt evidence only; never contacts object-storage or retries mutations. */
export async function readObjectStorageHistory(jobDir: string) {
  const root = path.join(jobDir, 'connectors', 'object-storage-publications');
  const resolved = await realpath(root).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (resolved) {
    const relative = path.relative(await realpath(jobDir), resolved);
    if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) throw new Error('Invalid history directory');
  }
  const entries = await readdir(root, { withFileTypes: true }).catch(error => {
    if (error.code === 'ENOENT') return []; throw error;
  });
  const candidates = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !uuid.test(entry.name)) continue;
    const stat = await lstat(path.join(root, entry.name));
    if (!stat.isDirectory() || stat.isSymbolicLink()) continue;
    candidates.push({ id: entry.name, time: stat.birthtimeMs || stat.mtimeMs });
  }
  candidates.sort((a, b) => b.time - a.time || a.id.localeCompare(b.id));
  const attempts: Attempt[] = [];
  for (const candidate of candidates.slice(0, 50)) {
    const unavailable = { attemptId: candidate.id, status: 'unavailable' as const, timestamp: null,
      bucket: null, prefix: null, uploadedObjects: null, totalObjects: null, pendingPath: null };
    try {
      const file = path.join(root, candidate.id, 'result.json');
      const stat = await lstat(file);
      if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 256 * 1024) throw new Error('Invalid evidence file');
      const value = JSON.parse(await readFile(file, 'utf8'));
      if (!value || value.attemptId !== candidate.id || !['sending', 'uncertain', 'completed'].includes(value.status) || !Number.isSafeInteger(value.uploadedObjects) || !Number.isSafeInteger(value.totalObjects) || value.uploadedObjects < 0 || value.totalObjects < value.uploadedObjects || (value.status === 'completed' && value.uploadedObjects !== value.totalObjects)) throw new Error('Invalid attempt');
      attempts.push({ attemptId: candidate.id, status: value.status,
        timestamp: typeof value.timestamp === 'string' && Number.isFinite(Date.parse(value.timestamp)) ? value.timestamp : null,
        bucket: text(value.bucket, 256), prefix: text(value.prefix, 2048), pendingPath: text(value.pendingPath, 2048),
        uploadedObjects: value.uploadedObjects, totalObjects: value.totalObjects });
    } catch { attempts.push(unavailable); }
  }
  return { schemaVersion: 'sodpub-object-storage-history-1', total: candidates.length, truncated: candidates.length > 50, attempts };
}
