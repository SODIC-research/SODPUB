import { readdir, lstat, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text = (value: unknown, limit: number) => typeof value === 'string' ? value.slice(0, limit) : null;
type Attempt = { attemptId: string; status: 'running' | 'failed' | 'completed' | 'unavailable';
  timestamp: string | null; actor: string | null; revision: string | null; remotePackageId: string | null;
  steps: Array<{ action: string; id: string; localPath: string | null; distributionId?: string }> };

/** Reads local attempt evidence only; never contacts CKAN or retries mutations. */
export async function readCkanHistory(jobDir: string) {
  const root = path.join(jobDir, 'connectors', 'ckan-publications');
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
      actor: null, revision: null, remotePackageId: null, steps: [] as Array<{ action: string; id: string; localPath: string | null }> };
    try {
      const file = path.join(root, candidate.id, 'result.json');
      const stat = await lstat(file);
      if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 256 * 1024) throw new Error('Invalid evidence file');
      const value = JSON.parse(await readFile(file, 'utf8'));
      if (value.attemptId !== candidate.id || !['running', 'failed', 'completed'].includes(value.status)
        || !Array.isArray(value.steps) || value.steps.length > 100 || !value.steps.every((step: any) => step &&
          ['package_create', 'package_patch', 'resource_create', 'resource_patch'].includes(step.action) && typeof step.id === 'string'
          && (step.distributionId === undefined || typeof step.distributionId === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(step.distributionId)))) throw new Error('Invalid attempt');
      attempts.push({ attemptId: candidate.id, status: value.status as 'running' | 'failed' | 'completed',
        timestamp: typeof value.timestamp === 'string' && Number.isFinite(Date.parse(value.timestamp)) ? value.timestamp : null,
        actor: text(value.actor, 200), revision: text(value.revision, 128), remotePackageId: text(value.remotePackageId, 200),
        steps: value.steps.map((step: { action: string; id: string; localPath?: string; distributionId?: string }) => ({ action: step.action,
          id: step.id.slice(0, 200), localPath: text(step.localPath, 200), ...(step.distributionId ? { distributionId: step.distributionId } : {}) })) });
    } catch { attempts.push(unavailable); }
  }
  return { schemaVersion: 'sodpub-ckan-history-1', total: candidates.length, truncated: candidates.length > 50, attempts };
}
