import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, open, opendir, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSummary } from './buildIdentityProtocol.js';
import { SODPUB_VERSION } from './version.js';
import { copyDeploymentBuild, observeDeploymentClient, observeDeploymentContainer, observeDeploymentEngine, observeDeploymentImage, readDeploymentBuild } from './deploymentDocker.js';
import { DEPLOYMENT_LIMITS as limits, DEPLOYMENT_OBSERVATION_SCHEMA, DEPLOYMENT_SCOPE, deploymentHash, deploymentSourceAgreement,
  isDeploymentObservation, isDeploymentRequest, canonicalDeploymentObserverFiles, deploymentObserverPaths,
  type DeploymentContainerObservation, type DeploymentFileProof, type DeploymentFinding, type DeploymentObservation, type DeploymentObserverFile } from './deploymentObservationProtocol.js';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const digest = (bytes: string | Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const proof = (bytes: Uint8Array): DeploymentFileProof => ({ bytes: bytes.byteLength, sha256: digest(bytes) });
const parse = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
const json = (value: unknown) => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const missing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';
const equal = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const executionMode = path.extname(fileURLToPath(import.meta.url)) === '.ts' ? 'typescript-source' : 'compiled-js';
export class DeploymentObservationError extends Error { constructor(message = 'Deployment evidence could not be verified') { super(message); } }

/** Regular held-file observations, bounded reads and cancellation; no claim of an atomic filesystem snapshot. */
async function readBounded(file: string, maximum: number, signal: AbortSignal, retain = false): Promise<{ proof: DeploymentFileProof; bytes: Buffer }> {
  signal.throwIfAborted(); const before = await lstat(file);
  if (!before.isFile() || before.isSymbolicLink() || before.size > maximum) throw new DeploymentObservationError();
  const handle = await open(file, 'r'), hash = createHash('sha256'), parts: Buffer[] = []; let bytes = 0;
  try {
    const chunk = Buffer.alloc(65536);
    for (;;) { signal.throwIfAborted(); const next = await handle.read(chunk, 0, chunk.length, bytes); if (!next.bytesRead) break;
      bytes += next.bytesRead; if (bytes > before.size || bytes > maximum) throw new DeploymentObservationError();
      hash.update(chunk.subarray(0, next.bytesRead)); if (retain) parts.push(Buffer.from(chunk.subarray(0, next.bytesRead))); }
    const after = await lstat(file), held = await handle.stat();
    if (bytes !== before.size || after.isSymbolicLink() || !after.isFile() || before.ino !== after.ino || before.dev !== after.dev || before.size !== after.size
      || before.mtimeMs !== after.mtimeMs || held.ino !== before.ino || held.dev !== before.dev || held.size !== before.size || held.mtimeMs !== before.mtimeMs) throw new DeploymentObservationError();
    return { proof: { bytes, sha256: hash.digest('hex') }, bytes: retain ? Buffer.concat(parts, bytes) : Buffer.alloc(0) };
  } finally { await handle.close(); }
}
async function writeExclusive(file: string, bytes: Buffer) {
  if (bytes.length > limits.manifestBytes) throw new DeploymentObservationError();
  const handle = await open(file, 'wx', 0o600);
  try { await handle.writeFile(bytes); await handle.sync(); } finally { await handle.close(); }
}
async function observerFiles(signal: AbortSignal): Promise<DeploymentObserverFile[]> {
  const files: DeploymentObserverFile[] = []; let bytes = 0;
  for (const file of deploymentObserverPaths(executionMode)) {
    const current = await readBounded(path.join(root, file), limits.configurationBytes, signal); bytes += current.proof.bytes;
    if (bytes > limits.configurationTotal) throw new DeploymentObservationError(); files.push({ path: file, ...current.proof });
  }
  return files;
}
const contains = (parent: string, child: string) => { const relative = path.relative(parent, child); return relative === '' || relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative); };
async function requireDirectory(directory: string) { const info = await lstat(directory); if (!info.isDirectory() || info.isSymbolicLink()) throw new DeploymentObservationError(); }
async function buildNames(directory: string) {
  const names: string[] = [], handle = await opendir(directory);
  for await (const entry of handle) { names.push(entry.name); if (names.length > limits.containers) throw new DeploymentObservationError(); }
  return names.sort();
}
async function reserveOutput(output: string, protectedFiles: string[]) {
  const resolved = path.resolve(output), parent = await realpath(path.dirname(resolved)); await requireDirectory(parent);
  const destination = path.join(parent, path.basename(resolved)), actualRoot = await realpath(root);
  for (const protectedRoot of ['apps', 'services', 'packages', 'scripts', 'infra', 'node_modules', '.sodpub-build', '.git']) {
    if (contains(path.join(actualRoot, protectedRoot), destination)) throw new DeploymentObservationError('Choose an output outside source, dependency and build directories');
  }
  if (destination === actualRoot || protectedFiles.some(file => contains(destination, file))) throw new DeploymentObservationError('Output overlaps an input');
  let ancestor = parent;
  for (;;) {
    for (const marker of ['.api-owner.json', '.api-owner-maintenance.json', '.api-restore-in-progress.json']) {
      try { await lstat(path.join(ancestor, marker)); throw new DeploymentObservationError('Output overlaps a claimed API/maintenance data directory'); }
      catch (error) { if (!missing(error)) throw error; }
    }
    const next = path.dirname(ancestor); if (next === ancestor) break; ancestor = next;
  }
  await mkdir(destination, { mode: 0o700 }); await mkdir(path.join(destination, 'builds'), { mode: 0o700 }); return destination;
}
const initialBuild = (component: string): DeploymentContainerObservation['build'] => ({ state: component === 'external' ? 'not-applicable' : 'unavailable', file: null, proof: null, summary: null });
const finding = (row: DeploymentContainerObservation, value: DeploymentFinding) => { if (!row.findings.includes(value)) row.findings.push(value); };
async function captureContainer(context: string, row: DeploymentContainerObservation, destination: string, expected: string | null, signal: AbortSignal) {
  row.findings = [];
  try { row.before = await observeDeploymentContainer(context, row.selection.container, signal); }
  catch { finding(row, 'container-unavailable'); return; }
  const original = row.before, selected = row.selection;
  if (selected.compose && (original.compose.project !== selected.compose.project || original.compose.service !== selected.compose.service)) finding(row, 'compose-mismatch');
  try { row.image = await observeDeploymentImage(context, original.imageId, signal); if (row.image.id !== original.imageId) finding(row, 'image-mismatch'); }
  catch { finding(row, 'image-unavailable'); }
  if (selected.component !== 'external') {
    let bytes: Buffer | null = null;
    try { bytes = await copyDeploymentBuild(context, original.id, selected.component, signal); }
    catch { finding(row, 'build-unavailable'); }
    if (bytes !== null) {
      let record: ReturnType<typeof readDeploymentBuild> | undefined;
      try { record = readDeploymentBuild(bytes); }
      catch { row.build = { state: 'invalid', file: null, proof: null, summary: null }; finding(row, 'build-invalid'); }
      if (record) {
        const file = 'builds/' + selected.id + '.json';
        await writeExclusive(path.join(destination, file), bytes);
        row.build = { state: 'captured', file, proof: proof(bytes), summary: buildSummary(record) };
        if (record.component !== selected.component || record.mode !== 'docker') finding(row, 'build-component-mismatch');
        if (expected !== null && record.source.sha256 !== expected) finding(row, 'build-source-mismatch');
      }
    }
  }
  try { row.after = await observeDeploymentContainer(context, original.id, signal); if (!equal(original, row.after)) finding(row, 'container-changed'); }
  catch { finding(row, 'container-unavailable'); }
  if (selected.component !== 'external' && row.build.state === 'captured') {
    try { const later = await copyDeploymentBuild(context, original.id, selected.component, signal); if (!equal(proof(later), row.build.proof)) finding(row, 'build-changed'); }
    catch { finding(row, 'build-unavailable'); }
  }
}
export async function captureDeployment(options: { requestFile: string; requestSha256: string; output: string; signal: AbortSignal }): Promise<{ directory: string; manifestSha256: string; observation: DeploymentObservation }> {
  if (!deploymentHash(options.requestSha256)) throw new DeploymentObservationError('An exact request SHA-256 is required');
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.captureMs)]), requestFile = path.resolve(options.requestFile);
  const raw = await readBounded(requestFile, limits.requestBytes, signal, true), request = parse(raw.bytes);
  if (raw.proof.sha256 !== options.requestSha256 || !isDeploymentRequest(request)) throw new DeploymentObservationError('Request bytes or schema disagree with the selected pin');
  const configFiles = request.configurationFiles.map(file => path.resolve(path.dirname(requestFile), file.path));
  const protectedFiles = [requestFile, ...configFiles];
  const directory = await reserveOutput(options.output, protectedFiles), startedAt = new Date().toISOString(), captureId = randomUUID();
  const attempt = json({ schemaVersion: 'sodpub-deployment-attempt-1', captureId, installationId: request.installationId, startedAt,
    requestProof: raw.proof, dockerContext: request.dockerContext, expectedSourceSha256: request.expectedSourceSha256,
    declaredProfiles: request.declaredProfiles, containers: request.containers, configurationIds: request.configurationFiles.map(file => file.id) });
  await writeExclusive(path.join(directory, 'attempt.json'), attempt);
  const observation: DeploymentObservation = { schemaVersion: DEPLOYMENT_OBSERVATION_SCHEMA, captureId, installationId: request.installationId,
    startedAt, completedAt: startedAt, attempt: proof(attempt), observer: { applicationVersion: SODPUB_VERSION, node: process.version, platform: process.platform, arch: process.arch,
      executionMode, files: null, filesSha256: null, dockerClientVersion: null },
    request: { proof: raw.proof, dockerContext: request.dockerContext, expectedSourceSha256: request.expectedSourceSha256, declaredProfiles: request.declaredProfiles },
    engine: { before: null, after: null, stable: null }, configurationFiles: request.configurationFiles.map(file => ({ id: file.id, before: null, after: null, state: 'unavailable' })),
    containers: request.containers.map(selection => ({ selection, before: null, after: null, image: null, build: initialBuild(selection.component), findings: ['not-observed'] })),
    sourceAgreement: 'unknown', state: 'partial', failure: null, scope: { ...DEPLOYMENT_SCOPE } };
  try {
    observation.observer.files = await observerFiles(signal);
    observation.observer.filesSha256 = digest(canonicalDeploymentObserverFiles(observation.observer.files));
    let bytes = 0;
    for (let i = 0; i < configFiles.length; i++) {
      signal.throwIfAborted();
      try { const current = await readBounded(configFiles[i], limits.configurationBytes, signal); bytes += current.proof.bytes;
        if (bytes > limits.configurationTotal) throw new DeploymentObservationError(); observation.configurationFiles[i].before = current.proof; }
      catch { if (bytes > limits.configurationTotal || signal.aborted) throw new DeploymentObservationError(); }
    }
    observation.observer.dockerClientVersion = await observeDeploymentClient(request.dockerContext, signal);
    observation.engine.before = await observeDeploymentEngine(request.dockerContext, signal);
    for (const row of observation.containers) { signal.throwIfAborted(); await captureContainer(request.dockerContext, row, directory, request.expectedSourceSha256, signal); }
    const seen = new Map<string, DeploymentContainerObservation>();
    for (const row of observation.containers) if (row.before) {
      const previous = seen.get(row.before.id); if (previous) { finding(previous, 'duplicate-container'); finding(row, 'duplicate-container'); } else seen.set(row.before.id, row);
    }
    observation.engine.after = await observeDeploymentEngine(request.dockerContext, signal);
    observation.engine.stable = equal(observation.engine.before, observation.engine.after);
    bytes = 0;
    for (let i = 0; i < configFiles.length; i++) {
      signal.throwIfAborted(); const row = observation.configurationFiles[i];
      try { const current = await readBounded(configFiles[i], limits.configurationBytes, signal); bytes += current.proof.bytes;
        if (bytes > limits.configurationTotal) throw new DeploymentObservationError();
        row.after = current.proof;
        if (row.before) row.state = equal(row.before, row.after) ? 'matched' : 'changed'; }
      catch { if (bytes > limits.configurationTotal || signal.aborted) throw new DeploymentObservationError(); }
    }
    if (!equal((await readBounded(requestFile, limits.requestBytes, signal)).proof, raw.proof)) throw new DeploymentObservationError();
    if (!equal(await observerFiles(signal), observation.observer.files) || await observeDeploymentClient(request.dockerContext, signal) !== observation.observer.dockerClientVersion) throw new DeploymentObservationError();
  } catch { observation.failure = signal.aborted ? 'interrupted' : 'observation-failed'; }
  observation.completedAt = new Date().toISOString(); observation.sourceAgreement = deploymentSourceAgreement(observation.containers, request.expectedSourceSha256);
  observation.state = observation.failure === 'interrupted' ? 'interrupted' : observation.failure ? 'failed'
    : observation.observer.files !== null && observation.observer.dockerClientVersion !== null && observation.engine.stable === true && observation.configurationFiles.every(file => file.state === 'matched') && observation.containers.every(row => !row.findings.length)
      && observation.sourceAgreement !== 'different' ? 'complete' : 'partial';
  if (!isDeploymentObservation(observation)) throw new DeploymentObservationError('Capture did not satisfy its evidence contract; retain the incomplete attempt');
  const manifest = json(observation), manifestSha256 = digest(manifest);
  await writeExclusive(path.join(directory, 'capture.json'), manifest);
  await writeExclusive(path.join(directory, 'capture.sha256'), Buffer.from(manifestSha256 + '  capture.json\n'));
  return { directory, manifestSha256, observation };
}

