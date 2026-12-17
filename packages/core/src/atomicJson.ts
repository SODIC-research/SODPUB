import { randomUUID } from 'node:crypto';
import { open, rename, unlink } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const access = new Map<string, Promise<void>>();

/** Cooperating readers must release Windows handles before a queued replacement. */
export async function withJsonFileAccess<T>(file: string, action: () => Promise<T>): Promise<T> {
  const resolved = path.resolve(file), key = process.platform === 'win32' ? resolved.toLowerCase() : resolved;
  const previous = access.get(key) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>(resolve => { release = resolve; });
  access.set(key, current);
  await previous;
  try { return await action(); }
  finally { release(); if (access.get(key) === current) access.delete(key); }
}

/** Retry only a short Windows sharing denial, with no destination deletion or replay. */
export async function retryAtomicReplacement(replace: () => Promise<void>, platform: NodeJS.Platform = process.platform) {
  const delays = [10, 25, 50, 100, 200, 400, 800];
  for (let attempt = 0; ; attempt++) {
    try { await replace(); return; }
    catch (error) {
      if (platform !== 'win32' || !['EPERM', 'EACCES', 'EBUSY'].includes((error as NodeJS.ErrnoException).code ?? '')
        || attempt >= delays.length) throw error;
      await delay(delays[attempt]);
    }
  }
}

/** Flush one unique same-directory temporary file, then replace under the read/write guard. */
export async function writeAtomicJson(file: string, value: unknown) {
  const temporary = `${file}.${randomUUID()}.tmp`;
  let created = false;
  try {
    const handle = await open(temporary, 'wx', 0o600); created = true;
    try { await handle.writeFile(JSON.stringify(value, null, 2), 'utf8'); await handle.sync(); }
    finally { await handle.close(); }
    await withJsonFileAccess(file, () => retryAtomicReplacement(() => rename(temporary, file)));
  } finally {
    if (created) await unlink(temporary).catch(error => { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; });
  }
}
