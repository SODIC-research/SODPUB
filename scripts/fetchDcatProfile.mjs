import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareProfileAsset, importLockedProfile, profileDownloadUrl } from './profileAsset.mjs';

// Explicit setup step only. Validation never retrieves remote graphs.
const lock = JSON.parse(await readFile(new URL('../infra/shacl/dcat-ap-de-3.0.lock.json', import.meta.url), 'utf8'));
const directory = path.resolve(process.argv[2] ?? 'data/shacl-profiles/dcat-ap-de-3.0');
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
try {
  const args = process.argv.slice(3);
  if (args.length && (args.length !== 2 || args[0] !== '--from' || !args[1])) throw new Error('Usage: fetchDcatProfile.mjs [destination] [--from snapshot-directory]');
  if (args.length) await importLockedProfile(lock, path.resolve(args[1]), directory);
  const bundled = lock.files.filter((entry) => entry.normalization === 'sorted-ground-ntriples-v1');
  if (!args.length) await importLockedProfile({ files: bundled }, fileURLToPath(new URL('../infra/shacl/eu-vocabularies-2026-09-17/', import.meta.url)), directory);
  await mkdir(directory, { recursive: true });
  const downloads = [];
  for (const entry of lock.files) {
    if (path.basename(entry.file) !== entry.file) throw new Error('Invalid profile filename');
    const target = path.join(directory, entry.file);
    const existing = await readFile(target).catch((error) => { if (error.code !== 'ENOENT') throw error; return null; });
    if (existing) {
      if (hash(existing) !== entry.sha256) throw new Error('Existing profile hash mismatch: ' + entry.file);
      continue;
    }
    const url = profileDownloadUrl(entry);
    const response = await fetch(url, { headers: { Accept: entry.sourceFormat ?? entry.format }, signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(entry.file + ': HTTP ' + response.status);
    const bytes = await prepareProfileAsset(Buffer.from(await response.arrayBuffer()), entry);
    if (hash(bytes) !== entry.sha256) throw new Error('Upstream bytes changed: ' + entry.file + '. Preserve the locked snapshot; review a profile upgrade separately. To import a retained verified snapshot, use: fetchDcatProfile.mjs <destination> --from <snapshot-directory>.');
    await writeFile(target, bytes, { flag: 'wx' });
    downloads.push({ file: entry.file, url, sha256: entry.sha256 });
  }
  console.log(JSON.stringify({ profile: lock.profile, directory, verifiedFiles: lock.files.length, source: args.length ? 'verified-local-snapshot' : 'bundled-eu-and-locked-upstream', bundledFiles: args.length ? 0 : bundled.length, downloads }, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
}
