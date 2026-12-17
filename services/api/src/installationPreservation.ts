import { createHash, randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { INSTALLATION_PRESERVATION_LIMITS as limits, INSTALLATION_PRESERVATION_SCOPE, SODPUB_VERSION,
  INSTALLATION_PRESERVATION_CAPACITIES, installationPreservationCapacity, installationPreservationLimits, apiDataSnapshotLimits, apiDataManifestCapacity,
  isInstallationPreservationRequest, isInstallationPreservation, isPreservationPath, preservationHash,
  type InstallationCapacity, type InstallationPreservationLegacy, type InstallationPreservationRequest, type InstallationPreservation, type PreservationProof,
  type DeploymentObservation, type DeploymentImage, type PreservationFile } from '@sodpub/core';
import { inspectDeployment } from '../../../packages/core/dist/deploymentObservation.js';
import { inspectDeploymentImageArchive, saveDeploymentImageArchive } from '../../../packages/core/dist/deploymentImageArchives.js';
import { inspectApiDataSnapshot } from './apiDataSnapshots.js';
import { InstallationPreservationError, readPreservationFile, copyPreservationFile, writePreservationFile,
  reservePreservationOutput, inventoryPreservation } from './installationPreservationFiles.js';

const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const json = (v: unknown) => Buffer.from(JSON.stringify(v, null, 2) + '\n');
const parse = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
function fail(message = 'Installation preservation evidence is inconsistent'): never { throw new InstallationPreservationError(message); }
const local = (directory: string, relative: string) => path.join(directory, ...relative.split('/'));
const parent = async (file: string) => { await mkdir(path.dirname(file), { recursive: true, mode: 0o700 }); };
function boundedWriter(signal: AbortSignal, capacity:InstallationCapacity='standard') {
  const limits=installationPreservationLimits(capacity);
  let bytes = 0;
  const remaining = () => limits.bytes - bytes;
  const account = (amount: number) => { if (!Number.isSafeInteger(amount) || amount < 0 || amount > remaining()) fail('Preservation exceeds the total byte limit'); bytes += amount; };
  return { remaining, account,
    async write(file: string, value: Buffer) { if (value.length > remaining()) fail('Preservation exceeds the total byte limit'); const copied = await writePreservationFile(file, value,limits.metadataBytes); account(copied.bytes); return copied; },
    async copy(source: string, target: string, expected: { sha256: string; bytes?: number }, maximum: number = limits.fileBytes) {
      const copied = await copyPreservationFile(source, target, expected, signal, Math.min(maximum, remaining())); account(copied.bytes); return copied;
    } };
}
type BoundedWriter = ReturnType<typeof boundedWriter>;
function expectedImages(capture: DeploymentObservation) {
  const images = new Map<string, DeploymentImage>();
  for (const row of capture.containers) if (row.image && row.before && row.image.id === row.before.imageId) {
    const previous = images.get(row.image.id);
    if (previous && !equal([previous.os, previous.architecture, previous.variant, previous.layers], [row.image.os, row.image.architecture, row.image.variant, row.image.layers])) fail('Conflicting image identities in the selected capture');
    if (!previous) images.set(row.image.id, row.image);
  }
  return images;
}
function profileEntries(bytes: Buffer) {
  const value = parse(bytes);
  if (!value || typeof value !== 'object' || !('files' in value) || !Array.isArray(value.files) || value.files.length < 1 || value.files.length > 64) return fail('Profile lock is unsupported');
  const entries = value.files.map(entry => {
    if (!entry || typeof entry !== 'object' || typeof entry.file !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,159}$/.test(entry.file)
      || !isPreservationPath(entry.file) || !preservationHash(entry.sha256)) return fail('Profile lock entry is unsupported');
    return { file: entry.file as string, sha256: entry.sha256 as string };
  }).sort((a, b) => a.file < b.file ? -1 : a.file > b.file ? 1 : 0);
  if (new Set(entries.map(entry => entry.file.toLowerCase())).size !== entries.length) fail('Duplicate profile assets'); return entries;
}
function validateSelections(request: InstallationPreservationRequest, capture: DeploymentObservation) {
  if (capture.state !== 'complete' && capture.state !== 'partial') fail('Select a completed or explicitly partial deployment observation');
  const images = expectedImages(capture);
  if (request.images.length !== images.size || request.images.some(image => !images.has(image.imageId))) fail('Image selections must cover exactly the observed available image identities');
  const config = new Map(request.configurationFiles.map(file => [file.id, file]));
  for (const observed of capture.configurationFiles) {
    const selected = config.get(observed.id); if (!selected) fail('Preserve every observed configuration ID explicitly');
    if (observed.state === 'matched' && observed.after?.sha256 !== selected.sha256) fail('Configuration bytes disagree with the selected deployment observation');
  }
  const mounts = new Set<string>();
  for (const row of capture.containers) for (const observed of [row.before, row.after]) for (const mount of observed?.mounts ?? []) mounts.add(row.selection.id + '\0' + mount.destination);
  if (request.mountReferences.length !== mounts.size || request.mountReferences.some(mount => !mounts.has(mount.selectionId + '\0' + mount.destination))) fail('Declare a retained reference or an uncovered disposition for every observed mount');
  for (const mount of request.mountReferences) {
    const reference = mount.retained;
    if (reference.kind === 'api-data-snapshot' && (reference.id !== 'api-data' || request.apiDataSnapshot === null)
      || reference.kind === 'profile-snapshot' && !request.profileSnapshots.some(profile => profile.id === reference.id)
      || reference.kind === 'configuration-file' && !request.configurationFiles.some(file => file.id === reference.id)
      || reference.kind === 'supplementary-file' && !request.supplementaryFiles.some(file => file.id === reference.id)) fail('A mount reference has no retained input');
  }
  for (const dependency of request.externalDependencies) if (dependency.disposition === 'opaque-backup'
    && !request.supplementaryFiles.some(file => file.id === dependency.artifactId && file.purpose === 'external-service-backup')) fail('An external backup reference has no selected opaque backup');
  return images;
}
function gaps(request: InstallationPreservationRequest, capture: DeploymentObservation) {
  return { observationIncomplete: capture.state !== 'complete', unavailableImageSelections: capture.containers.filter(row => !row.image || !row.before || row.image.id !== row.before.imageId).map(row => row.selection.id),
    unconfirmedConfigurationIds: request.configurationFiles.filter(file => !capture.configurationFiles.some(row => row.id === file.id && row.state === 'matched')).map(file => file.id),
    unreferencedMounts: request.mountReferences.filter(mount => mount.retained.kind === 'uncovered').map(mount => ({ selectionId: mount.selectionId, destination: mount.destination })),
    externalNotPreserved: request.externalDependencies.filter(dependency => dependency.disposition === 'not-preserved').map(dependency => dependency.id) };
}
async function copyDeployment(sourceFile: string, destination: string, capture: DeploymentObservation, sha256: string, signal: AbortSignal, writer: BoundedWriter) {
  const source = path.dirname(sourceFile); await mkdir(local(destination, 'deployment/builds'), { recursive: true, mode: 0o700 });
  await writer.copy(sourceFile, local(destination, 'deployment/capture.json'), { sha256 }, limits.metadataBytes);
  await writer.copy(path.join(source, 'attempt.json'), local(destination, 'deployment/attempt.json'), capture.attempt, limits.metadataBytes);
  const checksum = await readPreservationFile(path.join(source, 'capture.sha256'), 128, signal, true);
  if (checksum.bytes.toString('utf8') !== sha256 + '  capture.json\n') fail();
  await writer.write(local(destination, 'deployment/capture.sha256'), checksum.bytes);
  for (const row of capture.containers) if (row.build.state === 'captured' && row.build.file && row.build.proof)
    await writer.copy(local(source, row.build.file), local(destination, 'deployment/' + row.build.file), row.build.proof, limits.metadataBytes);
  await inspectDeployment({ manifestFile: local(destination, 'deployment/capture.json'), manifestSha256: sha256, signal });
}
async function copySnapshot(source: string, destination: string, sha256: string, signal: AbortSignal, writer: BoundedWriter, snapshot:Awaited<ReturnType<typeof inspectApiDataSnapshot>>) {
  const target = local(destination, 'api-data');
  await mkdir(path.join(target, 'files'), { recursive: true, mode: 0o700 });
  for (const directory of snapshot.manifest.directories) await mkdir(local(path.join(target, 'files'), directory), { mode: 0o700 });
  for (const file of snapshot.manifest.files) await writer.copy(local(path.join(source, 'files'), file.path), local(path.join(target, 'files'), file.path), file);
  await writer.copy(path.join(source, 'manifest.json'), path.join(target, 'manifest.json'), { sha256 }, apiDataSnapshotLimits(apiDataManifestCapacity(snapshot.manifest)).manifestBytes);
  await inspectApiDataSnapshot(source, sha256, signal); await inspectApiDataSnapshot(target, sha256, signal);
  return { directory: 'api-data' as const, manifestSha256: sha256, snapshotId: snapshot.manifest.snapshotId, version: snapshot.manifest.version, files: snapshot.manifest.files.length, bytes: snapshot.manifest.bytes };
}
function makeAttempt(request: InstallationPreservationRequest, proof: PreservationProof, capture: DeploymentObservation, preservationId: string, startedAt: string) {
  return { schemaVersion: 'sodpub-installation-preservation-attempt-1', preservationId, startedAt, request: proof, captureId: capture.captureId,
    installationId: capture.installationId, captureSha256: request.deployment.sha256, sensitivity: 'private-unredacted' };
}
/** Preserve explicitly selected original inputs; never load images, restore data, start services or replay saved paths. */
export async function preserveInstallation(options: { requestFile: string; requestSha256: string; output: string; signal: AbortSignal }) {
  if (!preservationHash(options.requestSha256)) fail('An exact request SHA-256 is required');
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(60 * 60 * 1000)]), requestFile = path.resolve(options.requestFile);
  const raw = await readPreservationFile(requestFile, limits.requestBytes, signal, true), request = parse(raw.bytes);
  if (raw.proof.sha256 !== options.requestSha256 || !isInstallationPreservationRequest(request)) return fail('Request bytes or schema disagree with the selected pin');
  const capacity = installationPreservationCapacity(request), selectedLimits = installationPreservationLimits(capacity);
  const resolve = (file: string) => path.resolve(path.dirname(requestFile), file), captureFile = resolve(request.deployment.manifest);
  const selected = await inspectDeployment({ manifestFile: captureFile, manifestSha256: request.deployment.sha256, signal }), capture = selected.observation;
  const images = validateSelections(request, capture);
  const dataSnapshot = request.apiDataSnapshot
    ? await inspectApiDataSnapshot(resolve(request.apiDataSnapshot.directory), request.apiDataSnapshot.manifestSha256, signal) : null;
  if (dataSnapshot) {
    const dataLimits = apiDataSnapshotLimits(capacity);
    if (capacity === 'standard' && apiDataManifestCapacity(dataSnapshot.manifest) === 'research') fail('A research API-data snapshot requires an explicit research preservation request');
    if (dataSnapshot.manifest.files.length > dataLimits.files || dataSnapshot.manifest.bytes > dataLimits.bytes) fail('API-data snapshot exceeds the selected preservation capacity');
  }
  const inputPaths = [requestFile, path.dirname(captureFile), ...request.images.flatMap(image => image.source.kind === 'archive' ? [resolve(image.source.file)] : []),
    ...request.configurationFiles.map(file => resolve(file.file)), ...request.profileSnapshots.flatMap(profile => [resolve(profile.directory), resolve(profile.lockFile)]),
    ...request.supplementaryFiles.map(file => resolve(file.file)), ...(request.apiDataSnapshot ? [resolve(request.apiDataSnapshot.directory)] : [])];
  const directory = await reservePreservationOutput(options.output, inputPaths), preservationId = randomUUID(), startedAt = new Date().toISOString(), writer = boundedWriter(signal,capacity);
  const attempt = await writer.write(local(directory, 'attempt.json'), json(makeAttempt(request, raw.proof, capture, preservationId, startedAt)));
  await writer.write(local(directory, 'request.json'), raw.bytes);
  for (const name of ['images', 'configuration', 'profiles', 'supplementary']) await mkdir(path.join(directory, name), { mode: 0o700 });
  const initial: InstallationPreservationLegacy = { schemaVersion: 'sodpub-installation-preservation-1', preservationId, startedAt, finishedAt: startedAt, version: SODPUB_VERSION,
    collector: { node: process.version, platform: process.platform, arch: process.arch, executionMode: path.extname(import.meta.filename) === '.ts' ? 'typescript-source' : 'compiled-js' },
    request: raw.proof, attempt, deployment: { file: 'deployment/capture.json', sha256: request.deployment.sha256, captureId: capture.captureId, installationId: capture.installationId, state: capture.state },
    images: [], configurationFiles: [], profiles: [], apiDataSnapshot: null, supplementaryFiles: [], mountReferences: request.mountReferences, externalDependencies: request.externalDependencies,
    gaps: gaps(request, capture), inventory: { directories: [], files: [], bytes: 0, sha256: '0'.repeat(64) }, scope: { ...INSTALLATION_PRESERVATION_SCOPE } };
  const result: InstallationPreservation = capacity === 'research'
    ? { ...initial, schemaVersion: 'sodpub-installation-preservation-2', capacity: 'research' } : initial;
  await copyDeployment(captureFile, directory, capture, request.deployment.sha256, signal, writer);
  for (const selection of request.images) {
    signal.throwIfAborted(); const image = images.get(selection.imageId)!; const file = 'images/' + image.id.slice(7) + '.tar', target = local(directory, file);
    let archive;
    if (selection.source.kind === 'docker-save') { archive = await saveDeploymentImageArchive({ file: target, context: capture.request.dockerContext, expectedImage: image, signal, maximumBytes: Math.min(selectedLimits.fileBytes, writer.remaining()) }); writer.account(archive.bytes); }
    else { const copied = await writer.copy(resolve(selection.source.file), target, { sha256: selection.source.sha256 }); archive = await inspectDeploymentImageArchive({ file: target, sha256: copied.sha256, expectedImage: image, signal }); }
    result.images.push({ file, image, archive });
  }
  for (const file of request.configurationFiles) {
    const observed = capture.configurationFiles.find(row => row.id === file.id && row.state === 'matched'), destination = 'configuration/' + file.id + '.bin';
    const copied = await writer.copy(resolve(file.file), local(directory, destination), { sha256: file.sha256, ...(observed?.after ? { bytes: observed.after.bytes } : {}) }, selectedLimits.configurationBytes);
    result.configurationFiles.push({ id: file.id, file: destination, proof: copied, observationBinding: observed ? 'matched' : 'unconfirmed' });
  }
  for (const profile of request.profileSnapshots) {
    const lock = await readPreservationFile(resolve(profile.lockFile), limits.metadataBytes, signal, true); if (lock.proof.sha256 !== profile.lockSha256) fail('Profile lock pin differs');
    const entries = profileEntries(lock.bytes), lockFile = 'profiles/' + profile.id + '/lock.json'; await parent(local(directory, lockFile));
    await mkdir(local(directory, 'profiles/' + profile.id + '/assets'), { mode: 0o700 }); await writer.write(local(directory, lockFile), lock.bytes);
    const files: PreservationFile[] = []; let profileBytes = 0;
    for (const entry of entries) {
      const destination = 'profiles/' + profile.id + '/assets/' + entry.file;
      const copied = await writer.copy(path.join(resolve(profile.directory), entry.file), local(directory, destination), { sha256: entry.sha256 }, selectedLimits.profileBytes - profileBytes);
      profileBytes += copied.bytes; files.push({ path: destination, ...copied });
    }
    result.profiles.push({ id: profile.id, lockFile, lock: lock.proof, files });
  }
  if (request.apiDataSnapshot) result.apiDataSnapshot = await copySnapshot(resolve(request.apiDataSnapshot.directory), directory, request.apiDataSnapshot.manifestSha256, signal, writer,dataSnapshot!);
  for (const file of request.supplementaryFiles) {
    const destination = 'supplementary/' + file.id + '.bin', copied = await writer.copy(resolve(file.file), local(directory, destination), { sha256: file.sha256 });
    result.supplementaryFiles.push({ id: file.id, file: destination, proof: copied, purpose: file.purpose });
  }
  if (!equal((await readPreservationFile(requestFile, selectedLimits.requestBytes, signal)).proof, raw.proof)) fail('Request changed during preservation');
  await inspectDeployment({ manifestFile: captureFile, manifestSha256: request.deployment.sha256, signal });
  result.inventory = await inventoryPreservation(directory, signal,'preservation',capacity); result.finishedAt = new Date().toISOString();
  if (!isInstallationPreservation(result)) fail('Preservation contract failed; retain the incomplete output');
  await verifyPreservedInputs(directory, result, request, capture, signal);
  if (!equal(await inventoryPreservation(directory, signal,'preservation',capacity), result.inventory)) fail('Preserved files changed before sealing');
  const bytes = json(result), manifest = await writer.write(local(directory, 'preservation.json'), bytes);
  await writer.write(local(directory, 'preservation.sha256'), Buffer.from(manifest.sha256 + '  preservation.json\n'));
  return { directory, manifestSha256: manifest.sha256, preservation: result };
}

