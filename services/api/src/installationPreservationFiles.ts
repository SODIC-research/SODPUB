import { createHash } from 'node:crypto';
import { constants, type Stats } from 'node:fs';
import { lstat, mkdir, open, opendir, realpath, type FileHandle } from 'node:fs/promises';
import path from 'node:path';
import { INSTALLATION_PRESERVATION_LIMITS as limits, canonicalPreservationInventory, isPreservationPath,
  INSTALLATION_MATERIALIZATION_CAPACITIES, installationPreservationLimits, installationMaterializationLimits, isInstallationCapacity,
  preservationHash, type InstallationCapacity, type PreservationInventory, type PreservationProof } from '@sodpub/core';

const chunkBytes = 64 * 1024;
const readFlags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0);
const toolRoot = path.resolve(import.meta.dirname, '../../..');
const markers = ['.api-owner.json', '.api-owner-maintenance.json', '.api-restore-in-progress.json'];
const protectedRoots = ['apps', 'services', 'packages', 'scripts', 'infra', 'docs', 'examples', 'node_modules',
  '.sodpub-build', '.git', '.github', '.agents', '.codex'];
const excludedRootFiles = new Set(['preservation.json', 'preservation.sha256']);
const digest = (bytes: string | Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const missing = (error: unknown) => (error as NodeJS.ErrnoException)?.code === 'ENOENT';
const samePath = (left: string, right: string) => path.relative(left, right) === '';
const contains = (parent: string, child: string) => {
  const relative = path.relative(parent, child);
  return relative === '' || relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
};

export class InstallationPreservationError extends Error {
  constructor(message = 'Installation preservation evidence could not be verified') {
    super(message); this.name = 'InstallationPreservationError';
  }
}
const fail = (): never => { throw new InstallationPreservationError(); };
const check = (signal: AbortSignal) => { if (signal.aborted) fail(); };
async function controlled<T>(run: () => Promise<T>): Promise<T> {
  try { return await run(); }
  catch (error) { if (error instanceof InstallationPreservationError) throw error; return fail(); }
}
function bound(maximum: number) {
  if (!Number.isSafeInteger(maximum) || maximum < 0 || maximum > limits.fileBytes) fail();
}
function regular(info: Stats, maximum: number) {
  if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || !Number.isSafeInteger(info.size)
    || info.size < 0 || info.size > maximum) fail();
}
function unchanged(before: Stats, after: Stats) {
  if (before.ino !== after.ino || before.dev !== after.dev || before.size !== after.size
    || before.mtimeMs !== after.mtimeMs || before.ctimeMs !== after.ctimeMs) fail();
}

