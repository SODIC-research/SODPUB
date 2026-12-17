import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, open, type FileHandle } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { Readable, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import { observeDeploymentImage } from './deploymentDocker.js';
import { deploymentHash, deploymentText, isDeploymentImage, type DeploymentImage } from './deploymentObservationProtocol.js';
import { DEPLOYMENT_IMAGE_ARCHIVE_SCHEMA, DEPLOYMENT_IMAGE_LIMITS as limits, deploymentImageContext, deploymentImageId,
  isDeploymentImageArchive, type DeploymentImageArchive } from './deploymentImageProtocol.js';
import { IMAGE_IMPORT_LIMITS, isUntaggedImageStream, type UntaggedImageStream } from './imageImportProtocol.js';

type Failure = 'invalid-input' | 'archive-unavailable' | 'invalid-archive' | 'unsupported-archive' | 'limit-exceeded' | 'image-mismatch' | 'export-failed' | 'interrupted';
/** Deliberately excludes daemon stderr, archive metadata, paths, and embedded configuration from diagnostics. */
export class DeploymentImageArchiveError extends Error {
  constructor(readonly code: Failure) { super('Deployment image preservation failed: ' + code); this.name = 'DeploymentImageArchiveError'; }
}
function fail(code: Failure): never { throw new DeploymentImageArchiveError(code); }
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const utf8 = (bytes: Uint8Array) => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
const integer = (value: unknown, maximum: number): value is number => Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= maximum;
const sameStrings = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((value, index) => value === b[index]);

function expectedSnapshot(value: DeploymentImage): DeploymentImage {
  if (!isDeploymentImage(value)) return fail('invalid-input');
  return { ...value, layers: [...value.layers], repoDigests: [...value.repoDigests] };
}
function fileArgument(file: string) {
  if (!deploymentText(file, 4096) || !isAbsolute(file)) fail('invalid-input');
}
function sameImage(a: DeploymentImage, b: DeploymentImage) {
  // Repository names can change independently of immutable configuration and layer content.
  return a.id === b.id && a.os === b.os && a.architecture === b.architecture && a.variant === b.variant
    && a.created === b.created && a.size === b.size && sameStrings(a.layers, b.layers);
}
function deadline(signal: AbortSignal, milliseconds: number) {
  signal.throwIfAborted();
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, milliseconds); timer.unref();
  return { signal: controller.signal, dispose: () => { clearTimeout(timer); signal.removeEventListener('abort', abort); } };
}

/** Canonical relative POSIX paths only. Archive entry names are never used as filesystem paths. */
function archivePath(raw: string, directory = false): string {
  let value = raw.startsWith('./') ? raw.slice(2) : raw;
  if (directory && (value === '' || value === '.')) return '';
  if (directory && value.endsWith('/')) value = value.slice(0, -1);
  if (!value || Buffer.byteLength(value, 'utf8') > limits.pathBytes || /[\x00-\x20\x7f\\:]/.test(value)
    || value.startsWith('/') || value.endsWith('/') || value.split('/').length > limits.pathDepth
    || value.split('/').some(part => !part || part === '.' || part === '..' || /[. ]$/.test(part))) fail('invalid-archive');
  return value;
}
function tarText(bytes: Buffer): string {
  const zero = bytes.indexOf(0);
  if (zero >= 0 && bytes.subarray(zero).some(byte => byte !== 0)) fail('invalid-archive');
  return utf8(zero < 0 ? bytes : bytes.subarray(0, zero));
}
function octal(bytes: Buffer): number {
  const text = bytes.toString('latin1');
  if (!/^ *[0-7]+[\0 ]*$/.test(text)) return fail('unsupported-archive');
  const value = parseInt(text, 8);
  if (!Number.isSafeInteger(value) || value < 0) return fail('invalid-archive');
  return value;
}
function paxPath(bytes: Buffer): string | null {
  let offset = 0, path: string | null = null;
  const keys = new Set<string>();
  while (offset < bytes.length) {
    const space = bytes.indexOf(32, offset);
    if (space < 0 || space - offset > 8) return fail('invalid-archive');
    const text = bytes.subarray(offset, space).toString('latin1');
    if (!/^[1-9][0-9]*$/.test(text)) return fail('invalid-archive');
    const length = Number(text), end = offset + length;
    if (!Number.isSafeInteger(length) || end > bytes.length || end <= space + 2 || bytes[end - 1] !== 10) return fail('invalid-archive');
    const record = utf8(bytes.subarray(space + 1, end - 1)), equal = record.indexOf('='), key = record.slice(0, equal), value = record.slice(equal + 1);
    if (equal < 1 || keys.has(key)) return fail('invalid-archive');
    keys.add(key);
    if (key === 'path') { archivePath(value, value.endsWith('/')); path = value; }
    else if (!['mtime', 'atime', 'ctime'].includes(key) || !/^-?[0-9]+(?:\.[0-9]+)?$/.test(value)) return fail('unsupported-archive');
    offset = end;
  }
  return path;
}

