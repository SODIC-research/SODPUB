import path from 'node:path';
import { constants } from 'node:fs';
import { lstat, realpath, open } from 'node:fs/promises';
export class FrontendServerError extends Error {}
/** @param {string} input */
export async function staticDirectory(input) {
  const absolute = path.resolve(input), ancestors = []; let cursor = absolute;
  for (;;) { ancestors.push(cursor); const next = path.dirname(cursor); if (next === cursor) break; cursor = next; }
  for (const directory of ancestors.reverse()) { const value = await lstat(directory); if (!value.isDirectory() || value.isSymbolicLink()) throw new FrontendServerError('frontend-linked-static-directory'); }
  if (path.relative(await realpath(absolute), absolute)) throw new FrontendServerError('frontend-linked-static-directory'); return absolute;
}
/** Decode one time, before filesystem resolution; the static root never handles API paths.
 * @param {string} pathname @returns {string[]} */
export function staticSegments(pathname) {
  const raw = pathname.split('/'); if (raw.shift() !== '') throw new FrontendServerError('frontend-invalid-path');
  if (raw.at(-1) === '') raw.pop();
  return raw.map(segment => {
    const value = decodeURIComponent(segment);
    if (!value || value.startsWith('.') || /[\\/:\u0000-\u001f\u007f]/.test(value) || Buffer.byteLength(value) > 255) throw new FrontendServerError('frontend-invalid-path'); return value;
  });
}
/** @param {string} root @param {string[]} segments @param {number} [maximum] */
export async function staticFile(root, segments, maximum = 32 * 1024 * 1024) {
  if (!segments.length || segments.length > 32 || segments.some(s => !s || s.startsWith('.') || /[\\/:\u0000-\u001f\u007f]/.test(s))) throw new FrontendServerError('frontend-invalid-path');
  const file = path.join(root, ...segments); await staticDirectory(path.dirname(file));
  const before = await lstat(file);
  if (!before.isFile() || before.isSymbolicLink() || !Number.isSafeInteger(before.size) || before.size > maximum) throw new FrontendServerError('frontend-static-file-unavailable');
  const handle = await open(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const held = await handle.stat(), current = await lstat(file);
    if (!held.isFile() || held.ino !== before.ino || held.dev !== before.dev || held.size !== before.size || held.mtimeMs !== before.mtimeMs || held.ctimeMs !== before.ctimeMs
      || current.isSymbolicLink() || current.ino !== held.ino || current.dev !== held.dev || current.size !== held.size || current.mtimeMs !== held.mtimeMs || current.ctimeMs !== held.ctimeMs) throw new FrontendServerError('frontend-static-file-changed');
    return { handle, bytes: held.size };
  } catch (error) { await handle.close(); throw error; }
}
/** @param {string} root @param {string} name @param {number} maximum */
export async function staticText(root, name, maximum) {
  const file = await staticFile(root, [name], maximum);
  try {
    const buffer = Buffer.alloc(Math.min(maximum + 1, file.bytes + 1)); let bytes = 0;
    while (bytes < buffer.length) { const next = await file.handle.read(buffer, bytes, buffer.length - bytes, bytes); if (!next.bytesRead) break; bytes += next.bytesRead; }
    if (bytes !== file.bytes || bytes > maximum) throw new FrontendServerError('frontend-static-file-changed');
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, bytes));
  } finally { await file.handle.close(); }
}
