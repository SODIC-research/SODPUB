import path from 'node:path';
import { constants, type Stats } from 'node:fs';
import { lstat, stat, realpath, readlink, opendir, open, mkdir, symlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { NODE_RUNTIME_LIMITS as limits, nodeRuntimePath, nodeRuntimeTreeContent, isNodeRuntimeTree, type NodeRuntimeTree, type NodeRuntimeFile, type NodeRuntimeLink, type NodeRuntimePrepared } from '@sodpub/core';
export class NodeRuntimeError extends Error { constructor(code = 'node-runtime-unavailable') { super(code); } }
export const runtimeDigest = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex');
export const runtimeEncode = (value: unknown) => Buffer.from(JSON.stringify(value, null, 2) + '\n');
export const runtimeContains = (a: string, b: string) => { const rel = path.relative(a, b); return rel === '' || rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel); };
export const runtimeLocal = (root: string, relative: string) => path.join(root, ...relative.split('/'));
const missing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';
const check = (signal: AbortSignal) => signal.throwIfAborted();
export async function runtimeDirectory(input: string) {
  const absolute = path.resolve(input), chain: string[] = []; let cursor = absolute;
  for (;;) { chain.push(cursor); const parent = path.dirname(cursor); if (parent === cursor) break; cursor = parent; }
  for (const directory of chain.reverse()) { const info = await lstat(directory); if (!info.isDirectory() || info.isSymbolicLink()) throw new NodeRuntimeError('node-runtime-linked-directory'); }
  const resolved = await realpath(absolute); if (path.relative(resolved, absolute) !== '') throw new NodeRuntimeError('node-runtime-linked-directory'); return resolved;
}
export async function runtimeNoClaims(directory: string) {
  for (let cursor = path.resolve(directory);; cursor = path.dirname(cursor)) {
    for (const name of ['.api-owner.json', '.api-owner-maintenance.json', '.api-restore-in-progress.json']) {
      try { await lstat(path.join(cursor, name)); } catch (error) { if (missing(error)) continue; throw error; }
      throw new NodeRuntimeError('node-runtime-offline-confirmation-required');
    }
    if (cursor === path.dirname(cursor)) return;
  }
}
export async function runtimeTopEntries(directory: string, maximum: number) {
  const found = []; const held = await opendir(directory);
  for await (const entry of held) { if (found.length >= maximum) throw new NodeRuntimeError('node-runtime-layout-limit'); found.push(entry); }
  return found;
}
function regular(info: Stats, maximum: number) {
  if (!info.isFile() || info.isSymbolicLink() || info.nlink < 1 || !Number.isSafeInteger(info.size) || info.size < 0 || info.size > maximum) throw new NodeRuntimeError('node-runtime-file-unsupported');
}
function same(a: Stats, b: Stats) { return a.ino === b.ino && a.dev === b.dev && a.size === b.size && a.mtimeMs === b.mtimeMs && a.ctimeMs === b.ctimeMs && a.nlink === b.nlink && (a.mode & 0o777) === (b.mode & 0o777); }
/** Stream actual bytes; hardlinks are read as independent paths, never recreated as shared inode identities. */
export async function runtimeFile(source: string, signal: AbortSignal, options: { maximum?: number; retain?: boolean; destination?: string; expected?: NodeRuntimeFile; mode?: number; compareMode?: boolean } = {}) {
  check(signal); const maximum = options.maximum ?? limits.fileBytes;
  if (!Number.isSafeInteger(maximum) || maximum < 0 || maximum > limits.fileBytes) throw new NodeRuntimeError('node-runtime-file-limit');
  const absolute = path.resolve(source); await runtimeDirectory(path.dirname(absolute)); const before = await lstat(absolute); regular(before, maximum);
  const input = await open(absolute, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  let output: Awaited<ReturnType<typeof open>> | undefined;
  try {
    const held = await input.stat(); regular(held, maximum); if (!same(before, held)) throw new NodeRuntimeError('node-runtime-source-changed');
    if (options.destination) { await runtimeDirectory(path.dirname(options.destination)); output = await open(options.destination, 'wx', 0o600); }
    const hash = createHash('sha256'), buffer = Buffer.alloc(64 * 1024), chunks: Buffer[] = []; let bytes = 0;
    for (;;) {
      check(signal); const next = await input.read(buffer, 0, Math.min(buffer.length, maximum - bytes + 1), bytes); if (!next.bytesRead) break;
      bytes += next.bytesRead; if (bytes > maximum || bytes > before.size) throw new NodeRuntimeError('node-runtime-source-changed');
      const part = buffer.subarray(0, next.bytesRead); hash.update(part); if (options.retain) chunks.push(Buffer.from(part));
      if (output) { let offset = 0; while (offset < part.length) { const written = await output.write(part, offset, part.length - offset, bytes - part.length + offset); if (!written.bytesWritten) throw new NodeRuntimeError('node-runtime-write-failed'); offset += written.bytesWritten; } }
    }
    const after = await input.stat(), observed = await lstat(absolute);
    if (bytes !== before.size || !same(before, after) || !same(before, observed) || observed.isSymbolicLink()) throw new NodeRuntimeError('node-runtime-source-changed');
    const proof = { bytes, sha256: hash.digest('hex'), mode: before.mode & 0o777 };
    if (options.expected && (proof.bytes !== options.expected.bytes || proof.sha256 !== options.expected.sha256 || options.compareMode !== false && proof.mode !== options.expected.mode)) throw new NodeRuntimeError('node-runtime-file-proof-mismatch');
    if (output) { await output.sync(); await output.chmod(options.mode ?? proof.mode); }
    return { ...proof, data: options.retain ? Buffer.concat(chunks) : undefined };
  } finally { await output?.close(); await input.close(); }
}
export async function runtimeJson(file: string, signal: AbortSignal, maximum: number = limits.manifestBytes) {
  const result = await runtimeFile(file, signal, { maximum, retain: true });
  return { ...result, value: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(result.data)) as unknown };
}
export async function runtimeWrite(file: string, bytes: Buffer, maximum = limits.manifestBytes) {
  if (bytes.length > maximum) throw new NodeRuntimeError('node-runtime-metadata-limit'); await runtimeDirectory(path.dirname(file));
  const handle = await open(file, 'wx', 0o600);
  try { let at = 0; while (at < bytes.length) { const next = await handle.write(bytes, at, Math.min(64 * 1024, bytes.length - at), at); if (!next.bytesWritten) throw new NodeRuntimeError('node-runtime-write-failed'); at += next.bytesWritten; } await handle.sync(); }
  finally { await handle.close(); }
  return { bytes: bytes.length, sha256: runtimeDigest(bytes) };
}
export function runtimeScanner(projectRoot: string, signal: AbortSignal, options: { skip?: (relative: string) => boolean; links?: boolean } = {}) {
  const tree: NodeRuntimeTree = { directories: [], files: [], links: [], bytes: 0, sha256: '' }, sources = new Map<string, string>(); let entries = 0;
  const occupied = new Set<string>();
  const visit = async (absolute: string, logical: string, depth = 0): Promise<void> => {
    check(signal); if (depth > limits.depth || !nodeRuntimePath(logical) || occupied.has(logical)) throw new NodeRuntimeError('node-runtime-path-unsupported');
    const relative = logical.startsWith('project/') ? logical.slice(8) : logical;
    if (options.skip?.(relative)) return;
    const info = await lstat(absolute); occupied.add(logical);
    if (info.isSymbolicLink()) {
      if (options.links === false || !logical.startsWith('project/')) throw new NodeRuntimeError('node-runtime-unexpected-link');
      const text = await readlink(absolute), target = await realpath(absolute), targetInfo = await stat(absolute), rel = path.relative(projectRoot, target).split(path.sep).join('/');
      const targetPath = 'project/' + rel;
      if (!runtimeContains(projectRoot, target) || !nodeRuntimePath(targetPath) || !targetInfo.isFile() && !targetInfo.isDirectory()
        || runtimeContains(absolute, target) || runtimeContains(target, absolute) || text !== await readlink(absolute) || path.relative(target, await realpath(absolute)) !== '') throw new NodeRuntimeError('node-runtime-external-or-changing-link');
      tree.links.push({ path: logical, target: targetPath, kind: targetInfo.isDirectory() ? 'directory' : 'file', originalTextSha256: runtimeDigest(text) });
      if (tree.links.length > limits.links) throw new NodeRuntimeError('node-runtime-entry-limit'); return;
    }
    if (info.isDirectory()) {
      tree.directories.push(logical); if (tree.directories.length > limits.directories) throw new NodeRuntimeError('node-runtime-entry-limit');
      const held = await opendir(absolute);
      for await (const child of held) { if (++entries > limits.entries) throw new NodeRuntimeError('node-runtime-entry-limit'); await visit(path.join(absolute, child.name), logical + '/' + child.name, depth + 1); } return;
    }
    regular(info, limits.fileBytes); const proof = await runtimeFile(absolute, signal); tree.bytes += proof.bytes;
    if (tree.bytes > limits.bytes || tree.files.length >= limits.files) throw new NodeRuntimeError('node-runtime-byte-limit');
    tree.files.push({ path: logical, bytes: proof.bytes, sha256: proof.sha256, mode: proof.mode }); sources.set(logical, absolute);
  };
  return { visit, addDirectory(logical: string) { if (!nodeRuntimePath(logical) || occupied.has(logical)) throw new NodeRuntimeError(); occupied.add(logical); tree.directories.push(logical); },
    async optional(absolute: string, logical: string) { try { await lstat(absolute); } catch (error) { if (missing(error)) return; throw error; } await visit(absolute, logical); },
    finish() { tree.directories.sort(); tree.files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0); tree.links.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
      tree.sha256 = runtimeDigest(nodeRuntimeTreeContent(tree)); if (!isNodeRuntimeTree(tree)) throw new NodeRuntimeError('node-runtime-tree-incomplete-or-unsupported'); return { tree, sources }; } };
}
export async function scanRuntimeLayout(root: string, signal: AbortSignal, links = true) {
  const scanner = runtimeScanner(path.join(root, 'project'), signal, { links });
  await scanner.visit(path.join(root, 'project'), 'project'); await scanner.visit(path.join(root, 'runtime'), 'runtime'); return scanner.finish().tree;
}
export async function copyRuntimeTree(tree: NodeRuntimeTree, source: (file: NodeRuntimeFile) => string, destination: string, signal: AbortSignal, options: { sourceMode?: boolean; targetPrivate?: boolean } = {}) {
  for (const directory of [...tree.directories].sort((a, b) => a.split('/').length - b.split('/').length || (a < b ? -1 : a > b ? 1 : 0))) {
    check(signal); await mkdir(runtimeLocal(destination, directory), { mode: 0o700 });
  }
  for (const file of tree.files) { check(signal); await runtimeFile(source(file), signal, { destination: runtimeLocal(destination, file.path), expected: file,
    compareMode: options.sourceMode !== false, mode: options.targetPrivate ? 0o600 : file.mode }); }
}
export async function realizeRuntimeLinks(root: string, links: NodeRuntimeLink[], signal: AbortSignal): Promise<NodeRuntimePrepared['links']> {
  const realized: NodeRuntimePrepared['links'] = [];
  for (const link of links) {
    check(signal); const location = runtimeLocal(root, link.path), target = runtimeLocal(root, link.target); await runtimeDirectory(path.dirname(location));
    const representation = process.platform === 'win32' && link.kind === 'directory' ? 'junction' : 'symlink';
    await symlink(representation === 'junction' ? target : path.relative(path.dirname(location), target), location, representation === 'junction' ? 'junction' : link.kind === 'directory' ? 'dir' : 'file');
    if (path.relative(await realpath(location), await realpath(target)) !== '') throw new NodeRuntimeError('node-runtime-link-target-mismatch');
    realized.push({ ...link, representation, textSha256: runtimeDigest(await readlink(location)) });
  }
  // Only retain fields declared by the materialization protocol, not the original link spelling hash.
  return realized.map(({ path, target, kind, representation, textSha256 }) => ({ path, target, kind, representation, textSha256 }));
}