/** Reject duplicate JSON keys and bound nesting before using JSON.parse. No metadata is evaluated. */
function metadataJson(bytes: Buffer): unknown {
  const source = utf8(bytes); let at = 0, values = 0;
  const whitespace = () => { while (at < source.length && /[\t\r\n ]/.test(source[at])) at++; };
  const string = () => {
    if (source[at] !== '"') return fail('invalid-archive');
    const start = at++;
    while (at < source.length) {
      const char = source[at++];
      if (char === '\\') { at++; continue; }
      if (char === '"') return JSON.parse(source.slice(start, at)) as string;
    }
    return fail('invalid-archive');
  };
  const value = (depth: number): void => {
    if (depth > limits.jsonDepth || ++values > limits.jsonValues) fail('limit-exceeded');
    whitespace(); const char = source[at];
    if (char === '{') {
      at++; whitespace(); const keys = new Set<string>();
      if (source[at] === '}') { at++; return; }
      for (;;) {
        whitespace(); const key = string(); if (keys.has(key)) fail('invalid-archive'); keys.add(key);
        whitespace(); if (source[at++] !== ':') fail('invalid-archive'); value(depth + 1); whitespace();
        const next = source[at++]; if (next === '}') return; if (next !== ',') fail('invalid-archive');
      }
    }
    if (char === '[') {
      at++; whitespace(); if (source[at] === ']') { at++; return; }
      for (;;) { value(depth + 1); whitespace(); const next = source[at++]; if (next === ']') return; if (next !== ',') fail('invalid-archive'); }
    }
    if (char === '"') { string(); return; }
    for (const literal of ['true', 'false', 'null']) if (source.startsWith(literal, at)) { at += literal.length; return; }
    const start = at; while (at < source.length && /[0-9eE.+-]/.test(source[at])) at++;
    if (start === at) fail('invalid-archive');
  };
  value(0); whitespace(); if (at !== source.length) fail('invalid-archive');
  return JSON.parse(source);
}

type Entry = { path: string; directory: boolean; offset: number; bytes: number; sha256: string };
type Inventory = { files: Map<string, Entry>; entries: number; sha256: string; metadataBytes: number };

async function readRange(handle: FileHandle, offset: number, bytes: number, signal: AbortSignal, consume: (part: Buffer) => void | Promise<void>) {
  const buffer = Buffer.allocUnsafe(Math.min(limits.chunkBytes, bytes)); let read = 0;
  while (read < bytes) {
    signal.throwIfAborted();
    const { bytesRead } = await handle.read(buffer, 0, Math.min(buffer.length, bytes - read), offset + read);
    if (!bytesRead) fail('invalid-archive');
    await consume(buffer.subarray(0, bytesRead)); read += bytesRead;
  }
}
async function readBytes(handle: FileHandle, offset: number, bytes: number, signal: AbortSignal): Promise<Buffer> {
  const result = Buffer.allocUnsafe(bytes); let at = 0;
  await readRange(handle, offset, bytes, signal, part => { part.copy(result, at); at += part.length; });
  return result;
}

