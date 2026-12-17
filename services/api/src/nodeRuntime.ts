import path from 'node:path';
import { lstat, mkdir, realpath } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { SODPUB_VERSION, BUILD_COMPONENTS, BUILD_INPUT_FILES, isBuildIdentity, canonicalBuildIdentity, canonicalBuildGroup, buildFileAllowed,
  NODE_RUNTIME_SCHEMA, NODE_RUNTIME_LIMITS as limits, NODE_RUNTIME_SCOPE as scope, nodeRuntimePath, nodeRuntimeText, nodeRuntimePlanContent, nodeRuntimeSourceContent,
  nodeRuntimeTreeContent, isNodeRuntimePlan, isNodeRuntimeCapsule, isNodeRuntimePrepared, portalDigest, type BuildComponent, type BuildIdentity,
  type NodeRuntimePlan, type NodeRuntimeTree, type NodeRuntimeBuild, type NodeRuntimeCapsule, type NodeRuntimePrepared } from '@sodpub/core';
import { runtimeDirectory, runtimeNoClaims, runtimeScanner, runtimeFile, runtimeJson, runtimeWrite, runtimeDigest as hash, runtimeEncode as encode,
  runtimeLocal as local, runtimeContains as contains, runtimeTopEntries, scanRuntimeLayout, copyRuntimeTree, realizeRuntimeLinks, NodeRuntimeError } from './nodeRuntimeFiles.js';