async function verifyPreservedInputs(directory: string, value: InstallationPreservation, request: InstallationPreservationRequest, capture: DeploymentObservation, signal: AbortSignal) {
  const retainedCapture = await inspectDeployment({ manifestFile: local(directory, 'deployment/capture.json'), manifestSha256: request.deployment.sha256, signal });
  if (!equal(retainedCapture.observation, capture)) fail('Retained deployment differs');
  const images = validateSelections(request, capture), expectedFiles = new Set(['attempt.json', 'request.json', 'deployment/capture.json', 'deployment/capture.sha256', 'deployment/attempt.json']);
  const expectedDirectories = new Set(['deployment', 'deployment/builds', 'images', 'configuration', 'profiles', 'supplementary']);
  const inventoryFiles = new Map(value.inventory.files.map(file => [file.path, file]));
  const add = (file: string, proof?: PreservationProof) => {
    const actual = inventoryFiles.get(file);
    if (!actual || proof && (actual.sha256 !== proof.sha256 || actual.bytes !== proof.bytes)) fail('Retained file proof differs'); expectedFiles.add(file);
    let part = file; while (part.includes('/')) { part = part.slice(0, part.lastIndexOf('/')); expectedDirectories.add(part); }
  };
  add('attempt.json', value.attempt); add('request.json', value.request);
  const retainedCaptureFile = inventoryFiles.get('deployment/capture.json');
  if (!retainedCaptureFile || retainedCaptureFile.sha256 !== request.deployment.sha256) fail('Retained capture pin differs');
  add('deployment/attempt.json', capture.attempt);
  if (!equal(value.gaps, gaps(request, capture)) || !equal(value.mountReferences, request.mountReferences) || !equal(value.externalDependencies, request.externalDependencies)
    || !equal(value.deployment, { file: 'deployment/capture.json', sha256: request.deployment.sha256, captureId: capture.captureId, installationId: capture.installationId, state: capture.state })) fail();
  for (const row of capture.containers) if (row.build.state === 'captured' && row.build.file && row.build.proof) add('deployment/' + row.build.file, row.build.proof);
  if (value.images.length !== images.size || value.images.some(row => !equal(images.get(row.image.id), row.image))) fail();
  for (const selected of request.images) if (selected.source.kind === 'archive'
    && value.images.find(row => row.image.id === selected.imageId)?.archive.sha256 !== selected.source.sha256) fail('Retained image archive differs from its request pin');
  for (const row of value.images) add(row.file, row.archive);
  if (value.configurationFiles.length !== request.configurationFiles.length) fail();
  for (const selected of request.configurationFiles) {
    const actual = value.configurationFiles.find(file => file.id === selected.id), observed = capture.configurationFiles.find(row => row.id === selected.id && row.state === 'matched');
    if (!actual || actual.proof.sha256 !== selected.sha256 || actual.observationBinding !== (observed ? 'matched' : 'unconfirmed') || observed?.after && !equal(observed.after, actual.proof)) fail();
    add(actual.file, actual.proof);
  }
  if (value.profiles.length !== request.profileSnapshots.length) fail();
  for (const selected of request.profileSnapshots) {
    const actual = value.profiles.find(profile => profile.id === selected.id); if (!actual || actual.lock.sha256 !== selected.lockSha256) fail();
    const lock = await readPreservationFile(local(directory, actual.lockFile), limits.metadataBytes, signal, true); if (!equal(lock.proof, actual.lock)) fail(); add(actual.lockFile, actual.lock);
    const entries = profileEntries(lock.bytes); if (entries.length !== actual.files.length) fail();
    expectedDirectories.add('profiles/' + actual.id + '/assets'); let bytes = 0;
    for (const entry of entries) {
      const file = actual.files.find(f => f.path === 'profiles/' + actual.id + '/assets/' + entry.file); if (!file || file.sha256 !== entry.sha256 || file.bytes > limits.profileBytes) fail();
      bytes += file.bytes; add(file.path, file);
    }
    if (bytes > limits.profileBytes) fail();
  }
  if (request.apiDataSnapshot) {
    const saved = await inspectApiDataSnapshot(local(directory, 'api-data'), request.apiDataSnapshot.manifestSha256, signal);
    if (installationPreservationCapacity(value) === 'standard' && apiDataManifestCapacity(saved.manifest) === 'research') fail('A research API-data snapshot requires an explicit research preservation request');
    if (!equal(value.apiDataSnapshot, { directory: 'api-data', manifestSha256: saved.manifestSha256, snapshotId: saved.manifest.snapshotId, version: saved.manifest.version, files: saved.manifest.files.length, bytes: saved.manifest.bytes })) fail();
    add('api-data/manifest.json'); expectedDirectories.add('api-data'); expectedDirectories.add('api-data/files');
    for (const name of saved.manifest.directories) expectedDirectories.add('api-data/files/' + name);
    for (const file of saved.manifest.files) add('api-data/files/' + file.path, file);
  } else if (value.apiDataSnapshot !== null) fail();
  if (value.supplementaryFiles.length !== request.supplementaryFiles.length) fail();
  for (const selected of request.supplementaryFiles) {
    const actual = value.supplementaryFiles.find(file => file.id === selected.id); if (!actual || actual.proof.sha256 !== selected.sha256 || actual.purpose !== selected.purpose) fail(); add(actual.file, actual.proof);
  }
  if (value.inventory.files.length !== expectedFiles.size || value.inventory.files.some(file => !expectedFiles.has(file.path))
    || !equal(value.inventory.directories, [...expectedDirectories].sort())) fail('Unexpected or missing preserved paths');
}
/** Verify retained bytes only. Recorded input paths are data and never used to open original files. */
export async function inspectInstallationPreservation(options: { directory: string; manifestSha256: string; signal: AbortSignal }) {
  const signal = options.signal, directory = path.resolve(options.directory); if (!preservationHash(options.manifestSha256)) fail('An exact preservation SHA-256 is required');
  const raw = await readPreservationFile(local(directory, 'preservation.json'), INSTALLATION_PRESERVATION_CAPACITIES.research.metadataBytes, signal, true,INSTALLATION_PRESERVATION_CAPACITIES.research.metadataBytes), value = parse(raw.bytes);
  if (raw.proof.sha256 !== options.manifestSha256 || !isInstallationPreservation(value)) return fail();
  const capacity=installationPreservationCapacity(value),selectedLimits=installationPreservationLimits(capacity);
  if(raw.proof.bytes>selectedLimits.metadataBytes)fail('Preservation manifest exceeds its declared capacity');
  const requestRaw = await readPreservationFile(local(directory, 'request.json'), selectedLimits.requestBytes, signal, true), request = parse(requestRaw.bytes);
  if (!equal(requestRaw.proof, value.request) || !isInstallationPreservationRequest(request) || installationPreservationCapacity(request)!==capacity) return fail();
  const attempt = await readPreservationFile(local(directory, 'attempt.json'), selectedLimits.metadataBytes, signal, true,selectedLimits.metadataBytes);
  const capture = (await inspectDeployment({ manifestFile: local(directory, value.deployment.file), manifestSha256: value.deployment.sha256, signal })).observation;
  if (!equal(attempt.proof, value.attempt) || !equal(parse(attempt.bytes), makeAttempt(request, value.request, capture, value.preservationId, value.startedAt))) fail();
  const inventory = await inventoryPreservation(directory, signal,'preservation',capacity); if (!equal(inventory, value.inventory)) fail('Preservation inventory differs');
  await verifyPreservedInputs(directory, value, request, capture, signal);
  for (const row of value.images) {
    const image = await inspectDeploymentImageArchive({ file: local(directory, row.file), sha256: row.archive.sha256, expectedImage: row.image, signal });
    if (!equal(image, row.archive)) fail('Image archive observation differs');
  }
  const checksum = await readPreservationFile(local(directory, 'preservation.sha256'), 128, signal, true);
  if (checksum.bytes.toString('utf8') !== options.manifestSha256 + '  preservation.json\n'
    || value.inventory.bytes + raw.proof.bytes + checksum.proof.bytes > selectedLimits.bytes
    || !equal((await readPreservationFile(local(directory, 'preservation.json'), selectedLimits.metadataBytes, signal, true, selectedLimits.metadataBytes)).proof, raw.proof)
    || !equal(await inventoryPreservation(directory, signal,'preservation',capacity), value.inventory)) fail('Preservation changed during inspection');
  return { schemaVersion: capacity==='research'?'sodpub-installation-preservation-inspection-2':'sodpub-installation-preservation-inspection-1',...(capacity==='research'?{capacity}:{}), manifestSha256: raw.proof.sha256, preservation: value, integrity: 'verified', restoration: 'not-performed' };
}