/** Streams every outer TAR byte, including padding and end markers; never extracts any entry. */
async function inventory(handle: FileHandle, bytes: number, signal: AbortSignal): Promise<Inventory> {
  const outer = createHash('sha256'), files = new Map<string, Entry>(), names = new Map<string, boolean>(), parents = new Set<string>(), paxNames = new Set<string>();
  let offset = 0, entries = 0, ended = false, pending: { path: string | null } | null = null, metadataBytes = 0;
  const read = async (size: number) => {
    if (size > bytes - offset) return fail('invalid-archive');
    const part = await readBytes(handle, offset, size, signal); outer.update(part); offset += size; return part;
  };
  while (offset < bytes) {
    signal.throwIfAborted(); const header = await read(512);
    if (header.every(byte => byte === 0)) {
      if (pending || bytes - offset < 512) fail('invalid-archive');
      await readRange(handle, offset, bytes - offset, signal, part => { if (part.some(byte => byte !== 0)) fail('invalid-archive'); outer.update(part); });
      offset = bytes; ended = true; break;
    }
    if (++entries > limits.entries) fail('limit-exceeded');
    let checksum = 0; for (let index = 0; index < 512; index++) checksum += index >= 148 && index < 156 ? 32 : header[index];
    if (octal(header.subarray(148, 156)) !== checksum) fail('invalid-archive');
    if (header.subarray(257, 263).toString('latin1') !== 'ustar\0' || header.subarray(263, 265).toString('latin1') !== '00') fail('unsupported-archive');
    if (tarText(header.subarray(157, 257))) fail('unsupported-archive');
    const type = header[156], size = octal(header.subarray(124, 136)), prefix = tarText(header.subarray(345, 500));
    const name = tarText(header.subarray(0, 100)), rawPath = prefix ? prefix + '/' + name : name;
    if (!integer(size, limits.archiveBytes) || size > bytes - offset) fail('limit-exceeded');
    const padded = Math.ceil(size / 512) * 512;
    if (padded > bytes - offset) fail('invalid-archive');
    if (type === 120) {
      const path = archivePath(rawPath).toLowerCase();
      if (paxNames.has(path) || names.has(path)) fail('invalid-archive'); paxNames.add(path);
      if (pending || !size || size > limits.paxBytes) fail('unsupported-archive');
      metadataBytes += size; if (metadataBytes > limits.metadataTotal) fail('limit-exceeded');
      pending = { path: paxPath(await read(size)) };
    } else {
      const directory = type === 53;
      if (!directory && type !== 0 && type !== 48 || directory && size !== 0) fail('unsupported-archive');
      // Validate both the physical header name and a permitted local PAX override.
      archivePath(rawPath, directory); const path = archivePath(pending?.path ?? rawPath, directory); pending = null;
      const folded = path.toLowerCase();
      if (names.has(folded) || paxNames.has(folded) || !directory && parents.has(folded)) fail('invalid-archive');
      names.set(folded, directory);
      const parts = folded.split('/');
      for (let count = 1; count < parts.length; count++) {
        const parent = parts.slice(0, count).join('/'); if (names.get(parent) === false) fail('invalid-archive'); parents.add(parent);
      }
      const entry: Entry = { path, directory, offset, bytes: size, sha256: '' }, content = createHash('sha256');
      await readRange(handle, offset, size, signal, part => { outer.update(part); content.update(part); }); offset += size;
      entry.sha256 = content.digest('hex'); files.set(path, entry);
      // Every SHA256 content-addressed blob is checked, including unreferenced blobs.
      if (path.startsWith('blobs/') && !directory && (!/^blobs\/sha256\/[a-f0-9]{64}$/.test(path) || entry.sha256 !== path.slice('blobs/sha256/'.length))) fail('invalid-archive');
    }
    const padding = await read(padded - size); if (padding.some(byte => byte !== 0)) fail('invalid-archive');
  }
  if (!ended || pending || offset !== bytes) fail('invalid-archive');
  return { files, entries, sha256: outer.digest('hex'), metadataBytes };
}

class ArchiveMetadata {
  private readonly cache = new Map<string, unknown>();
  private total: number;
  constructor(readonly handle: FileHandle, readonly inventory: Inventory, readonly signal: AbortSignal) { this.total = inventory.metadataBytes; }
  file(path: string): Entry {
    const canonical = archivePath(path), entry = this.inventory.files.get(canonical);
    if (!entry || entry.directory) return fail('invalid-archive'); return entry;
  }
  async json(path: string): Promise<unknown> {
    const entry = this.file(path);
    if (this.cache.has(entry.path)) return this.cache.get(entry.path);
    if (entry.bytes > limits.metadataBytes || (this.total += entry.bytes) > limits.metadataTotal) return fail('limit-exceeded');
    const bytes = await readBytes(this.handle, entry.offset, entry.bytes, this.signal);
    if (hash(bytes) !== entry.sha256) return fail('invalid-archive');
    const result = metadataJson(bytes); this.cache.set(entry.path, result); return result;
  }
}

function bindConfiguration(value: unknown, entry: Entry, expected: DeploymentImage) {
  if (entry.sha256 !== expected.id.slice(7) || !object(value) || value.os !== expected.os || value.architecture !== expected.architecture
    || (value.variant === undefined || value.variant === null || value.variant === '' ? null : value.variant) !== expected.variant
    || !object(value.rootfs) || value.rootfs.type !== 'layers' || !Array.isArray(value.rootfs.diff_ids)
    || value.rootfs.diff_ids.length > limits.layers || !value.rootfs.diff_ids.every(deploymentImageId)
    || !sameStrings(value.rootfs.diff_ids as string[], expected.layers)) fail('image-mismatch');
}

/** Only gzip decoding is permitted; no embedded TAR is extracted, traversed, or executed. */
async function gzipDiffId(metadata: ArchiveMetadata, entry: Entry, remaining: number): Promise<{ sha256: string; bytes: number }> {
  let read = 0, expanded = 0; const compressed = createHash('sha256'), diff = createHash('sha256');
  async function* chunks() {
    while (read < entry.bytes) {
      metadata.signal.throwIfAborted(); const size = Math.min(limits.chunkBytes, entry.bytes - read);
      const part = await readBytes(metadata.handle, entry.offset + read, size, metadata.signal); read += size; compressed.update(part); yield part;
    }
  }
  const sink = new Writable({ write(part: Buffer, _encoding, callback) {
    expanded += part.length;
    if (expanded > remaining) { callback(new DeploymentImageArchiveError('limit-exceeded')); return; }
    diff.update(part); callback();
  } });
  await pipeline(Readable.from(chunks()), createGunzip({ chunkSize: limits.chunkBytes }), sink, { signal: metadata.signal });
  if (read !== entry.bytes || compressed.digest('hex') !== entry.sha256) fail('invalid-archive');
  return { sha256: diff.digest('hex'), bytes: expanded };
}