import { reservePreservationOutput } from './installationPreservationFiles.js';
const projectRoot = fileURLToPath(new URL('../../../', import.meta.url));
export type NodeRuntimeInput = { components: BuildComponent[]; dataDir: string; confirmedStopped: boolean };
const stamp = () => new Date().toISOString();
const selected = (input: BuildComponent[]) => {
  if (!Array.isArray(input) || !input.length || input.length > 4 || new Set(input).size !== input.length || input.some(c => !BUILD_COMPONENTS.includes(c))) throw new NodeRuntimeError('node-runtime-explicit-components-required');
  return BUILD_COMPONENTS.filter(c => input.includes(c));
};
function compareFiles(actual: NodeRuntimeTree, records: BuildIdentity[]) {
  const mapped = new Map(actual.files.map(f => [f.path.slice(8), f]));
  for (const record of records) for (const group of ['source', 'output'] as const) {
    const expected = record[group].entries, paths = actual.files.map(f => f.path.startsWith('project/') ? f.path.slice(8) : '').filter(p => buildFileAllowed(record.component, group, p)).sort();
    if (JSON.stringify(paths) !== JSON.stringify(expected.map(f => f.path)) || actual.links.some(l => buildFileAllowed(record.component, group, l.path.slice(8)))) throw new NodeRuntimeError('node-runtime-build-inventory-changed');
    for (const f of expected) { const found = mapped.get(f.path); if (!found || found.bytes !== f.bytes || found.sha256 !== f.sha256) throw new NodeRuntimeError('node-runtime-build-files-changed'); }
  }
}
async function buildRecords(root: string, components: BuildComponent[], signal: AbortSignal) {
  const records: BuildIdentity[] = [], builds: NodeRuntimeBuild[] = [];
  for (const component of components) {
    const raw = await runtimeJson(path.join(root, '.sodpub-build', component + '.json'), signal, 4 * 1024 * 1024), v = raw.value;
    if (!isBuildIdentity(v) || v.component !== component || hash(canonicalBuildIdentity(v)) !== v.identitySha256 || hash(canonicalBuildGroup(v.source)) !== v.source.sha256
      || hash(canonicalBuildGroup(v.output)) !== v.output.sha256) throw new NodeRuntimeError('node-runtime-build-record-invalid');
    records.push(v); builds.push({ component, identitySha256: v.identitySha256, sourceSha256: v.source.sha256, recordSha256: raw.sha256 });
  }
  if (new Set(builds.map(b => b.sourceSha256)).size !== 1) throw new NodeRuntimeError('node-runtime-mixed-source-builds'); return { records, builds };
}
async function current(input: NodeRuntimeInput, signal: AbortSignal) {
  if (input.confirmedStopped !== true) throw new NodeRuntimeError('node-runtime-offline-confirmation-required');
  const components = selected(input.components), root = await runtimeDirectory(projectRoot);
  let dataDir = path.resolve(input.dataDir), cursor = dataDir; const tail: string[] = [];
  for (;;) {
    try { await lstat(cursor); dataDir = path.join(await runtimeDirectory(cursor), ...tail.reverse()); break; }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; const parent = path.dirname(cursor); if (parent === cursor) throw error; tail.push(path.basename(cursor)); cursor = parent; }
  }
  await runtimeNoClaims(root); await runtimeNoClaims(dataDir); await runtimeNoClaims(path.join(root, 'services/api/data'));
  if (contains(dataDir, root)) throw new NodeRuntimeError('node-runtime-data-overlaps-project-root');
  const relativeData = path.relative(root, dataDir).split(path.sep).join('/');
  if (contains(root, dataDir) && relativeData.split('/').includes('node_modules')) throw new NodeRuntimeError('node-runtime-data-inside-dependencies');
  const original = await runtimeJson(path.join(root, 'package.json'), signal, 1024 * 1024), pkg = original.value as { workspaces?: unknown };
  if (!pkg || !Array.isArray(pkg.workspaces) || !pkg.workspaces.length || pkg.workspaces.length > 32 || !pkg.workspaces.every(w => typeof w === 'string' && nodeRuntimePath('project/' + w) && !w.includes('*'))) throw new NodeRuntimeError('node-runtime-workspace-layout-unsupported');
  const workspaces = pkg.workspaces as string[], { records, builds } = await buildRecords(root, components, signal);
  const roots = [...new Set([...workspaces, 'node_modules', 'scripts', 'docs', 'examples', 'infra', '.github', '.sodpub-build'])].sort()
    .filter((item, _index, all) => !all.some(other => other !== item && item.startsWith(other + '/')));
  const skip = (relative: string) => {
    if (contains(root, dataDir) && (relative === relativeData || relative.startsWith(relativeData + '/'))) return true;
    if (relative.split('/').includes('node_modules')) return false;
    return relative.split('/').some(p => ['.git', '.codex', '.agents', '.aws', 'test-results', 'playwright-report', 'coverage'].includes(p) || (p === '.env' || p.startsWith('.env.')) && p !== '.env.example')
      || /\.(?:log|tsbuildinfo)$/.test(relative) || workspaces.some(w => relative === w + '/data' || relative.startsWith(w + '/data/'));
  };
  const scanner = runtimeScanner(root, signal, { skip }), parents = new Set(['project']); scanner.addDirectory('project');
  const addParents = async (relative: string) => {
    const parts = relative.split('/'); for (let i = 1; i < parts.length; i++) { const d = 'project/' + parts.slice(0, i).join('/');
      if (!parents.has(d)) { await runtimeDirectory(local(root, parts.slice(0, i).join('/'))); scanner.addDirectory(d); parents.add(d); } }
  };
  for (const relative of roots) { await addParents(relative); await scanner.optional(local(root, relative), 'project/' + relative); }
  const fixed = [...new Set([...BUILD_INPUT_FILES.filter(f => !f.includes('/')), 'README.md', 'CHANGELOG.md', 'CITATION.cff', 'docker-compose.yml', '.gitattributes', '.gitignore'])].sort();
  for (const relative of fixed) await scanner.optional(local(root, relative), 'project/' + relative);
  scanner.addDirectory('runtime');
  const interpreter = await realpath(process.execPath); await scanner.visit(interpreter, process.platform === 'win32' ? 'runtime/node.exe' : 'runtime/node');
  const { tree, sources } = scanner.finish(); compareFiles(tree, records);
  const context: NodeRuntimePlan['context'] = { node: process.version, abi: process.versions.modules, platform: process.platform, arch: process.arch,
    collectorMode: path.extname(fileURLToPath(import.meta.url)) === '.ts' ? 'typescript-source' : 'compiled-js', version: SODPUB_VERSION };
  const plan: NodeRuntimePlan = { schemaVersion: 'sodpub-node-runtime-plan-1', observedAt: stamp(), revision: '', context,
    sourceRevision: hash(nodeRuntimeSourceContent(tree, context, builds)), dataSelectionSha256: hash(dataDir), files: tree.files.length, directories: tree.directories.length, links: tree.links.length, bytes: tree.bytes, builds, scope };
  plan.revision = hash(nodeRuntimePlanContent(plan)); if (!isNodeRuntimePlan(plan)) throw new NodeRuntimeError('node-runtime-plan-invalid');
  if (encode({ tree, plan }).length + 16 * 1024 > limits.manifestBytes) throw new NodeRuntimeError('node-runtime-manifest-limit');
  return { root, dataDir, plan, tree, sources };
}
export async function inspectCurrentNodeRuntime(input: NodeRuntimeInput, signal: AbortSignal) { return (await current(input, signal)).plan; }
const identity = (actor: string, rationale: string) => { if (!nodeRuntimeText(actor, 200) || !nodeRuntimeText(rationale)) throw new NodeRuntimeError('node-runtime-actor-rationale-required'); return { actor: actor.trim(), rationale: rationale.trim() }; };
async function verifyPacked(root: string, manifest: NodeRuntimeCapsule, signal: AbortSignal) {
  const payloadEntries = await runtimeTopEntries(path.join(root, 'payload'), 2);
  if (payloadEntries.length !== 2 || payloadEntries.some(e => !['project', 'runtime'].includes(e.name) || !e.isDirectory() || e.isSymbolicLink())) throw new NodeRuntimeError('node-runtime-capsule-payload-layout-mismatch');
  const actual = await scanRuntimeLayout(path.join(root, 'payload'), signal, false);
  const byteProofs = (files: NodeRuntimeTree['files']) => files.map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 }));
  if (JSON.stringify(actual.directories) !== JSON.stringify(manifest.tree.directories) || JSON.stringify(byteProofs(actual.files)) !== JSON.stringify(byteProofs(manifest.tree.files)) || actual.links.length) throw new NodeRuntimeError('node-runtime-capsule-payload-mismatch');
  const { records, builds } = await buildRecords(path.join(root, 'payload/project'), manifest.plan.builds.map(b => b.component), signal);
  if (JSON.stringify(builds) !== JSON.stringify(manifest.plan.builds)) throw new NodeRuntimeError('node-runtime-capsule-build-binding-mismatch');
  compareFiles(manifest.tree, records);
}
async function readCapsule(directory: string, manifestSha256: string, signal: AbortSignal) {
  if (!portalDigest(manifestSha256)) throw new NodeRuntimeError('node-runtime-manifest-pin-required');
  const root = await runtimeDirectory(directory); await runtimeNoClaims(root);
  const top = await runtimeTopEntries(root, 3);
  if (top.length !== 3 || top.some(e => e.isSymbolicLink() || !['attempt.json', 'manifest.json', 'payload'].includes(e.name))
    || !top.some(e => e.name === 'payload' && e.isDirectory()) || !top.filter(e => e.name !== 'payload').every(e => e.isFile())) throw new NodeRuntimeError('node-runtime-capsule-incomplete');
  const raw = await runtimeJson(path.join(root, 'manifest.json'), signal), manifest = raw.value;
  if (raw.sha256 !== manifestSha256 || !isNodeRuntimeCapsule(manifest) || hash(nodeRuntimeTreeContent(manifest.tree)) !== manifest.tree.sha256
    || hash(nodeRuntimeSourceContent(manifest.tree, manifest.plan.context, manifest.plan.builds)) !== manifest.plan.sourceRevision
    || hash(nodeRuntimePlanContent(manifest.plan)) !== manifest.plan.revision) throw new NodeRuntimeError('node-runtime-capsule-invalid');
  const attempt = await runtimeJson(path.join(root, 'attempt.json'), signal, limits.receiptBytes), a = attempt.value as Record<string, unknown>;
  if (attempt.sha256 !== manifest.attemptSha256 || a.schemaVersion !== 'sodpub-node-runtime-attempt-1' || a.capsuleId !== manifest.capsuleId || a.startedAt !== manifest.startedAt
    || a.actor !== manifest.actor || a.rationale !== manifest.rationale || !isNodeRuntimePlan(a.plan) || hash(nodeRuntimePlanContent(a.plan)) !== manifest.plan.revision
    || a.plan.revision !== manifest.plan.revision) throw new NodeRuntimeError('node-runtime-capsule-attempt-mismatch');
  await verifyPacked(root, manifest, signal); if ((await runtimeFile(path.join(root, 'manifest.json'), signal, { maximum: limits.manifestBytes })).sha256 !== manifestSha256) throw new NodeRuntimeError('node-runtime-manifest-changed');
  return { root, manifest };
}
export async function captureNodeRuntime(input: NodeRuntimeInput & { revision: string; output: string; actor: string; rationale: string }, signal: AbortSignal) {
  const who = identity(input.actor, input.rationale), before = await current(input, signal);
  if (!portalDigest(input.revision) || input.revision !== before.plan.revision) throw new NodeRuntimeError('node-runtime-plan-changed');
  const proposed = path.resolve(input.output), parent = await runtimeDirectory(path.dirname(proposed)), destination = path.join(parent, path.basename(proposed));
  if (contains(before.dataDir, destination) || contains(destination, before.dataDir)) throw new NodeRuntimeError('node-runtime-output-overlaps-data');
  const output = await reservePreservationOutput(destination, [before.root]);
  const capsuleId = randomUUID(), startedAt = stamp();
  const attempt = await runtimeWrite(path.join(output, 'attempt.json'), encode({ schemaVersion: 'sodpub-node-runtime-attempt-1', capsuleId, startedAt, ...who, plan: before.plan }), limits.receiptBytes);
  await mkdir(path.join(output, 'payload'), { mode: 0o700 });
  await copyRuntimeTree(before.tree, f => before.sources.get(f.path)!, path.join(output, 'payload'), signal, { targetPrivate: true });
  const after = await current(input, signal); if (after.plan.revision !== input.revision) throw new NodeRuntimeError('node-runtime-source-changed');
  const manifest: NodeRuntimeCapsule = { schemaVersion: NODE_RUNTIME_SCHEMA, capsuleId, startedAt, finishedAt: stamp(), ...who,
    plan: before.plan, attemptSha256: attempt.sha256, tree: before.tree, scope };
  if (!isNodeRuntimeCapsule(manifest)) throw new NodeRuntimeError('node-runtime-capsule-invalid');
  await verifyPacked(output, manifest, signal);
  const proof = await runtimeWrite(path.join(output, 'manifest.json'), encode(manifest));
  return { schemaVersion: 'sodpub-node-runtime-captured-1', capsuleId, manifestSha256: proof.sha256, sourceRevision: before.plan.sourceRevision,
    files: manifest.tree.files.length, links: manifest.tree.links.length, bytes: manifest.tree.bytes, state: 'preserved-not-executed' };
}
export async function inspectNodeRuntimeCapsule(directory: string, manifestSha256: string, signal: AbortSignal) {
  const { manifest } = await readCapsule(directory, manifestSha256, signal);
  return { schemaVersion: 'sodpub-node-runtime-inspection-1', capsuleId: manifest.capsuleId, manifestSha256, sourceRevision: manifest.plan.sourceRevision, context: manifest.plan.context,
    files: manifest.tree.files.length, links: manifest.tree.links.length, bytes: manifest.tree.bytes, builds: manifest.plan.builds, scope: manifest.scope, state: 'bytes-verified-not-executed' };
}
/** Relocate an opaque capsule without materializing links or changing its original evidence. */
export async function copyNodeRuntimeCapsule(input: { capsule: string; manifestSha256: string; output: string }, signal: AbortSignal) {
  const { root, manifest } = await readCapsule(input.capsule, input.manifestSha256, signal);
  const output = await reservePreservationOutput(input.output, [root]);
  const attempt = await runtimeJson(path.join(root, 'attempt.json'), signal, limits.receiptBytes);
  if (attempt.sha256 !== manifest.attemptSha256) throw new NodeRuntimeError('node-runtime-capsule-attempt-mismatch');
  await runtimeWrite(path.join(output, 'attempt.json'), attempt.data!, limits.receiptBytes);
  await mkdir(path.join(output, 'payload'), { mode: 0o700 });
  await copyRuntimeTree(manifest.tree, f => local(path.join(root, 'payload'), f.path), path.join(output, 'payload'), signal, { sourceMode: false, targetPrivate: true });
  const raw = await runtimeJson(path.join(root, 'manifest.json'), signal);
  if (raw.sha256 !== input.manifestSha256) throw new NodeRuntimeError('node-runtime-manifest-changed');
  await runtimeWrite(path.join(output, 'manifest.json'), raw.data!);
  await readCapsule(root, input.manifestSha256, signal);
  return inspectNodeRuntimeCapsule(output, input.manifestSha256, signal);
}
export async function prepareNodeRuntime(input: { capsule: string; manifestSha256: string; output: string; actor: string; rationale: string }, signal: AbortSignal) {
  const who = identity(input.actor, input.rationale), { root, manifest } = await readCapsule(input.capsule, input.manifestSha256, signal);
  if (manifest.plan.context.platform !== process.platform || manifest.plan.context.arch !== process.arch) throw new NodeRuntimeError('node-runtime-platform-architecture-mismatch');
  const linkReceiptSize = encode(manifest.tree.links.map(({ path, target, kind }) => ({ path, target, kind, representation: 'symlink', textSha256: '0'.repeat(64) }))).length;
  if (linkReceiptSize + 16 * 1024 > limits.receiptBytes) throw new NodeRuntimeError('node-runtime-link-receipt-limit');
  const output = await reservePreservationOutput(input.output, [root]), preparationId = randomUUID(), startedAt = stamp();
  const attempt = await runtimeWrite(path.join(output, 'prepare-attempt.json'), encode({ schemaVersion: 'sodpub-node-runtime-prepare-attempt-1', preparationId, capsuleId: manifest.capsuleId,
    manifestSha256: input.manifestSha256, startedAt, ...who }), limits.receiptBytes);
  await copyRuntimeTree(manifest.tree, f => local(path.join(root, 'payload'), f.path), output, signal, { sourceMode: false });
  const links = await realizeRuntimeLinks(output, manifest.tree.links, signal), actual = await scanRuntimeLayout(output, signal);
  if (actual.sha256 !== manifest.tree.sha256) throw new NodeRuntimeError('node-runtime-prepared-tree-mismatch');
  await readCapsule(root, input.manifestSha256, signal);
  const receipt: NodeRuntimePrepared = { schemaVersion: 'sodpub-node-runtime-prepared-1', preparationId, capsuleId: manifest.capsuleId, manifestSha256: input.manifestSha256, attemptSha256: attempt.sha256,
    startedAt, finishedAt: stamp(), ...who, platform: process.platform, arch: process.arch, treeSha256: actual.sha256, links,
    state: 'prepared-not-executed', apiDataCollected: false, modulesInstalled: false, retainedCodeExecuted: false, servicesStarted: false };
  if (!isNodeRuntimePrepared(receipt)) throw new NodeRuntimeError('node-runtime-prepared-receipt-invalid');
  const proof = await runtimeWrite(path.join(output, 'materialized.json'), encode(receipt), limits.receiptBytes);
  return { schemaVersion: 'sodpub-node-runtime-materialization-1', preparationId, capsuleId: manifest.capsuleId, receiptSha256: proof.sha256, treeSha256: actual.sha256,
    entry: manifest.plan.context.platform === 'win32' ? 'runtime/node.exe' : 'runtime/node', state: 'prepared-not-executed' };
}
export async function verifyPreparedNodeRuntime(input: { capsule: string; manifestSha256: string; directory: string; receiptSha256: string }, signal: AbortSignal) {
  if (!portalDigest(input.receiptSha256)) throw new NodeRuntimeError('node-runtime-receipt-pin-required');
  const { manifest } = await readCapsule(input.capsule, input.manifestSha256, signal), root = await runtimeDirectory(input.directory); await runtimeNoClaims(root);
  const top = await runtimeTopEntries(root, 4);
  if (top.length !== 4 || top.some(e => e.isSymbolicLink() || !['project', 'runtime', 'prepare-attempt.json', 'materialized.json'].includes(e.name))
    || !top.filter(e => ['project', 'runtime'].includes(e.name)).every(e => e.isDirectory()) || !top.filter(e => !['project', 'runtime'].includes(e.name)).every(e => e.isFile())) throw new NodeRuntimeError('node-runtime-prepared-layout-mismatch');
  const raw = await runtimeJson(path.join(root, 'materialized.json'), signal, limits.receiptBytes), receipt = raw.value;
  if (raw.sha256 !== input.receiptSha256 || !isNodeRuntimePrepared(receipt) || receipt.manifestSha256 !== input.manifestSha256 || receipt.capsuleId !== manifest.capsuleId
    || receipt.treeSha256 !== manifest.tree.sha256 || receipt.platform !== manifest.plan.context.platform || receipt.arch !== manifest.plan.context.arch) throw new NodeRuntimeError('node-runtime-prepared-receipt-invalid');
  const attempt = await runtimeJson(path.join(root, 'prepare-attempt.json'), signal, limits.receiptBytes), a = attempt.value as Record<string, unknown>;
  if (attempt.sha256 !== receipt.attemptSha256 || a.schemaVersion !== 'sodpub-node-runtime-prepare-attempt-1' || a.preparationId !== receipt.preparationId || a.capsuleId !== manifest.capsuleId
    || a.manifestSha256 !== input.manifestSha256 || a.startedAt !== receipt.startedAt || a.actor !== receipt.actor || a.rationale !== receipt.rationale) throw new NodeRuntimeError('node-runtime-prepared-attempt-mismatch');
  const actual = await scanRuntimeLayout(root, signal);
  if (actual.sha256 !== manifest.tree.sha256 || receipt.links.length !== actual.links.length) throw new NodeRuntimeError('node-runtime-prepared-tree-mismatch');
  for (const link of receipt.links) {
    const found = actual.links.find(l => l.path === link.path);
    if (!found || found.target !== link.target || found.kind !== link.kind || found.originalTextSha256 !== link.textSha256) throw new NodeRuntimeError('node-runtime-prepared-link-mismatch');
  }
  return { schemaVersion: 'sodpub-node-runtime-preparation-verification-1', preparationId: receipt.preparationId, manifestSha256: input.manifestSha256, receiptSha256: input.receiptSha256,
    treeSha256: actual.sha256, state: 'recorded-preparation-bytes-matched', servicesState: 'not-observed', osCompatibility: 'not-executed' };
}
