import path from "node:path";

// One API process: deployments sharing a data directory need an external lock.
const pending = new Map<string, Promise<unknown>>();
export const withMetadataLock = async <T>(jobDir: string, action: () => Promise<T>): Promise<T> => {
  const resolved = path.resolve(jobDir);
  const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved;
  const next = (pending.get(key) ?? Promise.resolve()).catch(() => undefined).then(action);
  pending.set(key, next);
  try { return await next; }
  finally { if (pending.get(key) === next) pending.delete(key); }
};
export class MetadataRevisionConflict extends Error {}

/** Use the same normalized ordering for every multi-job operation. Never nest under an existing lock. */
export function withMetadataLocks<T>(jobDirs: string[], action: () => Promise<T>): Promise<T> {
  const keys = [...new Set(jobDirs.map(directory => process.platform === 'win32' ? path.resolve(directory).toLowerCase() : path.resolve(directory)))].sort();
  const acquire = (index: number): Promise<T> => index === keys.length ? action() : withMetadataLock(keys[index], () => acquire(index + 1));
  return acquire(0);
}
