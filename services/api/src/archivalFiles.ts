import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { copyFile, lstat, mkdir, open, readdir, realpath } from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import path from "node:path";
import { ARCHIVAL_RELEASE_LIMITS as limits, type ArchivalFile } from "@sodpub/core";

export class ArchiveError extends Error {
  constructor(public code: string, public status = 409) { super(code); }
}
export const archiveDigest = (value: string | Uint8Array) => createHash("sha256").update(value).digest("hex");
export const validArchiveId = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
export const validArchiveDigest = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
export const validArchivePath = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 512
  && !/[\\:\u0000-\u001f\u007f]/.test(value) && value.split("/").every(part => part !== "" && part !== "." && part !== ".." && !/[. ]$/.test(part));

export async function requireArchiveDirectory(directory: string) {
  const info = await lstat(directory);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new ArchiveError("archive-directory-unsafe");
  return realpath(directory);
}

export async function archiveJobPaths(dataDir: string, jobId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(jobId)) throw new ArchiveError("invalid-job-id", 400);
  const base = await realpath(dataDir);
  const root = path.join(base, jobId);
  await requireArchiveDirectory(root);
  const jobDir = path.join(root, "sodpub-output");
  const store = path.join(root, "archival-releases");
  // Coordinate with the API's configured lexical data path, even when that base is a legitimate volume alias/junction.
  const lockDir = path.join(path.resolve(dataDir), jobId, "sodpub-output");
  return { root, jobDir, store, lockDir };
}

/** Hash through positional reads; leave an existing handle available for a later pinned download. */
export async function hashOpenArchiveFile(handle: FileHandle, maximum: number) {
    const before = await handle.stat();
    if (!before.isFile() || before.size > maximum || before.size < 0) throw new ArchiveError("archive-size-limit", 413);
    const hash = createHash("sha256"), buffer = Buffer.alloc(64 * 1024); let bytes = 0;
    for (;;) {
      const read = await handle.read(buffer, 0, Math.min(buffer.length, maximum - bytes + 1), bytes);
      if (read.bytesRead === 0) break;
      bytes += read.bytesRead;
      if (bytes > maximum) throw new ArchiveError("archive-size-limit", 413);
      hash.update(buffer.subarray(0, read.bytesRead));
    }
    const after = await handle.stat();
    if (bytes !== before.size || after.size !== before.size || after.mtimeMs !== before.mtimeMs) throw new ArchiveError("archive-file-changed");
    return { bytes, sha256: hash.digest("hex") };
}

export async function hashArchiveFile(file: string, maximum: number) {
  const linkInfo = await lstat(file);
  if (!linkInfo.isFile() || linkInfo.isSymbolicLink()) throw new ArchiveError("archive-file-unsafe");
  const handle = await open(file, "r");
  try { return await hashOpenArchiveFile(handle, maximum);
  } finally { await handle.close(); }
}

export async function readArchiveJson(file: string, maximum = limits.receiptBytes) {
  const info = await lstat(file);
  if (!info.isFile() || info.isSymbolicLink()) throw new ArchiveError("archive-file-unsafe");
  if (info.size > maximum) throw new ArchiveError("archive-json-limit", 413);
  const handle = await open(file, "r");
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > maximum) throw new ArchiveError("archive-json-limit", 413);
    const bytes = Buffer.alloc(stat.size + 1);
    let offset = 0;
    while (offset < bytes.length) {
      const read = await handle.read(bytes, offset, bytes.length - offset, offset);
      if (read.bytesRead === 0) break;
      offset += read.bytesRead;
    }
    if (offset !== stat.size || (await handle.stat()).mtimeMs !== stat.mtimeMs) throw new ArchiveError("archive-file-changed");
    const body = bytes.subarray(0, offset);
    return { value: JSON.parse(body.toString("utf8")) as unknown, sha256: archiveDigest(body), bytes: offset };
  } finally { await handle.close(); }
}

/** Walk regular files only; paths, depth, entries and total bytes are bounded before hashing. */
export async function archivalInventory(directory: string, hashes = true, partialStore = false) {
  await requireArchiveDirectory(directory);
  const files: ArchivalFile[] = []; let bytes = 0, entries = 0;
  const visit = async (relative: string, depth: number): Promise<void> => {
    if (depth > 64) throw new ArchiveError("archive-depth-limit", 413);
    const names = (await readdir(path.join(directory, relative))).sort();
    for (const name of names) {
      if (++entries > limits.entries + (partialStore ? 16 : 0)) throw new ArchiveError("archive-entry-limit", 413);
      const child = relative ? relative + "/" + name : name;
      if (!validArchivePath(child)) throw new ArchiveError("archive-path-unsafe");
      const file = path.join(directory, child), info = await lstat(file);
      if (info.isSymbolicLink()) throw new ArchiveError("archive-symlink-refused");
      if (info.isDirectory()) { await visit(child, depth + 1); continue; }
      if (!info.isFile()) throw new ArchiveError("archive-file-unsafe");
      bytes += info.size;
      if (files.length >= limits.files + (partialStore ? 8 : 0) || bytes > (partialStore ? limits.sourceBytes + limits.archiveBytes + 2 * limits.receiptBytes : limits.sourceBytes)) throw new ArchiveError("archive-source-limit", 413);
      const observed = hashes ? await hashArchiveFile(file, Math.min(limits.sourceBytes, info.size)) : { bytes: info.size, sha256: "" };
      if (observed.bytes !== info.size) throw new ArchiveError("archive-file-changed");
      files.push({ path: child, ...observed });
    }
  };
  await visit("", 0);
  files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return { files, bytes, sha256: hashes ? archiveDigest(JSON.stringify(files)) : null };
}

export async function copyArchivalFiles(source: string, target: string, files: ArchivalFile[]) {
  await mkdir(target, { mode: 0o700 });
  for (const file of files) {
    const src = path.join(source, file.path), dst = path.join(target, file.path);
    const stat = await lstat(src);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new ArchiveError("archive-file-unsafe");
    await mkdir(path.dirname(dst), { recursive: true, mode: 0o700 });
    await copyFile(src, dst, constants.COPYFILE_EXCL);
  }
}
