import { composedRdfRevisionInput } from './composedRdfContract.js';
import { isComposedRdfReceipt, type ComposedRdfRetainedEntry } from './composedRdfRetention.js';
import { workbenchDraftJson } from './workbenchDrafts.js';
import { COMPOSED_RDF_BUNDLE_PATHS as paths, COMPOSED_RDF_BUNDLE_MEDIA as media, COMPOSED_RDF_BUNDLE_FILE_LIMITS as fileLimits, COMPOSED_RDF_BUNDLE_LIMITS as limits, COMPOSED_RDF_BUNDLE_VERSION as version,
  ComposedRdfBundleError, isComposedRdfBundleHash, isComposedRdfBundleManifest, isComposedRdfBundlePins, isComposedRdfBundleInspection,
  type ComposedRdfBundleManifest, type ComposedRdfBundleInspection, type ComposedRdfBundlePins, type ComposedRdfBundleFile, type ComposedRdfBundlePath } from './composedRdfBundleContract.js';
import { readComposedRdfBundleZip, writeComposedRdfBundleZip, type ComposedRdfBundleContents } from './composedRdfBundleZip.js';

export type ComposedRdfBundleDigest = (bytes: Uint8Array) => string | Promise<string>;
const encoder = new TextEncoder(), encode = (v: unknown) => encoder.encode(workbenchDraftJson(v));
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((byte, index) => byte === b[index]);
export const COMPOSED_RDF_BUNDLE_README = `SODPUB historical RDF composition bundle, format 1

manifest.json lists every payload file with its SHA-256 and byte length.
data/instances.nq contains the retained source-owned named RDF graphs.
metadata/observation.json preserves the original checked composition preview.
provenance/receipt.json preserves the original producer, rationale and evidence.

This bundle preserves historical bytes. Current sources, model validity and
publication approval are not revalidated. Source CSV files, ontologies and the
executable environment are not included. No digital signature or independent
origin attestation is provided. Compare an independently retained receipt or
bundle SHA-256 when available; internal hashes alone do not prove authenticity.

Use SODPUB's local RDF package inspector or the offline core bundle CLI.
ZIP entries use the fixed stored profile without compression or encryption.
Repacking or editing changes this package; the inspector rejects other layouts.
`;
const readme = encoder.encode(COMPOSED_RDF_BUNDLE_README);
function json(bytes: Uint8Array): unknown {
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { throw new ComposedRdfBundleError('bundle-contract'); }
}
async function sha(bytes: Uint8Array, digest: ComposedRdfBundleDigest) {
  const value = await digest(bytes); if (!isComposedRdfBundleHash(value)) throw new ComposedRdfBundleError('bundle-contract'); return value;
}
async function describe(contents: ComposedRdfBundleContents, selected: readonly ComposedRdfBundlePath[], digest: ComposedRdfBundleDigest): Promise<ComposedRdfBundleFile[]> {
  return Promise.all(selected.map(async path => ({ path, mediaType: media[path], bytes: contents[path].length, sha256: await sha(contents[path], digest) })));
}
/** Portable historical inspection, without source access, extraction, RDF regeneration or network access. */
export async function inspectComposedRdfBundle(input: Uint8Array, digest: ComposedRdfBundleDigest, expected: ComposedRdfBundlePins = {}): Promise<ComposedRdfBundleInspection> {
  if (!isComposedRdfBundlePins(expected)) throw new ComposedRdfBundleError('bundle-pin');
  if (!(input instanceof Uint8Array) || input.length > limits.bytes) throw new ComposedRdfBundleError('bundle-limit');
  // A private bounded copy prevents caller mutations during asynchronous hashing.
  const bytes = Uint8Array.from(input), contents = readComposedRdfBundleZip(bytes);
  const manifest = json(contents['manifest.json']), receipt = json(contents['provenance/receipt.json']);
  if (!isComposedRdfBundleManifest(manifest) || !isComposedRdfReceipt(receipt) || !same(encode(manifest), contents['manifest.json'])
    || !same(encode(receipt), contents['provenance/receipt.json']) || !same(encode(receipt.preview), contents['metadata/observation.json'])
    || !same(readme, contents['README.txt']) || manifest.jobId !== receipt.jobId || manifest.revision !== receipt.revision) throw new ComposedRdfBundleError('bundle-contract');
  const files = await describe(contents, paths, digest), preview = receipt.preview;
  if (workbenchDraftJson(files.slice(1)) !== workbenchDraftJson(manifest.files)
    || files[3].sha256 !== manifest.receiptSha256 || files[1].sha256 !== receipt.files.nquads.sha256 || files[1].bytes !== receipt.files.nquads.bytes
    || files[2].sha256 !== receipt.files.observation.sha256 || files[2].bytes !== receipt.files.observation.bytes
    || await sha(encode(composedRdfRevisionInput(preview)), digest) !== receipt.revision) throw new ComposedRdfBundleError('bundle-integrity');
  const bundleSha256 = await sha(bytes, digest);
  if (expected.jobId !== undefined && expected.jobId !== receipt.jobId || expected.revision !== undefined && expected.revision !== receipt.revision
    || expected.receiptSha256 !== undefined && expected.receiptSha256 !== files[3].sha256
    || expected.bundleSha256 !== undefined && expected.bundleSha256 !== bundleSha256) throw new ComposedRdfBundleError('bundle-pin');
  const entry: ComposedRdfRetainedEntry = { revision: receipt.revision, status: 'verified', createdAt: receipt.createdAt, actor: receipt.actor,
    identity: receipt.verifiedActor ? 'authenticated' : 'asserted', jobIds: preview.jobIds, statements: preview.report.statements, subjects: preview.report.subjects,
    policy: preview.policy, nquadsSha256: files[1].sha256, bytes: files[1].bytes, receiptSha256: files[3].sha256, receiptBytes: files[3].bytes,
    observationSha256: files[2].sha256, observationBytes: files[2].bytes };
  const result: ComposedRdfBundleInspection = { schemaVersion: 'sodpub-composed-rdf-bundle-inspection-1', bundleVersion: version, jobId: receipt.jobId,
    bytes: bytes.length, bundleSha256, manifestSha256: files[0].sha256, entry, files,
    verification: { layout: 'stored-zip-checked', crc32: 'matched', payloadSha256: 'matched', receipt: 'matched',
      expectedReceipt: expected.receiptSha256 ? 'matched' : 'not-provided', expectedBundle: expected.bundleSha256 ? 'matched' : 'not-provided',
      sourceStatus: 'historical-not-revalidated', rdfSemantics: 'not-reassessed', authenticity: 'not-attested' } };
  if (!isComposedRdfBundleInspection(result)) throw new ComposedRdfBundleError('bundle-contract');
  return result;
}
/** Derive a repeatable, unstored ZIP from already checked retained files. Original receipts are never rewritten. */
export async function createComposedRdfBundle(nquads: Uint8Array, observation: Uint8Array, receiptBytes: Uint8Array, digest: ComposedRdfBundleDigest) {
  for (const [bytes, maximum] of [[nquads, fileLimits['data/instances.nq']], [observation, fileLimits['metadata/observation.json']], [receiptBytes, fileLimits['provenance/receipt.json']]] as const) {
    if (!(bytes instanceof Uint8Array) || !bytes.length || bytes.length > maximum) throw new ComposedRdfBundleError('bundle-limit');
  }
  const receipt = json(receiptBytes);
  if (!isComposedRdfReceipt(receipt)) throw new ComposedRdfBundleError('bundle-contract');
  const contents: ComposedRdfBundleContents = { 'manifest.json': new Uint8Array(), 'data/instances.nq': nquads,
    'metadata/observation.json': observation, 'provenance/receipt.json': receiptBytes, 'README.txt': readme };
  const files = await describe(contents, paths.slice(1), digest);
  const manifest: ComposedRdfBundleManifest = { schemaVersion: version, format: 'zip-stored-1', jobId: receipt.jobId, revision: receipt.revision,
    receiptSha256: files[2].sha256, payloadBytes: files.reduce((sum, file) => sum + file.bytes, 0), files,
    semantics: { sourceStatus: 'historical-not-revalidated', approval: 'not-granted', sourceFiles: 'not-included', signature: 'not-provided' } };
  contents['manifest.json'] = encode(manifest);
  const bytes = writeComposedRdfBundleZip(contents);
  const inspection = await inspectComposedRdfBundle(bytes, digest, { jobId: receipt.jobId, revision: receipt.revision, receiptSha256: manifest.receiptSha256 });
  return { bytes, inspection };
}
