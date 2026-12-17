import path from 'node:path';
import { lstat, open, realpath } from 'node:fs/promises';
import { PUBLICATION_PAYLOAD_PATHS as paths, PUBLICATION_HANDOFF_LIMITS as limits, publicationPayloadContent, type PublicationHandoff, type PublicationPayloadPath } from '@sodpub/core';
import { archiveDigest as digest, requireArchiveDirectory } from './archivalFiles.js';
export type PublicationPayloadReader = (relative: string) => Promise<Buffer>;

/** Shared strict bounded file read. Existing distribution callers retain their original default limits/codes. */
export async function readPublicationPayloadFile(jobDir: string, relative: string, maximum: number, options: { signal?: AbortSignal; reserve?: (bytes: number) => void } = {}) {
  options.signal?.throwIfAborted();
  const segments = relative.split('/'); if (!segments.every(s => s && s !== '.' && s !== '..' && !/[\\:\u0000-\u001f]/.test(s))) throw new Error('distribution-source-unavailable');
  const root = await requireArchiveDirectory(jobDir); let file = root;
  for (const segment of segments.slice(0, -1)) { file = path.join(file, segment); await requireArchiveDirectory(file); }
  file = path.join(file, segments.at(-1)!);
  const info = await lstat(file);
  if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || await realpath(file) !== file || info.size > maximum) throw new Error('distribution-source-unavailable');
  options.reserve?.(info.size); options.signal?.throwIfAborted();
  const handle = await open(file, 'r');
  try {
    const before = await handle.stat();
    if (!before.isFile() || before.nlink !== 1 || before.size > maximum || before.size !== info.size || before.ino !== info.ino || before.dev !== info.dev) throw new Error('distribution-source-changed');
    const bytes = Buffer.alloc(before.size + 1); let offset = 0;
    while (offset < bytes.length) {
      options.signal?.throwIfAborted();
      const part = await handle.read(bytes, offset, Math.min(64 * 1024, bytes.length - offset), offset); if (!part.bytesRead) break; offset += part.bytesRead;
    }
    const after = await handle.stat();
    if (offset !== before.size || after.size !== before.size || after.mtimeMs !== before.mtimeMs || after.ctimeMs !== before.ctimeMs) throw new Error('distribution-source-changed');
    return bytes.subarray(0, offset);
  } finally { await handle.close(); }
}

/** One cache shared by the three local publisher previews. Always settle all admitted file reads before releasing the source lock. */
export function createPublicationPayloadSnapshot(jobDir: string, signal: AbortSignal) {
  const cache = new Map<PublicationPayloadPath, Promise<Buffer>>(); let reserved = 0;
  const read: PublicationPayloadReader = relative => {
    if (!(paths as readonly string[]).includes(relative)) return Promise.reject(new Error('publication-payload-path-refused'));
    const key = relative as PublicationPayloadPath, existing = cache.get(key); if (existing) return existing;
    const max = key.endsWith('publication-metadata-draft.json') ? 256 * 1024 : key.endsWith('signoff-ledger.json') ? 1024 * 1024
      : key.endsWith('.csv') ? limits.fileBytes : 16 * 1024 * 1024;
    const reading = readPublicationPayloadFile(jobDir, relative, max, { signal, reserve(bytes) {
      reserved += bytes; if (reserved > limits.sourceBytes) throw new Error('publication-payload-total-limit');
    } });
    cache.set(key, reading); return reading;
  };
  const settle = () => Promise.allSettled([...cache.values()]);
  return { read, settle,
    async snapshot(): Promise<NonNullable<PublicationHandoff['source']>> {
      const results = await settle(), requested = [...cache.keys()];
      const files: NonNullable<PublicationHandoff['source']>['files'] = [], unavailable: PublicationPayloadPath[] = [];
      results.forEach((result, i) => { if (result.status === 'fulfilled') files.push({ path: requested[i], bytes: result.value.length, sha256: digest(result.value) }); else unavailable.push(requested[i]); });
      files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0); unavailable.sort();
      const value = { files, unavailable, notRead: paths.filter(p => !cache.has(p)), bytes: files.reduce((n, f) => n + f.bytes, 0), sha256: '' };
      value.sha256 = digest(publicationPayloadContent(value)); return value;
    }
  };
}