/** Offline checks use current trusted code. Saved data, image layers and container commands are never executed. */
export async function inspectDeployment(options: { manifestFile: string; manifestSha256: string; signal: AbortSignal }): Promise<{ manifestSha256: string; observation: DeploymentObservation }> {
  if (!deploymentHash(options.manifestSha256)) throw new DeploymentObservationError('An exact capture SHA-256 is required');
  const file = path.resolve(options.manifestFile), directory = path.dirname(file), signal = options.signal;
  await requireDirectory(directory); await requireDirectory(path.join(directory, 'builds'));
  if (path.basename(file) !== 'capture.json') throw new DeploymentObservationError('Select the retained capture.json');
  const raw = await readBounded(file, limits.manifestBytes, signal, true), observation = parse(raw.bytes);
  if (raw.proof.sha256 !== options.manifestSha256 || !isDeploymentObservation(observation)) throw new DeploymentObservationError();
  if (observation.observer.files !== null && digest(canonicalDeploymentObserverFiles(observation.observer.files)) !== observation.observer.filesSha256) throw new DeploymentObservationError();
  const attempt = await readBounded(path.join(directory, 'attempt.json'), limits.manifestBytes, signal, true);
  if (!equal(attempt.proof, observation.attempt)) throw new DeploymentObservationError();
  const expectedAttempt = { schemaVersion: 'sodpub-deployment-attempt-1', captureId: observation.captureId, installationId: observation.installationId, startedAt: observation.startedAt,
    requestProof: observation.request.proof, dockerContext: observation.request.dockerContext, expectedSourceSha256: observation.request.expectedSourceSha256,
    declaredProfiles: observation.request.declaredProfiles, containers: observation.containers.map(row => row.selection), configurationIds: observation.configurationFiles.map(row => row.id) };
  if (!equal(parse(attempt.bytes), expectedAttempt)) throw new DeploymentObservationError();
  const expectedNames = new Set<string>();
  for (const row of observation.containers) if (row.build.state === 'captured' && row.build.file && row.build.proof) {
    signal.throwIfAborted(); const current = await readBounded(path.join(directory, row.build.file), limits.manifestBytes, signal, true);
    if (!equal(current.proof, row.build.proof) || !equal(buildSummary(readDeploymentBuild(current.bytes)), row.build.summary)) throw new DeploymentObservationError();
    expectedNames.add(row.selection.id + '.json');
  }
  const names = await buildNames(path.join(directory, 'builds'));
  if (names.length !== expectedNames.size || names.some(name => !expectedNames.has(name))) throw new DeploymentObservationError();
  for (const row of observation.containers) if (row.build.state === 'captured' && row.build.file && row.build.proof
    && !equal((await readBounded(path.join(directory, row.build.file), limits.manifestBytes, signal)).proof, row.build.proof)) throw new DeploymentObservationError();
  const checksum = await readBounded(path.join(directory, 'capture.sha256'), 128, signal, true);
  if (checksum.bytes.toString('utf8') !== options.manifestSha256 + '  capture.json\n' || !equal(names, await buildNames(path.join(directory, 'builds')))) throw new DeploymentObservationError();
  if (!equal((await readBounded(file, limits.manifestBytes, signal)).proof, raw.proof)
    || !equal((await readBounded(path.join(directory, 'attempt.json'), limits.manifestBytes, signal)).proof, attempt.proof)) throw new DeploymentObservationError();
  return { manifestSha256: raw.proof.sha256, observation };
}

