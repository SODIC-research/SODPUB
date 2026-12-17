import { COMPOSED_RDF_BUNDLE_PATHS as paths, COMPOSED_RDF_BUNDLE_FILE_LIMITS as fileLimits, COMPOSED_RDF_BUNDLE_LIMITS as limits,
  ComposedRdfBundleError, type ComposedRdfBundlePath } from './composedRdfBundleContract.js';

export type ComposedRdfBundleContents = Record<ComposedRdfBundlePath, Uint8Array>;
const encoder = new TextEncoder();
/** Trusted format definitions only: paths are supplied by the fixed bundle/collection formats, never ZIP headers. */
export type StoredRdfZipProfile = { paths: readonly string[]; fileLimits: Readonly<Record<string, number>>; maximumBytes: number };
const bundleProfile: StoredRdfZipProfile = { paths, fileLimits, maximumBytes: limits.bytes };
const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index; for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ value >>> 1 : value >>> 1; return value >>> 0;
});
function crc32(bytes: Uint8Array) { let value = 0xffffffff; for (const byte of bytes) value = crcTable[(value ^ byte) & 255] ^ value >>> 8; return (value ^ 0xffffffff) >>> 0; }
const fail = () => { throw new ComposedRdfBundleError('bundle-format'); };
/** ZIP stored profile only: fixed paths/order/date, no extensions, descriptors, comments, encryption or ZIP64. */
export function writeComposedRdfBundleZip(contents: ComposedRdfBundleContents) {
  return writeStoredRdfZip(contents, bundleProfile);
}
export function writeStoredRdfZip(contents: Record<string, Uint8Array>, profile: StoredRdfZipProfile) {
  const { paths, fileLimits, maximumBytes } = profile, names = paths.map(path => encoder.encode(path));
  if (Object.keys(contents).length !== paths.length || Object.keys(contents).some(path => !paths.includes(path))) fail();
  for (const path of paths) if (!(contents[path] instanceof Uint8Array) || !contents[path].length || contents[path].length > fileLimits[path]) throw new ComposedRdfBundleError('bundle-limit');
  const total = 22 + names.reduce((sum, name) => sum + 76 + 2 * name.length, 0) + paths.reduce((sum, path) => sum + contents[path].length, 0);
  if (total > maximumBytes) throw new ComposedRdfBundleError('bundle-limit');
  const bytes = new Uint8Array(total), view = new DataView(bytes.buffer), offsets: number[] = [], checksums: number[] = [];
  const u16 = (at: number, value: number) => view.setUint16(at, value, true), u32 = (at: number, value: number) => view.setUint32(at, value, true);
  let at = 0;
  paths.forEach((path, index) => {
    const file = contents[path], name = names[index], crc = crc32(file); offsets.push(at); checksums.push(crc);
    u32(at, 0x04034b50); u16(at + 4, 20); u16(at + 6, 0x0800); u16(at + 8, 0); u16(at + 10, 0); u16(at + 12, 33);
    u32(at + 14, crc); u32(at + 18, file.length); u32(at + 22, file.length); u16(at + 26, name.length); u16(at + 28, 0);
    bytes.set(name, at + 30); bytes.set(file, at + 30 + name.length); at += 30 + name.length + file.length;
  });
  const centralOffset = at;
  paths.forEach((path, index) => {
    const file = contents[path], name = names[index];
    u32(at, 0x02014b50); u16(at + 4, 20); u16(at + 6, 20); u16(at + 8, 0x0800); u16(at + 10, 0); u16(at + 12, 0); u16(at + 14, 33);
    u32(at + 16, checksums[index]); u32(at + 20, file.length); u32(at + 24, file.length); u16(at + 28, name.length);
    // Extra/comment/disk/attributes are zero in the initialized buffer.
    u32(at + 42, offsets[index]); bytes.set(name, at + 46); at += 46 + name.length;
  });
  const centralBytes = at - centralOffset;
  u32(at, 0x06054b50); u16(at + 8, paths.length); u16(at + 10, paths.length); u32(at + 12, centralBytes); u32(at + 16, centralOffset);
  return bytes;
}
/** Inspect in memory; never extract an untrusted path or allocate a declared expanded size. */
export function readComposedRdfBundleZip(bytes: Uint8Array): ComposedRdfBundleContents {
  return readStoredRdfZip(bytes, bundleProfile) as ComposedRdfBundleContents;
}
export function readStoredRdfZip(bytes: Uint8Array, profile: StoredRdfZipProfile): Record<string, Uint8Array> {
  const { paths, fileLimits, maximumBytes } = profile, names = paths.map(path => encoder.encode(path));
  const minimumBytes = 22 + names.reduce((sum, name) => sum + 76 + 2 * name.length, 0);
  if (!(bytes instanceof Uint8Array) || bytes.length < minimumBytes || bytes.length > maximumBytes) throw new ComposedRdfBundleError('bundle-limit');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), end = bytes.length - 22;
  const bounds = (at: number, length: number, maximum = bytes.length) => { if (!Number.isSafeInteger(at) || at < 0 || length < 0 || at + length > maximum) fail(); };
  const u16 = (at: number) => { bounds(at, 2); return view.getUint16(at, true); }, u32 = (at: number) => { bounds(at, 4); return view.getUint32(at, true); };
  const isName = (at: number, expected: Uint8Array) => { bounds(at, expected.length); return expected.every((byte, index) => bytes[at + index] === byte); };
  if (u32(end) !== 0x06054b50 || u16(end + 4) || u16(end + 6) || u16(end + 8) !== paths.length || u16(end + 10) !== paths.length || u16(end + 20)) fail();
  const centralOffset = u32(end + 16), centralBytes = u32(end + 12);
  if (centralOffset + centralBytes !== end) fail();
  let cursor = centralOffset, expectedLocal = 0;
  const contents: Record<string, Uint8Array> = {};
  paths.forEach((path, index) => {
    bounds(cursor, 46, end); const name = names[index];
    if (u32(cursor) !== 0x02014b50 || u16(cursor + 4) !== 20 || u16(cursor + 6) !== 20 || u16(cursor + 8) !== 0x0800
      || u16(cursor + 10) || u16(cursor + 12) || u16(cursor + 14) !== 33 || u16(cursor + 28) !== name.length
      || u16(cursor + 30) || u16(cursor + 32) || u16(cursor + 34) || u16(cursor + 36) || u32(cursor + 38)
      || !isName(cursor + 46, name)) fail();
    const crc = u32(cursor + 16), length = u32(cursor + 24), local = u32(cursor + 42);
    if (!length || length > fileLimits[path] || u32(cursor + 20) !== length || local !== expectedLocal) fail();
    bounds(local, 30 + name.length + length, centralOffset);
    if (u32(local) !== 0x04034b50 || u16(local + 4) !== 20 || u16(local + 6) !== 0x0800 || u16(local + 8) || u16(local + 10) || u16(local + 12) !== 33
      || u32(local + 14) !== crc || u32(local + 18) !== length || u32(local + 22) !== length || u16(local + 26) !== name.length || u16(local + 28)
      || !isName(local + 30, name)) fail();
    const payload = bytes.subarray(local + 30 + name.length, local + 30 + name.length + length);
    if (crc32(payload) !== crc) throw new ComposedRdfBundleError('bundle-integrity');
    contents[path] = payload; expectedLocal += 30 + name.length + length; cursor += 46 + name.length;
  });
  if (cursor !== end || expectedLocal !== centralOffset) fail();
  return contents;
}