type Layer = { entry: Entry; compression: 'plain' | 'gzip' | 'detect' };
type VerifiedLayer = { entry: Entry; compression: 'plain' | 'gzip'; bytes: number; diffId: string };
async function verifyLayers(metadata: ArchiveMetadata, layers: Layer[], expected: DeploymentImage) {
  if (layers.length !== expected.layers.length || layers.length > limits.layers) fail('image-mismatch');
  let expanded = 0; const verified: VerifiedLayer[] = [];
  for (let index = 0; index < layers.length; index++) {
    metadata.signal.throwIfAborted(); const layer = layers[index], diffId = expected.layers[index].slice(7);
    if (layer.compression === 'plain' || layer.compression === 'detect' && layer.entry.sha256 === diffId) {
      expanded += layer.entry.bytes; if (expanded > limits.expandedBytes) fail('limit-exceeded');
      if (layer.entry.sha256 !== diffId) fail('image-mismatch');
      verified.push({ entry: layer.entry, compression: 'plain', bytes: layer.entry.bytes, diffId });
    } else {
      const prefix = await readBytes(metadata.handle, layer.entry.offset, Math.min(layer.entry.bytes, 3), metadata.signal);
      if (prefix.length !== 3 || prefix[0] !== 31 || prefix[1] !== 139 || prefix[2] !== 8) fail('unsupported-archive');
      const result = await gzipDiffId(metadata, layer.entry, limits.expandedBytes - expanded); expanded += result.bytes;
      if (result.sha256 !== diffId) fail('image-mismatch');
      verified.push({ entry: layer.entry, compression: 'gzip', bytes: result.bytes, diffId });
    }
  }
  return verified;
}

async function dockerArchive(metadata: ArchiveMetadata, expected: DeploymentImage) {
  const manifest = await metadata.json('manifest.json');
  // An exact-ID preservation record represents one image, never an implicit collection of platforms or tags.
  if (!Array.isArray(manifest) || manifest.length !== 1 || !object(manifest[0])) return fail('unsupported-archive');
  const item = manifest[0];
  if (typeof item.Config !== 'string' || !Array.isArray(item.Layers) || item.Layers.length > limits.layers || !item.Layers.every(path => typeof path === 'string')
    || !(item.RepoTags === null || Array.isArray(item.RepoTags) && item.RepoTags.length <= 64 && item.RepoTags.every(tag => deploymentText(tag, 512)))) return fail('invalid-archive');
  const config = metadata.file(item.Config); bindConfiguration(await metadata.json(config.path), config, expected);
  const layers = await verifyLayers(metadata, item.Layers.map(path => ({ entry: metadata.file(path as string), compression: 'detect' as const })), expected);
  return { config, layers, format: 'docker-archive' as const };
}

const OCI_INDEX = 'application/vnd.oci.image.index.v1+json', DOCKER_INDEX = 'application/vnd.docker.distribution.manifest.list.v2+json';
const OCI_MANIFEST = 'application/vnd.oci.image.manifest.v1+json', DOCKER_MANIFEST = 'application/vnd.docker.distribution.manifest.v2+json';
const CONFIG_TYPES = ['application/vnd.oci.image.config.v1+json', 'application/vnd.docker.container.image.v1+json'];
const PLAIN_LAYERS = ['application/vnd.oci.image.layer.v1.tar', 'application/vnd.oci.image.layer.nondistributable.v1.tar'];
const GZIP_LAYERS = ['application/vnd.oci.image.layer.v1.tar+gzip', 'application/vnd.oci.image.layer.nondistributable.v1.tar+gzip',
  'application/vnd.docker.image.rootfs.diff.tar.gzip', 'application/vnd.docker.image.rootfs.foreign.diff.tar.gzip'];
