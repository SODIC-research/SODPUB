import { createHash } from 'node:crypto';
import { lstat, open, readdir, mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const schema = 'sodpub-build-identity-1', summarySchema = 'sodpub-build-summary-1';
const components = ['api', 'worker', 'frontend', 'monitor'];
const inputRoots = ['apps/frontend', 'services/api', 'services/worker', 'services/monitor', 'packages/core', 'infra', 'examples/datasets'];
const inputFiles = ['package.json', 'package-lock.json', 'tsconfig.base.json', 'LICENSE', 'NOTICE', '.dockerignore',
  'scripts/buildIdentity.mjs', 'scripts/fetchDcatProfile.mjs', 'scripts/profileAsset.mjs'];
const outputs = { api: ['packages/core/dist', 'services/api/dist'], worker: ['packages/core/dist', 'services/worker/dist'],
  frontend: ['apps/frontend/dist'], monitor: ['services/monitor/dist', 'services/monitor/public', 'services/monitor/config'] };
const dockerfiles = { api: 'services/api/Dockerfile', worker: 'services/worker/Dockerfile', frontend: 'apps/frontend/Dockerfile', monitor: 'services/monitor/Dockerfile' };
const limits = { files: 8192, fileBytes: 32 * 1024 * 1024, bytes: 256 * 1024 * 1024, manifest: 4 * 1024 * 1024, entries: 32768 };
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const excluded = relative => relative.split('/').some(p => ['node_modules', 'dist', '.sodpub-build', 'test-results', 'playwright-report', 'coverage'].includes(p)
  || p === '.env' || p.startsWith('.env.')) || /\.(?:log|tsbuildinfo)$/.test(relative) || /^(?:apps|services|packages)\/[^/]+\/data(?:\/|$)/.test(relative);
const outputExcluded = relative => relative === 'apps/frontend/dist/sodpub-build.json';
async function fileProof(relative) {
  if (!relative || relative.length > 512 || /[\x00-\x1f\x7f\\:]/.test(relative) || relative.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Unsupported build path');
  const full = path.join(root, ...relative.split('/')), before = await lstat(full);
  if (!before.isFile() || before.isSymbolicLink() || before.size > limits.fileBytes) throw new Error('Unsupported build input/output file: ' + relative);
  const handle = await open(full, 'r'), hash = createHash('sha256'), chunk = Buffer.alloc(65536); let bytes = 0;
  try {
    for (;;) { const next = await handle.read(chunk, 0, chunk.length, bytes); if (!next.bytesRead) break;
      bytes += next.bytesRead; if (bytes > before.size || bytes > limits.fileBytes) throw new Error('Build file changed while hashing'); hash.update(chunk.subarray(0, next.bytesRead)); }
    const after = await lstat(full), held = await handle.stat();
    if (bytes !== before.size || after.isSymbolicLink() || before.ino !== after.ino || before.dev !== after.dev || before.mtimeMs !== after.mtimeMs
      || held.ino !== before.ino || held.dev !== before.dev || held.size !== before.size || held.mtimeMs !== before.mtimeMs) throw new Error('Build file changed while hashing');
    return { path: relative, bytes, sha256: hash.digest('hex') };
  } finally { await handle.close(); }
}
async function inventory(roots, fixed, input) {
  const paths = []; let entries = 0;
  async function visit(relative, depth = 0) {
    if (depth > 24 || relative.length > 512) throw new Error('Build directory/path limit exceeded');
    if (input ? excluded(relative) : outputExcluded(relative)) return;
    const info = await lstat(path.join(root, ...relative.split('/')));
    if (info.isSymbolicLink()) throw new Error('Build identity refuses linked paths: ' + relative);
    if (info.isFile()) { paths.push(relative); if (paths.length > limits.files) throw new Error('Build file count exceeded'); return; }
    if (!info.isDirectory()) throw new Error('Build identity requires regular files/directories');
    const names = await readdir(path.join(root, ...relative.split('/'))); entries += names.length;
    if (entries > limits.entries) throw new Error('Build directory entry limit exceeded');
    for (const name of names) await visit(relative + '/' + name, depth + 1);
  }
  for (const relative of [...fixed, ...roots]) await visit(relative);
  paths.sort(); if (new Set(paths).size !== paths.length || !paths.length) throw new Error('Build inventory is empty or duplicated');
  const result = []; let bytes = 0;
  for (const relative of paths) { const proof = await fileProof(relative); bytes += proof.bytes; if (bytes > limits.bytes) throw new Error('Build inventory byte limit exceeded'); result.push(proof); }
  return { sha256: digest(JSON.stringify(result.map(({ path, bytes, sha256 }) => [path, bytes, sha256]))), fileCount: result.length, bytes, entries: result };
}
async function baseImages(file) {
  const bytes = await readFile(path.join(root, file), 'utf8');
  const stages = new Set(), references = new Set();
  for (const line of bytes.split(/\r?\n/)) {
    const match = /^FROM\s+(?:--platform=\S+\s+)?(\S+)(?:\s+AS\s+(\S+))?/i.exec(line.trim()); if (!match) continue;
    if (!stages.has(match[1])) { if (!/^[a-zA-Z0-9./:_-]+@sha256:[a-f0-9]{64}$/.test(match[1])) throw new Error('Pin external Docker base images before recording their identity'); references.add(match[1]); }
    if (match[2]) stages.add(match[2]);
  }
  if (!references.size || references.size > 8) throw new Error('Invalid Docker base image inventory');
  return [...references].sort();
}
const groupSummary = ({ sha256, fileCount, bytes }) => ({ sha256, fileCount, bytes });
const identityPayload = value => JSON.stringify([schema, value.component, value.version, value.mode, value.builder.node, value.builder.platform, value.builder.arch,
  [value.source.sha256, value.source.fileCount, value.source.bytes], [value.output.sha256, value.output.fileCount, value.output.bytes], value.baseImages]);

// Reuse the build's complete inventory contract for release observations, including additions/removals.
export const observeBuildInputs = () => inventory(inputRoots, inputFiles, true);
export const observeBuildOutput = component => {
  if (!components.includes(component)) throw new Error('Unknown build component');
  return inventory(outputs[component], [], false);
};

async function main() {
  const [target, ...args] = process.argv.slice(2), options = new Map();
  if (target !== 'all' && !components.includes(target) || args.length % 2) throw new Error('Usage: node scripts/buildIdentity.mjs all|api|worker|frontend|monitor --mode local|docker');
  for (let index = 0; index < args.length; index += 2) { if (args[index] !== '--mode' || options.has(args[index])) throw new Error('Unknown/duplicate build option'); options.set(args[index], args[index + 1]); }
  const mode = options.get('--mode'); if (!['local', 'docker'].includes(mode)) throw new Error('Choose explicit build mode local or docker');
  const source = await observeBuildInputs(), packageBytes = await readFile(path.join(root, 'package.json'));
  if (digest(packageBytes) !== source.entries.find(file => file.path === 'package.json').sha256) throw new Error('Project manifest changed during capture');
  const pkg = JSON.parse(packageBytes.toString('utf8'));
  if (typeof pkg.version !== 'string' || pkg.version.length > 40 || !/^\d+\.\d+\.\d+$/.test(pkg.version)) throw new Error('Invalid project version');
  const workspaces = ['apps/frontend', 'services/api', 'services/worker', 'services/monitor', 'packages/core'];
  if (!Array.isArray(pkg.workspaces) || JSON.stringify([...pkg.workspaces].sort()) !== JSON.stringify([...workspaces].sort())) throw new Error('Update build input scope for changed workspaces');
  for (const workspace of workspaces) {
    const relative = workspace + '/package.json', bytes = await readFile(path.join(root, relative));
    if (digest(bytes) !== source.entries.find(file => file.path === relative).sha256 || JSON.parse(bytes.toString('utf8')).version !== pkg.version) throw new Error('Workspace manifest/version disagrees with source capture');
  }
  const targets = target === 'all' ? components : [target], records = [];
  for (const component of targets) {
    const output = await observeBuildOutput(component), references = await baseImages(dockerfiles[component]);
    const value = { schemaVersion: schema, component, version: pkg.version, mode, builder: { node: process.version, platform: process.platform, arch: process.arch },
      source, output, baseImages: references, scope: { inputs: 'selected-docker-context-files', dependencies: 'lockfile-only', imageDigest: 'not-observed', signature: 'none' } };
    const record = { ...value, identitySha256: digest(identityPayload(value)) }, summary = { ...record, schemaVersion: summarySchema, source: groupSummary(source), output: groupSummary(output) };
    const bytes = JSON.stringify(record, null, 2) + '\n'; if (Buffer.byteLength(bytes) > limits.manifest) throw new Error('Complete build identity manifest exceeds 4 MiB');
    records.push({ component, bytes, summary });
  }
  // Re-read the complete source/output inventories before committing observations.
  if ((await observeBuildInputs()).sha256 !== source.sha256) throw new Error('Build source changed during identity capture');
  for (const record of records) if ((await observeBuildOutput(record.component)).sha256 !== record.summary.output.sha256) throw new Error('Build output changed during identity capture');
  await mkdir(path.join(root, '.sodpub-build'), { recursive: true });
  const cache = await lstat(path.join(root, '.sodpub-build'));
  if (!cache.isDirectory() || cache.isSymbolicLink()) throw new Error('Build identity cache must be a regular directory');
  const writeGenerated = async (file, bytes) => {
    const previous = await lstat(file).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
    if (previous && (!previous.isFile() || previous.isSymbolicLink())) throw new Error('Build identity output must be a regular file');
    await writeFile(file, bytes);
  };
  for (const record of records) {
    await writeGenerated(path.join(root, '.sodpub-build', record.component + '.json'), record.bytes);
    if (record.component === 'frontend') await writeGenerated(path.join(root, 'apps/frontend/dist/sodpub-build.json'), JSON.stringify(record.summary, null, 2) + '\n');
    console.log(JSON.stringify({ component: record.component, identitySha256: record.summary.identitySha256, sourceSha256: source.sha256, outputSha256: record.summary.output.sha256, mode }));
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main().catch(error => { console.error(error instanceof Error ? error.message : 'Build identity failed'); process.exitCode = 1; });
}
