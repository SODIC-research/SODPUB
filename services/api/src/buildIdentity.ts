import { createHash } from 'node:crypto';
import { lstat, open, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILD_INPUT_FILES, BUILD_INPUT_ROOTS, BUILD_OUTPUT_ROOTS, BUILD_LIMITS as limits, buildInputExcluded, buildOutputExcluded, buildSafePath,
  isBuildIdentity, buildSummary, canonicalBuildIdentity, canonicalBuildGroup, SODPUB_VERSION,
  type BuildIdentity, type BuildObservation, type BuildVerification } from '@sodpub/core';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const sha256 = (bytes: string | Uint8Array) => createHash('sha256').update(bytes).digest('hex');
class InvalidRecord extends Error {}
const missing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';
async function readFile(relative: string, maximum: number, signal: AbortSignal, raw = false) {
  const file = path.isAbsolute(relative) ? relative : path.join(root, ...relative.split('/'));
  const before = await lstat(file);
  if (!before.isFile() || before.isSymbolicLink() || before.size > maximum) throw new InvalidRecord();
  const held = await open(file, 'r'), hash = createHash('sha256'), parts: Buffer[] = []; let bytes = 0;
  try {
    const buffer = Buffer.alloc(65536);
    for (;;) {
      signal.throwIfAborted(); const next = await held.read(buffer, 0, buffer.length, bytes); if (!next.bytesRead) break;
      bytes += next.bytesRead; if (bytes > before.size || bytes > maximum) throw new InvalidRecord();
      const part = buffer.subarray(0, next.bytesRead); hash.update(part); if (raw) parts.push(Buffer.from(part));
    }
    const after = await lstat(file), info = await held.stat();
    if (bytes !== before.size || after.isSymbolicLink() || before.ino !== after.ino || before.dev !== after.dev || before.mtimeMs !== after.mtimeMs
      || info.ino !== before.ino || info.dev !== before.dev || info.size !== before.size || info.mtimeMs !== before.mtimeMs) throw new InvalidRecord();
    return { bytes, sha256: hash.digest('hex'), raw: raw ? Buffer.concat(parts) : undefined };
  } finally { await held.close(); }
}
async function currentPaths(group: 'source' | 'output', signal: AbortSignal) {
  const found: string[] = []; let count = 0;
  async function visit(relative: string, depth = 0) {
    signal.throwIfAborted();
    if (depth > 24 || !buildSafePath(relative)) throw new InvalidRecord();
    if (group === 'source' ? buildInputExcluded(relative) : buildOutputExcluded(relative)) return;
    let info;
    try { info = await lstat(path.join(root, ...relative.split('/'))); } catch (error) { if (missing(error)) return; throw error; }
    if (info.isSymbolicLink()) throw new InvalidRecord();
    if (info.isFile()) { found.push(relative); if (found.length > limits.files) throw new InvalidRecord(); return; }
    if (!info.isDirectory()) throw new InvalidRecord();
    const names = await readdir(path.join(root, ...relative.split('/'))); count += names.length; if (count > limits.entries) throw new InvalidRecord();
    for (const name of names) await visit(relative + '/' + name, depth + 1);
  }
  for (const relative of group === 'source' ? [...BUILD_INPUT_FILES, ...BUILD_INPUT_ROOTS] : BUILD_OUTPUT_ROOTS.api) await visit(relative);
  return found.sort();
}
const initialVerification = (): BuildVerification => ({ state: 'not-requested', checkedFiles: 0, changed: 0, missing: 0, unexpected: 0, findings: [], findingsTruncated: false });
async function verify(record: BuildIdentity, signal: AbortSignal): Promise<BuildVerification> {
  const result = initialVerification(), finding = (file: string, reason: 'changed' | 'missing' | 'unexpected') => {
    result[reason]++; if (result.findings.length < limits.findings) result.findings.push({ path: file, reason }); else result.findingsTruncated = true;
  };
  try {
    for (const group of ['source', 'output'] as const) {
      const paths = await currentPaths(group, signal), observed = new Set(paths), expected = new Set(record[group].entries.map(file => file.path)); let bytes = 0;
      for (const file of record[group].entries) {
        signal.throwIfAborted(); result.checkedFiles++;
        if (!observed.has(file.path)) { finding(file.path, 'missing'); continue; }
        const current = await readFile(file.path, limits.fileBytes, signal); bytes += current.bytes;
        if (bytes > limits.bytes) throw new InvalidRecord();
        if (current.bytes !== file.bytes || current.sha256 !== file.sha256) finding(file.path, 'changed');
      }
      for (const file of paths) if (!expected.has(file)) finding(file, 'unexpected');
      if (JSON.stringify(paths) !== JSON.stringify(await currentPaths(group, signal))) throw new InvalidRecord();
    }
    result.state = result.changed + result.missing + result.unexpected ? 'different' : 'matched';
  } catch { result.state = 'unavailable'; }
  return result;
}
/** Read-only disk observations. No Docker socket, environment dump or job mutation. */
export async function observeBuildIdentity(verifyFiles: boolean, signal: AbortSignal): Promise<BuildObservation> {
  const result: BuildObservation = { schemaVersion: 'sodpub-build-observation-1', observedAt: new Date().toISOString(), applicationVersion: SODPUB_VERSION,
    executionMode: path.extname(fileURLToPath(import.meta.url)) === '.ts' ? 'typescript-source' : 'compiled-js', runtime: { node: process.version, platform: process.platform, arch: process.arch },
    recordState: 'absent', record: null, verification: initialVerification() };
  let record: BuildIdentity, originalHash: string;
  try {
    const location = process.env.SODPUB_BUILD_IDENTITY_FILE ? path.resolve(root, process.env.SODPUB_BUILD_IDENTITY_FILE) : path.join(root, '.sodpub-build/api.json');
    const bytes = await readFile(location, limits.manifest, signal, true); originalHash = bytes.sha256;
    const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.raw));
    if (!isBuildIdentity(value) || value.component !== 'api' || sha256(canonicalBuildGroup(value.source)) !== value.source.sha256
      || sha256(canonicalBuildGroup(value.output)) !== value.output.sha256 || sha256(canonicalBuildIdentity(value)) !== value.identitySha256) throw new InvalidRecord();
    record = value; result.recordState = 'valid'; result.record = buildSummary(record);
    if (verifyFiles) {
      result.verification = await verify(record, signal);
      if ((await readFile(location, limits.manifest, signal)).sha256 !== originalHash) result.verification.state = 'unavailable';
    }
  } catch (error) { result.recordState = missing(error) ? 'absent' : error instanceof SyntaxError || error instanceof InvalidRecord ? 'invalid' : 'unavailable'; result.record = null;
    if (verifyFiles) result.verification.state = 'unavailable'; }
  result.observedAt = new Date().toISOString(); return result;
}