type Descriptor = { mediaType: string; digest: string; size: number; platform?: unknown };
function descriptor(value: unknown): Descriptor {
  if (!object(value) || !deploymentImageId(value.digest) || !integer(value.size, limits.archiveBytes) || !deploymentText(value.mediaType, 160)
    || value.urls !== undefined && (!Array.isArray(value.urls) || value.urls.length !== 0)
    || value.data !== undefined) return fail('unsupported-archive');
  return value as Descriptor;
}
function descriptorEntry(metadata: ArchiveMetadata, value: Descriptor): Entry {
  const entry = metadata.file('blobs/sha256/' + value.digest.slice(7));
  if (entry.sha256 !== value.digest.slice(7) || entry.bytes !== value.size) return fail('invalid-archive'); return entry;
}
function descriptorPlatform(value: Descriptor, expected: DeploymentImage) {
  if (value.platform === undefined) return;
  if (!object(value.platform) || value.platform.os !== expected.os || value.platform.architecture !== expected.architecture
    || (value.platform.variant === undefined || value.platform.variant === null || value.platform.variant === '' ? null : value.platform.variant) !== expected.variant) fail('image-mismatch');
}
async function ociArchive(metadata: ArchiveMetadata, expected: DeploymentImage) {
  const layout = await metadata.json('oci-layout'); if (!object(layout) || layout.imageLayoutVersion !== '1.0.0') fail('unsupported-archive');
  let value = await metadata.json('index.json'), depth = 0; const visited = new Set<string>();
  for (;;) {
    if (!object(value) || value.schemaVersion !== 2 || value.mediaType !== undefined && ![OCI_INDEX, DOCKER_INDEX].includes(String(value.mediaType))
      || !Array.isArray(value.manifests) || value.manifests.length !== 1 || ++depth > limits.indexDepth) return fail('unsupported-archive');
    const reference = descriptor(value.manifests[0]); descriptorPlatform(reference, expected);
    if (visited.has(reference.digest)) fail('invalid-archive'); visited.add(reference.digest);
    const entry = descriptorEntry(metadata, reference), document = await metadata.json(entry.path);
    if ([OCI_INDEX, DOCKER_INDEX].includes(reference.mediaType)) {
      if (!object(document) || document.mediaType !== undefined && document.mediaType !== reference.mediaType) return fail('invalid-archive');
      value = document; continue;
    }
    if (![OCI_MANIFEST, DOCKER_MANIFEST].includes(reference.mediaType) || !object(document) || document.schemaVersion !== 2
      || document.mediaType !== undefined && document.mediaType !== reference.mediaType || document.subject !== undefined || document.artifactType !== undefined
      || !Array.isArray(document.layers) || document.layers.length > limits.layers) return fail('unsupported-archive');
    const config = descriptor(document.config); if (!CONFIG_TYPES.includes(config.mediaType) || config.digest !== expected.id) return fail('image-mismatch');
    const configEntry = descriptorEntry(metadata, config); bindConfiguration(await metadata.json(configEntry.path), configEntry, expected);
    const layers = document.layers.map(value => {
      const reference = descriptor(value), entry = descriptorEntry(metadata, reference);
      if (PLAIN_LAYERS.includes(reference.mediaType)) return { entry, compression: 'plain' as const };
      if (GZIP_LAYERS.includes(reference.mediaType)) return { entry, compression: 'gzip' as const };
      return fail('unsupported-archive');
    });
    return { config: configEntry, layers: await verifyLayers(metadata, layers, expected), format: 'oci-archive' as const };
  }
}

/**
 * Verifies a bounded, uncompressed outer Docker/OCI TAR by immutable configuration and ordered layer content.
 * Docker's manifest.json is authoritative in hybrid exports; auxiliary OCI descriptors need not describe
 * Docker's uncompressed layer representation. OCI-only exports must be complete, single-image layouts.
 * GNU long-name/sparse/global PAX, links, devices, zstd, external descriptors, and multi-image layouts fail.
 * This is byte preservation evidence; compatibility with docker load remains a separately scheduled check.
 */
