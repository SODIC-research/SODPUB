import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, open, readdir, realpath, unlink } from 'node:fs/promises';
import { API_DATA_TRANSIENT_NAMES, API_DATA_SNAPSHOT_SEMANTICS, SODPUB_VERSION,
  API_DATA_SNAPSHOT_CAPACITIES, apiDataSnapshotLimits, apiDataManifestCapacity, apiDataRestorationCapacity, apiDataSnapshotRevisionInput, isApiDataSnapshotCapacity, type ApiDataSnapshotCapacity,
  apiDataInventoryInput, isApiDataInventory, isApiDataSnapshotManifest, isApiDataRestorationReceipt, isSnapshotHash, isSnapshotId, isSnapshotPath,
  workbenchDraftJson, type ApiDataInventory, type ApiDataSnapshotManifest } from '@sodpub/core';
import { acquireApiDataOwnership, type ApiDataOwnership } from './dataOwnership.js';
import { archiveDigest, readArchiveJson, requireArchiveDirectory } from './archivalFiles.js';

const markerName = '.api-restore-in-progress.json';
export class DataSnapshotError extends Error { constructor(public code: string) { super(code); } }
const fail = (code: string): never => { throw new DataSnapshotError(code); };
const encode = (v: unknown) => Buffer.from(workbenchDraftJson(v));
const equal = (a: unknown, b: unknown) => workbenchDraftJson(a) === workbenchDraftJson(b);
const missing = (e: unknown) => (e as NodeJS.ErrnoException)?.code === 'ENOENT';
const capacityName = (value:unknown):ApiDataSnapshotCapacity => value===undefined?'standard':isApiDataSnapshotCapacity(value)?value:fail('snapshot-capacity-invalid');
const local = (root: string, name: string) => path.join(root, ...name.split('/'));
async function checked(owner?: ApiDataOwnership, signal?: AbortSignal) {
  if (signal?.aborted) return fail('snapshot-cancelled');
  if (owner && !await owner.check()) return fail('snapshot-ownership-lost');
}
async function rootDirectory(input: string) {
  const absolute = path.resolve(input);
  if (await requireArchiveDirectory(absolute) !== await realpath(absolute)) return fail('snapshot-directory-unsafe');
  return realpath(absolute);
}
async function newDestination(input: string, source: string) {
  const lexical = path.resolve(input), parent = await rootDirectory(path.dirname(lexical)), target = path.join(parent, path.basename(lexical));
  const contains = (a: string, b: string) => { const relative = path.relative(a, b); return relative === '' || !relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative); };
  if (contains(source, target) || contains(target, source)) return fail('snapshot-destination-overlaps-source');
  try { await lstat(target); } catch (e) { if (missing(e)) return target; throw e; }
  return fail('snapshot-destination-exists');
}
async function writeExclusive(file: string, value: Buffer) {
  const handle = await open(file, 'wx', 0o600);
  try { await handle.writeFile(value); await handle.sync(); } finally { await handle.close(); }
}
/** Streaming checked copy/hash; does not follow file links or allocate a whole data file. */
async function fileBytes(file: string, maximum: number, destination?: string, owner?: ApiDataOwnership, signal?: AbortSignal) {
  const observed = await lstat(file);
  if (!observed.isFile() || observed.isSymbolicLink() || observed.nlink !== 1 || observed.size > maximum) return fail('snapshot-file-unsafe-or-oversized');
  const source = await open(file, 'r'); let target: Awaited<ReturnType<typeof open>> | undefined;
  try {
    const before = await source.stat();
    if (!before.isFile() || before.ino !== observed.ino || before.dev !== observed.dev || before.size !== observed.size || before.nlink !== 1) return fail('snapshot-file-changed');
    if (destination) target = await open(destination, 'wx', 0o600);
    const digest = createHash('sha256'), buffer = Buffer.alloc(64 * 1024); let bytes = 0, blocks = 0;
    for (;;) {
      if (blocks++ % 16 === 0) await checked(owner, signal);
      const read = await source.read(buffer, 0, Math.min(buffer.length, maximum - bytes + 1), bytes);
      if (!read.bytesRead) break;
      bytes += read.bytesRead; if (bytes > maximum) return fail('snapshot-file-limit');
      const chunk = buffer.subarray(0, read.bytesRead); digest.update(chunk);
      if (target) await target.writeFile(chunk);
    }
    const after = await source.stat(), current = await lstat(file);
    if (bytes !== before.size || after.size !== before.size || after.mtimeMs !== before.mtimeMs || after.ctimeMs !== before.ctimeMs
      || current.isSymbolicLink() || current.ino !== before.ino || current.dev !== before.dev || current.size !== before.size || current.nlink !== 1) return fail('snapshot-file-changed');
    if (target) await target.sync();
    return { bytes, sha256: digest.digest('hex') };
  } finally { await target?.close(); await source.close(); }
}
async function inventory(root: string, skipClaims: boolean, owner?: ApiDataOwnership, signal?: AbortSignal, capacity:ApiDataSnapshotCapacity='standard', restorationAllowance=false): Promise<ApiDataInventory> {
  const selected=apiDataSnapshotLimits(capacity),extra=restorationAllowance?1:0;
  const value: ApiDataInventory = { directories: [], files: [], bytes: 0 }, portable = new Set<string>();
  const walk = async (relative = '') => {
    await checked(owner, signal); const directory = local(root, relative); await requireArchiveDirectory(directory);
    const entries = await readdir(directory, { withFileTypes: true });
    if (entries.length > selected.files + selected.directories + API_DATA_TRANSIENT_NAMES.length + 2*extra) return fail('snapshot-entry-limit');
    for (const entry of entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      if (!relative && skipClaims && API_DATA_TRANSIENT_NAMES.some(name => name === entry.name)) continue;
      const name = relative ? relative + '/' + entry.name : entry.name, folded = name.toLowerCase();
      if (!isSnapshotPath(name) || portable.has(folded) || entry.isSymbolicLink()) return fail('snapshot-path-unsafe');
      portable.add(folded);
      if (entry.isDirectory()) {
        value.directories.push(name); if (value.directories.length > selected.directories+extra) return fail('snapshot-directory-limit');
        await walk(name);
      } else if (entry.isFile()) {
        if (value.files.length >= selected.files+extra) return fail('snapshot-file-count-limit');
        const bytes = await fileBytes(local(root, name), Math.min(selected.fileBytes, selected.bytes+(restorationAllowance?16384:0) - value.bytes), undefined, owner, signal);
        value.bytes += bytes.bytes; value.files.push({ path: name, ...bytes });
      } else return fail('snapshot-special-file-refused');
    }
  };
  await walk(); value.directories.sort(); value.files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  if (!isApiDataInventory(value,capacity,restorationAllowance) || encode(value).length > selected.manifestBytes + (restorationAllowance?16384:-16384)) return fail('snapshot-inventory-limit');
  return value;
}
function confirmation(input: { actor: string; rationale: string; confirmedStopped: boolean }) {
  if (input.confirmedStopped !== true || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.trim().length > 200
    || typeof input.rationale !== 'string' || !input.rationale.trim() || input.rationale.trim().length > 2000) return fail('snapshot-offline-confirmation-required');
  return { actor: input.actor.trim(), rationale: input.rationale.trim() };
}
async function offline<T>(root: string, run: (owner: ApiDataOwnership) => Promise<T>, retainOnFailure = false) {
  const owner = await acquireApiDataOwnership(root);
  let complete = false;
  try { const value = await run(owner); complete = true; return value; }
  finally {
    if (!await owner.check()) fail('snapshot-ownership-lost');
    // Failed restores retain the ordinary claim too, protecting against older cooperating binaries.
    if (complete || !retainOnFailure) await owner.release();
  }
}
export async function previewApiDataSnapshot(dataDir: string, confirmedStopped: boolean, signal?: AbortSignal, capacity:ApiDataSnapshotCapacity='standard') {
  capacity=capacityName(capacity);
  if (confirmedStopped !== true) return fail('snapshot-offline-confirmation-required');
  const root = await rootDirectory(dataDir);
  return offline(root, async owner => {
    const value = await inventory(root, true, owner, signal,capacity);
    return { schemaVersion: capacity==='research'?'sodpub-api-data-snapshot-preview-2':'sodpub-api-data-snapshot-preview-1', version: SODPUB_VERSION,
      ...(capacity==='research'?{capacity,limits:apiDataSnapshotLimits(capacity)}:{}),
      revision: archiveDigest(encode(apiDataSnapshotRevisionInput(value,capacity))), ...value, semantics: API_DATA_SNAPSHOT_SEMANTICS };
  });
}
/** Complete two-pass stopped data observation under one cooperating ownership claim; no backup is created. */
export async function observeStableApiData(dataDir:string,confirmedStopped:boolean,signal:AbortSignal,capacity:ApiDataSnapshotCapacity='standard',restorationAllowance=false){
  capacity=capacityName(capacity);
  if(typeof restorationAllowance!=='boolean'||restorationAllowance&&capacity!=='research')return fail('snapshot-observation-capacity-invalid');
  if(confirmedStopped!==true)return fail('snapshot-offline-confirmation-required');
  const root=await rootDirectory(dataDir);
  return offline(root,async owner=>{
    const before=await inventory(root,true,owner,signal,capacity,restorationAllowance),after=await inventory(root,true,owner,signal,capacity,restorationAllowance);
    if(!equal(before,after))return fail('snapshot-source-changed');await checked(owner,signal);
    return {inventory:before,revision:archiveDigest(encode(apiDataSnapshotRevisionInput(before,capacity))),...(capacity==='research'?{capacity}:{})};
  });
}
export async function createApiDataSnapshot(dataDir: string, output: string, input: { revision: string; actor: string; rationale: string; confirmedStopped: boolean; capacity?:ApiDataSnapshotCapacity }, signal?: AbortSignal) {
  const capacity=capacityName(input.capacity);
  const identity = confirmation(input); if (!isSnapshotHash(input.revision)) return fail('snapshot-preview-required');
  const root = await rootDirectory(dataDir), destination = await newDestination(output, root);
  return offline(root, async owner => {
    const before = await inventory(root, true, owner, signal,capacity);
    if (archiveDigest(encode(apiDataSnapshotRevisionInput(before,capacity))) !== input.revision) return fail('snapshot-source-changed');
    await mkdir(destination, { mode: 0o700 }); await mkdir(path.join(destination, 'files'), { mode: 0o700 });
    const common = { snapshotId: randomUUID(),
      createdAt: new Date().toISOString(), version: SODPUB_VERSION, ...identity, sourceRevision: input.revision, ...before, semantics: API_DATA_SNAPSHOT_SEMANTICS };
    const manifest:ApiDataSnapshotManifest=capacity==='research'?{...common,schemaVersion:'sodpub-api-data-snapshot-2',capacity:'research'}:{...common,schemaVersion:'sodpub-api-data-snapshot-1'};
    await copyInventory(root, path.join(destination, 'files'), before, owner, signal);
    if (!equal(before, await inventory(root, true, owner, signal,capacity))) return fail('snapshot-source-changed');
    await checked(owner, signal);
    if (!isApiDataSnapshotManifest(manifest)) return fail('snapshot-manifest-invalid');
    const manifestBytes=encode(manifest);if(manifestBytes.length>apiDataSnapshotLimits(capacity).manifestBytes)return fail('snapshot-manifest-limit');
    await writeExclusive(path.join(destination, 'manifest.json'), manifestBytes);
    const result = await inspectApiDataSnapshot(destination, undefined, signal); await checked(owner, signal);
    return result;
  });
}
async function copyInventory(source: string, destination: string, value: ApiDataInventory, owner?: ApiDataOwnership, signal?: AbortSignal) {
  for (const directory of value.directories) { await checked(owner, signal); await mkdir(local(destination, directory), { mode: 0o700 }); }
  for (const file of value.files) {
    await checked(owner, signal);
    const copy = await fileBytes(local(source, file.path), file.bytes, local(destination, file.path), owner, signal);
    if (copy.sha256 !== file.sha256 || copy.bytes !== file.bytes) return fail('snapshot-file-changed');
  }
}
export async function inspectApiDataSnapshot(directory: string, expectedManifestSha256?: string, signal?: AbortSignal) {
  if (expectedManifestSha256 !== undefined && !isSnapshotHash(expectedManifestSha256)) return fail('snapshot-pin-invalid');
  const root = await rootDirectory(directory), entries = await readdir(root, { withFileTypes: true });
  if (entries.length !== 2 || !entries.some(e => e.name === 'manifest.json' && e.isFile() && !e.isSymbolicLink())
    || !entries.some(e => e.name === 'files' && e.isDirectory() && !e.isSymbolicLink())) return fail('snapshot-layout-invalid');
  const raw = await readArchiveJson(path.join(root, 'manifest.json'), API_DATA_SNAPSHOT_CAPACITIES.research.manifestBytes), manifest = raw.value;
  if (!isApiDataSnapshotManifest(manifest) || archiveDigest(encode(manifest)) !== raw.sha256
    || raw.bytes>apiDataSnapshotLimits(apiDataManifestCapacity(manifest)).manifestBytes
    || archiveDigest(encode(apiDataSnapshotRevisionInput(manifest,apiDataManifestCapacity(manifest)))) !== manifest.sourceRevision) return fail('snapshot-manifest-invalid');
  if (expectedManifestSha256 !== undefined && expectedManifestSha256 !== raw.sha256) return fail('snapshot-pin-mismatch');
  const payload = await rootDirectory(path.join(root, 'files'));
  const capacity=apiDataManifestCapacity(manifest);
  if (!equal(apiDataInventoryInput(manifest), await inventory(payload, false, undefined, signal,capacity))) return fail('snapshot-payload-mismatch');
  return { schemaVersion: capacity==='research'?'sodpub-api-data-snapshot-inspection-2':'sodpub-api-data-snapshot-inspection-1',...(capacity==='research'?{capacity}:{}),manifestSha256: raw.sha256, manifest,
    expectedManifest: expectedManifestSha256 === undefined ? 'not-provided' : 'matched', authenticity: 'not-attested' };
}
export async function restoreApiDataSnapshot(snapshot: string, output: string, input: { manifestSha256: string; actor: string; rationale: string; confirmedStopped: boolean }, signal?: AbortSignal) {
  const identity = confirmation(input); if (!isSnapshotHash(input.manifestSha256)) return fail('snapshot-pin-required');
  const source = await rootDirectory(snapshot), destination = await newDestination(output, source);
  const checkedSnapshot = await inspectApiDataSnapshot(source, input.manifestSha256, signal), manifest = checkedSnapshot.manifest;
  const capacity=apiDataManifestCapacity(manifest);
  if (manifest.version !== SODPUB_VERSION) return fail('snapshot-version-mismatch');
  await mkdir(destination, { mode: 0o700 });
  return offline(destination, async owner => {
    const restorationId = randomUUID(), marker = { schemaVersion: 'sodpub-api-data-restore-in-progress-1', restorationId,
      ...(capacity==='research'?{capacity}:{}),
      snapshotId: manifest.snapshotId, manifestSha256: input.manifestSha256, startedAt: new Date().toISOString(), ...identity,
      next: 'keep-this-directory-offline-and-restore-into-a-new-directory-if-incomplete' };
    await writeExclusive(path.join(destination, markerName), encode(marker));
    await copyInventory(path.join(source, 'files'), destination, manifest, owner, signal);
    if (!equal(apiDataInventoryInput(manifest), await inventory(destination, true, owner, signal,capacity))) return fail('snapshot-restore-mismatch');
    // A second complete source inspection also detects changed manifests or extra/missing files.
    await inspectApiDataSnapshot(source, input.manifestSha256, signal); await checked(owner, signal);
    const receipt = { ...marker, schemaVersion: capacity==='research'?'sodpub-api-data-restoration-2':'sodpub-api-data-restoration-1', finishedAt: new Date().toISOString(),
      next: 'configure-this-new-data-directory-and-start-one-matching-api-explicitly',
      sourceVersion: manifest.version, destinationVersion: SODPUB_VERSION, restoredFiles: manifest.files.length,
      restoredBytes: manifest.bytes, semantics: API_DATA_SNAPSHOT_SEMANTICS };
    if (!isApiDataRestorationReceipt(receipt)) return fail('snapshot-restoration-receipt-invalid');
    const receipts = path.join(destination, '.api-data-restorations');
    try { await mkdir(receipts, { mode: 0o700 }); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e; }
    await requireArchiveDirectory(receipts);
    const receiptFile = path.join(receipts, restorationId + '.json'); await writeExclusive(receiptFile, encode(receipt));
    const stored = await readArchiveJson(receiptFile, 16384);
    if (stored.sha256 !== archiveDigest(encode(receipt))) return fail('snapshot-restoration-receipt-changed');
    const barrier = await readArchiveJson(path.join(destination, markerName), 16384);
    if (barrier.sha256 !== archiveDigest(encode(marker))) return fail('snapshot-restoration-barrier-changed');
    await checked(owner, signal); await unlink(path.join(destination, markerName));
    return { schemaVersion: capacity==='research'?'sodpub-api-data-restored-2':'sodpub-api-data-restored-1',...(capacity==='research'?{capacity}:{}),restorationId, snapshotId: manifest.snapshotId,
      manifestSha256: input.manifestSha256, receiptSha256: stored.sha256, files: manifest.files.length, bytes: manifest.bytes,
      next: 'configure-this-new-data-directory-and-start-one-matching-api-explicitly' };
  }, true);
}
/** Exact offline comparison before the restored API is first started; reads never repair data. */
export async function verifyApiDataRestoration(snapshot: string, dataDir: string, manifestSha256: string, confirmedStopped: boolean, signal?: AbortSignal) {
  if (confirmedStopped !== true || !isSnapshotHash(manifestSha256)) return fail('snapshot-offline-confirmation-required');
  const source = await rootDirectory(snapshot), root = await rootDirectory(dataDir);
  const overlaps = (a: string, b: string) => { const relative = path.relative(a, b); return relative === '' || !relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative); };
  if (overlaps(source, root) || overlaps(root, source)) return fail('snapshot-destination-overlaps-source');
  const { manifest } = await inspectApiDataSnapshot(source, manifestSha256, signal);
  return offline(root, owner => verifyRestorationInventory(root, manifest, manifestSha256, owner, signal));
}
/** Internal offline caller already owns this exact restored namespace. No acquisition/release, repair or payload write. */
export async function verifyOwnedApiDataRestoration(snapshot: string, dataDir: string, manifestSha256: string, owner: ApiDataOwnership, signal?: AbortSignal) {
  if (!isSnapshotHash(manifestSha256)) return fail('snapshot-pin-invalid');
  const source = await rootDirectory(snapshot), root = await rootDirectory(dataDir);
  const overlaps = (a: string, b: string) => { const relative = path.relative(a, b); return relative === '' || !relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative); };
  if (overlaps(source, root) || overlaps(root, source)) return fail('snapshot-destination-overlaps-source');
  await checked(owner, signal);
  const claim = await readArchiveJson(path.join(root, '.api-owner.json'), 16384);
  if (!claim.value || typeof claim.value !== 'object' || (claim.value as Record<string, unknown>).id !== owner.snapshot().owner?.id) return fail('snapshot-ownership-lost');
  const { manifest } = await inspectApiDataSnapshot(source, manifestSha256, signal);
  return verifyRestorationInventory(root, manifest, manifestSha256, owner, signal);
}
async function verifyRestorationInventory(root: string, manifest: ApiDataSnapshotManifest, manifestSha256: string, owner: ApiDataOwnership, signal?: AbortSignal) {
    const capacity=apiDataManifestCapacity(manifest);
    const actual = await inventory(root, true, owner, signal,capacity,true), expected = apiDataInventoryInput(manifest), originalPaths = new Set(expected.files.map(file => file.path));
    const extra = actual.files.filter(file => !originalPaths.has(file.path));
    if (extra.length !== 1 || !extra[0].path.startsWith('.api-data-restorations/') || !extra[0].path.endsWith('.json')
      || !isSnapshotId(extra[0].path.slice('.api-data-restorations/'.length, -5))) return fail('snapshot-restored-inventory-mismatch');
    const directories = [...new Set([...expected.directories, '.api-data-restorations'])].sort();
    if (!equal(actual.directories, directories) || !equal(actual.files.filter(file => originalPaths.has(file.path)), expected.files)) return fail('snapshot-restored-inventory-mismatch');
    const retained = await readArchiveJson(local(root, extra[0].path), 16384), receipt = retained.value;
    if (!isApiDataRestorationReceipt(receipt) || !equal(archiveDigest(encode(receipt)), retained.sha256) || retained.sha256 !== extra[0].sha256
      || apiDataRestorationCapacity(receipt)!==capacity || receipt.snapshotId !== manifest.snapshotId || receipt.manifestSha256 !== manifestSha256 || receipt.sourceVersion !== manifest.version
      || receipt.destinationVersion !== SODPUB_VERSION || receipt.restoredFiles !== manifest.files.length || receipt.restoredBytes !== manifest.bytes
      || receipt.restorationId + '.json' !== path.basename(extra[0].path)) return fail('snapshot-restoration-receipt-invalid');
    await checked(owner, signal);
    return { schemaVersion: capacity==='research'?'sodpub-api-data-restoration-verification-2':'sodpub-api-data-restoration-verification-1',...(capacity==='research'?{capacity}:{}),state: 'verified', restorationId: receipt.restorationId,
      snapshotId: manifest.snapshotId, manifestSha256, receiptSha256: retained.sha256, files: manifest.files.length, bytes: manifest.bytes,
      semantics: API_DATA_SNAPSHOT_SEMANTICS };
}
/** Diagnostics only; never clears barriers, ownership or incomplete copies. */
export async function inspectApiDataRestoration(directory: string) {
  const root = await rootDirectory(directory);
  try {
    const marker = await readArchiveJson(path.join(root, markerName), 16384);
    return { schemaVersion: 'sodpub-api-data-restoration-inspection-1', state: 'blocked-incomplete', markerSha256: marker.sha256, marker: marker.value };
  } catch (e) { if (missing(e)) return { schemaVersion: 'sodpub-api-data-restoration-inspection-1', state: 'no-barrier', marker: null }; throw e; }
}
