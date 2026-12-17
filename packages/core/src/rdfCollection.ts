import { inspectComposedRdfBundle, type ComposedRdfBundleDigest } from './composedRdfBundle.js';
import { COMPOSED_RDF_BUNDLE_LIMITS, ComposedRdfBundleError, isComposedRdfBundleHash } from './composedRdfBundleContract.js';
import { readStoredRdfZip, writeStoredRdfZip, type StoredRdfZipProfile } from './composedRdfBundleZip.js';
import { RDF_COLLECTION_LIMITS as limits, RDF_COLLECTION_VERSION, rdfCollectionMemberPath, isRdfCollectionManifest, isRdfCollectionInspection,
  RDF_MULTI_ANCHOR_COLLECTION_VERSION, isRdfMultiAnchorCollectionManifest, isRdfMultiAnchorCollectionInspection,
  type RdfMultiAnchorCollectionManifest, type PortableRdfCollectionInspection,
  type RdfCollectionManifest, type RdfCollectionInspection } from './rdfCollectionContract.js';
import { workbenchDraftJson } from './workbenchDrafts.js';

const encoder = new TextEncoder();
const readme = encoder.encode(`SODPUB historical RDF revision collection, format 1

manifest.json binds each complete, unchanged composition package by SHA-256,
byte length, original revision and original receipt hash. The compositions/
directory contains individually inspectable five-file ZIP packages in revision
order. Different revisions may contain overlapping graphs or different rules.
They are historical alternatives, not a graph union or a chronological diff.

Current sources, model validity and publication approval are not revalidated.
Source files, executable environments and digital signatures are not included.
Internal checksums do not independently establish origin. Compare an independently
retained collection SHA-256 when available. Inspection needs no source server.
`);
const multiReadme = encoder.encode(`SODPUB historical multi-anchor RDF collection, format 1

manifest.json binds unchanged composition packages from multiple anchor jobs.
Members are ordered by anchor job UUID and revision, not by creation time.
Each nested five-file ZIP remains independently inspectable. Original producers,
receipts, source scopes and graph policies remain separate historical evidence.
No graph union, deduplication, chronological diff or publication approval occurs.
Current sources and model validity are not revalidated. Source CSV files,
executable environments and digital signatures are not included. Internal
checksums do not independently establish origin. Compare an independently
retained collection SHA-256 when available. Inspection needs no source server.
`);
const json = (v: unknown) => encoder.encode(workbenchDraftJson(v));
function profile(count: number): StoredRdfZipProfile {
  if (!Number.isSafeInteger(count) || count < 2 || count > limits.members) throw new ComposedRdfBundleError('bundle-format');
  const paths = ['manifest.json', 'README.txt', ...Array.from({ length: count }, (_, index) => rdfCollectionMemberPath(index))];
  return { paths, maximumBytes: limits.bytes, fileLimits: Object.fromEntries(paths.map(path => [path, path === 'manifest.json' ? limits.manifestBytes : path === 'README.txt' ? Math.max(readme.length, multiReadme.length) : COMPOSED_RDF_BUNDLE_LIMITS.bytes])) };
}
/** Pure bounded inspection: no extraction, graph merging, source/network lookup or retained writes. */
export async function inspectPortableRdfCollection(input: Uint8Array, digest: ComposedRdfBundleDigest, expectedSha256?: string): Promise<PortableRdfCollectionInspection> {
  if (expectedSha256 !== undefined && !isComposedRdfBundleHash(expectedSha256)) throw new ComposedRdfBundleError('bundle-pin');
  if (!(input instanceof Uint8Array) || input.length < 22 || input.length > limits.bytes) throw new ComposedRdfBundleError('bundle-limit');
  const bytes = Uint8Array.from(input), end = bytes.length - 22;
  // Count only selects a bounded fixed layout; the shared reader validates the entire EOCD/central/local structure.
  const count = new DataView(bytes.buffer).getUint16(end + 10, true) - 2, layout = profile(count), files = readStoredRdfZip(bytes, layout);
  const collectionSha256 = await digest(bytes);
  if (!isComposedRdfBundleHash(collectionSha256) || expectedSha256 !== undefined && expectedSha256 !== collectionSha256) throw new ComposedRdfBundleError('bundle-pin');
  let manifest: unknown;
  try { manifest = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(files['manifest.json'])); } catch { throw new ComposedRdfBundleError('bundle-contract'); }
  if ((!isRdfCollectionManifest(manifest) && !isRdfMultiAnchorCollectionManifest(manifest)) || manifest.members.length !== count
    || workbenchDraftJson(manifest) !== new TextDecoder().decode(files['manifest.json'])) throw new ComposedRdfBundleError('bundle-contract');
  const expectedReadme = manifest.schemaVersion === RDF_COLLECTION_VERSION ? readme : multiReadme;
  if (files['README.txt'].length !== expectedReadme.length || !expectedReadme.every((byte, index) => files['README.txt'][index] === byte)) throw new ComposedRdfBundleError('bundle-contract');
  const members: RdfCollectionInspection['members'] = [];
  for (const item of manifest.members) {
    if (files[item.path].length !== item.bytes) throw new ComposedRdfBundleError('bundle-integrity');
    const jobId = 'jobId' in manifest ? manifest.jobId : 'jobId' in item ? item.jobId : undefined;
    if (!jobId) throw new ComposedRdfBundleError('bundle-contract');
    members.push(await inspectComposedRdfBundle(files[item.path], digest, { jobId, revision: item.revision, receiptSha256: item.receiptSha256, bundleSha256: item.bundleSha256 }));
  }
  const common = { bytes: bytes.length, collectionSha256, manifestSha256: await digest(files['manifest.json']), members,
    verification: { layout: 'stored-zip-checked', members: 'individually-checked', expectedCollection: expectedSha256 === undefined ? 'not-provided' : 'matched', sourceStatus: 'historical-not-revalidated', authenticity: 'not-attested' } as const };
  const report: PortableRdfCollectionInspection = manifest.schemaVersion === RDF_COLLECTION_VERSION
    ? { ...common, schemaVersion: 'sodpub-rdf-collection-inspection-1', jobId: manifest.jobId, manifest }
    : { ...common, schemaVersion: 'sodpub-rdf-multi-anchor-collection-inspection-1', jobIds: manifest.jobIds, manifest };
  if (!isRdfCollectionInspection(report) && !isRdfMultiAnchorCollectionInspection(report)) throw new ComposedRdfBundleError('bundle-contract');
  return report;
}
/** Legacy entry point deliberately accepts only single-anchor collections. */
export async function inspectRdfCollection(input: Uint8Array, digest: ComposedRdfBundleDigest, expectedSha256?: string): Promise<RdfCollectionInspection> {
  const report = await inspectPortableRdfCollection(input, digest, expectedSha256);
  if (!isRdfCollectionInspection(report)) throw new ComposedRdfBundleError('bundle-contract');
  return report;
}
export async function createRdfCollection(inputs: Uint8Array[], digest: ComposedRdfBundleDigest) {
  if (!Array.isArray(inputs) || inputs.length < 2 || inputs.length > limits.members || inputs.some(bytes => !(bytes instanceof Uint8Array) || !bytes.length || bytes.length > COMPOSED_RDF_BUNDLE_LIMITS.bytes)
    || inputs.reduce((sum, bytes) => sum + bytes.length, 0) > limits.bytes) throw new ComposedRdfBundleError('bundle-limit');
  const copies = inputs.map(bytes => Uint8Array.from(bytes)), checked = [];
  for (const bytes of copies) checked.push({ bytes, report: await inspectComposedRdfBundle(bytes, digest) });
  checked.sort((a, b) => a.report.entry.revision < b.report.entry.revision ? -1 : a.report.entry.revision > b.report.entry.revision ? 1 : 0);
  const manifest: RdfCollectionManifest = { schemaVersion: RDF_COLLECTION_VERSION, jobId: checked[0].report.jobId,
    members: checked.map((item, index) => ({ path: rdfCollectionMemberPath(index), revision: item.report.entry.revision, receiptSha256: item.report.entry.receiptSha256, bundleSha256: item.report.bundleSha256, bytes: item.bytes.length })),
    semantics: { sourceStatus: 'historical-not-revalidated', approval: 'not-granted', graphMerge: 'not-performed', signature: 'not-provided' } };
  if (!isRdfCollectionManifest(manifest) || checked.some(item => item.report.jobId !== manifest.jobId)) throw new ComposedRdfBundleError('bundle-contract');
  const files: Record<string, Uint8Array> = { 'manifest.json': json(manifest), 'README.txt': readme };
  checked.forEach((item, index) => { files[rdfCollectionMemberPath(index)] = item.bytes; });
  const bytes = writeStoredRdfZip(files, profile(checked.length));
  return { bytes, inspection: await inspectRdfCollection(bytes, digest) };
}
export async function createRdfMultiAnchorCollection(inputs: Uint8Array[], digest: ComposedRdfBundleDigest) {
  if (!Array.isArray(inputs) || inputs.length < 2 || inputs.length > limits.members
    || inputs.some(bytes => !(bytes instanceof Uint8Array) || !bytes.length || bytes.length > COMPOSED_RDF_BUNDLE_LIMITS.bytes)
    || inputs.reduce((sum, bytes) => sum + bytes.length, 0) > limits.bytes) throw new ComposedRdfBundleError('bundle-limit');
  const checked = [];
  for (const input of inputs) { const bytes = Uint8Array.from(input); checked.push({ bytes, report: await inspectComposedRdfBundle(bytes, digest) }); }
  checked.sort((a, b) => a.report.jobId < b.report.jobId ? -1 : a.report.jobId > b.report.jobId ? 1
    : a.report.entry.revision < b.report.entry.revision ? -1 : a.report.entry.revision > b.report.entry.revision ? 1 : 0);
  const manifest: RdfMultiAnchorCollectionManifest = { schemaVersion: RDF_MULTI_ANCHOR_COLLECTION_VERSION,
    jobIds: [...new Set(checked.map(item => item.report.jobId))],
    members: checked.map((item, index) => ({ path: rdfCollectionMemberPath(index), jobId: item.report.jobId, revision: item.report.entry.revision,
      receiptSha256: item.report.entry.receiptSha256, bundleSha256: item.report.bundleSha256, bytes: item.bytes.length })),
    semantics: { sourceStatus: 'historical-not-revalidated', approval: 'not-granted', graphMerge: 'not-performed', signature: 'not-provided' } };
  if (!isRdfMultiAnchorCollectionManifest(manifest)) throw new ComposedRdfBundleError('bundle-contract');
  const files: Record<string, Uint8Array> = { 'manifest.json': json(manifest), 'README.txt': multiReadme };
  checked.forEach((item, index) => { files[rdfCollectionMemberPath(index)] = item.bytes; });
  const bytes = writeStoredRdfZip(files, profile(checked.length)), inspection = await inspectPortableRdfCollection(bytes, digest);
  if (!isRdfMultiAnchorCollectionInspection(inspection)) throw new ComposedRdfBundleError('bundle-contract');
  return { bytes, inspection };
}