/** Refuse linked components as well as a linked final directory. This is not OS-level fencing. */
async function canonicalDirectory(input: string): Promise<string> {
  const absolute = path.resolve(input), chain: string[] = []; let current = absolute;
  for (;;) {
    chain.push(current); const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  for (const directory of chain.reverse()) {
    const info = await lstat(directory);
    if (!info.isDirectory() || info.isSymbolicLink()) fail();
  }
  const canonical = await realpath(absolute);
  if (!samePath(canonical, absolute)) fail();
  return canonical;
}
async function regularSource(file: string, maximum: number) {
  const absolute = path.resolve(file);
  await canonicalDirectory(path.dirname(absolute));
  const before = await lstat(absolute); regular(before, maximum);
  return { absolute, before };
}
async function recheckSource(file: string, handle: FileHandle, before: Stats, maximum: number) {
  const held = await handle.stat(), current = await lstat(file);
  regular(held, maximum); regular(current, maximum);
  unchanged(before, held); unchanged(before, current);
  await canonicalDirectory(path.dirname(file));
}
async function writeAll(handle: FileHandle, bytes: Buffer, position: number) {
  let offset = 0;
  while (offset < bytes.length) {
    const result = await handle.write(bytes, offset, bytes.length - offset, position + offset);
    if (!Number.isSafeInteger(result.bytesWritten) || result.bytesWritten <= 0 || result.bytesWritten > bytes.length - offset) fail();
    offset += result.bytesWritten;
  }
}
async function recheckWritten(file: string, handle: FileHandle, created: Stats, bytes: number) {
  const held = await handle.stat(), current = await lstat(file);
  regular(held, limits.fileBytes); regular(current, limits.fileBytes);
  if (held.ino !== created.ino || held.dev !== created.dev || held.size !== bytes) fail();
  unchanged(held, current);
  await canonicalDirectory(path.dirname(file));
}

/** Hash all bounded bytes through a held file; retain only explicitly requested small metadata. */
export async function readPreservationFile(file: string, maximum: number, signal: AbortSignal, retain = false, metadataMaximum: number = limits.metadataBytes): Promise<{ proof: PreservationProof; bytes: Buffer }> {
  return controlled(async () => {
    check(signal); bound(maximum); if (!Number.isSafeInteger(metadataMaximum) || metadataMaximum < 0 || metadataMaximum > INSTALLATION_MATERIALIZATION_CAPACITIES.research.metadataBytes) fail();
    const { absolute, before } = await regularSource(file, maximum);
    if (retain && before.size > metadataMaximum) fail();
    const handle = await open(absolute, readFlags);
    try {
      const held = await handle.stat(); regular(held, maximum); unchanged(before, held);
      const hash = createHash('sha256'), buffer = Buffer.alloc(chunkBytes), parts: Buffer[] = []; let bytes = 0;
      for (;;) {
        check(signal);
        const result = await handle.read(buffer, 0, Math.min(buffer.length, maximum - bytes + 1), bytes);
        if (!result.bytesRead) break;
        bytes += result.bytesRead;
        if (bytes > maximum || bytes > before.size || retain && bytes > metadataMaximum) fail();
        const chunk = buffer.subarray(0, result.bytesRead); hash.update(chunk);
        if (retain) parts.push(Buffer.from(chunk));
      }
      check(signal);
      if (bytes !== before.size) fail();
      await recheckSource(absolute, handle, before, maximum); check(signal);
      return { proof: { bytes, sha256: hash.digest('hex') }, bytes: retain ? Buffer.concat(parts, bytes) : Buffer.alloc(0) };
    } finally { await handle.close(); }
  });
}

/** Exclusive streamed copies retain their partial destination on every failure. */
export async function copyPreservationFile(source: string, destination: string, expected: { sha256: string; bytes?: number }, signal: AbortSignal,
  maximum: number = limits.fileBytes): Promise<PreservationProof> {
  return controlled(async () => {
    check(signal); bound(maximum);
    if (!preservationHash(expected.sha256) || expected.bytes !== undefined && (!Number.isSafeInteger(expected.bytes) || expected.bytes < 0 || expected.bytes > maximum)) fail();
    const { absolute, before } = await regularSource(source, maximum), output = path.resolve(destination);
    if (expected.bytes !== undefined && expected.bytes !== before.size) fail();
    await canonicalDirectory(path.dirname(output)); check(signal);
    const input = await open(absolute, readFlags); let target: FileHandle | undefined;
    try {
      const held = await input.stat(); regular(held, maximum); unchanged(before, held);
      target = await open(output, 'wx', 0o600); const created = await target.stat(); regular(created, maximum);
      const hash = createHash('sha256'), buffer = Buffer.alloc(chunkBytes); let bytes = 0;
      for (;;) {
        check(signal);
        const result = await input.read(buffer, 0, Math.min(buffer.length, maximum - bytes + 1), bytes);
        if (!result.bytesRead) break;
        const position = bytes; bytes += result.bytesRead;
        if (bytes > maximum || bytes > before.size) fail();
        const chunk = buffer.subarray(0, result.bytesRead); hash.update(chunk);
        await writeAll(target, chunk, position);
      }
      check(signal); const proof = { bytes, sha256: hash.digest('hex') };
      if (bytes !== before.size || proof.sha256 !== expected.sha256 || expected.bytes !== undefined && bytes !== expected.bytes) fail();
      await recheckSource(absolute, input, before, maximum); check(signal);
      await target.sync(); await recheckWritten(output, target, created, bytes); check(signal);
      return proof;
    } finally {
      try { await target?.close(); } finally { await input.close(); }
    }
  });
}

export async function writePreservationFile(destination: string, bytes: Buffer, metadataMaximum: number = limits.metadataBytes): Promise<PreservationProof> {
  return controlled(async () => {
    if (!Number.isSafeInteger(metadataMaximum) || metadataMaximum < 0 || metadataMaximum > INSTALLATION_MATERIALIZATION_CAPACITIES.research.metadataBytes || !Buffer.isBuffer(bytes) || bytes.length > metadataMaximum) fail();
    // Capture the small metadata input before yielding; caller mutation must not change its proof.
    const retained = Buffer.from(bytes);
    const output = path.resolve(destination); await canonicalDirectory(path.dirname(output));
    const handle = await open(output, 'wx', 0o600);
    try {
      const created = await handle.stat(); regular(created, metadataMaximum);
      for (let position = 0; position < retained.length; position += chunkBytes) {
        await writeAll(handle, retained.subarray(position, Math.min(retained.length, position + chunkBytes)), position);
      }
      await handle.sync(); await recheckWritten(output, handle, created, retained.length);
      return { bytes: retained.length, sha256: digest(retained) };
    } finally { await handle.close(); }
  });
}

async function noClaimAncestors(directory: string) {
  let ancestor = directory;
  for (;;) {
    for (const marker of markers) {
      try { await lstat(path.join(ancestor, marker)); }
      catch (error) { if (missing(error)) continue; return fail(); }
      fail();
    }
    const parent = path.dirname(ancestor); if (parent === ancestor) break;
    ancestor = parent;
  }
}

/** Reserve only a fresh private directory, without acquiring, recovering or removing any ownership. */
export async function reservePreservationOutput(output: string, inputPaths: string[]): Promise<string> {
  return controlled(async () => {
    const resolved = path.resolve(output), basename = path.basename(resolved);
    const markerName = process.platform === 'win32' ? basename.toLowerCase() : basename;
    if (!isPreservationPath(basename) || basename.includes('/') || markers.includes(markerName)) fail();
    const parent = await canonicalDirectory(path.dirname(resolved)), destination = path.join(parent, basename);
    const installationRoot = await canonicalDirectory(toolRoot);
    if (contains(destination, installationRoot)) fail();
    for (const protectedRoot of protectedRoots) {
      const protectedPath = path.join(installationRoot, protectedRoot);
      if (contains(protectedPath, destination) || contains(destination, protectedPath)) fail();
    }
    for (const input of inputPaths) {
      const absolute = path.resolve(input), inputParent = await canonicalDirectory(path.dirname(absolute)), info = await lstat(absolute);
      if (info.isSymbolicLink() || !info.isDirectory() && (!info.isFile() || info.nlink !== 1)) fail();
      const canonical = await realpath(absolute);
      if (!samePath(canonical, absolute) || contains(destination, canonical) || contains(canonical, destination)) fail();
      await noClaimAncestors(info.isDirectory() ? canonical : inputParent);
    }
    await noClaimAncestors(parent);
    // Nonrecursive mkdir is the reservation: an existing destination is never reused.
    await mkdir(destination, { mode: 0o700 });
    await canonicalDirectory(destination); await noClaimAncestors(destination);
    return destination;
  });
}

/** Stream directory entries and file bytes; preserve empty directories and reject incomplete trees. */
export async function inventoryPreservation(directory: string, signal: AbortSignal, profile: 'preservation' | 'materialization' = 'preservation', capacity:InstallationCapacity='standard'): Promise<PreservationInventory> {
  return controlled(async () => {
    check(signal); if (profile !== 'preservation' && profile !== 'materialization' || !isInstallationCapacity(capacity)) fail();
    const selectedLimits = profile === 'materialization' ? installationMaterializationLimits(capacity) : installationPreservationLimits(capacity);
    const excluded = profile === 'materialization' ? new Set(['installation.json', 'installation.sha256']) : excludedRootFiles;
    const root = await canonicalDirectory(directory);
    const value: Omit<PreservationInventory, 'sha256'> = { directories: [], files: [], bytes: 0 }, seen = new Set<string>();
    let entries = 0;
    const walk = async (relative = ''): Promise<void> => {
      check(signal);
      const absolute = relative ? path.join(root, ...relative.split('/')) : root;
      const before = await lstat(absolute);
      if (!before.isDirectory() || before.isSymbolicLink()) fail();
      const handle = await opendir(absolute, { bufferSize: 32 });
      for await (const entry of handle) {
        check(signal);
        if (++entries > selectedLimits.files + selectedLimits.directories + excluded.size) fail();
        const name = relative ? relative + '/' + entry.name : entry.name, folded = name.toLowerCase();
        if (!isPreservationPath(name) || seen.has(folded) || entry.isSymbolicLink()) fail();
        seen.add(folded);
        const file = path.join(absolute, entry.name), info = await lstat(file);
        if (!relative && excluded.has(entry.name)) { regular(info, selectedLimits.metadataBytes); continue; }
        if (entry.isDirectory() && info.isDirectory() && !info.isSymbolicLink()) {
          if (value.directories.length >= selectedLimits.directories) fail();
          value.directories.push(name); await walk(name);
        } else if (entry.isFile() && info.isFile()) {
          if (value.files.length >= selectedLimits.files) fail();
          const maximum = Math.min(selectedLimits.fileBytes, selectedLimits.bytes - value.bytes); regular(info, maximum);
          const observed = await readPreservationFile(file, maximum, signal);
          value.bytes += observed.proof.bytes; value.files.push({ path: name, ...observed.proof });
        } else fail();
      }
      const after = await lstat(absolute);
      if (!after.isDirectory() || after.isSymbolicLink()) fail();
      unchanged(before, after); check(signal);
    };
    await walk();
    value.directories.sort(); value.files.sort((left, right) => left.path < right.path ? -1 : left.path > right.path ? 1 : 0);
    const canonical = canonicalPreservationInventory(value);
    if (Buffer.byteLength(canonical) > selectedLimits.metadataBytes) fail();
    check(signal); await canonicalDirectory(root);
    return { ...value, sha256: digest(canonical) };
  });
}
