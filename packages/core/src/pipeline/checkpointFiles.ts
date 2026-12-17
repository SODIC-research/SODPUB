import { createHash } from 'node:crypto';
import { lstat, open, realpath } from 'node:fs/promises';
import { withJsonFileAccess } from '../atomicJson.js';

export const checkpointDigest = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex');
export const checkpointMissing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';
export async function checkpointDirectory(value: string) {
  const stat = await lstat(value), actual = await realpath(value);
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Unsafe pipeline checkpoint directory');
  return actual;
}
export async function checkpointRegular(file: string) {
  const stat = await lstat(file);
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Unsafe pipeline checkpoint file');
  return stat;
}
/** Bounded read with a size+1 probe and path/held-handle identity checks. Caller owns the tree. */
export async function readCheckpointBytes(file: string, maximum: number) {
  return withJsonFileAccess(file, async () => {
    const before = await checkpointRegular(file);
    if (before.size > maximum) throw new Error('Pipeline checkpoint value exceeds byte limit');
    const handle = await open(file, 'r');
    try {
      const raw = Buffer.alloc(before.size + 1); let count = 0;
      while (count < raw.byteLength) {
        const next = await handle.read(raw, count, Math.min(65536, raw.byteLength - count), count); if (!next.bytesRead) break; count += next.bytesRead;
      }
      const value = raw.subarray(0, count), after = await checkpointRegular(file), held = await handle.stat();
      if (value.byteLength > maximum || before.size !== count || before.ino !== after.ino || before.dev !== after.dev || before.mtimeMs !== after.mtimeMs
        || held.ino !== before.ino || held.dev !== before.dev || held.size !== before.size || held.mtimeMs !== before.mtimeMs) throw new Error('Pipeline checkpoint input changed while reading');
      return value;
    } finally { await handle.close(); }
  });
}

/** Streaming proof for large immutable archives; no full-file buffer or stream handle ownership ambiguity. */
export async function checkpointFileProof(file: string, maximum: number) {
  return withJsonFileAccess(file, async () => {
    const before = await checkpointRegular(file);
    if (before.size > maximum) throw new Error('Pipeline checkpoint file exceeds byte limit');
    const handle = await open(file, 'r'), hash = createHash('sha256'), chunk = Buffer.alloc(65536); let count = 0;
    try {
      while (true) {
        const next = await handle.read(chunk, 0, chunk.byteLength, count); if (!next.bytesRead) break;
        count += next.bytesRead; if (count > maximum || count > before.size) throw new Error('Pipeline checkpoint file grew while hashing');
        hash.update(chunk.subarray(0, next.bytesRead));
      }
      const after = await checkpointRegular(file), held = await handle.stat();
      if (count !== before.size || before.ino !== after.ino || before.dev !== after.dev || before.mtimeMs !== after.mtimeMs
        || held.ino !== before.ino || held.dev !== before.dev || held.size !== before.size || held.mtimeMs !== before.mtimeMs) throw new Error('Pipeline checkpoint file changed while hashing');
      return { bytes: count, sha256: hash.digest('hex') };
    } finally { await handle.close(); }
  });
}
