import { constants } from 'node:fs';
import { lstat, open } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { CSV_REVIEW_LIMITS, type PreservationProof } from '@sodpub/core';
import { runtimeDirectory } from './nodeRuntimeFiles.js';

/** Domain-owned exclusive draft/compilation writer; partial files remain inspection barriers. */
export async function writeCsvReviewFile(file: string, bytes: Buffer, maximum: number): Promise<PreservationProof> {
  if (!Number.isSafeInteger(maximum) || maximum < 1 || maximum > CSV_REVIEW_LIMITS.submissionBytes || !Buffer.isBuffer(bytes) || bytes.length > maximum) throw new Error('csv-review-file-limit');
  const retained = Buffer.from(bytes), absolute = path.resolve(file); await runtimeDirectory(path.dirname(absolute));
  const handle = await open(absolute, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | (constants.O_NOFOLLOW ?? 0), 0o600);
  try {
    const created = await handle.stat(); if (!created.isFile() || created.nlink !== 1 || created.size !== 0) throw new Error('csv-review-file-unsafe');
    const digest = createHash('sha256'); let position = 0;
    while (position < retained.length) {
      const length = Math.min(65536, retained.length - position), chunk = retained.subarray(position, position + length); let written = 0;
      while (written < length) { const result = await handle.write(chunk, written, length - written, position + written); if (!result.bytesWritten) throw new Error('csv-review-write-incomplete'); written += result.bytesWritten; }
      digest.update(chunk); position += length;
    }
    await handle.sync(); const held = await handle.stat(), observed = await lstat(absolute);
    if (!held.isFile() || !observed.isFile() || observed.isSymbolicLink() || held.nlink !== 1 || observed.nlink !== 1 || held.size !== retained.length || observed.size !== retained.length
      || held.ino !== created.ino || held.dev !== created.dev || observed.ino !== created.ino || observed.dev !== created.dev) throw new Error('csv-review-write-unconfirmed');
    await runtimeDirectory(path.dirname(absolute)); return { bytes: retained.length, sha256: digest.digest('hex') };
  } finally { await handle.close(); }
}
