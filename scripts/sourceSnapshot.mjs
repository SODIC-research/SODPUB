import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { lstat, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import archiver from 'archiver';

// The same public source selection is used for versioned releases and private verification runs.
const roots = ['.github', 'apps/frontend', 'services/api', 'services/worker', 'services/monitor', 'packages/core', 'infra', 'scripts', 'docs', 'examples'];
const topFiles = ['README.md', 'CHANGELOG.md', 'LICENSE', 'NOTICE', 'CITATION.cff', 'package.json', 'package-lock.json', 'tsconfig.base.json', 'docker-compose.yml', '.dockerignore', '.gitignore', '.gitattributes', '.env.example'];
const ignoredDirectories = new Set(['node_modules', 'dist', '.git', '.agents', '.codex', 'test-results', 'playwright-report', 'coverage']);
const ignoredFile = name => (name.startsWith('.env') && name !== '.env.example') || /(?:\.log|\.tsbuildinfo|\.pem|\.key|\.p12|\.pfx|\.zip|\.tmp)$/.test(name) || name === '.DS_Store';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const manifestBytes = manifest => Buffer.from(JSON.stringify(manifest, null, 2) + '\n');
const checkVersion = version => { if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid source snapshot version'); };

function sourcePath(root, relative) {
  if (typeof relative !== 'string' || /[\\:\u0000-\u001f\u007f]/.test(relative)
    || relative.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Invalid source snapshot path');
  return path.join(root, ...relative.split('/'));
}

async function sourceBytes(root, relative) {
  const file = sourcePath(root, relative), before = await lstat(file);
  if (!before.isFile() || before.isSymbolicLink()) throw new Error('Source snapshot requires a regular file: ' + relative);
  const bytes = await readFile(file), after = await lstat(file);
  if (!after.isFile() || after.isSymbolicLink() || before.ino !== after.ino || before.dev !== after.dev
    || before.size !== bytes.length || before.size !== after.size || before.mtimeMs !== after.mtimeMs) throw new Error('Source changed while reading: ' + relative);
  return bytes;
}

/** Observe original source bytes without creating an archive or invoking release checks. */
export async function observeSourceSnapshot(root, version) {
  checkVersion(version);
  const pkg = JSON.parse(await sourceBytes(root, 'package.json'));
  if (pkg.version !== version || !Array.isArray(pkg.workspaces)) throw new Error('Source snapshot project/version mismatch');
  const ignoredPaths = new Set(['data', ...pkg.workspaces.map(workspace => workspace + '/data')]);
  const files = [];
  const collect = async relative => {
    if (ignoredPaths.has(relative)) return;
    const info = await lstat(sourcePath(root, relative));
    if (info.isSymbolicLink()) throw new Error('Source snapshot does not follow symlinks: ' + relative);
    if (info.isDirectory()) {
      if (ignoredDirectories.has(path.basename(relative))) return;
      for (const name of await readdir(sourcePath(root, relative))) await collect(path.posix.join(relative, name));
    } else if (info.isFile()) {
      if (!ignoredFile(path.basename(relative))) files.push(relative);
    } else throw new Error('Source snapshot requires regular files/directories: ' + relative);
  };
  for (const entry of [...topFiles, ...roots]) await collect(entry);
  files.sort();
  if (!files.length || new Set(files).size !== files.length) throw new Error('Empty or duplicated source snapshot inventory');
  const manifest = { schemaVersion: 'sodpub-source-release-1', version, archiveRoot: `sodpub-${version}`, origin: 'local-source-snapshot', files: [] };
  for (const relative of files) {
    const bytes = await sourceBytes(root, relative);
    manifest.files.push({ path: relative, bytes: bytes.length, sha256: digest(bytes) });
  }
  return manifest;
}

/** Write to a caller-reserved directory. Existing files and failed partial outputs are retained. */
export async function writeSourceSnapshot(root, output, manifest) {
  checkVersion(manifest.version);
  if (manifest.schemaVersion !== 'sodpub-source-release-1' || manifest.archiveRoot !== `sodpub-${manifest.version}`
    || manifest.origin !== 'local-source-snapshot' || !Array.isArray(manifest.files) || !manifest.files.length) throw new Error('Invalid source snapshot manifest');
  const outputInfo = await lstat(output);
  if (!outputInfo.isDirectory() || outputInfo.isSymbolicLink()) throw new Error('Source snapshot output must be a reserved regular directory');
  const archiveName = `sodpub-${manifest.version}-source.zip`, archiveFile = path.join(output, archiveName);
  const archive = archiver('zip', { zlib: { level: 9 }, forceLocalTime: false });
  const stream = createWriteStream(archiveFile, { flags: 'wx', mode: 0o600 });
  let failure = null;
  const completion = new Promise((resolve, reject) => {
    const fail = error => { failure ??= error; reject(error); };
    stream.once('close', resolve); stream.once('error', fail);
    archive.once('error', fail); archive.once('warning', fail);
  });
  void completion.catch(() => {});
  archive.pipe(stream);
  const date = new Date('1980-01-01T00:00:00Z'), bytes = manifestBytes(manifest);
  try {
    const seen = new Set();
    for (const entry of manifest.files) {
      if (failure) throw failure;
      if (seen.has(entry.path) || !Number.isSafeInteger(entry.bytes) || entry.bytes < 0 || !/^[a-f0-9]{64}$/.test(entry.sha256)) throw new Error('Invalid or duplicated source snapshot observation');
      seen.add(entry.path);
      const content = await sourceBytes(root, entry.path);
      if (content.length !== entry.bytes || digest(content) !== entry.sha256) throw new Error('Source differs from the selected snapshot: ' + entry.path);
      archive.append(content, { name: manifest.archiveRoot + '/' + entry.path, date, mode: 0o644 });
    }
    archive.append(bytes, { name: manifest.archiveRoot + '/source-manifest.json', date, mode: 0o644 });
    await Promise.all([archive.finalize(), completion]);
    if (failure) throw failure;
    if (!stream.writableFinished) throw new Error('Source archive stream closed before completing its writes');
    if (!manifestBytes(await observeSourceSnapshot(root, manifest.version)).equals(bytes)) throw new Error('Source inventory changed during packaging');
    const sha256 = digest(await readFile(archiveFile));
    // Completion evidence is written only after source reread and actual stream close.
    await writeFile(path.join(output, archiveName + '.sha256'), `${sha256}  ${archiveName}\n`, { flag: 'wx', mode: 0o600 });
    await writeFile(path.join(output, 'source-manifest.json'), bytes, { flag: 'wx', mode: 0o600 });
    return { version: manifest.version, archive: archiveFile, archiveName, files: manifest.files.length, sha256, manifestSha256: digest(bytes) };
  } catch (error) {
    archive.abort(); stream.destroy();
    await completion.catch(() => {});
    throw error;
  }
}