export async function inspectDeploymentImageArchive(options: { file: string; sha256: string; expectedImage: DeploymentImage; signal: AbortSignal }): Promise<DeploymentImageArchive> {
  fileArgument(options.file); if (!deploymentHash(options.sha256)) return fail('invalid-input');
  const expected = expectedSnapshot(options.expectedImage), scope = deadline(options.signal, limits.inspectionMs); let handle: FileHandle | undefined;
  try {
    const before = await lstat(options.file, { bigint: true });
    if (!before.isFile() || before.isSymbolicLink() || before.size < 1024n || before.size > BigInt(limits.archiveBytes) || before.size % 512n !== 0n) return fail('invalid-archive');
    handle = await open(options.file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    const opened = await handle.stat({ bigint: true });
    if (!opened.isFile() || opened.dev !== before.dev || opened.ino !== before.ino || opened.size !== before.size
      || opened.mtimeNs !== before.mtimeNs || opened.ctimeNs !== before.ctimeNs) return fail('invalid-archive');
    const result = await inventory(handle, Number(opened.size), scope.signal);
    if (result.sha256 !== options.sha256) return fail('invalid-archive');
    const metadata = new ArchiveMetadata(handle, result, scope.signal);
    let format: DeploymentImageArchive['format'];
    if (result.files.has('manifest.json')) { await dockerArchive(metadata, expected); format = 'docker-archive'; }
    else if (result.files.has('oci-layout') && result.files.has('index.json')) { await ociArchive(metadata, expected); format = 'oci-archive'; }
    else return fail('unsupported-archive');
    scope.signal.throwIfAborted(); const after = await handle.stat({ bigint: true }), named = await lstat(options.file, { bigint: true });
    if (after.dev !== opened.dev || after.ino !== opened.ino || after.size !== opened.size || after.mtimeNs !== opened.mtimeNs || after.ctimeNs !== opened.ctimeNs
      || !named.isFile() || named.dev !== opened.dev || named.ino !== opened.ino || named.size !== opened.size || named.mtimeNs !== opened.mtimeNs || named.ctimeNs !== opened.ctimeNs) return fail('invalid-archive');
    const proof: DeploymentImageArchive = { schemaVersion: DEPLOYMENT_IMAGE_ARCHIVE_SCHEMA, imageId: expected.id, bytes: Number(opened.size), sha256: result.sha256,
      format, configSha256: expected.id.slice(7), os: expected.os, architecture: expected.architecture, variant: expected.variant, diffIds: [...expected.layers], entries: result.entries };
    if (!isDeploymentImageArchive(proof)) return fail('invalid-archive'); return proof;
  } catch (error) {
    if (scope.signal.aborted) return fail('interrupted');
    if (error instanceof DeploymentImageArchiveError) throw error; return fail('archive-unavailable');
  } finally {
    try { await handle?.close(); } catch { fail('archive-unavailable'); } finally { scope.dispose(); }
  }
}

/** Derive a single-image Docker stream with unchanged configuration/layer bytes and no repository tags. No archive paths are extracted. */
export async function streamUntaggedDeploymentImage(options: { file: string; sha256: string; expectedImage: DeploymentImage; signal: AbortSignal;
  onReady: (hint: { imageId: string; bytes: number; sourceArchiveSha256: string }) => Promise<void>; write: (part: Buffer) => Promise<void> }): Promise<UntaggedImageStream> {
  fileArgument(options.file); if (!deploymentHash(options.sha256)) return fail('invalid-input');
  const expected = expectedSnapshot(options.expectedImage), scope = deadline(options.signal, IMAGE_IMPORT_LIMITS.commandMs * 2); let handle: FileHandle | undefined;
  try {
    const before = await lstat(options.file, { bigint: true });
    if (!before.isFile() || before.isSymbolicLink() || before.size < 1024n || before.size > BigInt(limits.archiveBytes) || before.size % 512n !== 0n) return fail('invalid-archive');
    handle = await open(options.file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    const opened = await handle.stat({ bigint: true });
    const unchanged = async () => {
      const held = await handle!.stat({ bigint: true }), named = await lstat(options.file, { bigint: true });
      if (!held.isFile() || !named.isFile() || named.isSymbolicLink() || [held, named].some(value => value.dev !== opened.dev || value.ino !== opened.ino || value.size !== opened.size || value.mtimeNs !== opened.mtimeNs || value.ctimeNs !== opened.ctimeNs)) fail('invalid-archive');
    };
    if (!opened.isFile() || opened.dev !== before.dev || opened.ino !== before.ino || opened.size !== before.size || opened.mtimeNs !== before.mtimeNs || opened.ctimeNs !== before.ctimeNs) return fail('invalid-archive');
    const observed = await inventory(handle, Number(opened.size), scope.signal); if (observed.sha256 !== options.sha256) fail('invalid-archive');
    const metadata = new ArchiveMetadata(handle, observed, scope.signal);
    const selected = observed.files.has('manifest.json') ? await dockerArchive(metadata, expected)
      : observed.files.has('oci-layout') && observed.files.has('index.json') ? await ociArchive(metadata, expected) : fail('unsupported-archive');
    const config = await readBytes(handle, selected.config.offset, selected.config.bytes, scope.signal); if (hash(config) !== expected.id.slice(7)) fail('image-mismatch');
    const unique = new Map<string, VerifiedLayer>();
    for (const layer of selected.layers) if (!unique.has(layer.diffId)) unique.set(layer.diffId, layer);
    const configName = expected.id.slice(7) + '.json', layerName = (id: string) => 'layers/' + id + '/layer.tar';
    const manifest = Buffer.from(JSON.stringify([{ Config: configName, RepoTags: null, Layers: selected.layers.map(layer => layerName(layer.diffId)) }]) + '\n');
    const octalMaximum = 0o77777777777;
    const paxSize = (size: number) => { const value = 'size=' + size + '\n'; let length = Buffer.byteLength(value) + 2;
      for (;;) { const next = Buffer.byteLength(value) + String(length).length + 1; if (next === length) return Buffer.from(String(length) + ' ' + value); length = next; } };
    const padded = (size: number) => Math.ceil(size / 512) * 512;
    const frameBytes = (size: number) => 512 + padded(size) + (size > octalMaximum ? 512 + padded(paxSize(size).length) : 0);
    let anticipated = frameBytes(config.length) + 512 + frameBytes(manifest.length) + 1024;
    for (const layer of unique.values()) anticipated += 512 + frameBytes(layer.bytes);
    if (!Number.isSafeInteger(anticipated) || anticipated > IMAGE_IMPORT_LIMITS.streamBytes) fail('limit-exceeded');
    await unchanged(); scope.signal.throwIfAborted(); await options.onReady({ imageId: expected.id, bytes: anticipated, sourceArchiveSha256: options.sha256 });
    let bytes = 0, paxIndex = 0; const streamed = createHash('sha256');
    const send = async (part: Buffer) => {
      for (let position = 0; position < part.length; position += limits.chunkBytes) {
        scope.signal.throwIfAborted(); const chunk = part.subarray(position, Math.min(part.length, position + limits.chunkBytes));
        if (bytes + chunk.length > IMAGE_IMPORT_LIMITS.streamBytes) fail('limit-exceeded');
        await options.write(chunk); streamed.update(chunk); bytes += chunk.length;
      }
    };
    const header = (name: string, size: number, type = 48) => {
      if (Buffer.byteLength(name) > 100 || !/^[A-Za-z0-9./_-]+$/.test(name) || !Number.isSafeInteger(size) || size < 0 || size > octalMaximum) return fail('invalid-archive');
      const value = Buffer.alloc(512), numeric = (offset: number, length: number, number: number) => { const text = number.toString(8); if (text.length >= length) fail('limit-exceeded'); value.write(text.padStart(length - 1, '0') + '\0', offset, length, 'ascii'); };
      value.write(name, 0, 'ascii'); numeric(100, 8, type === 53 ? 0o700 : 0o600); numeric(108, 8, 0); numeric(116, 8, 0); numeric(124, 12, size); numeric(136, 12, 0);
      value.fill(32, 148, 156); value[156] = type; value.write('ustar\0', 257, 6, 'ascii'); value.write('00', 263, 2, 'ascii');
      const checksum = value.reduce((sum, byte) => sum + byte, 0).toString(8); if (checksum.length > 6) fail('invalid-archive'); value.write(checksum.padStart(6, '0') + '\0 ', 148, 8, 'ascii'); return value;
    };
    const padding = async (size: number) => { const count = padded(size) - size; if (count) await send(Buffer.alloc(count)); };
    const begin = async (name: string, size: number) => {
      if (size > octalMaximum) { const pax = paxSize(size); await send(header('PaxHeaders/size-' + (++paxIndex), pax.length, 120)); await send(pax); await padding(pax.length); }
      await send(header(name, size > octalMaximum ? 0 : size));
    };
    await begin(configName, config.length); await send(config); await padding(config.length); await send(header('layers/', 0, 53));
    for (const layer of unique.values()) {
      await send(header('layers/' + layer.diffId + '/', 0, 53)); await begin(layerName(layer.diffId), layer.bytes);
      let emitted = 0; const content = createHash('sha256'), emit = async (part: Buffer) => { if (emitted + part.length > layer.bytes) fail('invalid-archive'); content.update(part); await send(part); emitted += part.length; };
      if (layer.compression === 'plain') await readRange(handle, layer.entry.offset, layer.entry.bytes, scope.signal, emit);
      else {
        const compressed = createHash('sha256'); let read = 0;
        async function* chunks() { while (read < layer.entry.bytes) { scope.signal.throwIfAborted(); const part = await readBytes(handle!, layer.entry.offset + read, Math.min(limits.chunkBytes, layer.entry.bytes - read), scope.signal); read += part.length; compressed.update(part); yield part; } }
        const sink = new Writable({ write(part: Buffer, _encoding, callback) { emit(part).then(() => callback(), error => callback(error)); } });
        await pipeline(Readable.from(chunks()), createGunzip({ chunkSize: limits.chunkBytes }), sink, { signal: scope.signal });
        if (read !== layer.entry.bytes || compressed.digest('hex') !== layer.entry.sha256) fail('invalid-archive');
      }
      if (emitted !== layer.bytes || content.digest('hex') !== layer.diffId) fail('image-mismatch'); await padding(layer.bytes);
    }
    await begin('manifest.json', manifest.length); await send(manifest); await padding(manifest.length); await send(Buffer.alloc(1024));
    scope.signal.throwIfAborted(); await unchanged(); if (bytes !== anticipated) fail('invalid-archive');
    const result: UntaggedImageStream = { schemaVersion: 'sodpub-untagged-docker-stream-1', imageId: expected.id, sourceArchiveSha256: options.sha256,
      sourceFormat: selected.format, bytes, sha256: streamed.digest('hex'), layers: expected.layers.length, tags: 'none' };
    if (!isUntaggedImageStream(result)) fail('invalid-archive'); return result;
  } catch (error) {
    if (scope.signal.aborted) return fail('interrupted'); if (error instanceof DeploymentImageArchiveError) throw error; return fail('archive-unavailable');
  } finally { try { await handle?.close(); } finally { scope.dispose(); } }
}

async function exportImage(handle: FileHandle, context: string, imageId: string, maximumBytes: number, signal: AbortSignal): Promise<{ bytes: number; sha256: string }> {
  signal.throwIfAborted();
  const overflow = new AbortController(), scope = AbortSignal.any([signal, overflow.signal]);
  // No caller-controlled executable, flags, shell, output path, tags, or image references reach Docker.
  const child = spawn('docker', ['--context', context, 'image', 'save', imageId], { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let failed = false, stderrBytes = 0, bytes = 0, closed = false, killTimer: ReturnType<typeof setTimeout> | undefined;
  const content = createHash('sha256');
  const completion = new Promise<number | null>(resolve => child.once('close', code => { closed = true; resolve(code); }));
  const abort = () => {
    failed = true; child.kill('SIGTERM'); child.stdout.destroy(); child.stderr.destroy();
    if (!closed && !killTimer) { killTimer = setTimeout(() => { if (!closed) child.kill('SIGKILL'); }, limits.killGraceMs); killTimer.unref(); }
  };
  child.on('error', () => { failed = true; overflow.abort(); });
  child.stderr.on('error', () => { failed = true; overflow.abort(); });
  child.stderr.on('data', (part: Buffer) => { stderrBytes += part.length; if (stderrBytes > limits.stderrBytes) { failed = true; overflow.abort(); } });
  scope.addEventListener('abort', abort, { once: true }); if (scope.aborted) abort();
  try {
    try {
      for await (const value of child.stdout) {
        scope.throwIfAborted(); const part = value as Buffer;
        if (bytes + part.length > maximumBytes) { overflow.abort(); fail('limit-exceeded'); }
        let written = 0;
        while (written < part.length) {
          scope.throwIfAborted(); const result = await handle.write(part, written, part.length - written, bytes + written);
          if (!result.bytesWritten) fail('export-failed'); written += result.bytesWritten;
        }
        content.update(part); bytes += part.length;
      }
    } catch { failed = true; overflow.abort(); }
    // Cancellation and stream errors still wait for the CLI we own to close.
    const code = await completion;
    if (failed || scope.aborted || code !== 0 || !bytes) return fail(signal.aborted ? 'interrupted' : 'export-failed');
    return { bytes, sha256: content.digest('hex') };
  } finally { scope.removeEventListener('abort', abort); if (killTimer) clearTimeout(killTimer); }
}

/**
 * Saves precisely the immutable selected ID through stdout into a new mode-0600 file and syncs it.
 * The caller supplies an existing private directory (including suitable inherited ACLs on Windows).
 * An optional smaller byte cap bounds output writes within the caller's remaining preservation budget.
 * Any incomplete or unverified file is intentionally retained for the caller's failure ledger.
 * Never pulls, loads, runs, tags, removes, retries, or extracts an image.
 */
export async function saveDeploymentImageArchive(options: { file: string; context: string; expectedImage: DeploymentImage; signal: AbortSignal; maximumBytes?: number }): Promise<DeploymentImageArchive> {
  fileArgument(options.file); if (!deploymentImageContext(options.context)) return fail('invalid-input');
  const maximumBytes = options.maximumBytes === undefined ? limits.archiveBytes : options.maximumBytes;
  if (!integer(maximumBytes, limits.archiveBytes) || maximumBytes < 1024) return fail('invalid-input');
  const expected = expectedSnapshot(options.expectedImage), scope = deadline(options.signal, limits.commandMs); let handle: FileHandle | undefined;
  try {
    const before = await observeDeploymentImage(options.context, expected.id, scope.signal);
    if (!sameImage(before, expected)) return fail('image-mismatch');
    scope.signal.throwIfAborted(); handle = await open(options.file, 'wx', 0o600);
    const saved = await exportImage(handle, options.context, expected.id, maximumBytes, scope.signal);
    await handle.sync(); await handle.close(); handle = undefined;
    const after = await observeDeploymentImage(options.context, expected.id, scope.signal);
    if (!sameImage(after, expected) || !sameImage(before, after)) return fail('image-mismatch');
    scope.signal.throwIfAborted(); scope.dispose();
    const proof = await inspectDeploymentImageArchive({ file: options.file, sha256: saved.sha256, expectedImage: expected, signal: options.signal });
    if (proof.bytes !== saved.bytes) return fail('invalid-archive'); return proof;
  } catch (error) {
    if (scope.signal.aborted || options.signal.aborted) return fail('interrupted');
    if (error instanceof DeploymentImageArchiveError) throw error; return fail('export-failed');
  } finally {
    // No unlink on failure: an exclusive file, even if empty or incomplete, remains visible as an attempt.
    let cleanupFailed = false;
    if (handle) {
      try { await handle.sync(); } catch { cleanupFailed = true; }
      try { await handle.close(); } catch { cleanupFailed = true; }
    }
    scope.dispose(); if (cleanupFailed) fail('export-failed');
  }
}
