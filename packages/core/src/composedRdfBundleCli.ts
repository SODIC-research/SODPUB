import path from 'node:path';
import { lstat, open } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { inspectComposedRdfBundle } from './composedRdfBundle.js';
import { COMPOSED_RDF_BUNDLE_LIMITS, ComposedRdfBundleError, isComposedRdfBundleHash, type ComposedRdfBundlePins } from './composedRdfBundleContract.js';

const usage = 'Usage: node packages/core/dist/composedRdfBundleCli.js <bundle.zip> [--receipt-sha256 <hash>] [--bundle-sha256 <hash>]';
export async function readRdfArtifactFile(file: string, maximumBytes: number = COMPOSED_RDF_BUNDLE_LIMITS.bytes) {
  const info = await lstat(file);
  if (!info.isFile() || info.isSymbolicLink()) throw new Error('bundle-file-unavailable');
  if (!info.size || info.size > maximumBytes) throw new ComposedRdfBundleError('bundle-limit');
  const handle = await open(file, 'r');
  try {
    const before = await handle.stat();
    if (!before.isFile() || before.size !== info.size || before.ino !== info.ino || before.dev !== info.dev) throw new Error('bundle-file-unavailable');
    const bytes = Buffer.alloc(before.size + 1); let offset = 0;
    while (offset < bytes.length) {
      const read = await handle.read(bytes, offset, bytes.length - offset, offset); if (!read.bytesRead) break; offset += read.bytesRead;
    }
    const after = await handle.stat();
    if (offset !== before.size || after.size !== before.size || after.mtimeMs !== before.mtimeMs) throw new Error('bundle-file-unavailable');
    return bytes.subarray(0, offset);
  } finally { await handle.close(); }
}
export async function runComposedRdfBundleCli(args: string[]) {
  if (args.length === 1 && args[0] === '--help') { process.stdout.write(usage + '\n'); return 0; }
  if (!args[0] || args[0].startsWith('--') || args.length % 2 !== 1) { process.stderr.write(usage + '\n'); return 2; }
  const pins: ComposedRdfBundlePins = {};
  for (let index = 1; index < args.length; index += 2) {
    const key = args[index] === '--receipt-sha256' ? 'receiptSha256' : args[index] === '--bundle-sha256' ? 'bundleSha256' : null;
    if (!key || pins[key] !== undefined || !isComposedRdfBundleHash(args[index + 1])) { process.stderr.write(usage + '\n'); return 2; }
    pins[key] = args[index + 1];
  }
  try {
    const bytes = await readRdfArtifactFile(path.resolve(args[0]));
    const result = await inspectComposedRdfBundle(bytes, value => createHash('sha256').update(value).digest('hex'), pins);
    process.stdout.write(JSON.stringify(result, null, 2) + '\n'); return 0;
  } catch (error) {
    process.stderr.write(JSON.stringify({ error: error instanceof ComposedRdfBundleError ? error.code : 'bundle-file-unavailable' }) + '\n'); return 1;
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await runComposedRdfBundleCli(process.argv.slice(2));
