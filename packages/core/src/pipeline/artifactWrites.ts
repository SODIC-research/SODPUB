import { AsyncLocalStorage } from 'node:async_hooks';
import { lstat, writeFile as fsWriteFile } from 'node:fs/promises';
import path from 'node:path';
import { WRITER_CHECKPOINT_LIMITS as limits } from '../writerCheckpointProtocol.js';
import { checkpointDirectory } from './checkpointFiles.js';

type Capture = { root: string; protectedFiles: Set<string>; files: Set<string>; directories: Set<string> };
const storage = new AsyncLocalStorage<Capture>();
export function artifactRelativePath(root: string, file: string) {
  const relative = path.relative(root, path.resolve(file)).split(path.sep).join('/');
  if (!relative || relative.length > limits.pathLength || /[\x00-\x1f\x7f\\]/.test(relative) || relative.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Artifact destination is outside the owned output tree');
  return relative;
}
async function destination(capture: Capture, file: string, isDirectory: boolean) {
  const relative = path.resolve(file) === capture.root && isDirectory ? '' : artifactRelativePath(capture.root, file);
  if (!isDirectory && capture.protectedFiles.has(relative)) throw new Error('A writer cannot overwrite an earlier committed writer output');
  await checkpointDirectory(capture.root);
  let current = capture.root;
  const parts = relative ? relative.split('/') : [];
  for (const [index, part] of parts.entries()) {
    current = path.join(current, part);
    const stat = await lstat(current).catch(error => { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error; });
    if (stat && (stat.isSymbolicLink() || (index < parts.length - 1 || isDirectory ? !stat.isDirectory() : !stat.isFile()))) throw new Error('Unsafe artifact write destination');
  }
  return relative;
}
/** No-op outside an explicitly owned writer scope. Record only successfully completed writes. */
export async function captureArtifactWrite<T>(file: string, produce: () => Promise<T>): Promise<T> {
  const capture = storage.getStore();
  if (!capture) return produce();
  const relative = await destination(capture, file, false);
  const result = await produce();
  // This mutable checksum belongs to finalization, not a writer receipt.
  if (relative !== 'checksums-sha256.txt') {
    capture.files.add(relative); if (capture.files.size > limits.files) throw new Error('Writer file limit exceeded');
  }
  return result;
}
export async function captureArtifactDirectory<T>(file: string, produce: () => Promise<T>): Promise<T> {
  const capture = storage.getStore(); if (!capture) return produce();
  const relative = await destination(capture, file, true), result = await produce();
  if (relative) { capture.directories.add(relative); if (capture.directories.size > limits.directories) throw new Error('Writer directory limit exceeded'); }
  return result;
}
export const writeArtifactFile = (file: string, value: string | Uint8Array, encoding: BufferEncoding = 'utf8') => captureArtifactWrite(file, () => fsWriteFile(file, value, encoding));
export async function captureWriterOutputs<T>(root: string, protectedFiles: Set<string>, produce: () => Promise<T>) {
  if (storage.getStore()) throw new Error('Nested writer capture is unsupported');
  const capture: Capture = { root: path.resolve(root), protectedFiles, files: new Set(), directories: new Set() };
  const result = await storage.run(capture, produce);
  for (const file of capture.files) {
    const parts = file.split('/');
    for (let index = 1; index < parts.length; index++) capture.directories.add(parts.slice(0, index).join('/'));
  }
  if (capture.directories.size > limits.directories) throw new Error('Writer directory limit exceeded');
  return { result, files: [...capture.files].sort(), directories: [...capture.directories].sort() };
}
