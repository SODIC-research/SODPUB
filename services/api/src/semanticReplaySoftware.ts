import path from 'node:path';
import { lstat, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { SEMANTIC_SOFTWARE_VERSION, SEMANTIC_REPLAY_LIMITS as limits, isSemanticSoftware, semanticSoftwareContent, type SemanticSoftware } from '@sodpub/core';
import { archiveDigest as digest } from './archivalFiles.js';
import { readPreservationFile } from './installationPreservationFiles.js';
const root = fileURLToPath(new URL('../../../', import.meta.url));
/** Observe trusted current files only. Never load/install/execute a retained code inventory. */
export async function captureSemanticReplaySoftware(signal: AbortSignal = new AbortController().signal): Promise<SemanticSoftware> {
  const mode = path.extname(fileURLToPath(import.meta.url)) === '.ts' ? 'typescript' : 'compiled', candidates: string[] = [];
  let directories = 0, visitedEntries = 0;
  const collect = async (relative: string, extension: string) => {
    signal.throwIfAborted(); if (++directories > limits.softwareFiles || relative.split('/').length > 32) throw new Error('semantic-software-limit');
    const directory = path.join(root, relative), info = await lstat(directory);
    if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('semantic-software-directory-unavailable');
    const entries = await readdir(directory, { withFileTypes: true });
    visitedEntries += entries.length;
    if (entries.length > limits.softwareFiles || visitedEntries > limits.softwareFiles * 4) throw new Error('semantic-software-limit');
    for (const entry of entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      if (entry.isSymbolicLink()) throw new Error('semantic-software-directory-unavailable');
      const child = relative + '/' + entry.name;
      if (entry.isDirectory()) await collect(child, extension);
      else if (entry.isFile() && entry.name.endsWith(extension) && !entry.name.includes('.test.')) { candidates.push(child); if (candidates.length > limits.softwareFiles - 6) throw new Error('semantic-software-limit'); }
    }
  };
  await collect(mode === 'typescript' ? 'services/api/src' : 'services/api/dist', mode === 'typescript' ? '.ts' : '.js');
  await collect('packages/core/dist', '.js');
  candidates.push('package.json', 'package-lock.json', 'packages/core/package.json', 'services/api/package.json', 'LICENSE', 'NOTICE'); candidates.sort();
  const files: SemanticSoftware['files'] = []; let bytes = 0;
  for (const file of candidates) {
    const observed = await readPreservationFile(path.join(root, file), limits.softwareFileBytes, signal);
    bytes += observed.proof.bytes; if (bytes > limits.softwareBytes) throw new Error('semantic-software-limit'); files.push({ path: file, bytes: observed.proof.bytes, sha256: observed.proof.sha256 });
  }
  const options = Intl.DateTimeFormat().resolvedOptions();
  const value: SemanticSoftware = { schemaVersion: SEMANTIC_SOFTWARE_VERSION, observedAt: new Date().toISOString(), identitySha256: '', mode,
    runtime: { node: process.version, platform: process.platform, arch: process.arch, timezone: options.timeZone, locale: options.locale }, files,
    scope: { observedFiles: 'api-code-compiled-core-and-package-lock-notices', dependencies: 'lockfile-only-not-installed-bytes', loadedModules: 'not-attested', interpreterBinaryAndFlags: 'not-preserved', externalEnvironment: 'not-preserved' } };
  value.identitySha256 = digest(semanticSoftwareContent(value));
  if (!isSemanticSoftware(value) || Buffer.byteLength(JSON.stringify(value, null, 2) + '\n') > limits.softwareJsonBytes) throw new Error('semantic-software-observation-unavailable'); return value;
}