/** Compare retained observations; unknown or partial evidence is never turned into a negative feature score. */
export function compareDeployments(before: DeploymentObservation, after: DeploymentObservation) {
  if (before.installationId !== after.installationId) throw new DeploymentObservationError('Comparison requires the same declared installation identifier');
  const previous = new Map(before.containers.map(row => [row.selection.id, row])), current = new Map(after.containers.map(row => [row.selection.id, row]));
  const differences: Array<{ id: string; changes: string[] }> = [];
  for (const id of [...new Set([...previous.keys(), ...current.keys()])].sort()) {
    const left = previous.get(id), right = current.get(id), changes: string[] = [];
    if (!left) changes.push('selection-added'); else if (!right) changes.push('selection-removed'); else {
      if (left.selection.component !== right.selection.component) changes.push('declared-component-changed');
      if (left.selection.container !== right.selection.container) changes.push('declared-container-changed');
      if (!equal(left.selection.compose, right.selection.compose)) changes.push('declared-compose-expectation-changed');
      const a = left.after ?? left.before, b = right.after ?? right.before;
      if (left.findings.length || right.findings.length || !a || !b) changes.push('observation-incomplete');
      if (a && b) {
        if (a.id !== b.id) changes.push('container-id-changed'); if (a.imageId !== b.imageId) changes.push('image-id-changed');
        for (const [field, label] of [['compose', 'compose-binding'], ['ports', 'port-bindings'], ['mounts', 'mount-bindings'], ['networks', 'network-bindings'], ['state', 'runtime-state'], ['restartPolicy', 'restart-policy']] as const)
          if (!equal(a[field], b[field])) changes.push(label + '-changed');
        if (a.restartCount !== b.restartCount) changes.push('restart-counter-changed');
        if (a.readOnlyRootfs !== b.readOnlyRootfs || a.privileged !== b.privileged) changes.push('runtime-isolation-changed');
      }
      if (left.image !== null && right.image !== null) {
        if (!equal(left.image, right.image)) changes.push('image-metadata-changed');
      } else changes.push('image-evidence-incomplete');
      if (left.build.state === 'captured' && right.build.state === 'captured') {
        if (left.build.summary?.identitySha256 !== right.build.summary?.identitySha256) changes.push('build-identity-changed');
        if (left.build.summary?.source.sha256 !== right.build.summary?.source.sha256) changes.push('recorded-source-changed');
      } else if (left.selection.component !== 'external' || right.selection.component !== 'external') changes.push('build-evidence-incomplete');
    }
    if (changes.length) differences.push({ id, changes });
  }
  const configBefore = new Map(before.configurationFiles.map(file => [file.id, file])), configAfter = new Map(after.configurationFiles.map(file => [file.id, file]));
  const configuration = [...new Set([...configBefore.keys(), ...configAfter.keys()])].sort().flatMap(id => {
    const a = configBefore.get(id), b = configAfter.get(id);
    const state = !a ? 'selection-added' : !b ? 'selection-removed' : a.state !== 'matched' || b.state !== 'matched' ? 'observation-incomplete'
      : equal(a.after, b.after) ? null : 'file-bytes-changed'; return state ? [{ id, change: state }] : [];
  });
  return { schemaVersion: 'sodpub-deployment-comparison-1', installationId: before.installationId, beforeCaptureId: before.captureId, afterCaptureId: after.captureId,
    beforeState: before.state, afterState: after.state, engineChanged: before.engine.stable === true && after.engine.stable === true ? !equal(before.engine.after, after.engine.after) : null,
    collectorFilesChanged: before.observer.files !== null && after.observer.files !== null ? before.observer.filesSha256 !== after.observer.filesSha256 : null,
    observerRuntimeChanged: before.observer.node !== after.observer.node || before.observer.platform !== after.observer.platform || before.observer.arch !== after.observer.arch
      || before.observer.executionMode !== after.observer.executionMode || before.observer.applicationVersion !== after.observer.applicationVersion,
    dockerClientVersionChanged: before.observer.dockerClientVersion !== null && after.observer.dockerClientVersion !== null ? before.observer.dockerClientVersion !== after.observer.dockerClientVersion : null,
    dockerContextDeclarationChanged: before.request.dockerContext !== after.request.dockerContext, declaredProfilesChanged: !equal(before.request.declaredProfiles, after.request.declaredProfiles),
    expectedSourceDeclarationChanged: before.request.expectedSourceSha256 !== after.request.expectedSourceSha256,
    differences, configuration, scope: 'retained-observations-only; no live readiness, restoration or scientific ranking' };
}
