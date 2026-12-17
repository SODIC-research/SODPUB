import { randomUUID } from 'node:crypto';
import { lstat, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { SODPUB_VERSION, INSTALLATION_MATERIALIZATION_LIMITS as limits, INSTALLATION_MATERIALIZATION_SCOPE,
  INSTALLATION_MATERIALIZATION_CAPACITIES, installationMaterializationCapacity, installationMaterializationLimits,
  installationPreservationCapacity, installationPreservationLimits,
  isInstallationMaterializationRequest, isInstallationMaterialization, preservationHash,
  type InstallationCapacity, type InstallationMaterializationLegacy, type InstallationMaterializationRequest,
  type InstallationMaterialization, type InstallationPreservation, type PreservationProof, type MaterializedApiData } from '@sodpub/core';
import { inspectInstallationPreservation } from './installationPreservation.js';
import { inspectApiDataSnapshot, restoreApiDataSnapshot, verifyApiDataRestoration } from './apiDataSnapshots.js';
import { InstallationPreservationError, readPreservationFile, writePreservationFile, copyPreservationFile, reservePreservationOutput, inventoryPreservation } from './installationPreservationFiles.js';

const json = (v: unknown) => Buffer.from(JSON.stringify(v, null, 2) + '\n');
const parse = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const local = (directory: string, relative: string) => path.join(directory, ...relative.split('/'));
function fail(message = 'Installation preparation evidence is inconsistent'): never { throw new InstallationPreservationError(message); }
const parent = async (file: string) => { await mkdir(path.dirname(file), { recursive: true, mode: 0o700 }); };
const metadata = (file: string, maximum: number, signal: AbortSignal) => readPreservationFile(file, maximum, signal, true,
  Math.min(maximum, INSTALLATION_MATERIALIZATION_CAPACITIES.research.metadataBytes));
function writer(signal: AbortSignal, capacity: InstallationCapacity = 'standard') {
  const limits = installationMaterializationLimits(capacity);
  let bytes = 0; const remaining = () => limits.bytes - bytes;
  const account = (count: number) => { if (!Number.isSafeInteger(count) || count < 0 || count > remaining()) fail('Installation preparation exceeds its byte limit'); bytes += count; };
  return { remaining, account,
    async write(file: string, value: Buffer) { if (value.length > remaining()) fail('Installation preparation exceeds its byte limit'); const result = await writePreservationFile(file, value, limits.metadataBytes); account(result.bytes); return result; },
    async copy(source: string, target: string, expected: { sha256: string; bytes?: number }) { const result = await copyPreservationFile(source, target, expected, signal, Math.min(limits.fileBytes, remaining())); account(result.bytes); return result; } };
}
function validateTargets(request: InstallationMaterializationRequest, preserved: InstallationPreservation) {
  if (request.configurationTargets.length !== preserved.configurationFiles.length || request.configurationTargets.some(target => !preserved.configurationFiles.some(file => file.id === target.id))
    || request.profileTargets.length !== preserved.profiles.length || request.profileTargets.some(target => !preserved.profiles.some(profile => profile.id === target.id))) fail('Map every selected configuration and profile exactly once');
  if (preserved.apiDataSnapshot && preserved.apiDataSnapshot.version !== SODPUB_VERSION) fail('Use the matching trusted SODPUB version for API snapshot restoration');
}
function sourceBinding(value: InstallationPreservation, sha256: string): InstallationMaterialization['preservation'] {
  return { file: 'preserved/preservation.json', manifestSha256: sha256, preservationId: value.preservationId, installationId: value.deployment.installationId };
}
function mountMappings(request: InstallationMaterializationRequest, preserved: InstallationPreservation): InstallationMaterialization['mountMappings'] {
  return preserved.mountReferences.map(mount => {
    const reference = mount.retained;
    const materializedPath = reference.kind === 'api-data-snapshot' ? 'api-data' : reference.kind === 'configuration-file' ? request.configurationTargets.find(target => target.id === reference.id)!.path
      : reference.kind === 'profile-snapshot' ? request.profileTargets.find(target => target.id === reference.id)!.directory
      : reference.kind === 'supplementary-file' ? 'preserved/' + preserved.supplementaryFiles.find(file => file.id === reference.id)!.file : null;
    return { selectionId: mount.selectionId, destination: mount.destination, kind: reference.kind, id: reference.id, materializedPath };
  });
}
const imageReferences = (preserved: InstallationPreservation) => preserved.images.map(image => ({ imageId: image.image.id, file: 'preserved/' + image.file, sha256: image.archive.sha256 }));
function attemptValue(request: InstallationMaterializationRequest, proof: PreservationProof, preserved: InstallationPreservation, id: string, startedAt: string) {
  return { schemaVersion: 'sodpub-installation-materialization-attempt-1', materializationId: id, startedAt, request: proof,
    preservation: sourceBinding(preserved, request.preservation.manifestSha256), actor: request.actor, rationale: request.rationale, targetProcessesStopped: true, sensitivity: 'private-unredacted' };
}
function dataResult(value: { restorationId: string; snapshotId: string; manifestSha256: string; receiptSha256: string; files: number; bytes: number }): MaterializedApiData {
  return { directory: 'api-data', restorationId: value.restorationId, snapshotId: value.snapshotId, manifestSha256: value.manifestSha256, receiptSha256: value.receiptSha256, files: value.files, bytes: value.bytes };
}
async function requireOfflineData(directory: string) {
  for (const name of ['.api-owner.json', '.api-owner-maintenance.json', '.api-restore-in-progress.json']) {
    try { await lstat(path.join(directory, name)); fail('Keep the selected installation data offline; inspect retained ownership/barriers separately'); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  }
}
/** Copies a complete checked original and prepares explicit new runtime paths. No Docker/portal process is invoked. */
export async function materializeInstallation(options: { requestFile: string; requestSha256: string; output: string; confirmedStopped: boolean; signal: AbortSignal }) {
  if (options.confirmedStopped !== true || !preservationHash(options.requestSha256)) fail('A request pin and offline target confirmation are required');
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(60 * 60 * 1000)]), requestFile = path.resolve(options.requestFile);
  const raw = await metadata(requestFile, limits.requestBytes, signal), request = parse(raw.bytes);
  if (raw.proof.sha256 !== options.requestSha256 || !isInstallationMaterializationRequest(request)) return fail('Request schema or byte pin differs');
  const source = path.resolve(path.dirname(requestFile), request.preservation.directory);
  const checked = await inspectInstallationPreservation({ directory: source, manifestSha256: request.preservation.manifestSha256, signal }), preserved = checked.preservation;
  const capacity = installationPreservationCapacity(preserved), selectedLimits = installationMaterializationLimits(capacity);
  validateTargets(request, preserved);
  const directory = await reservePreservationOutput(options.output, [requestFile, source]), output = writer(signal, capacity), materializationId = randomUUID(), startedAt = new Date().toISOString();
  const attempt = await output.write(local(directory, 'preparation-attempt.json'), json(attemptValue(request, raw.proof, preserved, materializationId, startedAt)));
  await output.write(local(directory, 'preparation-request.json'), raw.bytes);
  for (const name of ['preserved', 'configuration', 'profiles', 'evidence', 'evidence/profile-locks']) await mkdir(local(directory, name), { mode: 0o700 });
  for (const name of preserved.inventory.directories) await mkdir(local(directory, 'preserved/' + name), { mode: 0o700 });
  for (const file of preserved.inventory.files) await output.copy(local(source, file.path), local(directory, 'preserved/' + file.path), file);
  const sourceManifest = await metadata(path.join(source, 'preservation.json'), installationPreservationLimits(capacity).metadataBytes, signal);
  if (sourceManifest.proof.sha256 !== request.preservation.manifestSha256) fail('Preservation changed during preparation');
  await output.write(local(directory, 'preserved/preservation.json'), sourceManifest.bytes);
  const sourceChecksum = await metadata(path.join(source, 'preservation.sha256'), 128, signal);
  if (sourceChecksum.bytes.toString('utf8') !== request.preservation.manifestSha256 + '  preservation.json\n') fail();
  await output.write(local(directory, 'preserved/preservation.sha256'), sourceChecksum.bytes);
  const retained = await inspectInstallationPreservation({ directory: local(directory, 'preserved'), manifestSha256: request.preservation.manifestSha256, signal });
  if (!equal(retained.preservation, preserved)) fail();
  const initial: InstallationMaterializationLegacy = { schemaVersion: 'sodpub-installation-materialization-1', materializationId, startedAt, finishedAt: startedAt, version: SODPUB_VERSION,
    collector: { node: process.version, platform: process.platform, arch: process.arch, executionMode: path.extname(import.meta.filename) === '.ts' ? 'typescript-source' : 'compiled-js' }, request: raw.proof, attempt,
    preservation: sourceBinding(preserved, request.preservation.manifestSha256), configuration: [], profiles: [], images: imageReferences(preserved), apiData: null,
    mountMappings: mountMappings(request, preserved), gaps: preserved.gaps, inventory: { directories: [], files: [], bytes: 0, sha256: '0'.repeat(64) }, scope: { ...INSTALLATION_MATERIALIZATION_SCOPE } };
  const value: InstallationMaterialization = capacity === 'research'
    ? { ...initial, schemaVersion: 'sodpub-installation-materialization-2', capacity: 'research' } : initial;
  for (const target of request.configurationTargets) {
    const sourceFile = preserved.configurationFiles.find(file => file.id === target.id)!; await parent(local(directory, target.path));
    const copied = await output.copy(local(directory, 'preserved/' + sourceFile.file), local(directory, target.path), sourceFile.proof);
    value.configuration.push({ id: target.id, path: target.path, proof: copied });
  }
  for (const target of request.profileTargets) {
    const profile = preserved.profiles.find(profile => profile.id === target.id)!, lockFile = 'evidence/profile-locks/' + target.id + '.json';
    await mkdir(local(directory, target.directory), { recursive: true, mode: 0o700 });
    await output.copy(local(directory, 'preserved/' + profile.lockFile), local(directory, lockFile), profile.lock);
    const files = [];
    for (const file of profile.files) { const destination = target.directory + '/' + path.posix.basename(file.path), copied = await output.copy(local(directory, 'preserved/' + file.path), local(directory, destination), file); files.push({ path: destination, ...copied }); }
    value.profiles.push({ id: target.id, directory: target.directory, lockFile, lock: profile.lock, files });
  }
  if (preserved.apiDataSnapshot) {
    if (output.remaining() < preserved.apiDataSnapshot.bytes + 65536) fail('Insufficient remaining allowance for checked data restoration and receipts');
    const restored = await restoreApiDataSnapshot(local(directory, 'preserved/api-data'), local(directory, 'api-data'), {
      manifestSha256: preserved.apiDataSnapshot.manifestSha256, actor: request.actor, rationale: request.rationale, confirmedStopped: true }, signal);
    const verified = await verifyApiDataRestoration(local(directory, 'preserved/api-data'), local(directory, 'api-data'), preserved.apiDataSnapshot.manifestSha256, true, signal);
    value.apiData = dataResult(verified); if (!equal(value.apiData, dataResult(restored))) fail('API restoration receipts differ');
    const receipt = await readPreservationFile(local(directory, 'api-data/.api-data-restorations/' + restored.restorationId + '.json'), 16384, signal);
    if (receipt.proof.sha256 !== restored.receiptSha256) fail(); output.account(restored.bytes + receipt.proof.bytes);
  }
  if (!equal((await readPreservationFile(requestFile, selectedLimits.requestBytes, signal)).proof, raw.proof)) fail('Request changed during preparation');
  await inspectInstallationPreservation({ directory: source, manifestSha256: request.preservation.manifestSha256, signal });
  value.inventory = await inventoryPreservation(directory, signal, 'materialization', capacity); value.finishedAt = new Date().toISOString();
  if (!isInstallationMaterialization(value)) fail('Preparation contract failed; retain the incomplete directory');
  await verifyMaterializedInputs(directory, value, request, preserved, signal);
  if (!equal(await inventoryPreservation(directory, signal, 'materialization', capacity), value.inventory)) fail('Prepared paths changed before sealing');
  const manifest = await output.write(local(directory, 'installation.json'), json(value));
  await output.write(local(directory, 'installation.sha256'), Buffer.from(manifest.sha256 + '  installation.json\n'));
  return { directory, manifestSha256: manifest.sha256, materialization: value };
}
async function verifyMaterializedInputs(directory: string, value: InstallationMaterialization, request: InstallationMaterializationRequest, preserved: InstallationPreservation, signal: AbortSignal) {
  if (installationMaterializationCapacity(value) !== installationPreservationCapacity(preserved)) fail('Preservation and preparation capacity differ');
  const retained = await inspectInstallationPreservation({ directory: local(directory, 'preserved'), manifestSha256: request.preservation.manifestSha256, signal });
  if (!equal(retained.preservation, preserved)) fail('Original retained package differs');
  validateTargets(request, preserved);
  if (!equal(value.preservation, sourceBinding(preserved, request.preservation.manifestSha256)) || !equal(value.gaps, preserved.gaps)
    || !equal(value.mountMappings, mountMappings(request, preserved)) || !equal(value.images, imageReferences(preserved))) fail('Original package bindings differ');
  const expectedFiles = new Set<string>(), expectedDirectories = new Set(['preserved', 'configuration', 'profiles', 'evidence', 'evidence/profile-locks']);
  const inventoryFiles = new Map(value.inventory.files.map(file => [file.path, file]));
  const add = (file: string, proof?: { sha256: string; bytes?: number }) => {
    const observed = inventoryFiles.get(file);
    if (!observed || proof && (observed.sha256 !== proof.sha256 || proof.bytes !== undefined && observed.bytes !== proof.bytes)) fail('Prepared file differs');
    expectedFiles.add(file); let parent = file; while (parent.includes('/')) { parent = parent.slice(0, parent.lastIndexOf('/')); expectedDirectories.add(parent); }
  };
  add('preparation-request.json', value.request); add('preparation-attempt.json', value.attempt);
  for (const file of preserved.inventory.files) add('preserved/' + file.path, file);
  for (const name of preserved.inventory.directories) expectedDirectories.add('preserved/' + name);
  add('preserved/preservation.json', { sha256: request.preservation.manifestSha256 }); add('preserved/preservation.sha256');
  if (value.configuration.length !== request.configurationTargets.length || value.profiles.length !== request.profileTargets.length) fail();
  for (const target of request.configurationTargets) {
    const selected = preserved.configurationFiles.find(file => file.id === target.id)!, actual = value.configuration.find(file => file.id === target.id);
    if (!actual || actual.path !== target.path || !equal(actual.proof, selected.proof)) fail(); add(actual.path, actual.proof);
  }
  for (const target of request.profileTargets) {
    const selected = preserved.profiles.find(profile => profile.id === target.id)!, actual = value.profiles.find(profile => profile.id === target.id);
    if (!actual || actual.directory !== target.directory || !equal(actual.lock, selected.lock) || actual.files.length !== selected.files.length) fail();
    add(actual.lockFile, actual.lock); expectedDirectories.add(actual.directory);
    for (const source of selected.files) {
      const file = actual.files.find(file => file.path === target.directory + '/' + path.posix.basename(source.path));
      if (!file || file.sha256 !== source.sha256 || file.bytes !== source.bytes) fail(); add(file.path, file);
    }
  }
  if (preserved.apiDataSnapshot) {
    await requireOfflineData(local(directory, 'api-data'));
    const result = await verifyApiDataRestoration(local(directory, 'preserved/api-data'), local(directory, 'api-data'), preserved.apiDataSnapshot.manifestSha256, true, signal);
    if (!equal(dataResult(result), value.apiData)) fail('Data verification differs');
    const snapshot = await inspectApiDataSnapshot(local(directory, 'preserved/api-data'), preserved.apiDataSnapshot.manifestSha256, signal);
    expectedDirectories.add('api-data'); expectedDirectories.add('api-data/.api-data-restorations');
    for (const name of snapshot.manifest.directories) expectedDirectories.add('api-data/' + name);
    for (const file of snapshot.manifest.files) add('api-data/' + file.path, file);
    add('api-data/.api-data-restorations/' + result.restorationId + '.json', { sha256: result.receiptSha256 });
    const receipt = await metadata(local(directory, 'api-data/.api-data-restorations/' + result.restorationId + '.json'), 16384, signal), record = parse(receipt.bytes);
    if (!record || typeof record !== 'object' || !('actor' in record) || record.actor !== request.actor || !('rationale' in record) || record.rationale !== request.rationale) fail('Data actor/rationale binding differs');
  } else if (value.apiData !== null) fail();
  if (value.inventory.files.length !== expectedFiles.size || value.inventory.files.some(file => !expectedFiles.has(file.path)) || !equal(value.inventory.directories, [...expectedDirectories].sort())) fail('Unexpected or missing prepared paths');
}
/** Offline pre-start verification. The existing data verifier temporarily acquires/releases target ownership. */
export async function verifyInstallationMaterialization(options: { directory: string; manifestSha256: string; confirmedStopped: boolean; signal: AbortSignal }) {
  if (options.confirmedStopped !== true || !preservationHash(options.manifestSha256)) fail('A manifest pin and offline target confirmation are required');
  const directory = path.resolve(options.directory), signal = AbortSignal.any([options.signal, AbortSignal.timeout(60 * 60 * 1000)]); await requireOfflineData(local(directory, 'api-data'));
  const raw = await metadata(local(directory, 'installation.json'), INSTALLATION_MATERIALIZATION_CAPACITIES.research.metadataBytes, signal), value = parse(raw.bytes);
  if (raw.proof.sha256 !== options.manifestSha256 || !isInstallationMaterialization(value)) return fail();
  const capacity = installationMaterializationCapacity(value), selectedLimits = installationMaterializationLimits(capacity);
  if (raw.proof.bytes > selectedLimits.metadataBytes) fail('Preparation manifest exceeds its declared capacity');
  const requestRaw = await metadata(local(directory, 'preparation-request.json'), selectedLimits.requestBytes, signal), request = parse(requestRaw.bytes);
  if (!equal(requestRaw.proof, value.request) || !isInstallationMaterializationRequest(request)) return fail();
  const preserved = (await inspectInstallationPreservation({ directory: local(directory, 'preserved'), manifestSha256: value.preservation.manifestSha256, signal })).preservation;
  if (installationPreservationCapacity(preserved) !== capacity) fail('Preservation and preparation capacity differ');
  const attempt = await metadata(local(directory, 'preparation-attempt.json'), selectedLimits.metadataBytes, signal);
  if (!equal(attempt.proof, value.attempt) || !equal(parse(attempt.bytes), attemptValue(request, value.request, preserved, value.materializationId, value.startedAt))) fail();
  if (!equal(await inventoryPreservation(directory, signal, 'materialization', capacity), value.inventory)) fail('Prepared inventory differs');
  await verifyMaterializedInputs(directory, value, request, preserved, signal);
  const checksum = await metadata(local(directory, 'installation.sha256'), 128, signal);
  if (checksum.bytes.toString('utf8') !== options.manifestSha256 + '  installation.json\n' || value.inventory.bytes + raw.proof.bytes + checksum.proof.bytes > selectedLimits.bytes
    || !equal((await metadata(local(directory, 'installation.json'), selectedLimits.metadataBytes, signal)).proof, raw.proof)
    || !equal(await inventoryPreservation(directory, signal, 'materialization', capacity), value.inventory)) fail('Prepared installation changed during verification');
  return { schemaVersion: capacity === 'research' ? 'sodpub-installation-materialization-verification-2' : 'sodpub-installation-materialization-verification-1',
    ...(capacity === 'research' ? { capacity } : {}), manifestSha256: raw.proof.sha256, state: 'verified-before-start', materialization: value };
}
